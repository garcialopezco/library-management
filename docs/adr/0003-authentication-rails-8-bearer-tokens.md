# ADR-003: Authentication with Rails 8 generator and bearer tokens

## Status
Accepted

## Date
2026-04-20

## Context

The system needs to register users, log them in, and identify them on every authenticated request. The backend runs in Rails `--api` mode (ADR-001), so cookies and CSRF are not part of the default request cycle. The frontend is a separate SPA (ADR-002) that has to carry credentials across origin boundaries.

Rails 8 shipped a built-in authentication generator (`bin/rails generate authentication`) in November 2024. It creates a `User` with `has_secure_password`, a `Session` model for server-side session tracking, and a cookie-based lookup. Historically the defaults for Rails APIs were Devise with `devise-jwt`, or a hand-rolled JWT setup. Both are still common in 2026, but no longer the path of least resistance on Rails 8.

The exercise calls for two endpoints (signup, login), a logout that actually invalidates credentials, and role-based authorization on top. Whatever I choose has to support that cleanly and be defensible in a code review.

## Decision

Authentication uses Rails 8's built-in `authentication` generator as the foundation, adapted for API mode:

- `User` has `email_address`, `password_digest` (via `has_secure_password`), and a `role` enum (`member`, `librarian`). Password hashing is bcrypt.
- `Session` belongs to a user and carries an opaque token stored server-side. Each login creates a new `Session` row.
- Login (`POST /api/v1/sessions`) accepts email and password, creates a `Session`, returns the token in the response body.
- Clients send the token on every authenticated request via `Authorization: Bearer <token>`.
- The `Authentication` concern reads that header, finds the `Session`, sets `Current.user`. Cookie lookup is removed.
- Logout (`DELETE /api/v1/session`) destroys the current `Session` row, which revokes the token immediately.
- Signup (`POST /api/v1/users`) creates a user with `role = member` unconditionally. Role never comes from request input.

Authorization is a separate concern (Pundit policies), out of scope for this ADR.

## Consequences

### Positivas
- Uses current Rails 8 convention. Less hand-rolled code than Devise or JWT.
- Tokens are opaque and server-side, so logout genuinely revokes them (unlike stateless JWT without a blacklist).
- `Session` rows are a natural place to add `user_agent`, `ip_address`, `last_used_at` if the need appears.
- `has_secure_password` gives bcrypt and constant-time comparison without extra work.
- `authenticate_by(email:, password:)` in Rails 8 protects against user-enumeration timing attacks by construction.

### Negativas
- Every authenticated request performs a DB lookup on `sessions`. Irrelevant at 100 users; at higher scale, cache the lookup in `Rails.cache` with the token as key.
- The SPA stores the token in `localStorage`, which is XSS-exposed. Acceptable for this exercise; production would favor an httpOnly, SameSite cookie or a BFF pattern. Documented as a known trade-off.
- The generator defaults to cookie lookup; the code has to be adapted to read from `Authorization` header, which is a small deviation from the generator output.

### Neutrales
- Tokens are opaque strings, not JWTs. Panel may expect JWT and ask why; the answer is revocability and lower complexity.

## Alternatives considered

### JWT (stateless, signed tokens)
Client-held tokens signed with a server secret, no DB lookup on each request. Discarded because stateless tokens do not revoke cleanly: logout either does nothing meaningful or forces a blacklist table, which erases the stateless advantage. For an app with real login and logout, server-side sessions are simpler and more honest.

### Devise with devise-jwt
Mature, well-known, ships many features for free. Discarded because 90% of its surface (registerable, recoverable, confirmable, lockable) is unused here, and `devise-jwt` layers JWT concerns on top of Devise's session-oriented design. Rails 8's generator is the community's signal that Devise is no longer the default for simple cases.

### `has_secure_token` on User directly
Skip the `Session` model entirely; store a single token column on `User`. Simpler, but ties the token lifecycle to the user (one active token at a time, or extra plumbing to manage multiple), and loses the clean extension point for session metadata.

### Knock gem
Minimal JWT-for-Rails-API gem. Discarded because it is effectively unmaintained in 2026 and carries the same JWT revocation problem as rolling your own.

## References
- Rails 8.1 release notes, "Authentication" section (generator originally shipped in 8.0).
- `docs/library_management_user_story.md`.
- ADR-001 (API mode), ADR-002 (monorepo).

## Amendments

- **2026-04-21**: the `User` payload returned by `POST /api/v1/users` and `POST /api/v1/sessions` is built by `UserSerializer`, a plain Ruby object under `app/serializers/`. Rationale and alternatives in ADR-008.
- **2026-04-21**: auth request specs (`spec/requests/api/v1/users_spec.rb` and `sessions_spec.rb`) are written in the rswag DSL so the OpenAPI contract at `/api-docs` stays in lockstep with behavior. Rationale and alternatives in ADR-009.
- **2026-04-21**: `POST /api/v1/users` accepts a flat request body `{ email_address, password, name }` at the root. The previous `{user:{...}}` wrapper is dropped. Rationale and the broader request/response shape rules in ADR-011.
