// Persistent moderation records for Motor Tricks.
// Set BANS_FILE to a path on a Render persistent disk to retain bans across deploys.
const fs = require('fs');
const path = require('path');

const file = process.env.BANS_FILE || path.join(__dirname, 'data', 'bans.json');
let bans = new Map();

function load() {
  try {
    const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(rows)) {
      bans = new Map(rows.filter(x => x && typeof x.id === 'string').map(x => [x.id, x]));
    }
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Could not load moderation records:', err.message);
  }
  prune();
}
function save() {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = file + '.tmp';
  fs.writeFileSync(temp, JSON.stringify([...bans.values()], null, 2), { mode: 0o600 });
  fs.renameSync(temp, file);
}
function prune() {
  const now = Date.now();
  let changed = false;
  for (const [id, ban] of bans) {
    if (ban.expiresAt && ban.expiresAt <= now) { bans.delete(id); changed = true; }
  }
  if (changed) save();
}
function getActiveBan(id) {
  prune();
  return bans.get(String(id)) || null;
}
function addBan({ id, name, reason, durationMs }) {
  const now = Date.now();
  const duration = Number(durationMs);
  const expiresAt = Number.isFinite(duration) && duration > 0 ? now + Math.min(duration, 365 * 24 * 60 * 60 * 1000) : null;
  const record = {
    id: String(id),
    name: String(name || 'Player').slice(0, 32),
    reason: String(reason || 'Rule violation').slice(0, 160),
    createdAt: now,
    expiresAt
  };
  bans.set(record.id, record);
  save();
  return record;
}
function removeBan(id) {
  const removed = bans.delete(String(id));
  if (removed) save();
  return removed;
}
function listBans() {
  prune();
  return [...bans.values()].sort((a, b) => b.createdAt - a.createdAt);
}
load();
module.exports = { getActiveBan, addBan, removeBan, listBans };
