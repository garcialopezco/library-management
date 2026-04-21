# CLAUDE.md

Project context for Claude Code when working on the React frontend of the Ballast Lane Library Management System.

## Project overview

React SPA consuming the Rails API backend at `../api/`, implementing the UI for a small community library (~500 titles, ~100 members, 2 part-time librarians). The backend is the authority on business rules; this project is responsible for the user experience.

Portfolio-quality interview project under live panel review. Optimize for clarity, accessibility, and a polished feel over novelty.

Canonical sources (paths relative to this folder, so `../docs/` points to the monorepo docs):

- User story (English, goes to panel): `../docs/library_management_user_story.md`.
- Functional requirements catalog: `../docs/FUNCTIONAL_REQUIREMENTS.md`.
- Design system (palette, typography, surface rules): `../docs/DESIGN.md`.
- Architecture decision records: `../docs/adr/`.

Key ADRs that drive this project:

- ADR-001: split Rails API and React SPA.
- ADR-003: bearer token authentication (the frontend stores the token and attaches it per request).
- ADR-007: frontend state management (three buckets by lifetime).

## Tech stack

- **React 19** (functional components, Suspense, `useOptimistic`, `useTransition`).
- **Vite 6** as the bundler and dev server.
- **TypeScript 5.6** with `strict: true`.
- **Tailwind 4** for styling, tokens defined in CSS variables.
- **TanStack Query** for server state.
- **Zustand** with `persist` middleware for session state.
- **React Hook Form + Zod** for forms and schema validation.
- **Vitest + React Testing Library + MSW** for tests.
- **ESLint + Prettier** for linting and formatting.

## Golden rules

1. **Test critical flows, not everything.** Auth guards, role guards, form validation, empty/error/loading states. Skip snapshot tests.
2. **State management by lifetime, not by convenience.** Session, server, and local UI state each live in a different mechanism (see ADR-007).
3. **Every screen covers a requirement in `../docs/FUNCTIONAL_REQUIREMENTS.md`.** If a screen does not map to a requirement, stop and ask.
4. **Small commits with Conventional Commits prefix.** `feat`, `fix`, `test`, `refactor`, `chore`, `docs`, `style`, `perf`.
5. **Accessibility is a constraint, not a nice-to-have.** WCAG AA minimum; older adults are in the audience.
6. **Warm, direct copy.** Not corporate SaaS voice.

## Anti-patterns to avoid

- **Global state as a dumping ground.** Server data does not belong in Zustand or Context.
- **Server data copied into `useState` or into the auth store.** TanStack Query owns the cache.
- **Over-engineered abstractions.** No premature design system, no wrapping every native element without reason.
- **Custom form handling from scratch** when React Hook Form solves it better.
- **Inline styles or arbitrary magic values.** Use Tailwind tokens or CSS variables.
- **Hardcoded UI strings scattered across JSX** when the same copy appears in multiple places. Extract to constants.
- **Silent error swallowing.** Always surface failures to the user.
- **`any` as an escape hatch** in TypeScript. Prefer `unknown` + narrowing.
- **Components over ~200 lines.** Split.

## Testing

### Tools

- **Vitest** as the test runner (Vite-native, fast).
- **React Testing Library** for component tests: query by role, assert user-visible behavior.
- **MSW (Mock Service Worker)** for API mocking.
- **@testing-library/user-event** for realistic interactions (not `fireEvent` unless necessary).

### Conventions

- Test behavior, not implementation. Good: `"disables submit when ISBN is invalid"`. Bad: `"calls setFormError"`.
- Query by role when possible (`getByRole('button', { name: /borrow/i })`). Test IDs only as a last resort.
- Assert what the user sees, not what component state contains.
- Co-locate tests: `BookList.tsx` and `BookList.test.tsx` in the same folder.

### Required tests

- Auth flow: login success, login failure (credentials + network), logout clears session.
- Role guard: member hitting librarian-only UI is redirected or gets a 403 view.
- Form validation: book creation form blocks submit on invalid input, surfaces server errors on failure.
- Empty, loading, and error states of the main pages (book list, dashboard, my borrowings).
- Search: no-results state renders a constructive message.

### What to skip

- Snapshot tests (noisy, rarely catch real bugs).
- Testing library internals or third-party integrations.
- Chasing 100% coverage. Aim for meaningful coverage on critical flows.

## Code quality

### Linting and formatting

- **ESLint** with `@typescript-eslint` and React plugins.
- **Prettier** for formatting, integrated with ESLint so they do not fight.
- Pre-commit hook (lefthook or husky) runs lint + type check.
- No warnings in the browser console during typical flows.

### TypeScript

- `strict: true` in `tsconfig.json`.
- No `any`. Use `unknown` and narrow.
- Validate API responses at the boundary with Zod.
- Prefer type inference for internals; explicit types at public API surfaces and props.

### Conventions

- Functional components only.
- Early returns in handlers instead of deep nesting.
- Co-locate related files per component.
- Hooks follow the Rules of Hooks (unconditional, at the top of the component).
- Avoid `useEffect` for derived state. Compute in render or `useMemo`.
- Avoid prop drilling beyond 2 levels; use composition or lift state to the nearest ancestor.

### Naming

- Component files: `PascalCase.tsx`.
- Hooks: `useSomething.ts`.
- Utilities: `camelCase.ts`.
- Types and interfaces: `PascalCase`, co-located or in `types/`.
- Event handlers: `handleX`. Prop callbacks: `onX`.

## State management

Three buckets by lifetime, each with a different mechanism. Full rationale in `../docs/adr/0007-frontend-state-management.md`.

### Server state: TanStack Query

- Books, borrowings, dashboard metrics.
- Every read goes through `useQuery`; every write through `useMutation`.
- Mutations declare which query keys they invalidate.
- Server data is **never** copied into `useState` or into the Zustand store.

### Session state: Zustand with `persist`

- A single `useAuthStore` holds `{ token, user, login(), logout() }`.
- `persist` middleware syncs with `localStorage`.
- The HTTP client interceptor reads the token via `useAuthStore.getState().token`.
- On a 401 response the interceptor calls `logout()` and redirects to login.

### Local UI state: `useState` / `useReducer`

- Form values, modal open/closed, expand/collapse, focus flags.
- Lives in the component that owns it. Lifted only when a parent legitimately needs it.
- `useReducer` when the state shape is non-trivial.

### React 19 features where they fit

- **`useOptimistic`** for borrow and return: UI reflects the pending state immediately, reverts on failure.
- **`useTransition`** for search filtering: typing in the search box does not block on the list re-render.

## Architecture

### Structure

- `src/pages/`: route-level components (one per URL).
- `src/components/`: reusable UI primitives and composed pieces.
- `src/features/`: feature-scoped logic grouped by domain (`books/`, `borrowings/`, `auth/`, `dashboard/`).
- `src/hooks/`: shared custom hooks not tied to a feature.
- `src/api/`: API client, schemas, types.
- `src/store/`: Zustand stores (auth only for now).
- `src/lib/`: framework-agnostic utilities.

### Principles

- **Single responsibility** per component and hook.
- **Presentation vs logic** separated when a component has both: container orchestrates, presentational renders.
- **Composition over configuration.** If a component takes more than ~5 props, split it.
- **No circular imports.** `features/` may depend on `components/`, `hooks/`, `lib/`, `api/`, `store/`; never the reverse.

## Accessibility

- Semantic HTML first (`<button>`, `<form>`, `<main>`, `<nav>`).
- Every interactive element reachable by keyboard.
- Visible focus ring on all focusable elements.
- ARIA roles and labels only when semantic HTML is insufficient.
- Color is never the only signal (overdue = icon + text + color, not color alone).
- Base font size ≥ 16px (older adults in the audience).
- Contrast ratios: ≥ 4.5:1 for body text, ≥ 3:1 for large text and icons.
- Forms: labels associated with inputs, error messages tied to fields via `aria-describedby`.
- Skip-to-content link on pages with a header.

## Responsive design

- **Mobile-first**: write styles for small screens, scale up with breakpoints.
- Breakpoints (Tailwind defaults): `sm` 640, `md` 768, `lg` 1024, `xl` 1280.
- Tables on mobile: stack rows or allow horizontal scroll, never truncate silently.
- Touch targets ≥ 44px.
- Test both the smallest (375px) and a typical desktop (1440px) before calling a screen done.

## Design tokens

Never hardcode colors, spacing, radii, or shadows. Use Tailwind tokens (configured in `tailwind.config.ts`) or CSS variables. If a token does not exist for what you need, add it to the token set rather than hardcoding.

Concrete palette, typography, and radii are decided when the first screen is built and then kept consistent across the app.

## API integration

- All HTTP calls go through a single client module (`src/api/client.ts`).
- The client attaches `Authorization: Bearer <token>` from `useAuthStore.getState().token` on every request.
- On 401, the client calls `logout()` on the auth store and redirects to login.
- Response schemas validated at the boundary with Zod. Typed data never enters the UI without validation.
- Loading, error, and empty states handled at the query layer; never render `undefined` or empty strings to the user.
- Mutations invalidate relevant queries (a new borrow invalidates book lists + the dashboard).

## Forms

- Use **React Hook Form** for all forms beyond a single input.
- Validation schema with **Zod**, co-located with the form. Shared with API boundary schemas when the shape is the same.
- Server-side validation errors display next to the relevant field.
- Submit button disabled while in-flight, with a visible loading indicator.
- User input is never lost on error; the form remains populated.

## Git

### Commits

- Imperative mood: `feat: add BookList search with debounced input`.
- Conventional Commits prefix required.
- Body (optional) explains WHY, not WHAT.
- Small and focused: one commit per idea.

### Never

- Force push to `main`.
- Skip hooks with `--no-verify`.
- Commit `.env` files or secrets.
- Commit `node_modules` or build artifacts.

## Writing style

Applies to READMEs, comments, commit messages, and all user-facing UI copy:

- **No em dashes** (`—` or `--`). Use commas, semicolons, periods, or parentheses.
- **No empty adjectives**: "cutting-edge", "world-class", "innovative", "robust", "seamless".
- **Active voice** over passive.
- **Short sentences.** Split lines that need two commas and two subordinate clauses.
- UI copy: warm and direct. Examples:
  - Good: `My books`, `Return book`, `No results for "mystery". Try a different keyword.`
  - Bad: `Manage your content pipeline`, `Streamline your borrowing operations`.

## Security

- Bearer tokens live in `localStorage` under the Zustand `persist` key. The trade-off (XSS exposure) is accepted for this exercise; mitigations in place are strict CSP considerations below, no rendering of user-provided HTML, and a short token lifetime enforced by the backend.
- Never render user-provided HTML without sanitization.
- Env vars prefixed correctly for Vite (`VITE_`). Anything exposed to the client is public.
- CORS on the backend is locked down to known origins; the frontend does not work around it.
- Strict Content Security Policy headers are a backend concern, but the frontend must not rely on inline scripts or inline styles that would break a strict CSP.

## Scope boundaries (do NOT build)

Out of scope for this exercise (see `../docs/FUNCTIONAL_REQUIREMENTS.md` for the full list):

- Push notifications, toast-based email capture, in-app messaging.
- Book reservations UI (feature does not exist on the backend).
- Fines or late fee displays.
- Public catalog accessible without auth.
- CSV or Excel import UI.
- Admin panel beyond the librarian dashboard.
- Multi-language support or i18n.
- Offline mode or PWA.
- Analytics or tracking beyond dev console logs.

If a request arrives outside this list, stop and confirm before implementing.

## How to help effectively in this project

When asked to build or modify a screen or component:

1. Check `../docs/FUNCTIONAL_REQUIREMENTS.md` to confirm the feature is in scope.
2. Write a behavior-focused test for the critical path (TDD preferred).
3. Implement with accessibility and responsive behavior from the start, not as a later pass.
4. Use existing design tokens, hooks, and API client helpers; do not re-create them.
5. Keep components small; split when over ~150 lines.
6. Verify in the browser with DevTools open: no console warnings, keyboard flow works, mobile breakpoint renders correctly.
7. Commit with a Conventional Commits prefix.

When in doubt, prefer clarity and accessibility over novelty, and ask before adding surface area.
