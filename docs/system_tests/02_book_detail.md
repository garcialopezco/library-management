# Feature: Book Detail (Show / Borrow)

End-to-end scenarios that cover **FR-BOOK-05** (show book detail),
**FR-BORROW-01** (member creates a borrowing), **FR-BORROW-02**
(borrow only when a copy is available), **FR-BORROW-03** (prevent a
duplicate active borrowing of the same book by the same member), and
the role distinctions **FR-AUTHZ-02** / **FR-AUTHZ-04** on the
`/books/:id` route.

Recorded as the manual verification transcript for the integration pass
on 2026-04-21, reformatted as Given / When / Then scenarios so they can
be automated later with Capybara (Ruby), Playwright (TypeScript),
chrome-devtools MCP, or any compatible harness without rewriting the
intent.

## Background

- The Rails API is running at `http://localhost:3000` with seeds loaded.
- The React app is running at `http://localhost:5173` (Vite dev) or is
  served by the production build.
- Seeded accounts used below:
  | Email | Password | Role | Name |
  |---|---|---|---|
  | `librarian1@demo.com` | `password123` | librarian | `María García` |
  | `member01@demo.com` | `password123` | member | (seed value) |
- The scenarios assume:
  - An **available** book with id `<available_id>` and at least one copy
    free (seed suggestion: "Dune", `4 of 4 available`).
  - An **unavailable** book with id `<unavailable_id>` and every copy
    on loan (seed suggestion: "Guns, Germs, and Steel").
  - A **soft-deleted** book id `999` (nonexistent or discarded) so the
    API returns `404`.
- Book covers are fetched from the Open Library Covers API
  (`covers.openlibrary.org`). Scenarios do **not** assert the image
  bytes; they only assert the fallback icon and the "Ref: <isbn>" badge.
- Each scenario starts with `localStorage` cleared (no prior session).
- The browser console is cleared at the start of each scenario.
- **Every scenario runs twice**, once per viewport:
  - **Desktop**: `1280 × 800` pixels.
  - **Mobile**: `375 × 800` pixels.
  The assertions below apply to both unless a scenario is explicitly
  scoped to one viewport (the two "viewport" scenarios below). A passing
  run means the suite is green on desktop **and** on mobile; a
  desktop-only pass does not count.

---

## Scenario: The detail page loads cleanly for a signed-in user

Covers FR-BOOK-05 render and verifies baseline accessibility and
console hygiene.

**Given** the user is signed in as `member01@demo.com`
**When** the user visits `/books/<available_id>`
**Then** a single `GET /api/v1/books/<available_id>` is issued
**And** the API responds with `200 OK`
**And** the page renders without redirect
**And** exactly one element with `role="heading"` and level 1 is
        present, with the book's title
**And** the author is visible as "by <author>"
**And** the genre is shown as a pill above the title and again as a
        breadcrumb ("Catalog / <genre>")
**And** the cover panel shows a "Ref: <isbn>" badge
**And** the details grid exposes four tiles with labels "ISBN",
        "GENRE", "TOTAL COPIES", "AVAILABLE"
**And** a "Catalog" back link points to `/books`
**And** the browser console contains no `error` or `warning` messages
        (Vite HMR debug logs and the React DevTools info log are
        expected and ignored)

---

## Scenario: A member can borrow an available book

Covers FR-BORROW-01 and FR-BORROW-02 happy path.

**Given** the user is signed in as `member01@demo.com`
**And** the user is on `/books/<available_id>`
**And** the member has no active borrowing for that book
**Then** a pill labelled "Available" is visible
**And** a counter reads "X of Y available" (with X ≥ 1)
**And** a button named "Borrow" is enabled

**When** the user clicks "Borrow"
**Then** a single `POST /api/v1/borrowings` is issued with body
        `{ "book_id": <available_id> }`
**And** the API responds with `201 Created`
**And** an element with `role="status"` appears with text
        "Borrowed. Due <Mon D>." (14 days after now per the fixed
        due-date invariant)
**And** the "X of Y available" counter decrements by one
**And** the "Borrow" button becomes disabled

---

## Scenario: An unavailable book cannot be borrowed

Covers FR-BORROW-02 client-side gate.

**Given** the user is signed in as `member01@demo.com`
**When** the user visits `/books/<unavailable_id>`
**Then** a pill labelled "Unavailable" is visible
**And** the text "All copies are on loan" is visible
**And** an "On loan" ribbon is visible on the cover
**And** the button named "Borrow" is disabled
**And** no request to `POST /api/v1/borrowings` is issued

---

## Scenario: A member cannot borrow a book they already hold

Covers FR-BORROW-03 on the client side. The backend is the authority;
this scenario only asserts the UX guardrail.

**Given** the user is signed in as `member01@demo.com`
**And** the member has an active borrowing for book `<held_id>`
**When** the user visits `/books/<held_id>`
**Then** the "Borrow" button is disabled
**And** an element with `role="status"` appears with text
        "You already have this book borrowed. Return it before
        borrowing another copy."
**And** no request to `POST /api/v1/borrowings` is issued

---

## Scenario: A 422 from the server surfaces the error envelope

Covers the race where two members click Borrow at the same time, or any
other 422 the backend raises (for example, an unexpected duplicate
active borrowing).

**Given** the user is signed in as `member01@demo.com`
**And** the user is on `/books/<available_id>`
**And** the server is configured to respond to the next
        `POST /api/v1/borrowings` with `422 Unprocessable Entity` and
        body `{ "errors": ["You already borrowed this book"] }`
**When** the user clicks "Borrow"
**Then** an element with `role="alert"` appears with text
        "You already borrowed this book"
**And** the URL remains `/books/<available_id>`
**And** no session is destroyed

---

## Scenario: An unknown book shows a not-found message

Covers FR-BOOK-05 404 path.

**Given** the user is signed in as `member01@demo.com`
**When** the user visits `/books/999`
**Then** the API responds with `404 Not Found`
**And** an element with `role="alert"` appears with text
        "We could not find that book on our shelves."
**And** no cover, title, or Borrow button is rendered

---

## Scenario: A malformed book id shows an inline error

Covers defensive handling of a non-integer `:id` segment.

**Given** the user is signed in as `member01@demo.com`
**When** the user visits `/books/abc`
**Then** an element with `role="alert"` appears with text
        "That book link is not valid."
**And** no request to `GET /api/v1/books/:id` is issued

---

## Scenario: A 401 from the book endpoint signs the user out

Covers the `apiFetch` interceptor contract (ADR-007).

**Given** the user is signed in as `member01@demo.com`
**And** the server is configured to respond to the next
        `GET /api/v1/books/:id` with `401 Unauthorized`
**When** the user visits `/books/<available_id>`
**Then** `localStorage["library-auth"]` has `state.token = null`
**And** the browser eventually lands on `/login`

---

## Scenario: Librarians do not see a Borrow button

Covers the role distinction on the detail page (FR-AUTHZ-04: members
own borrowings, not librarians).

**Given** the user is signed in as `librarian1@demo.com`
**When** the user visits `/books/<available_id>`
**Then** no button named "Borrow" is rendered
**And** the text
        "Librarians do not borrow from the catalog. Members can borrow
        this book from their own account."
        is visible
**And** no request to `GET /api/v1/borrowings?status=active` is issued

---

## Scenario: Librarians see an Edit book affordance

Covers the discoverability affordance on the detail page for
FR-AUTHZ-02 and FR-BOOK-02.

**Given** the user is signed in as `librarian1@demo.com`
**When** the user visits `/books/<available_id>`
**Then** a link named "Edit book" is visible on the detail panel and
        points to `/books/<available_id>/edit`

**Given** the user is signed in as `member01@demo.com`
**When** the user visits `/books/<available_id>`
**Then** no link named "Edit book" is rendered

---

## Scenario: Unauthenticated visitors are routed to login

Covers FR-AUTH-04 on a protected route.

**Given** no user is authenticated
**When** the user visits `/books/<available_id>`
**Then** the browser redirects to `/login`
**And** `localStorage["library-auth"]` is absent or has
        `state.token = null`
**And** no request to `GET /api/v1/books/:id` is issued

---

## Scenario: Session survives a full page reload

Covers the Zustand `persist` middleware integration (ADR-007) on this
route specifically.

**Given** the user is authenticated and on `/books/<available_id>`
**When** the user triggers a full browser reload
**Then** the browser stays on `/books/<available_id>`
**And** the heading still displays the book's title
**And** `localStorage["library-auth"]` still contains the same
        `state.token` as before the reload

---

## Scenario: Mobile viewport stacks the cover above the details

Covers the "Responsive strategy" from `docs/stitch_details.md`.

**Given** the viewport is resized to `375 × 800` pixels
**And** the user is signed in as `member01@demo.com`
**When** the user visits `/books/<available_id>`
**Then** the cover panel is rendered above the details panel
        (single-column stack)
**And** the cover spans the full width of the content area, capped at a
        comfortable reading width
**And** the details grid renders two columns ("ISBN" + "GENRE" on one
        row, "TOTAL COPIES" + "AVAILABLE" on the next)

---

## Scenario: Desktop viewport splits cover and details side by side

Mirror of the mobile scenario for the `md+` layout.

**Given** the viewport is resized to `1280 × 800` pixels
**And** the user is signed in as `member01@demo.com`
**When** the user visits `/books/<available_id>`
**Then** the cover panel and details panel share a single row in a
        two-column grid (cover on the left, details on the right)
**And** the details grid renders four tiles in a single row
        ("ISBN", "GENRE", "TOTAL COPIES", "AVAILABLE")

---

## Execution notes

- Every scenario must run with `onUnhandledRequest: "error"` equivalence
  for any mocked harness: an unexpected API call fails the test. In
  Playwright, use `page.route('**', route => route.continue())` only for
  URLs explicitly allowed per scenario.
- The happy-path borrow scenario creates a real row in `borrowings`.
  After the assertions, the harness must issue
  `POST /api/v1/borrowings/<borrowing_id>/returns` with a librarian
  token (or delete the row directly in the test DB) so the demo state
  stays deterministic.
- Image requests to `covers.openlibrary.org` are allowed but not
  required. Scenarios that want to be fully offline should mock them
  with a 204 or a placeholder.
- Persistent storage (`localStorage`) is the contract, not an
  implementation detail: assert on the stored shape, because the
  `apiFetch` interceptor reads it directly.
- Browser console assertions must ignore the automatic
  `Failed to load resource: ... 401` or `... 422` log that Chromium
  emits for any non-2xx `fetch` response. Those logs are **not** a
  regression.
- Allowed console noise in dev mode: Vite HMR debug, React DevTools
  info log. Anything else fails the scenario.

## Mapping to requirements

| Scenario | FR covered |
|---|---|
| The detail page loads cleanly for a signed-in user | FR-BOOK-05 |
| A member can borrow an available book | FR-BORROW-01, FR-BORROW-02 |
| An unavailable book cannot be borrowed | FR-BORROW-02 |
| A member cannot borrow a book they already hold | FR-BORROW-03 |
| A 422 from the server surfaces the error envelope | FR-BORROW-02, FR-BORROW-03 (server-authoritative) |
| An unknown book shows a not-found message | FR-BOOK-05 |
| A malformed book id shows an inline error | FR-BOOK-05 (defensive) |
| A 401 from the book endpoint signs the user out | ADR-007 |
| Librarians do not see a Borrow button | FR-AUTHZ-04 |
| Librarians see an Edit book affordance | FR-AUTHZ-02, FR-BOOK-02 (discoverability) |
| Unauthenticated visitors are routed to login | FR-AUTH-04 |
| Session survives a full page reload | ADR-007 |
| Mobile viewport stacks the cover above the details | docs/stitch_details.md responsive strategy |
| Desktop viewport splits cover and details side by side | docs/stitch_details.md responsive strategy |
