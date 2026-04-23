# Feature: Librarian Dashboard

End-to-end scenarios that cover **FR-DASH-LIB-01** (librarian overview
of the whole library: total books, total borrowed, due today, and the
list of members with overdue borrowings) and the cross-cutting
authorization rule under **FR-AUTHZ-01** (a member never sees the
librarian payload).

Recorded as the manual verification transcript for the integration
pass on 2026-04-22, reformatted as Given / When / Then scenarios so
they can be automated later with Capybara (Ruby), Playwright
(TypeScript), chrome-devtools MCP, or any compatible harness without
rewriting the intent.

## Background

- The Rails API is running at `http://localhost:3000` with seeds
  loaded.
- The React app is running at `http://localhost:5173` (Vite dev) or is
  served by the production build.
- Seeded accounts used below:
  | Email | Password | Role | Name |
  |---|---|---|---|
  | `librarian1@demo.com` | `password123` | librarian | `María García` |
  | `member01@demo.com` | `password123` | member | (seed value) |
- The seeded state includes at least one member with one or more
  overdue borrowings, and at least one book with `borrowed_at` such
  that it is due today. If the seed is regenerated with different
  counts, the scenarios below adjust their numeric assertions
  accordingly but keep the badge and list-shape assertions.
- Each scenario starts with `localStorage` cleared (no prior session).
- The browser console is cleared at the start of each scenario.
- **Every scenario runs twice**, once per viewport:
  - **Desktop**: `1280 × 800` pixels.
  - **Mobile**: `375 × 800` pixels.
  The assertions below apply to both unless a scenario is explicitly
  scoped to one viewport (the two "viewport" scenarios below).

---

## Scenario: The dashboard loads cleanly for a signed-in librarian

Covers the landing experience and verifies baseline accessibility and
console hygiene.

**Given** the user is authenticated as `librarian1@demo.com`
**When** the user visits `/dashboard`
**Then** the page renders without redirect
**And** exactly one element with `role="heading"` and level 1 is
        present, with text starting with "Good to see you,"
**And** one element with `role="heading"` and level 2 is present, with
        text "Members with overdue books"
**And** the browser console contains no `error` or `warning` messages
        (Vite HMR debug logs and the React DevTools info log are
        expected and ignored)

---

## Scenario: Librarian sees greeting and four library stat tiles

Covers FR-DASH-LIB-01 happy path for the headline metrics.

**Given** the user is authenticated as `librarian1@demo.com`
**When** the user visits `/dashboard`
**Then** a single `GET /api/v1/dashboard/librarian` is issued to the
        API
**And** the API responds with `200 OK` and a body shaped as
        `{ total_books, total_borrowed, due_today, members_with_overdue }`
**And** the heading reads `Good to see you, <first_name>` where
        `<first_name>` is the first whitespace-separated token of the
        authenticated librarian's name (`María` for the seeded
        account)
**And** four tiles are rendered under the region named "Library
        stats", one per field, with labels `TOTAL COPIES`, `ON LOAN`,
        `DUE TODAY`, and `MEMBERS WITH OVERDUE`
**And** the numeric value inside each tile equals the value of the
        corresponding field in the API payload (the members-with-
        overdue tile shows `members_with_overdue.length`)
**And** the values are rendered with the locale's thousands separator
        (via `Intl.NumberFormat`), not as raw digits for numbers above
        999

---

## Scenario: Members-with-overdue tile uses the alert tone when non-zero

Covers FR-DASH-LIB-01 color-is-not-the-only-signal rule: the label
"MEMBERS WITH OVERDUE" is always present alongside the red surface.

**Given** the user is authenticated as `librarian1@demo.com`
**And** the API responds with `members_with_overdue.length > 0`
**When** the user visits `/dashboard`
**Then** the Members-with-overdue tile is rendered on the `error`
        tinted surface (CSS token `--color-error` at reduced opacity)
**And** the tile label, value, and hint are all on the `error` text
        color
**And** the hint reads `Follow up from the list below`

---

## Scenario: Members-with-overdue tile falls back to the neutral tone when empty

Mirror of the previous scenario when the library is caught up.

**Given** the user is authenticated as `librarian1@demo.com`
**And** the API responds with `members_with_overdue: []`
**When** the user visits `/dashboard`
**Then** the Members-with-overdue tile renders the value `0`
**And** the tile uses the neutral surface (not the error tint)
**And** the hint reads `Nothing flagged`

---

## Scenario: Members-with-overdue list shows one row per flagged member

Covers the list rendering under the "Members with overdue books"
heading.

**Given** the user is authenticated as `librarian1@demo.com`
**And** the API responds with a non-empty `members_with_overdue` list
**When** the user visits `/dashboard`
**Then** one `article` is rendered per element in `members_with_overdue`
**And** inside each article the member's `name` and `email_address`
        are visible in that order
**And** a red-surfaced badge displays the `overdue_count` followed by
        `BOOK` when the count equals 1 and `BOOKS` otherwise
        (pluralization is enforced)
**And** the articles are rendered in the order returned by the API
        (no client-side reordering)

---

## Scenario: Empty members-with-overdue list renders a calm message

Covers the empty state for the list below the tiles.

**Given** the user is authenticated as `librarian1@demo.com`
**And** the API responds with `members_with_overdue: []`
**When** the user visits `/dashboard`
**Then** no `article` is rendered inside the "Members with overdue
        books" region
**And** an element with `role="status"` appears inside that region
        with text `No members have overdue books. Enjoy the quiet.`

---

## Scenario: Unauthenticated visit is redirected to login

Covers `ProtectedRoute` on the dashboard.

**Given** the user is not authenticated
**When** the user visits `/dashboard` directly (deep link)
**Then** the browser navigates to `/login`
**And** no request to `/api/v1/dashboard/librarian` is issued

---

## Scenario: Member visiting /dashboard gets the member view, not the librarian view

Documents the role split inside `DashboardPage`: members and
librarians share the `/dashboard` URL but the page renders a different
component per role. This scenario protects members from accidentally
seeing librarian-only data and protects librarians from losing the
overview when their seed role drifts.

**Given** the user is authenticated as `member01@demo.com`
**When** the user visits `/dashboard`
**Then** a single `GET /api/v1/dashboard/member` is issued to the API
**And** no request to `/api/v1/dashboard/librarian` is issued
**And** the heading reads `Welcome back, <first_name>` (member copy),
        not `Good to see you, <first_name>` (librarian copy)
**And** the region named "Library stats" is not present

---

## Scenario: Expired session on the dashboard signs the librarian out

Covers the 401 interceptor path in `src/api/client.ts` under the
librarian route.

**Given** the user is authenticated as `librarian1@demo.com`
**And** the API is configured to respond to the next
        `GET /api/v1/dashboard/librarian` with `401 Unauthorized`
**When** the user visits `/dashboard`
**Then** `localStorage["library-auth"]` either is absent or has
        `state.token = null` and `state.user = null`
**And** the browser navigates to `/login`

---

## Scenario: Server error on the dashboard shows an error alert

Covers the non-401 error branch.

**Given** the user is authenticated as `librarian1@demo.com`
**And** the API is configured to respond to the next
        `GET /api/v1/dashboard/librarian` with `500 Internal Server
        Error`
**When** the user visits `/dashboard`
**Then** an element with `role="alert"` appears inside the "Library
        stats" region with text
        `Could not load the library overview. Check your connection
        and try again.`
**And** the URL remains `/dashboard`
**And** the librarian's session is still present in `localStorage`
**And** no rows are rendered under "Members with overdue books"

---

## Scenario: Session survives a full page reload on the dashboard

Covers the Zustand `persist` middleware integration (ADR-007) on this
route for a librarian.

**Given** the user is authenticated as `librarian1@demo.com` and on
        `/dashboard`
**When** the user triggers a full browser reload
**Then** the browser stays on `/dashboard`
**And** the greeting still displays the same first name
**And** exactly one `GET /api/v1/dashboard/librarian` is re-issued
        after the reload

---

## Scenario: Breadcrumb links the librarian back to the catalog

Covers the project's breadcrumb navigation convention (see
`BookDetailPage` and both dashboard views).

**Given** the user is authenticated as `librarian1@demo.com` and on
        `/dashboard`
**Then** a `nav` element at the top of the main region contains a
        link with the text `Catalog` pointing to `/books`, followed by
        a separator and the static label `Dashboard`
**When** the user clicks the `Catalog` link
**Then** the browser navigates to `/books`
**And** the catalog page renders

---

## Scenario: Global header nav highlights the active route

Covers the `AppLayout` primary nav used to hop between Catalog and
Dashboard.

**Given** the user is authenticated as `librarian1@demo.com`
**When** the user visits `/dashboard`
**Then** the primary nav contains links named `Catalog` and
        `Dashboard`
**And** the `Dashboard` link is styled as the active route (bold text
        with an underline) and the `Catalog` link is not
**When** the user clicks the `Catalog` link
**Then** the browser navigates to `/books`
**And** the `Catalog` link is now styled as the active route and the
        `Dashboard` link is not

---

## Scenario: Mobile viewport stacks stat tiles and list rows vertically

Covers the "Responsive strategy" from `docs/stitch_details.md` applied
to the librarian grid.

**Given** the viewport is resized to `375 × 800` pixels
**And** the user is authenticated as `librarian1@demo.com`
**When** the user visits `/dashboard`
**Then** the four stat tiles are arranged in a single column (each
        tile spans the full width of the content area)
**And** the members-with-overdue articles are arranged in a single
        column
**And** every article and tile is fully visible without horizontal
        scroll
**And** every interactive element on the page has a hit box of at
        least 44 × 44 pixels

---

## Scenario: Desktop viewport arranges stat tiles in four columns

Mirror of the mobile scenario for the `lg+` layout.

**Given** the viewport is resized to `1280 × 800` pixels
**And** the user is authenticated as `librarian1@demo.com` with a
        non-empty `members_with_overdue` list
**When** the user visits `/dashboard`
**Then** the four stat tiles are laid out side-by-side in a single
        row
**And** the members-with-overdue articles are laid out in a two-column
        grid
**And** the greeting block is constrained to a readable max width
        (the paragraph does not span the full page width)

---

## Execution notes

- Every scenario must run with `onUnhandledRequest: "error"` equivalence
  for any mocked harness: an unexpected API call fails the test.
- The heading assertion `Good to see you, <first_name>` is
  case-sensitive and uses the `name` field from the JWT user payload
  (the first token split on whitespace). Do not hardcode a specific
  first name unless the seed is pinned.
- Persistent storage (`localStorage`) is the contract, not an
  implementation detail: assert on the stored shape, because the
  `apiFetch` interceptor reads it directly.
- Browser console assertions must ignore the automatic
  `Failed to load resource: ... 401` log that Chromium emits for any
  non-2xx `fetch` response. That log is **not** a regression.
- Allowed console noise in dev mode: Vite HMR debug, React DevTools
  info log. Anything else fails the scenario.
- The `members_with_overdue` list is already capped and ordered by the
  backend (see slice 08). The UI does not re-sort or re-filter it;
  assertions that depend on ordering should use the API response as
  the source of truth, not the seed's raw borrowing table.

## Mapping to requirements

| Scenario | FR covered |
|---|---|
| The dashboard loads cleanly for a signed-in librarian | FR-DASH-LIB-01 (implicit) |
| Librarian sees greeting and four library stat tiles | FR-DASH-LIB-01 |
| Members-with-overdue tile uses the alert tone when non-zero | FR-DASH-LIB-01 (UI quality gate) |
| Members-with-overdue tile falls back to the neutral tone when empty | FR-DASH-LIB-01 (empty state) |
| Members-with-overdue list shows one row per flagged member | FR-DASH-LIB-01 |
| Empty members-with-overdue list renders a calm message | FR-DASH-LIB-01 (empty state) |
| Unauthenticated visit is redirected to login | FR-AUTH-02, ADR-007 |
| Member visiting /dashboard gets the member view, not the librarian view | FR-AUTHZ-01, FR-DASH-01 |
| Expired session on the dashboard signs the librarian out | ADR-003 (bearer token session) |
| Server error on the dashboard shows an error alert | FR-API-02 |
| Session survives a full page reload on the dashboard | ADR-007 |
| Breadcrumb links the librarian back to the catalog | project breadcrumb convention (see BookDetailPage) |
| Global header nav highlights the active route | AppLayout primary nav convention |
| Mobile viewport stacks stat tiles and list rows vertically | docs/stitch_details.md responsive strategy |
| Desktop viewport arranges stat tiles in four columns | docs/stitch_details.md responsive strategy |
