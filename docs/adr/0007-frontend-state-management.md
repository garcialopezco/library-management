# ADR-007: Frontend state management, three buckets by lifetime

## Status
Accepted

## Date
2026-04-20

## Context

React does not prescribe a state management approach, and the ecosystem in 2026 has fragmented by concern rather than converged on a single library. The historical monolith (Redux owning every piece of state in the app) has given way to a pragmatic split: server state is its own discipline, session state lives in a small global store, and local UI state stays inside the component that owns it.

The frontend for this project has three kinds of state with different lifetimes and access patterns:

- **Session state**: the authenticated user, the bearer token, and the role. Must survive page refresh. Must be readable from outside React (the HTTP client interceptor attaches the token on every request). Changes rarely (login, logout, token expiration).
- **Server state**: books, borrowings, dashboard metrics. Authority lives on the backend. Needs caching, refetching, invalidation on mutation, and a loading / error / empty state at every fetch site. The common anti-pattern is copying server responses into component state, which turns a caching problem into a synchronization problem.
- **Local UI state**: form inputs, modal open / closed, expand / collapse, focus flags. Lives and dies with the component.

Collapsing these three into a single mechanism is the source of most state bugs in React apps: a global store ends up with stale server data, server data ends up duplicated across components, or session data ends up scattered across refs and effects. A single tool that fits all three does not exist, and attempts to build one (Redux + RTK Query, MobX with everything) add more ceremony than they remove.

## Decision

State is split into three buckets by lifetime. Each bucket has one mechanism, and data does not cross buckets without a deliberate reason.

### Server state: TanStack Query

All reads from the backend go through `useQuery`. All writes go through `useMutation`. Mutations declare which query keys they invalidate so the cache stays consistent after a borrow, return, book create, or book edit.

Server data is never copied into `useState` or into the Zustand store. Components that need a book list call `useBooks()`; the hook internally calls `useQuery(["books", filters], fetchBooks)`. Loading, error, and empty states are handled at the query layer.

### Session state: Zustand with `persist` middleware

A single store (`useAuthStore`) holds `{ token, user, login(), logout() }`. The `persist` middleware syncs the store with `localStorage` under a dedicated key. The HTTP client interceptor reads the token via `useAuthStore.getState().token`, which works outside React. On a 401 response the interceptor calls `logout()` and the router redirects to the login screen.

Zustand replaces what would otherwise be a Context provider plus a manual `useEffect` for localStorage persistence plus a ref-based bridge for the interceptor. All three needs are covered by a single store.

### Local UI state: `useState` and `useReducer`

Form values, modal visibility, focus flags, and expand / collapse live in the component that owns them. When a state shape is non-trivial (a multi-step form, for example), `useReducer` is preferred over a pile of `useState` calls. Local state never leaks upward unless a parent component legitimately needs it, and when it does, it is lifted to the nearest common ancestor, not promoted to a global store.

### React 19 features where they fit

- `useOptimistic` for the borrow and return interactions, so the UI reflects the pending state immediately and reverts on failure.
- `useTransition` for search filtering, so typing in the search box does not block on the list re-render.

These are additions to the buckets above, not a fourth bucket.

## Consequences

### Positivas
- Server data has one home and is never copied. Mutations invalidate the cache and every consumer sees the new state on the next render without manual plumbing.
- Session state is readable from the HTTP client (outside React), from route guards, and from components with the same call, which keeps auth logic in one module.
- Local UI state does not pollute the global scope, and components remain independently testable because their state lives with them.
- Each bucket has a clear acceptance test: query layer handles loading / error / empty, auth store persists across refresh, form state stays local.

### Negativas
- Three libraries to learn instead of one. In practice each one is small (`TanStack Query`, `Zustand`, React's built-in hooks), but a reader new to the codebase must know the split.
- The convention "server data does not enter the auth store" is not enforced by the type system. A future contributor could write `useAuthStore.setState({ books: [] })` and the compiler would not complain. Code review is the enforcement.

### Neutrales
- Bundle size of Zustand + TanStack Query is well under 20 kB gzipped together, so the cost is negligible for an SPA of this size but worth noting for anyone auditing the dependency list.

## Alternatives considered

### Redux Toolkit (RTK) + RTK Query
A single store owns session and UI state; RTK Query handles server state. Defensible, widely used in enterprise. Discarded because the project has one form of global state (auth) and two workflows with transactions; the Redux ceremony (slices, reducers, selectors, middleware, typed dispatch) buys nothing here and would be visibly over-engineered under code review.

### React Context for session state
Native to React, no extra dependency. Discarded because the HTTP client interceptor lives outside the React tree and cannot call `useContext`. Workarounds (a mutable ref exported from the provider, syncing the ref from a `useEffect`) reintroduce the complexity that Zustand removes. Context is still used in this project for dependency injection of things that do not change at runtime, such as a theme provider if one is added later.

### TanStack Query for session state too
Model the authenticated user as a server resource and fetch it on mount. Discarded because the session lives on the client after login, not on the server, and the token itself is not a server-owned resource. Forcing it through a query layer adds a refetch cycle on every mount and does not solve the interceptor-outside-React problem, which Zustand handles natively.

### Jotai or Valtio for session state
Atomic state libraries with first-class React 18+ concurrent support. Defensible and small. Discarded because the panel reviewing the code may not be familiar with them, and the only win over Zustand (finer-grained atom subscriptions) matters in apps with dozens of unrelated globals, not in a single auth store.

### All state in `useState` with prop drilling
Possible at this scale (five or six screens), but the auth token would need to reach the HTTP client through a chain of props, which collapses as soon as any non-component module needs it. Discarded as a dead end.

## References
- TanStack Query documentation on cache invalidation and the staleTime / cacheTime model.
- Zustand documentation on the `persist` middleware and accessing state outside React via `getState()`.
- React 19 release notes on `useOptimistic` and `useTransition`.
- ADR-001 (split between API and SPA) and ADR-003 (bearer token auth, which dictates that the token must be attached per request by the client).
