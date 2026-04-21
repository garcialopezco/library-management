# ADR-002: Monorepo layout for backend and frontend

## Status
Accepted

## Date
2026-04-20

## Context

ADR-001 split the system into two applications (Rails API and React SPA). That decision leaves open where the source code lives: one repository with both apps, two repositories one per app, or a parent repository using git submodules.

The Ballast Lane submission email asks for a single public GitHub link. The panel will clone the repository and expect a fast path to running both apps. The docs produced during preparation (user story, functional requirements, ADRs, slides outline) are shared between both apps and need a single home.

The exercise does not need independent deployment cycles, separate CI pipelines, or access control per application. Both apps are built by the same person, touched in the same commits, and presented together.

## Decision

All source lives in one monorepo with two sibling application directories and shared docs at the root:

```
library-management/
├── README.md            # umbrella: project overview and quickstart
├── docs/                # user story, functional requirements, ADRs, slides
├── api/                 # Rails 8 in --api mode
├── web/                 # Vite + React 19 + TypeScript
├── docker-compose.yml   # optional: Postgres + both apps
└── .gitignore           # unified, covers both stacks
```

Conventions:

- One `git init`, one `main` branch.
- Commits follow conventional commits with optional scope: `feat(api): ...`, `feat(web): ...`, `docs: ...`.
- Each app has its own `README.md` with stack-specific setup. The root README is the panel's entry point.
- No JS monorepo tooling (turborepo, nx, pnpm workspaces). The two apps share no code, only an HTTP contract.

## Consequences

### Positivas
- One clone and one link satisfy the submission format verbatim.
- Docs live in one place and are referenced by both apps without duplication.
- Cross-app changes (new endpoint and its client consumer) ship in a single commit with atomic history.
- Lower friction for the panel: clone, follow the root README, run.

### Negativas
- Root `.gitignore` has to cover both Ruby and Node ecosystems, which makes it longer.
- Running each app locally requires two terminal processes (or Docker Compose).
- CI, if added, needs path filters to avoid running the Rails suite on frontend-only changes.

### Neutrales
- Git history mixes backend and frontend commits. Scoped commit messages make filtering trivial; without them it would be noisy.

## Alternatives considered

### Polyrepo (two separate repositories)
One repo for `library-api`, another for `library-web`. Discarded because the submission expects a single link, docs would have to be duplicated or arbitrarily placed, and cross-app changes would require coordinated PRs across repos. Polyrepo pays off when teams, deploy cycles, or access control diverge; none of that applies here.

### Git submodules
A parent repo pointing to two submodule repos. Discarded because submodules add real operational pain (detached HEADs, forgotten updates, nested clone commands) without solving any problem that two directories in one repo do not already solve.

### JS monorepo tooling (turborepo, nx, pnpm workspaces)
Considered briefly. Discarded because these tools exist to orchestrate multiple JS packages that share code or build pipelines. The Rails API and React SPA share nothing at the package level, only a JSON contract. The tooling would add configuration without benefit.

## References
- Ballast Lane submission guidelines (single GitHub link).
- ADR-001: Split Rails API and React SPA.
