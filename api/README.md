# Library Management API

Rails 8 API backend. Serves JSON over a versioned REST interface (`/api/v1`) to the React frontend under `web/`.

## Stack

- Ruby 3.4.5
- Rails 8.1 in API-only mode
- PostgreSQL
- RSpec + FactoryBot + Shoulda Matchers + SimpleCov
- Pundit for authorization
- `rswag` for OpenAPI generation
- RuboCop (`rubocop-rails-omakase`), Brakeman, `bundler-audit` as quality gates

## Prerequisites

- Ruby 3.4.5 (a `.ruby-version` file pins it for `rbenv`, `asdf`, `mise`, `chruby`, etc.).
- PostgreSQL running locally (or reachable via `DB_HOST`).
- Bundler (`gem install bundler` if missing).

Optional but recommended: `lefthook` runs automatically through `bundle install` for pre-commit hooks.

## Setup

From the `api/` directory:

```bash
bin/setup
```

`bin/setup` installs gems, prepares the database, and leaves the app ready to boot. It is safe to run multiple times.

Under the hood it runs:

```bash
bundle install
bin/rails db:prepare     # creates, migrates, and seeds the database
```

### Environment variables

Copy any `.env.example` entries you need into your shell or a local `.env` (the repo does not ship `.env` files). Common knobs:

| Variable                | Default                         | Purpose                                         |
|-------------------------|---------------------------------|-------------------------------------------------|
| `DB_HOST`               | `localhost`                     | PostgreSQL host.                                |
| `RAILS_MAX_THREADS`     | `5`                             | PG connection pool size.                        |
| `CORS_ALLOWED_ORIGINS`  | `http://localhost:5173`         | Comma-separated origins allowed by CORS.        |

## Running the server

```bash
bin/dev
```

Starts Puma on `http://localhost:3000`. The API base is `http://localhost:3000/api/v1`. API docs (Swagger UI) live at `http://localhost:3000/api-docs`.

For an interactive session:

```bash
bin/rails console
```

## Database and seeds

### Fresh database

```bash
bin/rails db:prepare   # creates + migrates + seeds
```

### Reseeding an existing database

```bash
bin/rails db:seed
```

All three seed files (`db/seeds/users.rb`, `books.rb`, `borrowings.rb`) are authoritative: they upsert their declared rows and remove anything not declared. Rerunning the seed on any day reproduces identical demo scenarios, since every date is relative to `Time.current`.

### What the seed produces

After `db:seed` the database holds:

- 2 librarians + 12 members (all with password `password123`).
- 30 books across 6 genres, including 1 soft-deleted title with history.
- 29 borrowings (18 active, 11 returned) spread across every member, with explicit coverage of every dashboard state: canonical 5-day and 15-day overdues, a severe 30-day outlier, due-today rows, a re-borrow on the same title, a popular-title circulation trail, and 1 book fully booked out (`available_copies = 0`).

The full per-row catalog lives in `docs/seed_scenarios.md`. That file is the contract the demo relies on; treat it as authoritative for intent and the seed files as authoritative for the data.

### Fully resetting the demo database

```bash
bin/rails db:reset     # drops, recreates, migrates, reseeds
```

### Demo credentials

| Role      | Email                    | Password      |
|-----------|--------------------------|---------------|
| Librarian | `librarian1@demo.com`    | `password123` |
| Librarian | `librarian2@demo.com`    | `password123` |
| Member    | `member01@demo.com` … `member12@demo.com` | `password123` |

## Testing

```bash
bundle exec rspec
```

The suite covers models, policies, services, and rswag request specs. Coverage is reported by SimpleCov to `coverage/index.html`; the target is ≥ 85% on business logic (current suite sits above 99%).

Run a single file or example:

```bash
bundle exec rspec spec/requests/api/v1/borrowings_spec.rb
bundle exec rspec spec/models/borrowing_spec.rb:42
```

Request specs use the `rswag-specs` DSL. They are the contract that drives `swagger/v1/swagger.yaml`. When a request spec changes, regenerate the OpenAPI artifact:

```bash
bundle exec rake rswag:specs:swaggerize
```

Commit `swagger/v1/swagger.yaml` alongside the spec change.

## Code quality and security

Run all four locally before committing (they also run in CI):

```bash
bundle exec rspec
bundle exec rubocop
bin/brakeman --no-pager
bin/bundler-audit
```

`lefthook` wires `rubocop` and `rspec` into pre-commit for the API repo. Do not bypass with `--no-verify`; fix the underlying issue.

## API documentation

- Swagger UI: `http://localhost:3000/api-docs` (live server required).
- Raw OpenAPI: `swagger/v1/swagger.yaml`. Generated from request specs; do not hand-edit.

## Project layout

```
api/
├── app/
│   ├── controllers/api/v1/    REST endpoints, one per resource
│   ├── models/                AR models + concerns/queries/
│   ├── policies/              Pundit policies
│   ├── serializers/           POROs that shape JSON
│   └── services/borrowings/   Cross-aggregate workflows (create, return)
├── config/
│   ├── routes.rb              Versioned under /api/v1
│   └── initializers/          CORS, rswag, log filters
├── db/
│   ├── migrate/               One migration per change
│   └── seeds/                 Per-resource idempotent seed files
├── docs/
│   └── seed_scenarios.md      Demo data catalog
├── spec/
│   ├── models/ policies/ services/
│   └── requests/api/v1/       rswag DSL
└── swagger/v1/swagger.yaml    Generated contract
```

## Deployment

Kamal config lives under `.kamal/` and `config/deploy.yml`. Deployment is out of scope for local development.
