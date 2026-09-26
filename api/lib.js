import { createHmac, timingSafeEqual } from 'node:crypto';
import { createClient } from '@libsql/client';

const SESSION_COOKIE = 'redline_session';
const SESSION_SECONDS = 1209600;
let client;

export function getSessionSecret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error('Account service is not configured.');
  return value;
}

export async function getDatabase() {
  if (client) return client;
  const url = process.env.TURSO_DATABASE_URL;
  const token = process.env.TURSO_AUTH_TOKEN;
  if (!url || (!url.startsWith('file:') && !token)) throw new Error('Account database is not configured.');
  client = createClient({ url, ...(token ? { authToken: token } : {}) });
  return client;
}

export function readSession(req) {
  const raw = req.headers.cookie || '';
  const value = raw.split(';').map((part) => part.trim()).find((part) => part.startsWith(SESSION_COOKIE + '='))?.slice(SESSION_COOKIE.length + 1);
  if (!value) return null;
  try {
    const [body, signature] = value.split('.');
    if (!body || !signature) return null;
    const expected = createHmac('sha256', getSessionSecret()).update(body).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!Number.isSafeInteger(payload.id) || payload.exp < Date.now()) return null;
    return { id: payload.id };
  } catch {
    return null;
  }
}

export async function getAuthenticatedUser(req, db) {
  const session = readSession(req);
  if (!session) return null;
  const result = await db.execute({
    sql: 'SELECT id, username, role FROM users WHERE id = ?',
    args: [session.id],
  });
  return result.rows[0] || null;
}

export function setSessionCookie(req, res, value, age) {
  const secure = process.env.VERCEL === '1' || req.headers['x-forwarded-proto'] === 'https';
  res.setHeader('Set-Cookie', [SESSION_COOKIE + '=' + value, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=' + age, ...(secure ? ['Secure'] : [])].join('; '));
}

export function createSession(req, res, user) {
  const payload = { id: Number(user.id), exp: Date.now() + SESSION_SECONDS * 1000 };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  setSessionCookie(req, res, body + '.' + signature, SESSION_SECONDS);
}

export function clearSession(req, res) {
  setSessionCookie(req, res, '', 0);
}
