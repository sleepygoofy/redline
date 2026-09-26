# REDLINE account setup

Accounts use username and password only. No email address is requested. Passwords are stored as salted scrypt hashes; do not commit real database credentials or session secrets.

## Local development on Windows

1. Install Node.js 20 or newer, then run npm.cmd install from the repository root in PowerShell.
2. Set up a local SQLite database and a development-only session secret:

   $env:TURSO_DATABASE_URL = 'file:./redline.db'
   $env:TURSO_AUTH_TOKEN = ''
   $env:SESSION_SECRET = (node -p "require('node:crypto').randomBytes(32).toString('hex')")
   npm.cmd run db:init

3. Add those three values to .env.local for the local Vercel server. If Vercel link has already created .env.local, edit that file instead of overwriting it. Preserve its VERCEL_OIDC_TOKEN entry. Keep .env.local private; it is ignored by Git.
4. In PowerShell, load the account variables from .env.local and start the site:

   Get-Content .env.local | ForEach-Object {
     if ($_ -match '^(TURSO_DATABASE_URL|TURSO_AUTH_TOKEN|SESSION_SECRET)=(.*)$') {
       Set-Item -Path "Env:$($Matches[1])" -Value $Matches[2]
     }
   }
   npm.cmd run local

On Windows, the libsql native module may require the Microsoft Visual C++ Redistributable 2015–2022 (x64). If npm.cmd run db:init fails with ERR_DLOPEN_FAILED or a missing DLL, install that runtime and retry.

The db:init command initializes SQLite from db/schema.sql. Run it from the repository root. file:./redline.db is for local development only; that generated database is ignored by Git and is not persistent production storage.

## Hosted setup (Turso + Vercel)

1. Create a SQLite database with Turso and obtain its database URL and auth token.
2. Initialize that hosted database from PowerShell:

   $env:TURSO_DATABASE_URL = 'libsql://YOUR-DATABASE.turso.io'
   $env:TURSO_AUTH_TOKEN = 'YOUR-TURSO-TOKEN'
   npm.cmd run db:init

3. In Vercel project settings, add TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, and SESSION_SECRET for Production (and Preview if needed). Generate a unique session secret with node -p "require('node:crypto').randomBytes(32).toString('hex')"; use at least 32 random bytes. Never use the sample value from .env.example in production.
4. Redeploy after setting the environment variables. Signup and login return a configuration error until the hosted database and session secret are available.

## Account rules

Usernames are 3–20 letters, numbers, or underscores. Passwords are 12–128 characters. Sign-in attempts are rate limited. Sessions use an HttpOnly, SameSite cookie that expires after 14 days. Read the Terms of Service (terms.html) and Privacy Notice (privacy.html) before enabling accounts for users.

## Roles, leaderboard, and Discord service identity

Run `npm.cmd run db:init` after pulling updates to create/migrate the roles, global leaderboard, and system-account tables. The migration is safe to run more than once.

Human accounts start with the `rider` role. `moderator` is available for future moderation features. `overseer` is the owner role and can edit usernames and roles or delete human accounts from the Overseer Panel. The panel protects the active owner's role and prevents deleting or demoting the last Overseer.

Promote an existing account using the hosted database credentials in a private PowerShell session:

   $env:TURSO_DATABASE_URL = 'libsql://YOUR-DATABASE.turso.io'
   $env:TURSO_AUTH_TOKEN = 'YOUR-TURSO-TOKEN'
   node scripts/set-user-role.mjs jraw overseer

The command only changes an existing account; it never creates a user or password. Keep database credentials out of source control and chat.

The public board shows each human account's best submitted single-run score. It accepts scores from the browser game, so it is not an anti-cheat-verified competition. The `redline-discord` entry is a disabled, non-login system principal reserved for future Discord integration. It has no password and is not included among human users or leaderboard entries.
