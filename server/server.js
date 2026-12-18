const http = require('http');
const express = require('express');
const WebSocket = require('ws');
const moderation = require('./moderation');

const PORT = Number(process.env.PORT || 8080);
const MAX_PLAYERS_PER_ROOM = 10;
const MAX_MESSAGE_BYTES = 16 * 1024;
const OWNER_SECRET = process.env.OWNER_SECRET || '';

const app = express();
app.get('/', (_req, res) => res.status(200).send('Motor Tricks multiplayer server is running.'));
app.get('/health', (_req, res) => res.status(200).json({ ok: true, service: 'motor-tricks-multiplayer' }));

const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true, maxPayload: MAX_MESSAGE_BYTES });
const rooms = new Map();

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function cleanText(value, fallback = '', max = 80) {
  return String(value ?? fallback).replace(/[<>]/g, '').trim().slice(0, max) || fallback;
}
function cleanNumber(value, fallback = 0, min = -10000, max = 10000) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}
function cleanColors(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out = {};
  for (const [key, color] of Object.entries(value).slice(0, 24)) {
    if (/^[a-zA-Z0-9_]{1,24}$/.test(key)) out[key] = cleanNumber(color, 0, 0, 0xffffff);
  }
  return out;
}
function roomPlayers(room) {
  return [...room.players.values()].filter(p => !p.quarantined).map(p => ({ ...p.state }));
}
function broadcast(room, data, except) {
  const raw = JSON.stringify(data);
  for (const player of room.players.values()) {
    if (player.ws !== except && player.ws.readyState === WebSocket.OPEN) player.ws.send(raw);
  }
}
function getPlayer(ws) {
  const info = ws.playerInfo;
  if (!info) return null;
  const room = rooms.get(info.room);
  const player = room && room.players.get(info.id);
  return room && player ? { info, room, player } : null;
}
function leave(ws) {
  const found = getPlayer(ws);
  ws.playerInfo = null;
  ws.isOwner = false;
  if (!found) return;
  found.room.players.delete(found.info.id);
  broadcast(found.room, { type: 'leave', id: found.info.id });
  if (found.room.players.size === 0) rooms.delete(found.info.room);
}
function join(ws, data) {
  leave(ws);
  const roomCode = cleanText(data.room, 'BRIXHAM1', 14).toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'BRIXHAM1';
  const map = cleanText(data.map, 'city', 24);
  const id = cleanText(data.id, '', 48);
  if (!id) return send(ws, { type: 'error', message: 'Missing player ID.' });
  const activeBan = moderation.getActiveBan(id);
  if (activeBan) { send(ws, { type: 'error', code: 'BANNED', message: 'You are banned: ' + activeBan.reason, expiresAt: activeBan.expiresAt }); ws.close(4004, 'Banned'); return; }
  let room = rooms.get(roomCode);
  if (room && room.map !== map) return send(ws, { type: 'error', code: 'MAP_MISMATCH', map: room.map, message: 'That room is using a different map.' });
  if (!room) { room = { map, players: new Map() }; rooms.set(roomCode, room); }
  if (room.players.size >= MAX_PLAYERS_PER_ROOM) return send(ws, { type: 'error', message: 'This room is full (10 riders maximum).' });
  if (room.players.has(id)) return send(ws, { type: 'error', message: 'That player ID is already connected.' });

  const state = {
    id, name: cleanText(data.name, 'Rider', 16), map,
    x: 0, y: 0, z: 0, h: 0, col: cleanNumber(data.col, 0xff6a1a, 0, 0xffffff),
    colors: cleanColors(data.colors), bikeStyle: cleanText(data.bikeStyle, 'mx', 20),
    hatStyle: cleanText(data.hatStyle, 'helmet', 20), faceStyle: cleanText(data.faceStyle, 'open', 20),
    rx: 0, air: false, onFoot: false, ragdoll: false,
    ragX: 0, ragY: 0, ragZ: 0, ragRx: 0, ragRy: 0, ragRz: 0,
    frozen: false, jailed: false, owner: false
  };
  room.players.set(id, { ws, state, lastAcceptedAt: 0, violations: [], lastPosition: null, lastRagdoll: false });
  ws.playerInfo = { room: roomCode, id };
  ws.isOwner = false;
  send(ws, { type: 'joined', room: roomCode, map });
  send(ws, { type: 'roster', players: roomPlayers(room).filter(p => p.id !== id) });
}
function flagSuspiciousMovement(ws, found, reason) {
  const player = found.player;
  const now = Date.now();
  player.violations = (player.violations || []).filter(t => now - t < 30000);
  player.violations.push(now);
  send(ws, { type: 'anti_cheat_warning', message: 'Suspicious movement detected. Please play normally.', reason });
  if (player.violations.length >= 5) {
    send(ws, { type: 'error', code: 'ANTI_CHEAT', message: 'Disconnected after repeated impossible movement.' });
    ws.close(4003, 'Anti-cheat movement validation');
  }
}
function updateState(ws, data) {
  const found = getPlayer(ws);
  if (!found) return;
  const state = found.player.state;
  if (data.map !== state.map || state.frozen || state.jailed) return;
  const x = Number(data.x), y = Number(data.y), z = Number(data.z);
  if (![x, y, z].every(Number.isFinite) || Math.abs(x) > 550 || Math.abs(z) > 550 || y < -30 || y > 260) {
    flagSuspiciousMovement(ws, found, 'position_out_of_bounds');
    return;
  }
  const now = Date.now();
  const previous = found.player.lastPosition;
  const isRagdoll = !!data.ragdoll;
  const wasRagdoll = !!found.player.lastRagdoll;
  const gapMs = found.player.lastAcceptedAt ? now - found.player.lastAcceptedAt : 0;
  // A gap this long (lag spike, a backgrounded/throttled tab, a brief reconnect) means there's
  // no reliable "normal cadence" to measure speed against, so treat it as a fresh sync instead
  // of a teleport rather than falsely flagging a lagged player.
  const staleGap = gapMs > 2000;
  // The authenticated room owner uses dev tools (fly mode, a movement-speed multiplier) that
  // can legitimately move far faster than any player-facing limit below, so their own movement
  // is never anti-cheat-checked (their position is still clamped to the map bounds above).
  const skipCheck = isRagdoll || wasRagdoll || staleGap || ws.isOwner;
  // Failed tricks and crash impacts intentionally fling the rider hard and fast (the ragdoll
  // Easter egg) — that's not a teleport hack, so skip the speed/distance check entirely while
  // ragdolling, and for the one update right after it ends, since the fling's final position
  // can land far from the last position this check saw.
  if (previous && !skipCheck) {
    const elapsed = Math.max(0.025, Math.min(2, gapMs / 1000));
    const horizontal = Math.hypot(x - previous.x, z - previous.z);
    const vertical = Math.abs(y - previous.y);
    // Generous limits allow high-speed bikes, upgraded engines, nitro and jumps.
    const horizontalLimit = (data.onFoot ? 95 : 420) * elapsed + 30;
    const verticalLimit = 320 * elapsed + 30;
    if (horizontal > horizontalLimit || vertical > verticalLimit) {
      flagSuspiciousMovement(ws, found, horizontal > horizontalLimit ? 'horizontal_teleport' : 'vertical_teleport');
      return;
    }
  }
  found.player.lastRagdoll = isRagdoll;
  found.player.lastPosition = { x, y, z };
  found.player.lastAcceptedAt = now;
  const stateName = cleanText(data.name, state.name, 16);
  state.name = stateName;
  state.x = x; state.y = y; state.z = z;
  state.h = cleanNumber(data.h, 0, -1000, 1000);
  state.col = cleanNumber(data.col, state.col, 0, 0xffffff);
  state.colors = cleanColors(data.colors);
  state.bikeStyle = cleanText(data.bikeStyle, state.bikeStyle, 20);
  state.hatStyle = cleanText(data.hatStyle, state.hatStyle, 20);
  state.faceStyle = cleanText(data.faceStyle, state.faceStyle, 20);
  state.rx = cleanNumber(data.rx, 0, -100, 100);
  state.air = !!data.air; state.onFoot = !!data.onFoot; state.ragdoll = !!data.ragdoll;
  for (const key of ['ragX','ragY','ragZ','ragRx','ragRy','ragRz']) state[key] = cleanNumber(data[key], 0, -10000, 10000);
  state.owner = !!ws.isOwner;
  broadcast(found.room, { type: 'state', ...state }, ws);
}
function adminAction(ws, data) {
  const found = getPlayer(ws);
  if (!found || !ws.isOwner) return send(ws, { type: 'admin_error', message: 'Owner authentication required.' });
  const action = cleanText(data.action, '', 24);
  if (!['freeze','unfreeze','jail','return','kick','announce','ban','unban','ban_list','crash'].includes(action)) return send(ws, { type: 'admin_error', message: 'Unsupported admin action.' });

  if (action === 'announce') {
    const message = cleanText(data.message, '', 140);
    if (!message) return send(ws, { type: 'admin_error', message: 'Announcement is empty.' });
    broadcast(found.room, { type: 'admin_event', action, by: found.player.state.name, message });
    return send(ws, { type: 'admin_ok', action });
  }

  const targetId = cleanText(data.targetId, '', 48);
  const target = found.room.players.get(targetId);
  if (!target || target === found.player) return send(ws, { type: 'admin_error', message: 'Choose another connected player in your room.' });
  if (action === 'ban') {
    const reason = cleanText(data.reason, 'Rule violation', 160);
    const durationMs = cleanNumber(data.durationMs, 0, 0, 365 * 24 * 60 * 60 * 1000);
    moderation.addBan({ id: targetId, name: target.state.name, reason, durationMs });
    send(target.ws, { type: 'admin_event', action: 'kick', message: 'You have been banned: ' + reason });
    broadcast(found.room, { type: 'leave', id: targetId });
    target.ws.close(4004, 'Banned');
    return send(ws, { type: 'admin_ok', action, targetId });
  }
  if (action === 'crash') {
    target.quarantined = true;
    send(target.ws, { type: 'admin_event', action: 'crash', targetId, message: 'Session moved to an isolated recovery screen.' });
    broadcast(found.room, { type: 'leave', id: targetId });
    send(ws, { type: 'admin_ok', action, targetId });
    setTimeout(() => { try { target.ws.close(4005, 'Session isolated by owner'); } catch (_) {} }, 6500);
    return;
  }
  if (action === 'freeze') target.state.frozen = true;
  if (action === 'unfreeze') target.state.frozen = false;
  if (action === 'jail') {
    target.state.jailed = true; target.state.frozen = false; target.state.ragdoll = false; target.state.onFoot = true;
    target.state.x = 0; target.state.y = 45; target.state.z = 0;
    target.lastPosition = { x: 0, y: 45, z: 0 }; target.lastAcceptedAt = Date.now();
  }
  if (action === 'return') {
    target.state.jailed = false; target.state.frozen = false;
    target.state.x = 0; target.state.y = 0; target.state.z = 0;
    target.lastPosition = { x: 0, y: 0, z: 0 }; target.lastAcceptedAt = Date.now();
  }
  if (action === 'kick') {
    send(target.ws, { type: 'admin_event', action, message: 'Connection lost.' });
    target.ws.close(4001, 'Removed by room owner');
    return send(ws, { type: 'admin_ok', action, targetId });
  }
  broadcast(found.room, { type: 'admin_event', action, targetId, state: { ...target.state } });
  send(ws, { type: 'admin_ok', action, targetId });
}

wss.on('connection', ws => {
  ws.isOwner = false;
  ws.rateWindow = Date.now();
  ws.messageCount = 0;
  ws.on('message', raw => {
    const now = Date.now();
    if (now - ws.rateWindow >= 1000) { ws.rateWindow = now; ws.messageCount = 0; }
    ws.messageCount++;
    // The game sends state at 20 Hz; this leaves room for normal play while stopping floods.
    if (ws.messageCount > 60) {
      send(ws, { type: 'error', code: 'RATE_LIMIT', message: 'Too many messages. Reconnect and play normally.' });
      ws.close(4008, 'Message rate limit');
      return;
    }
    let data;
    try { data = JSON.parse(raw.toString()); } catch { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    if (data.type === 'join') return join(ws, data);
    if (data.type === 'state') return updateState(ws, data);
    if (data.type === 'leave') return leave(ws);
    if (data.type === 'owner_auth') {
      if (!getPlayer(ws)) return send(ws, { type: 'admin_error', message: 'Join a room first.' });
      if (!OWNER_SECRET) return send(ws, { type: 'admin_error', message: 'Set OWNER_SECRET in the server environment first.' });
      ws.isOwner = typeof data.secret === 'string' && data.secret.length > 0 && data.secret === OWNER_SECRET;
      const found = getPlayer(ws);
      if (ws.isOwner && found) {
        found.player.state.owner = true;
        broadcast(found.room, { type: 'state', ...found.player.state }, ws);
      }
      return send(ws, { type: ws.isOwner ? 'owner_authenticated' : 'admin_error', message: ws.isOwner ? 'Owner authenticated.' : 'Incorrect owner key.' });
    }
    if (data.type === 'admin_action') return adminAction(ws, data);
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => leave(ws));
});

server.on('upgrade', (req, socket, head) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname !== '/ws') { socket.write('HTTP/1.1 404 Not Found\r\n\r\n'); socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
});
server.listen(PORT, '0.0.0.0', () => console.log(`Motor Tricks multiplayer server listening on port ${PORT}`));
