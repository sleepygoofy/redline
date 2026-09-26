import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { clearSession, createSession, getAuthenticatedUser, getDatabase, getSessionSecret } from './lib.js';
const scrypt = promisify(scryptCallback);
const WINDOW_SECONDS = 900, MAX_ATTEMPTS = 10;
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 67108864 };
function fail(status, message) { const error = new Error(message); error.status = status; throw error; }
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
  const key = getSessionSecret(), forwarded = req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown';
  const ip = String(forwarded).split(',').at(-1).trim();
  const bucket = createHmac('sha256', key).update(ip + '|' + username).digest('hex');
  const windowId = Math.floor(Date.now() / (WINDOW_SECONDS * 1000)), db = await getDatabase();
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
      getSessionSecret();
      const db = await getDatabase(), user = await getAuthenticatedUser(req, db);
      return res.status(200).json({ user: user ? { id: Number(user.id), username: user.username, role: user.role } : null });
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Method not allowed.' }); }
    const body = parseBody(req), action = body.action;
    if (action === 'logout') { clearSession(req, res); return res.status(200).json({ ok: true }); }
    if (typeof action === 'string' && action.startsWith('admin_')) {
      const db = await getDatabase(), actor = await getAuthenticatedUser(req, db);
      if (!actor) fail(401, 'Sign in to continue.');
      if (actor.role !== 'overseer') fail(403, 'Overseer access required.');
      if (action === 'admin_list') {
        const [users, systems] = await Promise.all([
          db.execute('SELECT id, username, role, created_at FROM users ORDER BY created_at DESC LIMIT 500'),
          db.execute('SELECT id, name, purpose, enabled, created_at FROM system_accounts ORDER BY id'),
        ]);
        return res.status(200).json({ users: users.rows, systemAccounts: systems.rows });
      }
      if (action === 'admin_update_user') {
        const id = Number(body.id), username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
        const role = body.role;
        if (!Number.isSafeInteger(id) || id < 1) fail(400, 'Choose a valid account.');
        if (!/^[a-z0-9_]{3,20}$/.test(username)) fail(400, 'Username must be 3–20 letters, numbers, or underscores.');
        if (!['rider', 'moderator', 'overseer'].includes(role)) fail(400, 'Choose a valid role.');
        if (Number(actor.id) === id && role !== 'overseer') fail(400, 'You cannot remove your own Overseer role.');
        const duplicate = await db.execute({ sql: 'SELECT id FROM users WHERE username = ? AND id != ?', args: [username, id] });
        if (duplicate.rows.length) fail(409, 'That username is already taken.');
        const target = await db.execute({ sql: 'SELECT id, role FROM users WHERE id = ?', args: [id] });
        if (!target.rows.length) fail(404, 'Account not found.');
        if (target.rows[0].role === 'overseer' && role !== 'overseer') {
          const owners = await db.execute("SELECT COUNT(*) AS count FROM users WHERE role = 'overseer'");
          if (Number(owners.rows[0].count) <= 1) fail(409, 'At least one Overseer account must remain.');
        }
        await db.execute({ sql: 'UPDATE users SET username = ?, role = ? WHERE id = ?', args: [username, role, id] });
        return res.status(200).json({ ok: true });
      }
      if (action === 'admin_delete_user') {
        const id = Number(body.id);
        if (!Number.isSafeInteger(id) || id < 1) fail(400, 'Choose a valid account.');
        if (Number(actor.id) === id) fail(400, 'You cannot delete your own account.');
        const target = await db.execute({ sql: 'SELECT role FROM users WHERE id = ?', args: [id] });
        if (!target.rows.length) fail(404, 'Account not found.');
        if (target.rows[0].role === 'overseer') {
          const owners = await db.execute("SELECT COUNT(*) AS count FROM users WHERE role = 'overseer'");
          if (Number(owners.rows[0].count) <= 1) fail(409, 'At least one Overseer account must remain.');
        }
        await db.execute({ sql: 'DELETE FROM leaderboard WHERE user_id = ?', args: [id] });
        await db.execute({ sql: 'DELETE FROM users WHERE id = ?', args: [id] });
        return res.status(200).json({ ok: true });
      }
      fail(400, 'Choose a supported Overseer action.');
    }
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[a-z0-9_]{3,20}$/.test(username)) fail(400, 'Username must be 3–20 letters, numbers, or underscores.');
    if (password.length < 12 || password.length > 128) fail(400, 'Password must be 12–128 characters.');
    await enforceRateLimit(req, username);
    const db = await getDatabase(); let user;
    if (action === 'signup') {
      const existing = await db.execute({ sql: 'SELECT id FROM users WHERE username = ?', args: [username] });
      if (existing.rows.length) fail(409, 'That username is already taken.');
      await db.execute({ sql: 'INSERT INTO users (username, password_hash) VALUES (?, ?)', args: [username, await hashPassword(password)] });
      const created = await db.execute({ sql: 'SELECT id, username, role FROM users WHERE username = ?', args: [username] }); user = created.rows[0];
    } else if (action === 'login') {
      const found = await db.execute({ sql: 'SELECT id, username, password_hash, role FROM users WHERE username = ?', args: [username] });
      const candidate = found.rows[0], valid = await verifyPassword(password, candidate?.password_hash);
      if (!candidate || !valid) fail(401, 'Incorrect username or password.'); user = candidate;
    } else fail(400, 'Choose sign up or log in.');
    createSession(req, res, user);
    return res.status(action === 'signup' ? 201 : 200).json({ user: { id: Number(user.id), username: user.username, role: user.role } });
  } catch (error) {
    const status = Number.isInteger(error?.status) ? error.status : 503;
    if (status >= 500) console.error('[auth] Account request failed:', error?.name || 'Error', error?.message || 'unknown error');
    return res.status(status).json({ error: status >= 500 ? 'Account service is temporarily unavailable.' : error.message });
  }
}
