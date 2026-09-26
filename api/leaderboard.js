import { getAuthenticatedUser, getDatabase } from './lib.js';

const MAX_SCORE = 10000000;
const BIKES = new Set(['SUPER 73 RX', 'SURRON', 'ULTRA BEE', 'TALARIA STING R']);

function respondError(res, error) {
  const status = Number.isInteger(error?.status) ? error.status : 503;
  if (status >= 500) console.error('[leaderboard] Request failed:', error?.name || 'Error', error?.message || 'unknown error');
  return res.status(status).json({ error: status >= 500 ? 'Leaderboard is temporarily unavailable.' : error.message });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const db = await getDatabase();
    if (req.method === 'GET') {
      const result = await db.execute(
        'SELECT u.username, l.score, l.distance, l.bike, l.updated_at FROM leaderboard l JOIN users u ON u.id = l.user_id ORDER BY l.score DESC, l.updated_at ASC LIMIT 10',
      );
      return res.status(200).json({ entries: result.rows });
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ error: 'Method not allowed.' });
    }
    const user = await getAuthenticatedUser(req, db);
    if (!user) return res.status(401).json({ error: 'Sign in to submit a score.' });
    if (user.role === 'system') return res.status(403).json({ error: 'System accounts cannot submit scores.' });
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Invalid JSON request.' }); }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Invalid score submission.' });
    }
    const score = Number(body?.score), distance = Number(body?.distance), bike = body?.bike;
    if (!Number.isSafeInteger(score) || score < 0 || score > MAX_SCORE) {
      return res.status(400).json({ error: 'Score must be a whole number between 0 and 10,000,000.' });
    }
    if (!Number.isFinite(distance) || distance < 0 || distance > 1000000) {
      return res.status(400).json({ error: 'Distance is outside the supported range.' });
    }
    if (typeof bike !== 'string' || !BIKES.has(bike)) {
      return res.status(400).json({ error: 'Choose a valid bike.' });
    }
    await db.execute({
      sql: `INSERT INTO leaderboard (user_id, score, distance, bike)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          score = excluded.score,
          distance = excluded.distance,
          bike = excluded.bike,
          updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE excluded.score > leaderboard.score`,
      args: [Number(user.id), score, distance, bike],
    });
    return res.status(200).json({ ok: true });
  } catch (error) {
    return respondError(res, error);
  }
}
