# REDLINE account setup

Accounts use username and password only. No email address is requested. Passwords are stored as salted scrypt hashes; do not commit real database credentials or session secrets.

## Local development on Windows

1. Install Node.js 20 or newer, then run npm install from the repository root.
2. Set up a local SQLite database and a development-only session secret in PowerShell:

   $env:TURSO_DATABASE_URL = 'file:./redline.db'
   $env:TURSO_AUTH_TOKEN = ''
   $env:SESSION_SECRET = node -p "require('node:crypto').randomBytes(32).toString('hex')"
   npm run db:init

3. Copy .env.example to .env.local and put the same values in it. Vercel's local development server reads .env.local. Keep that file private; it is ignored by Git.
4. Start the site with npm run dev. The Vercel development server serves the static game and the /api/auth function together.

The db:init command initializes the SQLite database from db/schema.sql. Run it from the repository root. file:./redline.db is for local development only; that generated database is ignored by Git and is not a way to persist production data.

## Hosted setup (Turso + Vercel)

1. Create a SQLite database with Turso and obtain its database URL and auth token.
2. Initialize that hosted database from your local PowerShell session:

   $env:TURSO_DATABASE_URL = 'libsql://YOUR-DATABASE.turso.io'
   $env:TURSO_AUTH_TOKEN = 'YOUR-TURSO-TOKEN'
   npm run db:init

3. In the Vercel project settings, add TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, and SESSION_SECRET for Production (and Preview if needed). Generate a unique session secret with node -p "require('node:crypto').randomBytes(32).toString('hex')"; use at least 32 random bytes. Never use the sample value from .env.example in production.
4. Redeploy after setting the environment variables. Signup and login return a configuration error until the hosted database and session secret are available.

## Account rules

Usernames are 3–20 letters, numbers, or underscores. Passwords are 12–128 characters. Sign-in attempts are rate limited. Sessions use an HttpOnly, SameSite cookie that expires after 14 days. Read the Terms of Service (terms.html) and Privacy Notice (privacy.html) before enabling accounts for users.
# REDLINE account setup

Accounts use username and password only. No email address is requested. Passwords are stored as salted scrypt hashes; do not commit real database credentials or session secrets.

## Local development on Windows

1. Install Node.js 20 or newer, then run npm install from the repository root.
2. Set up a local SQLite database and a development-only session secret in PowerShell:

   $env:TURSO_DATABASE_URL = 'file:./redline.db'
   $env:TURSO_AUTH_TOKEN = ''
   $env:SESSION_SECRET = node -p "require('node:crypto').randomBytes(32).toString('hex')"
   npm run db:init

3. Copy .env.example to .env.local and put the same values in it. Vercel's local development server reads .env.local. Keep that file private; it is ignored by Git.
4. Start the site with npm run dev. The Vercel development server serves the static game and the /api/auth function together.

The db:init command initializes the SQLite database from db/schema.sql. Run it from the repository root. file:./redline.db is for local development only; that generated database is ignored by Git and is not a way to persist production data.

## Hosted setup (Turso + Vercel)

1. Create a SQLite database with Turso and obtain its database URL and auth token.
2. Initialize that hosted database from your local PowerShell session:

   $env:TURSO_DATABASE_URL = 'libsql://YOUR-DATABASE.turso.io'
   $env:TURSO_AUTH_TOKEN = 'YOUR-TURSO-TOKEN'
   npm run db:init

3. In the Vercel project settings, add TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, and SESSION_SECRET for Production (and Preview if needed). Generate a unique session secret with node -p "require('node:crypto').randomBytes(32).toString('hex')"; use at least 32 random bytes. Never use the sample value from .env.example in production.
4. Redeploy after setting the environment variables. Signup and login return a configuration error until the hosted database and session secret are available.

## Account rules

Usernames are 3–20 letters, numbers, or underscores. Passwords are 12–128 characters. Sign-in attempts are rate limited. Sessions use an HttpOnly, SameSite cookie that expires after 14 days. Read the Terms of Service (terms.html) and Privacy Notice (privacy.html) before enabling accounts for users.
