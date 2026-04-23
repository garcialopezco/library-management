# Library Management

A small library management system split into three top-level folders.

## Running locally

The only requirement is [Docker](https://docs.docker.com/get-docker/).

```bash
# First run (builds images, installs deps, seeds the DB)
docker compose up --build

# Subsequent runs
docker compose up

or
docker compose up -d # to run in detached mode
```

Once up:

- **Web** → http://localhost:5173
- **API** → http://localhost:3000

Demo credentials (all share password `password123`):

| Email | Role |
|---|---|
| `librarian1@demo.com` | Librarian |
| `librarian2@demo.com` | Librarian |
| `member01@demo.com` | Member |
| `member02@demo.com` | Member |

Members `member01` through `member12` are available. See [api/docs/seed_scenarios.md](api/docs/seed_scenarios.md) for the full list and the borrowing scenarios seeded into the demo database. For ready-to-use book data when testing catalog creation, see [docs/data_for_books.md](docs/data_for_books.md).

To stop without losing data:

```bash
docker compose down
```

To reset everything (DB included):

```bash
docker compose down -v && docker compose up --build
```

## Structure

- **`docs/`** — Project documentation:
  - [User story](docs/library_management_user_story.md)
  - [Functional requirements](docs/FUNCTIONAL_REQUIREMENTS.md)
  - [Architecture Decision Records](docs/adr/) (ADRs)
  - [System tests](docs/system_tests/) — manual test scripts and latest test report
- **`api/`** — The backend, a Rails application that exposes the HTTP API.
- **`web/`** — The frontend, a React single-page application that consumes the backend.
- **`genai/`** - A folder containing a GenAI prompt engineering exercise
