import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = 'redline_session', SESSION_SECONDS = 1209600, WINDOW_SECONDS = 900, MAX_ATTEMPTS = 10;
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 67108864 };
let client;
function fail(status, message) { const error = new Error(message); error.status = status; throw error; }
function secret() { const value = process.env.SESSION_SECRET; if (!value || value.length < 32) fail(503, 'Account service is not configured.'); return value; }
async function database() {
  if (client) return client;
  const url = process.env.TURSO_DATABASE_URL, token = process.env.TURSO_AUTH_TOKEN;
  if (!url || (!url.startsWith('file:') && !token)) fail(503, 'Account database is not configured.');
  const { createClient } = await import('@libsql/client');
  client = createClient({ url, ...(token ? { authToken: token } : {}) }); return client;
}
function setCookie(req, res, value, age) {
  const secure = process.env.VERCEL === '1' || req.headers['x-forwarded-proto'] === 'https';
  res.setHeader('Set-Cookie', [SESSION_COOKIE + '=' + value, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=' + age, ...(secure ? ['Secure'] : [])].join('; '));
}
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return body + '.' + createHmac('sha256', secret()).update(body).digest('base64url');
}
function readSession(req) {
  const raw = req.headers.cookie || '';
  const value = raw.split(';').map(part => part.trim()).find(part => part.startsWith(SESSION_COOKIE + '='))?.slice(SESSION_COOKIE.length + 1);
  if (!value) return null;
  try {
    const [body, signature] = value.split('.'); if (!body || !signature) return null;
    const expected = createHmac('sha256', secret()).update(body).digest(), actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!Number.isSafeInteger(payload.id) || typeof payload.username !== 'string' || payload.exp < Date.now()) return null;
    return { id: payload.id, username: payload.username };
  } catch { return null; }
}
async function hashPassword(password) {
  const salt = randomBytes(16), digest = Buffer.from(await scrypt(password, salt, 64, SCRYPT));
  return 'scrypt$' + SCRYPT.N + '$' + SCRYPT.r + '$' + SCRYPT.p + '$' + salt.toString('hex') + '$' + digest.toString('hex');
}
async function verifyPassword(password, encoded) {
  const parts = typeof encoded === 'string' ? encoded.split('$') : [];
  const valid = parts.length === 6 && parts[0] === 'scrypt' && Number(parts[1]) === SCRYPT.N && Number(parts[2]) === SCRYPT.r && Number(parts[3]) === SCRYPT.p && /^[0-9a-f]{32}$/i.test(parts[4]) && /^[0-9a-f]{128}$/i.test(parts[5]);
  const salt = valid ? Buffer.from(parts[4], 'hex') : Buffer.alloc(16), expected = valid ? Buffer.from(parts[5], 'hex') : Buffer.alloc(64);
  const digest = Buffer.from(await scrypt(password, salt, 64, SCRYPT));
  return valid && timingSafeEqual(digest, expected);
}
async function enforceRateLimit(req, username) {
  const key = secret(), forwarded = req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown';
  const ip = String(forwarded).split(',').at(-1).trim();
  const bucket = createHmac('sha256', key).update(ip + '|' + username).digest('hex');
  const windowId = Math.floor(Date.now() / (WINDOW_SECONDS * 1000)), db = await database();
  await db.execute({ sql: 'INSERT INTO auth_limits (bucket, window_id, attempts) VALUES (?, ?, 1) ON CONFLICT(bucket) DO UPDATE SET attempts = CASE WHEN auth_limits.window_id = excluded.window_id THEN auth_limits.attempts + 1 ELSE 1 END, window_id = excluded.window_id', args: [bucket, windowId] });
  const result = await db.execute({ sql: 'SELECT attempts FROM auth_limits WHERE bucket = ?', args: [bucket] });   await db.execute({ sql: 'DELETE FROM auth_limits WHERE window_id < ?', args: [windowId - 1] });
  if (Number(result.rows[0]?.attempts || 0) > MAX_ATTEMPTS) {
    const retry = (windowId + 1) * WINDOW_SECONDS - Math.floor(Date.now() / 1000);
    fail(429, 'Too many attempts. Try again in ' + Math.max(1, retry) + ' seconds.');
  }
}
function parseBody(req) {
  const raw = req.body;
  if (typeof raw === 'string') {
    if (Buffer.byteLength(raw, 'utf8') > 4096) fail(413, 'Request is too large.');
    try { return JSON.parse(raw); } catch { fail(400, 'Invalid JSON request.'); }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(400, 'Invalid request.');
  return raw;
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    if (req.method === 'GET') {
      secret();
      await database();
      return res.status(200).json({ user: readSession(req) });
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Method not allowed.' }); }
    const body = parseBody(req), action = body.action;
    if (action === 'logout') { setCookie(req, res, '', 0); return res.status(200).json({ ok: true }); }
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[a-z0-9_]{3,20}$/.test(username)) fail(400, 'Username must be 3–20 letters, numbers, or underscores.');
    if (password.length < 12 || password.length > 128) fail(400, 'Password must be 12–128 characters.');
    await enforceRateLimit(req, username);
    const db = await database(); let user;
    if (action === 'signup') {
      const existing = await db.execute({ sql: 'SELECT id FROM users WHERE username = ?', args: [username] });
      if (existing.rows.length) fail(409, 'That username is already taken.');
      await db.execute({ sql: 'INSERT INTO users (username, password_hash) VALUES (?, ?)', args: [username, await hashPassword(password)] });
      const created = await db.execute({ sql: 'SELECT id, username FROM users WHERE username = ?', args: [username] }); user = created.rows[0];
    } else if (action === 'login') {
      const found = await db.execute({ sql: 'SELECT id, username, password_hash FROM users WHERE username = ?', args: [username] });
      const candidate = found.rows[0], valid = await verifyPassword(password, candidate?.password_hash);
      if (!candidate || !valid) fail(401, 'Incorrect username or password.'); user = candidate;
    } else fail(400, 'Choose sign up or log in.');
    const payload = { id: Number(user.id), username: user.username, exp: Date.now() + SESSION_SECONDS * 1000 };
    setCookie(req, res, sign(payload), SESSION_SECONDS);
    return res.status(action === 'signup' ? 201 : 200).json({ user: { username: payload.username } });
  } catch (error) {
    const status = Number.isInteger(error?.status) ? error.status : 503;
    if (status >= 500) console.error('[auth] Account request failed:', error?.name || 'Error', error?.message || 'unknown error');
    return res.status(status).json({ error: status >= 500 ? 'Account service is temporarily unavailable.' : error.message });
  }
}
