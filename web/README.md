# Library Management (Web)

React SPA for the Library Management System. Built with Vite 6, React 19, TypeScript, and Tailwind 4. Talks to the Rails API (sibling `api/` folder) via bearer token auth.

## Prerequisites

- Node 20+
- npm 10+

## Install

```bash
npm install
```

## Scripts

- `npm run dev`: start the dev server at http://localhost:5173
- `npm run build`: typecheck and build for production
- `npm run preview`: serve the production build locally
- `npm run test`: run the test suite once
- `npm run test:watch`: run tests in watch mode
- `npm run lint`: lint with ESLint
- `npm run format:check`: verify formatting with Prettier (non-mutating)
- `npm run format:fix`: apply Prettier formatting to all files
- `npm run typecheck`: run TypeScript project references check

## Environment

Copy `.env.example` to `.env` and set `VITE_API_URL` to point at the Rails API (default `http://localhost:3000`).

## Docs

Canonical project docs live in `../docs/`:

- `FUNCTIONAL_REQUIREMENTS.md`: feature catalog
- `DESIGN.md`: design system (The Modern Archivist v2.0)
- `adr/`: architecture decision records
