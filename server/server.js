const http = require('http');
const express = require('express');
const WebSocket = require('ws');

const PORT = Number(process.env.PORT || 8080);
const MAX_PLAYERS_PER_ROOM = 10;
const MAX_MESSAGE_BYTES = 16 * 1024;
const app = express();

app.get('/', (_req, res) => {
  res.status(200).send('Motor Tricks multiplayer server is running.');
});
app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true, service: 'motor-tricks-multiplayer' });
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true, maxPayload: MAX_MESSAGE_BYTES });
const rooms = new Map();

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function cleanText(value, fallback, max) {
  return String(value || fallback).replace(/[<>]/g, '').trim().slice(0, max) || fallback;
}
function cleanNumber(value, fallback = 0, min = -10000, max = 10000) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}
function roomPlayers(room) {
  return [...room.players.values()].map(p => p.state);
}
function broadcast(room, data, except) {
  const raw = JSON.stringify(data);
  for (const player of room.players.values()) {
    if (player.ws !== except && player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(raw);
    }
  }
}
function leave(ws) {
  const info = ws.playerInfo;
  if (!info) return;
  const room = rooms.get(info.room);
  ws.playerInfo = null;
  if (!room) return;
  room.players.delete(info.id);
  broadcast(room, { type: 'leave', id: info.id });
  if (room.players.size === 0) rooms.delete(info.room);
}

function join(ws, data) {
  leave(ws);
  const roomCode = cleanText(data.room, 'BRIXHAM1', 14).toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'BRIXHAM1';
  const map = cleanText(data.map, 'city', 24);
  const id = cleanText(data.id, '', 48);
  if (!id) return send(ws, { type: 'error', message: 'Missing player ID.' });
  let room = rooms.get(roomCode);
  if (room && room.map !== map) {
    return send(ws, { type: 'error', code: 'MAP_MISMATCH', map: room.map, message: 'That room is using a different map.' });
  }
  if (!room) {
    room = { map, players: new Map() };
    rooms.set(roomCode, room);
  }
  if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
    if (room.players.size === 0) rooms.delete(roomCode);
    return send(ws, { type: 'error', message: 'This room is full (10 riders maximum).' });
  }
  const state = {
    id,
    name: cleanText(data.name, 'Rider', 16),
    map,
    x: 0, y: 0, z: 0, h: 0,
    col: cleanNumber(data.col, 0xff6a1a, 0, 0xffffff)
  };
  room.players.set(id, { ws, state });
  ws.playerInfo = { room: roomCode, id };
  send(ws, { type: 'joined', room: roomCode, map });
  send(ws, { type: 'roster', players: roomPlayers(room).filter(p => p.id !== id) });
}

function updateState(ws, data) {
  const info = ws.playerInfo;
  if (!info) return;
  const room = rooms.get(info.room);
  const player = room && room.players.get(info.id);
  if (!player) return;
  const state = player.state;
  if (data.map !== state.map) return;
  state.name = cleanText(data.name, state.name, 16);
  state.x = cleanNumber(data.x);
  state.y = cleanNumber(data.y);
  state.z = cleanNumber(data.z);
  state.h = cleanNumber(data.h, 0, -1000, 1000);
  state.col = cleanNumber(data.col, state.col, 0, 0xffffff);
  broadcast(room, { type: 'state', ...state }, ws);
}

wss.on('connection', ws => {
  ws.on('message', raw => {
    let data;
    try { data = JSON.parse(raw.toString()); } catch { return; }
    if (!data || typeof data !== 'object') return;
    if (data.type === 'join') return join(ws, data);
    if (data.type === 'state') return updateState(ws, data);
    if (data.type === 'leave') return leave(ws);
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => leave(ws));
});

server.on('upgrade', (req, socket, head) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname !== '/ws') {
    socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Motor Tricks multiplayer server listening on port ${PORT}`);
});
