// Zero-dependency server. Bouquets are stored as JSON files in DATA_DIR.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { normalize, TTL_HOURS } = require('./public/shared.js');

const PORT = process.env.PORT || 3000;
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUB = path.join(__dirname, 'public');
const MAX_BODY = 1.2e6;
const HOUR = 3600e3;
const CLEANUP_MS = +process.env.CLEANUP_MS || 10 * 60e3;
const TOMBSTONE_MS = 30 * 24 * HOUR; // how long an expired link keeps answering 410
fs.mkdirSync(DATA, { recursive: true });

const FILES = { 'style.css': 'text/css', 'shared.js': 'text/javascript', 'art.js': 'text/javascript', 'app.js': 'text/javascript' };
const hits = new Map(); // simple limit: 30 new bouquets per address per hour
setInterval(() => hits.clear(), 3600e3).unref();

const file = (id, ext) => path.join(DATA, id + ext);

// Deletes the bouquet (photo included, it lives in the JSON) and leaves an empty marker.
function expire(id) {
  fs.writeFileSync(file(id, '.gone'), '');
  fs.rmSync(file(id, '.json'), { force: true });
}

// Returns { status: 200, data } | { status: 410 } | { status: 404 }
function lookup(id) {
  let raw, stat;
  try { raw = fs.readFileSync(file(id, '.json'), 'utf8'); stat = fs.statSync(file(id, '.json')); }
  catch { return { status: fs.existsSync(file(id, '.gone')) ? 410 : 404 }; }
  let data = null;
  try { data = JSON.parse(raw); } catch { /* damaged or half-written file */ }
  // Bouquets saved before expiry existed get 48 hours from when they were written.
  const expiresAt = (data && Date.parse(data.expiresAt)) || stat.mtimeMs + 48 * HOUR;
  if (Date.now() >= expiresAt) { expire(id); return { status: 410 }; }
  if (!data) return { status: 404 };
  return { status: 200, data: { ...data, expiresAt: new Date(expiresAt).toISOString() } };
}

function cleanup() {
  let names = [];
  try { names = fs.readdirSync(DATA); } catch (e) { return console.error('Cleanup:', e.message); }
  for (const name of names) {
    const m = name.match(/^([A-Za-z0-9_-]{12})\.(json|gone)$/);
    if (!m) continue;
    try {
      if (m[2] === 'json') lookup(m[1]);
      else if (Date.now() - fs.statSync(path.join(DATA, name)).mtimeMs > TOMBSTONE_MS) fs.rmSync(path.join(DATA, name));
    } catch (e) { console.error('Cleanup:', name, e.message); }
  }
}
cleanup();
setInterval(cleanup, CLEANUP_MS).unref();

function send(res, code, body, type = 'application/json') {
  res.writeHead(code, {
    'Content-Type': type + '; charset=utf-8',
    'Cache-Control': 'no-store', // an expired bouquet must not be served from a cache
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer', // keeps private bouquet links out of referrers
    'X-Robots-Tag': 'noindex'
  });
  res.end(body);
}
const json = (res, code, obj) => send(res, code, JSON.stringify(obj));

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (req.method === 'POST' && url === '/api/bouquets') {
    const who = req.socket.remoteAddress;
    const n = (hits.get(who) || 0) + 1;
    hits.set(who, n);
    if (n > (+process.env.RATE_LIMIT || 30)) return json(res, 429, { error: 'Too many bouquets. Try again in an hour.' });
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > MAX_BODY) { json(res, 413, { error: 'That photo is too large.' }); req.destroy(); }
      else chunks.push(c);
    });
    req.on('end', () => {
      if (size > MAX_BODY) return;
      let data;
      let hours;
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        data = normalize(body);
        hours = TTL_HOURS.includes(body && body.ttlHours) ? body.ttlHours : TTL_HOURS[0];
      }
      catch { return json(res, 400, { error: 'Could not read that bouquet.' }); }
      data.expiresAt = new Date(Date.now() + hours * HOUR).toISOString();
      const id = crypto.randomBytes(9).toString('base64url');
      fs.writeFile(path.join(DATA, id + '.json'), JSON.stringify(data), { flag: 'wx' },
        err => err ? json(res, 500, { error: 'Could not save. Try again.' }) : json(res, 201, { id, expiresAt: data.expiresAt }));
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Method not allowed' });
  const api = url.match(/^\/api\/bouquets\/([A-Za-z0-9_-]{12})$/);
  if (api) {
    const found = lookup(api[1]);
    if (found.status !== 200) return json(res, found.status, { error: found.status === 410 ? 'This bouquet has expired.' : 'Not found' });
    // msLeft lets the countdown work even if the receiver's clock is wrong
    return json(res, 200, { ...found.data, msLeft: Date.parse(found.data.expiresAt) - Date.now() });
  }
  const name = url.slice(1);
  if (Object.hasOwn(FILES, name)) return send(res, 200, fs.readFileSync(path.join(PUB, name)), FILES[name]);
  const page = url.match(/^\/b\/([A-Za-z0-9_-]+)$/);
  const status = page && /^[A-Za-z0-9_-]{12}$/.test(page[1]) && lookup(page[1]).status === 410 ? 410 : 200;
  if (url === '/' || page) return send(res, status, fs.readFileSync(path.join(PUB, 'index.html')), 'text/html');
  send(res, 404, 'Not found', 'text/plain');
}).listen(PORT, () => console.log('Digital Bouquet on http://localhost:' + PORT));
