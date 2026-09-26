import { createClient } from '@libsql/client';

const username = process.argv[2]?.trim().toLowerCase();
const role = process.argv[3];
if (!/^[a-z0-9_]{3,20}$/.test(username || '')) throw new Error('Usage: node scripts/set-user-role.mjs <username> <rider|moderator|overseer>');
if (!['rider', 'moderator', 'overseer'].includes(role)) throw new Error('Role must be rider, moderator, or overseer.');

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!url || (!url.startsWith('file:') && !authToken)) throw new Error('Set TURSO_DATABASE_URL and, for hosted databases, TURSO_AUTH_TOKEN.');

const client = createClient({ url, ...(authToken ? { authToken } : {}) });
try {
  const result = await client.execute({ sql: 'UPDATE users SET role = ? WHERE username = ?', args: [role, username] });
  if (result.rowsAffected !== 1) throw new Error(`Expected one existing user named "${username}", updated ${result.rowsAffected}. No account was created.`);
  console.info(`Updated role for ${username}.`);
} finally {
  client.close();
}
