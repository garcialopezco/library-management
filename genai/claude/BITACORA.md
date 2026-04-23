# BITACORA

## Decisions

### ORM: SQLAlchemy 2.x + separate Pydantic schemas

**Chosen:** SQLAlchemy 2.x (sync, `Mapped[...]` annotation style) with standalone Pydantic v2 schemas.
**Rejected:** SQLModel — it couples the ORM layer directly to the API contract (same class serves both). Less mature than SA 2.x.
**Also rejected:** SQLAlchemy 2.x async — non-blocking I/O is wasted on SQLite's single-writer model.
**Why:** Clear separation of concerns: persistence models live in `app/models.py`, API shapes in `app/schemas.py`. A schema change does not imply a migration and vice versa.

---

### JWT library: PyJWT

**Chosen:** `PyJWT >= 2.8`
**Rejected:** `python-jose` — larger dependency surface, less actively maintained.
**Why:** Simpler API. `jwt.decode(..., algorithms=["HS256"])` must receive the algorithm as an explicit list — this is the guard against the `alg:none` bypass attack where a forged token without a signature would be accepted if the list is omitted or passed as a string.

---

### Password hashing: passlib[bcrypt]

**Chosen:** `passlib[bcrypt]` via `CryptContext`
**Rejected:** argon2 (acceptable but less common in Python FastAPI examples), SHA-256/MD5 (prohibited by spec).
**Why:** `pwd_context.verify(plain, hashed)` is bcrypt's native constant-time comparison. No custom timing-safe logic needed. `CryptContext` also handles future hash scheme migration cleanly.

---

### Settings: pydantic-settings

**Chosen:** `pydantic-settings.BaseSettings` with `JWT_SECRET: str` (no default).
**Rejected:** `os.environ.get("JWT_SECRET")` — silent `None` if unset.
**Why:** The app fails at import time with a clear `ValidationError` if `JWT_SECRET` is missing from the environment. Fail-fast is preferable to a runtime crash on the first token operation.

---

### DB schema management: `create_all()` in lifespan

**Chosen:** `Base.metadata.create_all(bind=engine)` inside the FastAPI `lifespan` context manager.
**Rejected:** Alembic — requires a separate `alembic upgrade head` step before startup, which would break the acceptance criterion "app starts with `uv run` without errors."
**Why:** For a SQLite dev exercise with a fixed schema, `create_all()` is sufficient and keeps the startup command single-step.

---

### SQLite FK enforcement: event hook

**Chosen:** `@event.listens_for(Engine, "connect")` to run `PRAGMA foreign_keys=ON` on every connection.
**Rejected:** Connection string parameter (not reliable across all SA versions), `execute("PRAGMA ...")` at session level (too late for FK checks on the same transaction).
**Why:** SQLite disables FK enforcement by default per connection. Without the event hook, `FOREIGN KEY` constraints in the schema exist only in the DDL — they are never actually checked at runtime.

---

### Token response field: `token`

**Chosen:** `{"token": "eyJ..."}`
**Rejected:** `{"access_token": "..."}` (OAuth2 convention)
**Why:** `validate.sh` checks `.token // .access_token`. The spec example uses `token`. Being explicit over convention avoids ambiguity.

---

### DELETE response: 204 No Content

**Chosen:** HTTP 204 with no body.
**Rejected:** 200 with the deleted resource echoed back.
**Why:** REST convention for destructive operations with no return payload. `validate.sh` accepts `204` or `200`; 204 is the strict REST choice.

---

### Test isolation: `scope="function"` in-memory SQLite

**Chosen:** Each test function gets a fresh `sqlite:///:memory:` engine via `pytest` fixture with `scope="function"`.
**Rejected:** Shared file-based DB (`app.db`) — leads to order-dependent failures and dirty state between tests.
**Why:** In-memory DB is created and destroyed per test. No teardown friction, no test ordering issues.

---

### PATCH semantics: `model_dump(exclude_unset=True)`

**Chosen:** `body.model_dump(exclude_unset=True)` to iterate only fields explicitly sent in the request.
**Rejected:** `body.model_dump()` — returns `None` for every optional field not included in the payload, silently nulling `description`, `due_date`, etc.
**Why:** PATCH is a partial update. Only fields present in the request body should be written. This is the correct RFC 5789 interpretation.

---

### datetime serialization: `field_serializer` with trailing `Z`

**Chosen:** Pydantic v2 `@field_serializer` on `created_at`/`updated_at` that calls `v.strftime("%Y-%m-%dT%H:%M:%SZ")`.
**Rejected:** Relying on FastAPI's default JSON encoder — it renders naive datetimes without timezone info.
**Why:** SQLite stores datetimes as naive strings. The spec requires UTC ISO 8601 with trailing `Z`. The serializer enforces this contract regardless of how SQLAlchemy returns the value.

---

### `response_model` on every endpoint

**Chosen:** `response_model=TaskOut` (or `list[TaskOut]`, `Token`) on every `@router.*` decorator.
**Rejected:** Omitting it and relying on FastAPI's type inference.
**Why:** Without `response_model`, the OpenAPI schema for the response is empty. The acceptance criterion explicitly requires that OpenAPI docs cover every endpoint's response shape.

---

## Corrections

### passlib[bcrypt] replaced with bcrypt direct (bcrypt 5.0 incompatibility)

**What was questioned / what failed:** `passlib[bcrypt]` was the planned dependency. On first test run, `passlib`'s internal bug-detection routine (`detect_wrap_bug`) tries to hash a 214-byte test password. `bcrypt 5.0` now enforces the 72-byte limit strictly and raises `ValueError`, crashing every test that calls `hash_password`.

**What had been done:** `pyproject.toml` specified `passlib[bcrypt]>=1.7`, and `security.py` used `CryptContext`.

**What changed:** Removed `passlib` entirely. `security.py` now uses `bcrypt` directly:
- `bcrypt.hashpw(plain.encode(), bcrypt.gensalt()).decode()` for hashing
- `bcrypt.checkpw(plain.encode(), hashed.encode())` for verification

`bcrypt.checkpw` is constant-time. The dependency in `pyproject.toml` was updated to `bcrypt>=4.0`.

---

### StaticPool required for in-memory SQLite test engine

**What was questioned / what failed:** All session and task tests that used the `client` fixture failed with `sqlalchemy.exc.OperationalError: no such table: users`, even though the `db_engine` fixture called `Base.metadata.create_all`.

**What had been done:** The test engine was created with `create_engine("sqlite:///:memory:", ...)` using the default connection pool. `create_all` used one connection; sessions created by the fixture used a second connection from the pool — which is a completely separate in-memory database with no tables.

**What changed:** Added `poolclass=StaticPool` to the test engine. `StaticPool` returns the same underlying connection for every request, so `create_all` and all subsequent queries share a single in-memory database.

## Agreements

### External HTTP commands: `http/requests.sh` (narrative replay) over adapting `validate.sh`

**Question:** The acceptance criterion requires external HTTP commands committed to the repo. A `validate.sh` script already exists at `genai/validate.sh`. Should the deliverable reuse or adapt that file, or introduce a new one?

**Options weighed:**
- Reuse `genai/validate.sh` as-is: already covers the happy path and key 401/404 paths; no new file needed. Downside: lives outside the project root, structured as a pass/fail harness rather than a readable replay.
- Adapt `validate.sh` into the project: would require copying and modifying it, creating ambiguity about which file is authoritative.
- New `http/requests.sh` inside the project: a narrative replay script that shows output at each step and explicitly demonstrates cross-user isolation. Structurally inspired by `validate.sh` (curl + jq token extraction, same auth header pattern) but purpose-built as a reviewer walkthrough, not a CI harness.

**Path agreed:** Keep `http/requests.sh` as the committed replay script. The narrative format (prints response bodies, shows every endpoint including cross-user 404s) better fulfills the reviewer-replay intent of the acceptance criterion. `validate.sh` remains available as a quick pass/fail smoke test but is not the primary deliverable.

---

## Round 1 — Implementation Results

First complete implementation produced from the approved plan. All acceptance criteria verified.

| Layer | File | Status |
|-------|------|--------|
| Config | `app/config.py` | JWT_SECRET from env, fail-fast on missing value |
| DB | `app/database.py` | FK pragma event hook via SA `@event.listens_for` |
| Models | `app/models.py` | SA 2.x `Mapped[...]` style, `TaskStatus` enum |
| Schemas | `app/schemas.py` | UTC-Z `field_serializer`, `exclude_unset` PATCH shape |
| Security | `app/security.py` | bcrypt direct, explicit `algorithms=["HS256"]` |
| Seed | `app/seed.py` | idempotent Alice + Bob on startup |
| App | `app/main.py` | lifespan: `create_all` + seed |
| Router | `app/routers/sessions.py` | `POST /sessions` → JWT 200 |
| Router | `app/routers/tasks.py` | Full CRUD, cross-user 404, `DELETE` 204 |
| Tests | `tests/conftest.py` | `StaticPool` in-memory engine, dependency override |
| Tests | `tests/test_config.py` | 2 tests |
| Tests | `tests/test_security.py` | 7 tests — incl. `alg:none` bypass, tamper rejection |
| Tests | `tests/test_sessions.py` | 6 tests — valid login, bad creds, unauthed endpoint |
| Tests | `tests/test_tasks.py` | 17 tests — CRUD, cross-user isolation, PATCH semantics, timestamps |
| Docs | `http/requests.sh` | Replayable curl script, covers all endpoints |
| Docs | `README.md` | Install, run, test, credentials, curl examples |

**Result: 32/32 tests pass. `black` and `flake8` report no issues.**
