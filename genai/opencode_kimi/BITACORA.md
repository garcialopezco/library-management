# BITACORA

## Decisions

1. **Project management**: `uv` (mandated by spec). Chosen because it is the required package manager.
2. **ORM**: SQLAlchemy 2.0 (mature, idiomatic with FastAPI, supports SQLite file). Rejected: `tortoise-orm` (less mature), raw SQL (too verbose for this scope).
3. **Auth libraries**: `PyJWT` + `bcrypt` (standard, lightweight, sufficient for HS256 and password hashing). Rejected: `python-jose` (maintenance concerns), `passlib` (overkill, bcrypt is enough).
4. **Database migrations**: None. Using SQLAlchemy `create_all()` on startup (agreed with user). Rejected: Alembic (unnecessary complexity for a single SQLite file and no manual migration requirement).
5. **JWT_SECRET**: App refuses to start if env var is missing (user decision: fail hard). Rejected: dev fallback (user explicitly rejected).
6. **Task filtering**: Exact match only on `status` and `due_date` via query params (my decision for simplicity and RESTfulness). Rejected: range operators (`due_date_before`, `due_date_after`) to keep the API surface minimal.
7. **Structure**: Modular `app/` package (`database`, `models`, `schemas`, `auth`, `crud`, `main`) + `tests/` + `scripts/`. Rejected: single-file app (hard to maintain and test).
8. **SQLite in-memory pooling**: Used `StaticPool` for in-memory databases to ensure all connections share the same database instance. Without this, `sqlite:///:memory:` creates a new DB per connection, causing "no such table" errors in tests.
9. **Datetime serialization**: Implemented a custom `field_serializer` in Pydantic v2 to append trailing `Z` to UTC timestamps. Default Pydantic v2 serialization omits the `Z` suffix.
10. **Database dependency injection**: Used `get_db()` generator function with `Depends(get_db)` instead of `Depends(SessionLocal)`. FastAPI inspects callable signatures, and `sessionmaker` exposes internal parameters (e.g., `local_kw`) that were being incorrectly exposed as query parameters, causing 422 errors.
11. **Code quality config**: Added `.flake8` with `max-line-length = 88` (matching Black) and `exclude = .venv,__pycache__,.git` to avoid linting dependencies.

## Corrections

1. **Test database isolation**: Initial test setup created a separate `engine` in `conftest.py` while `seed_users()` and endpoints used `app.database.engine`. This caused tables to be created on the wrong engine. **Fix**: Imported `engine` and `SessionLocal` directly from `app.database` in `conftest.py` so all tests and seeding use the same engine.
2. **422 on login endpoint**: Login requests returned 422 because `Depends(SessionLocal)` caused FastAPI to expose `sessionmaker`'s internal `local_kw` parameter as a required query parameter. **Fix**: Replaced all `Depends(SessionLocal)` with `Depends(get_db)` across all endpoints.
3. **Missing trailing Z on timestamps**: Tests expected `created_at`/`updated_at` to end with `Z`, but Pydantic v2 serializes UTC datetimes without it. **Fix**: Added `@field_serializer("created_at", "updated_at")` to format datetimes with `strftime("%Y-%m-%dT%H:%M:%SZ")`.

## Agreements

1. **JWT fallback behavior**: User rejected a dev fallback; app must crash on startup without `JWT_SECRET`.
2. **Filtering operators**: User delegated to me; exact match chosen.
3. **Migrations**: User confirmed skipping Alembic is acceptable.
4. **Task fields mandatory on create**: User confirmed `title`, `description`, `status`, and `due_date` are all mandatory on `POST /tasks`.

## Result of the Plan

The following checklist reflects the completion status of the approved plan and the acceptance criteria defined in the specification.

| Criterion | Status |
|-----------|--------|
| `uv run` starts without errors | ✅ |
| Seed creates Alice & Bob idempotently | ✅ |
| `POST /sessions` returns valid JWT | ✅ |
| Protected endpoints return 401 without token | ✅ |
| Authenticated CRUD on own tasks | ✅ |
| Cross-user access returns 404 | ✅ |
| `pytest` green (23/23) | ✅ |
| External `curl` commands in repo | ✅ |
| `black` & `flake8` clean | ✅ |
| OpenAPI docs at `/docs` | ✅ |
