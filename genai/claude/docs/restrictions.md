## Scope
- No authentication endpoints beyond POST /sessions (no signup, no logout, no password recovery).
- No endpoints beyond those listed in spec.md.
- No background jobs, queues, cron, or notifications.
- No external services (email, webhooks, object storage, third-party APIs).

## Security
- The JWT signing secret is read from an environment variable (e.g. `JWT_SECRET`). Never hardcoded in source; never committed to the repo.
- Passwords are stored as bcrypt or argon2 hashes. No plaintext, no unsalted hashes, no MD5/SHA-1/SHA-256.
- Login verification uses the hashing library's constant-time verify function. Never a direct string comparison.
- Credentials, JWTs, and the body of `POST /sessions` must not appear in logs at any level.

## Operational
- Single local SQLite file (e.g. `./app.db`).
- Runs with `uv run` on a developer laptop. No Docker, no Postgres, no Redis.
- `pytest` runs out of the box; no manual migration step required.
