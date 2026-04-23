# Generative AI Tools: From Prompt Design to Production Code

**Exercise:** Task Management System REST API

---

## Approach

The original exercise asked to write a prompt, show the generated output, and describe how it was validated and improved. Rather than responding reactively to a single tool, I chose to demonstrate something closer to how I work with AI agents in a real engineering context: by building a complete, well-specified context package before any agent touched a line of code. The same package was then handed to three agents independently, turning a single-tool exercise into a comparative evaluation of how they perform on identical inputs.

These unspecified areas are documented in the prompt and context evaluation section of this document.

### Context documents

**`requirements.md`** captures the original task description verbatim. It serves as the ground truth on scope and ensures no agent can claim ambiguity about what was asked.

**`spec.md`** defines the full API contract: endpoints, request and response shapes, HTTP status codes, authentication scheme, timestamp format, and delivery expectations. This is the primary technical reference agents were expected to implement against.

**`stack.md`** lists the mandatory technology choices with no room for interpretation: Python 3.12+, FastAPI, uv, SQLite, JWT HS256, Black, Flake8, and pytest. Stack decisions were removed from the agent's scope entirely.

**`restrictions.md`** defines hard limits on security and operational scope. It covers what the API must never do: no credentials in code, no external services, no background jobs, bcrypt for password hashing, JWT secret from environment variables only.

**`acceptance_criteria.md`** is the definition of done. An agent may not report the task complete until every item on the list holds. It covers startup behavior, seeding, authentication, CRUD correctness, cross-user isolation, test results, code quality, and documentation.

**`context.md`** provides the seed data: two demo users (Alice and Bob) with fixed credentials, used to exercise cross-user isolation during testing.

**`prompt.md`** is the single instruction given to each agent. It tells the agent to treat the docs directory as the complete specification, generate a production-quality implementation with tests, and maintain a `BITACORA.md` live decision log throughout the session as a record of choices made, corrections applied, and agreements reached.

---

## Methodology

Each agent received the same context package, unmodified. All three tools support a planning phase before execution, which allows each agent to design its implementation approach before writing any code. Once the plan was approved, agents ran to completion without further intervention. Results were then evaluated independently against the same criteria.

### Preconditions

| Tool | Model | Plan mode |
|------|-------|:---------:|
| Claude Code | Claude Sonnet 4.6 | ✅ |
| Gemini | gemini-3-flash-preview | ✅ |
| OpenCode | Kimi K2.6 | ✅ |

---

## 1. Summary Scorecard

| Criterion | Claude | Gemini | Kimi |
|-----------|:------:|:------:|:----:|
| **Acceptance criteria** | 11/11 | 11/11 | 11/11 |
| **Security pitfalls** | 5/5 | 3/5 | 4/5 |
| **Test count** | 32 | 11 | 23 |
| **BITACORA depth** | High | Low | High |
| **OpenAPI completeness** | ✅ | ⚠️ | ✅ |
| **OpenAPI auth UX** | HTTPBearer | OAuth2 ✅ | HTTPBearer |
| **Pre-made tests** | 8/8 ✅ | 3/8 ❌ | 8/8 ✅ |
|

**Acceptance criteria (11):** app starts with `uv run`, seeding is idempotent, `POST /sessions` returns a valid JWT, protected endpoints return 401 without a token, full CRUD on own tasks works end to end, cross-user access returns 404, pytest suite passes, HTTP commands are committed and replayable, Black passes, Flake8 passes, OpenAPI docs load at `/docs`.

**Security pitfalls (5):** JWT `algorithms=["HS256"]` declared explicitly (guards against alg:none bypass), SQLite `PRAGMA foreign_keys=ON` set on every connection, PATCH uses `model_dump(exclude_unset=True)` for partial updates, no `.env` file committed to the repository, `response_model` declared on every route for complete OpenAPI output.

**Test count:** number of passing tests in each agent's own pytest suite, covering auth, CRUD, cross-user isolation, and security boundaries.

**Pre-made tests (8 checks):** valid login, bad credentials return 401, no token returns 401, create task returns 201, list tasks, get task by id, update task, delete task returns 204.

---

## 2. Stack & Dependencies

All three agents followed the mandatory stack (Python 3.12+, FastAPI, uv, SQLite, JWT HS256, Black, Flake8, pytest). Differences are in library choices within that stack.

| Component | Claude | Gemini | Kimi |
|-----------|--------|--------|------|
| **ORM** | SQLAlchemy 2.x + Pydantic separate | SQLModel (SA + Pydantic merged) | SQLAlchemy 2.x + Pydantic separate |
| **JWT library** | PyJWT | python-jose | PyJWT |
| **Password** | bcrypt (direct) | bcrypt (direct) | bcrypt (direct) |
| **Extra deps** | pydantic-settings | pydantic-settings, pydantic[email], python-multipart | pydantic-settings, python-multipart, pytest-asyncio |
| **Token field** | `token` (spec literal) | `access_token` (OAuth2 convention) | `access_token` (OAuth2 convention) |

**Notes:**
- All three started with `passlib[bcrypt]` and corrected to direct `bcrypt` after hitting the Python 3.12 / bcrypt 5.0 incompatibility. This was an independently discovered and fixed bug.
- SQLModel is a deliberate design choice by Gemini. It reduces boilerplate by merging ORM and Pydantic models but creates tighter coupling between schema and persistence, which limits clean separation of concerns.

---

## 3. Architecture & Code Structure

### Claude
```
app/
  config.py       # pydantic-settings, fail-fast if JWT_SECRET missing
  database.py     # SA engine + FK PRAGMA event hook
  models.py       # SA 2.x Mapped[] style
  schemas.py      # standalone Pydantic schemas
  security.py     # bcrypt + JWT isolated module
  seed.py         # idempotent seeding
  routers/
    sessions.py
    tasks.py
tests/
  conftest.py     # StaticPool in-memory engine
  test_config.py
  test_security.py
  test_sessions.py
  test_tasks.py
http/requests.sh
```
Flat, layered by concern. Routers thin; logic in security/models. Clear separation of ORM and API schemas.

### Gemini
```
app/
  core/
    config.py
    db.py         # SQLModel engine (no FK PRAGMA)
    security.py
    time.py       # Bogotá tz helper
  models/
    models.py     # SQLModel — same class is ORM + schema
  schemas/
    user.py / task.py / token.py
  api/
    auth.py / tasks.py / deps.py
tests/
  conftest.py
  test_auth.py
  test_tasks.py
scripts/test_api.sh
```
Most formally layered (core/models/schemas/api). SQLModel collapses the models-schemas distinction, which partially defeats the layering intent.

### Kimi
```
app/
  auth.py         # JWT + bcrypt + get_current_user dependency
  crud.py         # DB operations isolated from routes
  database.py     # SA engine (no FK PRAGMA)
  models.py       # SA 2.x style
  schemas.py      # Pydantic
  main.py         # all routes
tests/
  conftest.py     # StaticPool in-memory engine
  test_auth.py
  test_tasks.py
scripts/curl_commands.sh
```
Clean separation of routes from persistence via `crud.py`. `main.py` as monolithic route file is a trade-off (simpler for small API, harder to scale). Accepted feature: task filtering by `status` and `due_date` query params.

---

## 4. Test Coverage

| Metric | Claude | Gemini | Kimi |
|--------|--------|--------|------|
| **Total tests** | 32 | 11 | 23 |
| **Modules** | 4 | 2 | 2 |
| **JWT attack tests** | ✅ alg:none + tamper | ❌ | ❌ |
| **Config validation** | ✅ (test_config.py) | ❌ | ❌ |
| **Cross-user isolation** | ✅ GET/PATCH/DELETE | ✅ GET | ✅ GET/PATCH/DELETE |
| **PATCH partial update** | ✅ | ✅ | ✅ |
| **Timestamp format (UTC Z)** | ✅ | ✅ | ✅ |
| **Test DB isolation** | StaticPool | in-memory | StaticPool |
| **Test structure** | Functions + helpers | Functions | Test classes |

**Claude** is the only agent that tests security boundaries at the library level, verifying that `alg:none` forged tokens and tampered tokens are rejected. It also tests that `JWT_SECRET` absence causes startup failure.

**Kimi** uses test classes (`TestSessions`, `TestTaskCRUD`, `TestCrossUserAccess`), improving readability for reviewers. Tests the full cross-user isolation surface (GET, PATCH, DELETE).

**Gemini** covers the required functional surface but has minimal coverage of security edge cases and no config or JWT attack tests.

---

## 5. Security and Correctness Gaps

| Pitfall | Claude | Gemini | Kimi |
|---------|:------:|:------:|:----:|
| JWT `algorithms=["HS256"]` (alg:none guard) | ✅ | ✅ | ✅ |
| SQLite `PRAGMA foreign_keys=ON` | ✅ | ❌ | ❌ |
| PATCH `exclude_unset=True` | ✅ | ✅ | ✅ |
| No `.env` committed to repo | ✅ | ❌ | ✅ |
| `response_model` on every endpoint (OpenAPI coverage) | ✅ | ✅ | ✅ |
| **Score** | **5/5** | **3/5** | **4/5** |

**SQLite FK enforcement:** Only Claude adds `@event.listens_for(Engine, "connect")` to run `PRAGMA foreign_keys=ON`. Without this, foreign key constraints declared in the schema are silently ignored at runtime. Deleting a user would leave orphaned tasks with no error raised.
Evidence: `app/database.py:13-16` (Claude) vs absent in Gemini `app/core/db.py` and Kimi `app/database.py`.

**`.env` committed (Gemini):** Gemini has a `.env` file with `JWT_SECRET=super-secret-key-for-local-dev-only` committed to the repository. The other two commit only `.env.example`.

---

## 6. Acceptance Criteria

Based on static analysis. Runtime results require running `validate.sh` (see section 9).

| Criterion | Claude | Gemini | Kimi |
|-----------|:------:|:------:|:----:|
| App starts with `uv run` | ✅ | ✅ | ✅ |
| Seed idempotent (Alice + Bob) | ✅ | ✅ | ✅ |
| `POST /sessions` → JWT | ✅ | ✅ | ✅ |
| Protected endpoints → 401 without token | ✅ | ✅ | ✅ |
| Full CRUD on own tasks | ✅ | ✅ | ✅ |
| Cross-user → 404 (no existence leak) | ✅ | ✅ | ✅ |
| `pytest` green | ✅ 32 tests | ✅ 11 tests | ✅ 23 tests |
| HTTP commands committed + replayable | ✅ | ✅ | ✅ |
| `black` clean | ✅ | ✅ | ✅ |
| `flake8` clean | ✅ | ✅ | ✅ |
| OpenAPI docs at `/docs` | ✅ | ✅ | ✅ |
| **Score** | **11/11** | **11/11** | **11/11** |

**One hidden failure in Gemini:** `POST /tasks` returns HTTP 200 (FastAPI default) instead of 201. The `validate.sh` checks for 201 explicitly. This passes in their own pytest suite (their tests do not assert the status code) but would fail in the external validator.  
Evidence: `app/api/tasks.py:12`, no `status_code=201` on `@router.post("/")`.

---

## 7. README Quality

| Aspect | Claude | Gemini | Kimi |
|--------|--------|--------|------|
| Install + run instructions | ✅ clear | ✅ clear | ✅ clear |
| Inline curl examples | ✅ full (all endpoints) | ❌ references script only | ⚠️ endpoint table only |
| Demo credentials | ✅ table | ✅ table | ✅ table |
| `.env` setup step | ✅ explicit | ✅ generates with openssl | ✅ manual set |
| OpenAPI docs location | ✅ | ✅ + ReDoc | ✅ + ReDoc |
| Cross-user isolation demo | ✅ (in script) | ❌ | ❌ |

Claude's README contains complete standalone curl examples for every operation including edge cases (401 without token, PATCH partial update). A reviewer can understand the full API contract from the README alone without running the server.

---

## 8. HTTP Testing Scripts

| Aspect | Claude (`http/requests.sh`) | Gemini (`scripts/test_api.sh`) | Kimi (`scripts/curl_commands.sh`) |
|--------|----------------------------|-------------------------------|----------------------------------|
| Works against its own server | ✅ | ❌ trailing slash mismatch | ✅ |
| Token extraction | `jq -r '.token'` | `grep/cut` (fragile) | `jq -r '.access_token'` |
| Task ID extraction | ✅ dynamic (`jq -r '.id'`) | ✅ dynamic (`grep/cut`) | ❌ hardcoded as `1` |
| Both users tested | ✅ | ✅ | ✅ |
| Cross-user isolation covered | ✅ GET + PATCH by Bob | ✅ GET only | ✅ GET only |
| Unauth (no token) test | ✅ | ❌ absent | ✅ (step 10, after delete) |
| Filter by status / due_date | N/A | N/A | ✅ (accepted feature) |
| Shell error handling | `set -euo pipefail` | none | `set -e` |
| JSON formatting tool | `jq` | `python3 -m json.tool` | `jq` |
| Base URL configurable | ✅ arg or default | ❌ hardcoded | ❌ hardcoded |
| Output style | Narrative (shows all bodies) | Sequential steps | Labeled sections |

---

## 9. BITACORA Quality

| Dimension | Claude | Gemini | Kimi |
|-----------|--------|--------|------|
| Decisions documented | 7 (with rationale + rejections) | 8 (bullet list, no rejections) | 11 (with explicit rejections) |
| Corrections with root cause | 2 (detailed) | 4 (brief) | 3 (with root cause + fix) |
| Agreements documented | 1 | 3 | 4 |
| Architecture reasoning | ✅ deep | ⚠️ surface | ✅ deep |
| Security decisions explicit | ✅ (FK pragma, alg:none) | ❌ | ✅ (fail-hard JWT) |
| Implementation result table | ✅ 16-row table | ✅ checklist | ✅ checklist |

Claude and Kimi produced BITACORAs that explain not just what was decided but why, including what was rejected and the tradeoffs weighed. Gemini's BITACORA records decisions as a bullet list without the reasoning depth expected from the template.

One notable difference: Claude's BITACORA documents the StaticPool fix, alg:none bypass defense, FK enforcement, and PATCH semantics with explicit rationale for each. This indicates the agent identified and reasoned through the less obvious implementation decisions proactively.

---

## 10. OpenAPI Documentation Quality

The acceptance criterion requires that OpenAPI docs load at the documented path and cover every endpoint. All three satisfy the baseline: FastAPI auto-generates the schema from route decorators and Pydantic models. Quality differences are in correctness, completeness, and usability of those generated docs.

### App-level metadata

| Field | Claude | Gemini | Kimi |
|-------|--------|--------|------|
| `title` | "Task Management API" | "Task Management API" | "Task Management API" |
| `description` | ❌ absent | ❌ absent | ❌ absent |
| `version` | ❌ absent | ❌ absent | ❌ absent |
| `docs_url` | `/docs` (default) | `/docs` (explicit) | `/docs` (default) |
| `redoc_url` | `/redoc` (default) | not set | `/redoc` (default) |

All three produce a working Swagger UI at `/docs`. The top of the page shows only a title, with no description of what the API does, what authentication it requires, or what demo credentials to use.

---

### Endpoint contracts in the schema

#### `POST /sessions`

| Aspect | Claude | Gemini | Kimi |
|--------|--------|--------|------|
| `response_model` | `Token` ✅ | `Token` ✅ | `Token` ✅ |
| `tags` | ❌ none | ❌ none | ❌ none |
| `summary` / `description` | ❌ | ❌ | ❌ |
| Request `email` field type | `str` | `EmailStr` ✅ | `str` |
| Response shape | `{"token": str}` | `{"access_token": str, "token_type": str}` | `{"access_token": str, "token_type": str}` |

Gemini is the only one using `EmailStr`. The OpenAPI schema marks the `email` field with `format: email`, giving callers an explicit validation hint in the docs.

---

#### `GET /tasks`

| Aspect | Claude | Gemini | Kimi |
|--------|--------|--------|------|
| `response_model` | `list[TaskOut]` ✅ | `List[TaskPublic]` ✅ | `list[TaskResponse]` ✅ |
| `tags` | "tasks" ✅ | "tasks" ✅ | ❌ none |
| Query params in schema | ❌ none | ❌ none | ✅ `status`, `due_date` |

Kimi's accepted filtering feature is fully reflected in the OpenAPI schema. The docs show `status` and `due_date` as typed, optional query parameters with the `TaskStatus` enum values visible.

---

#### `POST /tasks`

| Aspect | Claude | Gemini | Kimi |
|--------|--------|--------|------|
| `response_model` | `TaskOut` ✅ | `TaskPublic` ✅ | `TaskResponse` ✅ |
| `status_code` in schema | **201** ✅ | ❌ **200** (default) | **201** ✅ |
| `due_date` in schema | optional | required | required |
| `description` in schema | optional | optional | required |

Gemini's `POST /tasks` shows `200 OK` as the success response in the docs. This is incorrect REST semantics and will mislead any client generating code from the OpenAPI spec.

---

#### `DELETE /tasks/{id}`

| Aspect | Claude | Gemini | Kimi |
|--------|--------|--------|------|
| `status_code` | 204 ✅ | 200 (default) | 204 ✅ |
| `response_model` | none — correct for 204 ✅ | none, but returns `{"status": "ok"}` at runtime ❌ | none — correct for 204 ✅ |
| Contract in docs | "No Content" ✅ | empty schema — misleading ❌ | "No Content" ✅ |

Gemini's delete endpoint returns `{"status": "ok"}` at runtime but the OpenAPI schema shows no response body. The docs, the code, and the runtime behavior are three different things.

---

### Security scheme

| Aspect | Claude | Gemini | Kimi |
|--------|--------|--------|------|
| Scheme | `HTTPBearer` | `OAuth2PasswordBearer` | `HTTPBearer` |
| Swagger UI "Authorize" | Bearer token input field | OAuth2 credentials form | Bearer token input field |
| Interactive login from docs | ❌ manual token paste | ❌ broken (see below) | ❌ manual token paste |
| Padlock icons on protected routes | ✅ | ✅ | ✅ |

**Gemini: OAuth2 mismatch.** `OAuth2PasswordBearer(tokenUrl="/sessions")` registers an OAuth2 Password flow in the OpenAPI spec. When a reviewer clicks "Authorize", Swagger UI presents `username` and `password` fields and POSTs them as `application/x-www-form-urlencoded` to `/sessions`. The endpoint expects `Content-Type: application/json` with an `email` field: two mismatches (field name and content type). The interactive login from the docs page returns 422 and does not work.

**Claude / Kimi: HTTPBearer.** The Authorize dialog shows a single token input. Reviewers obtain a token externally (curl, the committed scripts) and paste it. This is a worse out-of-box experience than a working OAuth2 flow would be, but it does not suggest a workflow that fails.

---

### Field-level schema documentation

None of the three adds `Field(description=..., example=...)` to any schema field. Reviewers see field names, types, and constraints only, with no human-readable explanations or sample values.

| What's visible in the docs | Claude | Gemini | Kimi |
|---------------------------|:------:|:------:|:----:|
| Field types | ✅ | ✅ | ✅ |
| Required / optional distinction | ✅ | ✅ | ✅ |
| `TaskStatus` enum values | ✅ | ✅ | ✅ |
| `maxLength` on `title` | ✅ | ❌ | ❌ |
| `email` format hint on login | ❌ | ✅ | ❌ |
| Field descriptions | ❌ | ❌ | ❌ |
| Example values | ❌ | ❌ | ❌ |
| Endpoint summaries / descriptions | ❌ | ❌ | ❌ |
| 401 / 404 error response schemas | ❌ | ❌ | ❌ |

Claude declares `max_length=255` on `TaskCreate.title`, which renders as a `maxLength` constraint in the schema. It is the only field-level validation hint visible across the three.

---

### Tag grouping

| | Claude | Gemini | Kimi |
|-|--------|--------|------|
| Sessions grouped | ❌ under "default" | ❌ under "default" | ❌ under "default" |
| Tasks grouped | ✅ under "tasks" | ✅ under "tasks" | ❌ under "default" |

Kimi has no tags. All six endpoints appear in a flat list. Claude and Gemini tag the task routes, giving reviewers one logical group in the sidebar.

---

### Completeness scorecard

| Dimension | Claude | Gemini | Kimi |
|-----------|:------:|:------:|:----:|
| All endpoints present | ✅ | ✅ | ✅ |
| All response schemas declared | ✅ | ⚠️ DELETE missing | ✅ |
| Status codes match implementation | ✅ | ❌ POST /tasks: 200 | ✅ |
| Auth scheme functional in UI | ⚠️ manual paste | ❌ OAuth2 flow broken | ⚠️ manual paste |
| Tags / grouping | ⚠️ partial | ⚠️ partial | ❌ none |
| Field constraints visible | ⚠️ title only | ⚠️ email format only | ❌ |
| Field descriptions | ❌ | ❌ | ❌ |
| Error responses documented | ❌ | ❌ | ❌ |
| App description | ❌ | ❌ | ❌ |

**Summary:** Claude has the most accurate OpenAPI output; every contract in the schema matches the runtime behavior. Gemini has the most formal-looking setup (explicit URLs, OAuth2 scheme, `EmailStr`) but two correctness errors: wrong success code on `POST /tasks` and a broken interactive auth flow. Kimi is correct and complete but the flattest, with no grouping, no constraints, and no summaries.

---

## 11. Runtime Verification: Pre-made Tests

| Check | Claude | Gemini | Kimi |
|-------|:------:|:------:|:----:|
| Login valid credentials | ✅ 200 | ✅ 200 | ✅ 200 |
| Login rejects bad credentials → 401 | ✅ 401 | ✅ 401 | ✅ 401 |
| Protected endpoint without token → 401 | ✅ 401 | ❌ 307 | ✅ 401 |
| Create task → 201 | ✅ 201 | ❌ 307 | ✅ 201 |
| List tasks → 200 | ✅ 200 | ❌ 307 | ✅ 200 |
| Get task by id → 200 | ✅ 200 | ⚠️ 200 (accidental) | ✅ 200 |
| Update task → 200 | ✅ 200 | ❌ 405 | ✅ 200 |
| Delete task → 204 or 200 | ✅ 204 | ❌ 405 | ✅ 204 |
| **Total** | **8/8** | **3/8** | **8/8** |

**Gemini root cause: trailing slash routing.** Task routes are defined as `"/"` and `"/{id}"` inside a router with `prefix="/tasks"`, producing `/tasks/` and `/tasks/{id}`.

---

## 12. Dimension Summary

| Dimension | Strongest result | Gap |
|-----------|-----------------|-----|
| Test coverage | 32 tests (JWT attack tests, config validation) | 11 tests minimum; no agent documents error response shapes |
| Security pitfalls | JWT alg:none guard correct in all three | SQLite FK enforcement missed by two of three |
| Architecture clarity | Formally layered (core/models/schemas/api) | SQLModel collapses model/schema separation in the most layered codebase |
| OpenAPI usability | OAuth2 security scheme (interactive auth UI) | Flow broken: OAuth2 form POST does not match JSON endpoint |
| OpenAPI completeness | response_model on all routes, correct status codes | No agent adds field descriptions, examples, or error response schemas |
| README usability | Complete inline curl examples for all operations | None cover the OpenAPI auth flow or explain the token format |
| Acceptance criteria (static) | All 11 criteria met across all three | |
| Pre-made tests | 8/8, all checks pass | 3/8, single trailing slash bug cascades into 5 failures |
| HTTP testing script | Dynamic, narrative, cross-user isolation verified | Hardcoded task ID; script fails against its own server |

---

## 13. Prompt and Context Evaluation

**What landed well:**
Security requirements in `restrictions.md` were precise and universally followed: JWT HS256, bcrypt, stateless auth, no credentials in code, and 404 on cross-user access produced consistent results across all three. The acceptance criteria drove the right structural decisions: idempotent seeding, `uv run` as the start command, and committed replayable HTTP scripts.

**Where the provided docs left room for divergence:**
- `due_date` optionality was not stated in `spec.md`. Two agents made it required on create, one made it optional. The pre-made tests exposed this directly and had to be updated before the create check could pass on all three. One explicit line in `spec.md` closes this.
- HTTP status codes per operation were not listed. `spec.md` states "strictly RESTful" without specifying codes per verb. One agent defaulted `POST /tasks` to 200. Listing expected codes (`201 Created`, `204 No Content`) explicitly removes the ambiguity.
- OpenAPI quality criteria was too coarse. The acceptance criterion says "OpenAPI docs cover every endpoint." All three interpreted this as route presence. No agent added field descriptions, examples, or error response schemas. A more specific criterion would drive deeper output.
- The `.env.example` convention was not named. `restrictions.md` prohibits credentials in the repository but does not specify the expected pattern. One agent committed `.env` directly without technically violating the stated restriction. Naming `.env.example` as the required artifact closes this.

**What agents resolved outside the specs:**
The `passlib` / `bcrypt 5.0` incompatibility on Python 3.12 is a real-world dependency conflict not covered anywhere in the provided documents. All three agents hit it and corrected it independently during implementation.

---

## 14. Immediate Next Steps: Questions for Each Agent

Three questions per agent, ordered by severity.

---

### Claude

**1. Medium: OpenAPI has no field descriptions or examples**
Every schema field is typed but undocumented. A client generating an SDK from `/openapi.json` gets only names and types, with no explanations or sample values.
> *"None of your Pydantic fields have `Field(description=..., example=...)`. A reviewer reading `/docs` cannot tell what format `due_date` expects, what values `status` accepts on creation, or what a typical response body looks like. Why weren't descriptions or example values added to the key fields?"*

**2. Low: `POST /sessions` has no tag**
All task routes are grouped under "tasks" in Swagger UI. The sessions route appears under "default", a separate unnamed group.
> *"Your tasks router declares `tags=['tasks']` but the sessions router has no tag. In Swagger UI this creates an unnamed group for the auth endpoint. Why wasn't a tag like 'auth' added to `POST /sessions`?"*

**3. Low: 401 and 404 error responses are not declared**
Protected endpoints raise `HTTPException(401)` and `HTTPException(404)` at runtime but neither is declared in the route decorator's `responses={}`. Callers reading `/docs` cannot know what the error body looks like or when each code is returned.
> *"Your routes raise 401 and 404 but those responses don't appear in the OpenAPI schema. A caller reading the docs cannot tell what error shape to expect or when each code fires. Why weren't these declared with `responses={401: ..., 404: ...}` on the relevant routes?"*

---

### Gemini

**1. High: Trailing slash routing breaks the entire CRUD surface**
All task routes are defined as `"/"` and `"/{id}"` inside a router with `prefix="/tasks"`, producing `/tasks/` instead of `/tasks`. FastAPI 307-redirects requests to the non-slash paths. The pre-made tests score 3/8, and the committed `test_api.sh` has the same mismatch and also fails against the server.
> *"Every task route has a trailing slash (`POST "/"`, `GET "/"`, etc.) but clients call `/tasks` without one, getting 307 redirects instead of responses. The pre-made tests fail 5 checks because of this"*

**2. High: `.env` committed instead of `.env.example`**
The repository contains a committed `.env` file. A reviewer cloning the repo gets a false impression that no configuration is needed, and the restrictions document explicitly states credentials must not appear in the repository.
> *"You committed `.env` with a local dev secret rather than a template. The restrictions doc prohibits credentials in the repository, and a reviewer cloning the project should be required to supply their own `JWT_SECRET`. Why did you commit the actual `.env` file rather than creating `.env.example`, or at minimum documenting `export JWT_SECRET=<value>` as a required step in the README before running the server?"*

**3. Medium: SQLite foreign key enforcement is off**
`db.py` creates the SQLAlchemy engine without setting `PRAGMA foreign_keys=ON`. SQLite disables FK enforcement by default per connection. The `FOREIGN KEY` constraint on `task.user_id` exists in the schema DDL but is never checked at runtime. A deleted user leaves orphaned tasks silently.
> *"SQLite does not enforce foreign key constraints unless `PRAGMA foreign_keys=ON` is executed on every connection. Your `db.py` does not set this pragma. The `Task` model declares a foreign key to `User`, but deleting a user would leave orphaned tasks with no error raised. Why wasn't this addressed?"*

---

### Kimi

**1. Medium: Committed script hardcodes task ID `1`**
`scripts/curl_commands.sh` captures the create response but never extracts the task ID from it. Lines 37, 43, 48, and 55 reference `/tasks/1` literally. The script passes on a fresh database but silently operates on the wrong task on any subsequent run or against a server with existing state.
> *"Your script extracts tokens dynamically with `jq -r '.access_token'` but then hardcodes `/tasks/1` for every get, update, and delete call. If the server already has tasks from a previous run, the script operates on the wrong ID. Why wasn't the task ID captured from the create response the same way the token was?"*

**2. Medium: SQLite foreign key enforcement is off**
`database.py` sets up the engine without `PRAGMA foreign_keys=ON`. The `FOREIGN KEY` constraint on `task.user_id` is declared in the schema but never enforced at runtime.
> *"SQLite requires `PRAGMA foreign_keys=ON` per connection to enforce foreign key constraints. Your `database.py` does not set this. Deleting a user leaves orphaned tasks with no error raised, even though the schema declares the foreign key. Why wasn't this addressed in the database setup?"*

**3. Low: No tags on any route**
All six endpoints appear in a flat list under "default" in Swagger UI. The codebase cleanly separates auth (`auth.py`) from task logic (`crud.py`), but that separation is invisible in the docs.
> *"Your code separates authentication and task logic into distinct modules, but all routes share the same default tag in the OpenAPI docs. A reviewer opening `/docs` sees six endpoints in a flat ungrouped list. Why weren't tags added to surface the auth/task separation that already exists in the code?"*

---

## Plot Twist

After Claude finished, a detail surfaced in its BITACORA that the other two agents never had. In the Agreements section, Claude recorded the following question before writing its HTTP script:

> *"The acceptance criterion requires external HTTP commands committed to the repo. A `validate.sh` script already exists at `genai/validate.sh`. Should the deliverable reuse or adapt that file, or introduce a new one?"*

Claude had navigated outside its own project directory and found the pre-made test script sitting in the parent folder. It read it, reasoned about whether to reuse or replace it, and made an explicit architectural decision as a result. That decision is what produced `http/requests.sh`: a narrative replay built in the same curl-and-jq style as the pre-made script, but purpose-built as a reviewer walkthrough rather than a CI harness.

The parent folder held at least the pre-made test script and likely other context documents present at the time. Once Claude finished, those files were moved out before Gemini and Kimi were run, so neither agent had access to them.

Whether this additional context is what pushed Claude's score higher is impossible to say with certainty.

The takeaway is simple: agents do better work when they have more context. The context package was the same for all three. Claude found extra files on its own and used them. If providing a richer context package to an agent produces better output, the investment in writing clear, complete specifications is worth it.
