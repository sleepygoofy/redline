import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createClient } from '@libsql/client';

const url = process.env.TURSO_DATABASE_URL || 'file:./redline.db';
const token = process.env.TURSO_AUTH_TOKEN;
if (!url.startsWith('file:') && !token) {
  throw new Error('TURSO_AUTH_TOKEN is required for a hosted database.');
}

const client = createClient({ url, ...(token ? { authToken: token } : {}) });
try {
  const schema = await readFile(resolve('db/schema.sql'), 'utf8');
  const statements = schema.split(';').map((sql) => sql.trim()).filter(Boolean);
  for (const sql of statements) await client.execute(sql);
  const userColumns = await client.execute('PRAGMA table_info(users)');
  if (!userColumns.rows.some((column) => column.name === 'role')) {
    await client.execute("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'rider' CHECK (role IN ('rider', 'moderator', 'overseer'))");
  }
  console.info('SQLite schema initialized.');
} finally {
  client.close();
}
