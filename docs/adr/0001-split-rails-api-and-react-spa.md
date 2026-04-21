# ADR-001: Split Rails API and React SPA into separate applications

## Status
Accepted

## Date
2026-04-20

## Context

The exercise asks for a RESTful Rails backend tested with RSpec, and a frontend built with a framework of choice (React, Vue, etc.) that integrates with that backend. The rubric scores Clean Architecture, separation of concerns, and full-stack ability as distinct criteria.

Three realistic architectures exist in 2026:

1. Rails API-only plus a standalone React SPA that consumes it.
2. Rails monolith with Inertia.js bridging Rails controllers and React components.
3. Rails monolith with Hotwire (Turbo + Stimulus), no JS framework.

The test is a time-boxed exercise. Whatever I choose has to be buildable, testable, and presentable inside that budget, and it has to let the panel evaluate backend and frontend as independent artifacts.

## Decision

The system is split into two independent applications that communicate only over HTTP/JSON:

- `api`: Rails 8.1 in `--api` mode, PostgreSQL, RSpec. Exposes `/api/v1/*` endpoints.
- `web`: Vite + React 19 + TypeScript SPA, deployed as static assets, consumes the API via bearer tokens.

CORS is configured to allow the SPA origin. Authentication is token-based (no cookies, no CSRF concerns on the API side).

## Consequences

### Positivas
- Physical boundary between backend and frontend makes Clean Architecture scoring straightforward.
- RSpec request specs test a real JSON API, matching what the PDF demands literally.
- Panel can code-review each app in isolation, with its own README, test suite, and linter.
- Mirrors how most teams actually ship apps in 2026, so the result reads as production-shaped, not a toy.

### Negativas
- Double setup surface: two dependency trees, two linters, two test runners, CORS configuration.
- Needs explicit decisions on token storage in the browser and token lifetime.
- Local dev requires two processes running in parallel.

### Neutrales
- No SSR and no React Server Components. Acceptable for a CRUD dashboard with 100 users; would be revisited if SEO or first-paint mattered.

## Alternatives considered

### Inertia.js monolith
Single Rails app, React components rendered through Inertia's server-side routing. Ships faster and avoids CORS and token plumbing. Discarded because the PDF requires a RESTful API explicitly, and Inertia's payloads are not a REST surface that RSpec request specs can meaningfully exercise. Testing it as a REST API would be awkward and the panel could read it as skirting the requirement.

### Hotwire monolith (Turbo + Stimulus)
Rails-native, no JS framework, minimal JavaScript. Discarded because the PDF explicitly asks for a frontend framework ("React, Vue, etc.") and wants to see full-stack ability. Hotwire would fail the frontend rubric by construction.

### Rails monolith with React via jsbundling-rails
Rails serves ERB with React components mounted on specific pages. Discarded because it mixes boundaries (React inside ERB layouts) and gives the worst of both worlds: neither a clean API nor a clean SPA.

## References
- PDF del ejercicio: secciones "Backend", "Frontend", "Clean Architecture".
- `docs/library_management_user_story.md`.
