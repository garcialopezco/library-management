# Feature: Member Dashboard

End-to-end scenarios that cover **FR-DASH-MEM-01** (member dashboard
shows the caller's active borrowings with book, borrowed date, due
date, and overdue flag), **FR-BORROW-07** (access to the caller's
borrowing history, including books that have been removed from the
catalog), and the related authorization guard under **FR-AUTHZ-01**
(a member never sees another member's data and a librarian lands on
the librarian-specific view from the same URL).

The member dashboard and the borrowings history live at the same URL
(`/dashboard`). A tablist labelled "Filter borrowings" with tabs
`Active`, `Returned`, and `All` switches the list; the default tab is
`Active`. The legacy route `/my-borrowings` redirects to `/dashboard`
for bookmark compatibility.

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
  | `member01@demo.com` | `password123` | member | `Juan Martínez` |
  | `librarian1@demo.com` | `password123` | librarian | `María García` |
- The seeded member `member01@demo.com` has at least three active
  borrowings, at least one of which is marked `overdue`, at least one
  due within the next three calendar days, and at least two returned
  borrowings. If the seed is regenerated with different counts, the
  scenarios below adjust their numeric assertions accordingly but keep
  the badge and tab assertions.
- Each scenario starts with `localStorage` cleared (no prior session).
- The browser console is cleared at the start of each scenario.
- **Every scenario runs twice**, once per viewport:
  - **Desktop**: `1280 × 800` pixels.
  - **Mobile**: `375 × 800` pixels.
  A passing run means the suite is green on desktop **and** on mobile;
  a desktop-only pass does not count.

---

## Scenario: The dashboard loads cleanly for a signed-in member

Covers the landing experience and verifies baseline accessibility and
console hygiene.

**Given** the user is authenticated as `member01@demo.com`
**When** the user visits `/dashboard`
**Then** the page renders without redirect
**And** exactly one element with `role="heading"` and level 1 is
        present, with text starting with "Welcome back,"
**And** one element with `role="heading"` and level 2 is present, with
        text "Your loans"
**And** one element with `role="tablist"` and accessible name "Filter
        borrowings" is present
**And** that tablist contains three `role="tab"` elements named
        "Active", "Returned", and "All", with "Active" selected
**And** the browser console contains no `error` or `warning` messages
        (Vite HMR debug logs and the React DevTools info log are
        expected and ignored)

---

## Scenario: Member sees greeting, active count, and active loans

Covers FR-DASH-MEM-01 happy path.

**Given** the user is authenticated as `member01@demo.com`
**When** the user visits `/dashboard`
**Then** a single `GET /api/v1/borrowings?status=active` is issued to
        the API
**And** the API responds with `200 OK` and a body shaped as
        `{ "data": [ ... ], "meta": { ... } }`
**And** the heading reads `Welcome back, <first_name>` where
        `<first_name>` is the first whitespace-separated token of the
        authenticated user's full name
**And** a paragraph reads `You have <N> books out on loan.` where
        `<N>` is the length of `data` (`1 book` is rendered as
        `1 book`, not `1 books`)
**And** for each item in `data`, an `article` is rendered inside the
        `Active` tabpanel that contains:
  - the book's genre in uppercase
  - a link whose accessible name is the book's title and whose `href`
    ends in `/books/<book_id>`
  - the book's author
  - `BORROWED <short_date>` using the `borrowed_at` field
  - `DUE <short_date>` using the `due_date` field

---

## Scenario: Overdue loan shows a red OVERDUE badge

Covers FR-DASH-MEM-01 color-is-not-the-only-signal rule: the word
"Overdue" is always present alongside the red background.

**Given** the user is authenticated as `member01@demo.com`
**And** at least one of the user's active borrowings has
        `overdue: true` in the API response
**When** the user visits `/dashboard`
**Then** the article for that borrowing contains a badge with text
        `OVERDUE` (case-insensitive)
**And** the badge is rendered on the `error` surface color
        (CSS token `--color-error`)

---

## Scenario: Loan due in three days or fewer shows a due-soon badge

Covers the "due soon" heuristic baked into
`src/features/dashboard/dueDate.ts`.

**Given** the user is authenticated as `member01@demo.com`
**And** at least one of the user's active borrowings is not overdue
**And** that borrowing's `due_date` falls within three calendar days
        of today (counting today as day zero)
**When** the user visits `/dashboard`
**Then** the article for that borrowing contains a badge whose text
        matches one of:
  - `DUE TODAY`
  - `DUE IN 1 DAY`
  - `DUE IN 2 DAYS`
  - `DUE IN 3 DAYS`
**And** the badge is rendered on the `secondary` tint surface, not
        on the error surface

---

## Scenario: Loan due beyond the due-soon window shows a plain date

Loans more than three calendar days out drop the badge chip and
render a plain date label to keep the grid visually calm.

**Given** the user is authenticated as `member01@demo.com`
**And** at least one of the user's active borrowings has a `due_date`
        more than three calendar days away
**When** the user visits `/dashboard`
**Then** the article for that borrowing displays text that starts with
        `DUE ` followed by a short month-and-day date
**And** no element inside the article has the accessible name
        `OVERDUE`, `DUE TODAY`, or `DUE IN <N> DAY(S)`

---

## Scenario: Switching to the Returned tab filters to returned loans

Covers FR-BORROW-07 happy path and the tab wiring.

**Given** the user is authenticated as `member01@demo.com` and on
        `/dashboard`
**And** the member has at least one returned borrowing
**When** the user clicks the `Returned` tab
**Then** `aria-selected="true"` moves from the `Active` tab to the
        `Returned` tab
**And** a single `GET /api/v1/borrowings?status=returned` is issued to
        the API
**And** for every item in the response, an article is rendered inside
        the `Returned` tabpanel that contains a neutral chip reading
        `RETURNED · <short_date>` built from the `returned_at` field
**And** no article inside the tabpanel carries an `OVERDUE`,
        `DUE TODAY`, or `DUE IN <N> DAY(S)` badge
**And** the subtitle still reads `You have <N> books out on loan.`
        with `<N>` equal to the active loan count (the subtitle is a
        member-wide stat and does not change with the tab)

---

## Scenario: Switching to the All tab combines active and returned

Covers the third filter variant. The `All` tab sends no `status`
query parameter.

**Given** the user is authenticated as `member01@demo.com` and on
        `/dashboard`
**When** the user clicks the `All` tab
**Then** a single `GET /api/v1/borrowings` is issued to the API
        (with no `status` query parameter)
**And** the `All` tabpanel contains both active articles (with their
        due-status badges) and returned articles (with their
        `RETURNED · <short_date>` chip), one article per borrowing

---

## Scenario: Empty per-tab state renders a tab-specific message

Covers the empty states of all three tabs. Requires a member with no
borrowings in that state or an MSW / test hook that returns an empty
array for the corresponding query.

**Given** the user is authenticated as a member whose response for the
        tab is an empty `data` array
**When** the user visits `/dashboard` and selects the `Active` tab
**Then** the `Active` tabpanel contains an element with `role="status"`
        and text
        `No active loans right now. Head to the catalog to borrow a book.`
**And** the subtitle reads
        `You have no active loans right now. Browse the catalog to
         pick your next read.`
**When** the user clicks the `Returned` tab
**Then** the `Returned` tabpanel contains an element with
        `role="status"` and text
        `No returns yet. Books you bring back will show up here.`
**When** the user clicks the `All` tab
**Then** the `All` tabpanel contains an element with `role="status"`
        and text
        `You haven't borrowed anything yet. Browse the catalog to
         pick your first read.`
**And** no article is rendered in any of the three tabpanels

---

## Scenario: Returned borrowing survives a soft-deleted book

Covers FR-BORROW-07's core promise: a member can still see the title
and author of a book they borrowed, even if a librarian has since
removed the book from the catalog.

**Given** the user is authenticated as `member01@demo.com`
**And** one of the member's returned borrowings points to a book that
        has been soft-deleted (`discarded_at` is not null on the API)
**When** the user visits `/dashboard` and clicks the `Returned` tab
**Then** the article for that borrowing still renders the book's
        `title` and `author` from the serialized embed (the
        `BookSerializer` payload is independent of `discarded_at`)
**And** the `RETURNED · <short_date>` chip still renders
**When** the user clicks the title link
**Then** the browser navigates to `/books/<book_id>` for that book
**And** the Book Detail page renders the not-found message
        (expected, because the book is discarded)

---

## Scenario: A new borrow from book detail updates the dashboard

Covers cache invalidation through `useCreateBorrowing` widening its
invalidation key to `["borrowings"]` broad. The dashboard tabs all
live under that prefix, so a new borrow refreshes them without a hard
reload.

**Given** the user is authenticated as `member01@demo.com` and on
        `/books/:id` for a book with available copies the member does
        not already hold
**When** the user clicks `Borrow` and the API responds with
        `201 Created`
**And** the user navigates to `/dashboard`
**Then** the `Active` tab lists the newly borrowed book as its first
        (or newest) article
**And** the `You have <N> books out on loan.` count is one higher than
        before the borrow
**And** no full page reload occurred between the borrow and the
        dashboard render

---

## Scenario: Unauthenticated visit is redirected to login

Covers `ProtectedRoute`.

**Given** the user is not authenticated
**When** the user visits `/dashboard` directly (deep link)
**Then** the browser navigates to `/login`
**And** no request to `/api/v1/borrowings` is issued

---

## Scenario: Librarian lands on the librarian view from /dashboard

Documents the role splitter embedded in `DashboardPage`: a librarian
who lands on `/dashboard` sees `LibrarianDashboardView` (stats tiles,
overdue members list), not the member dashboard. The member
borrowings tabs do not render for a librarian.

**Given** the user is authenticated as `librarian1@demo.com`
**When** the user visits `/dashboard` directly (deep link)
**Then** the browser stays on `/dashboard`
**And** a heading level 1 reads `Good to see you, <first_name>`
**And** no `role="tablist"` with accessible name "Filter borrowings"
        is present
**And** no `GET /api/v1/borrowings` is issued to the API
**And** a `GET /api/v1/dashboard/librarian` is issued instead

---

## Scenario: Legacy /my-borrowings URL redirects to /dashboard

Covers backwards compatibility for bookmarks created while the
dedicated `/my-borrowings` route existed.

**Given** the user is authenticated as `member01@demo.com`
**When** the user visits `/my-borrowings` directly (deep link)
**Then** the browser navigates to `/dashboard`
**And** the browser history records a `replace` transition (the
        back button does not return the user to `/my-borrowings`)
**And** the member dashboard renders with the `Active` tab selected

---

## Scenario: Expired session on the dashboard signs the user out

Covers the 401 interceptor path in `src/api/client.ts`.

**Given** the user is authenticated as `member01@demo.com`
**And** the API is configured to respond to the next
        `GET /api/v1/borrowings` with `401 Unauthorized`
**When** the user visits `/dashboard`
**Then** `localStorage["library-auth"]` either is absent or has
        `state.token = null` and `state.user = null`
**And** the browser navigates to `/login`

---

## Scenario: Server error on the dashboard shows an error alert

Covers the non-401 error branch.

**Given** the user is authenticated as `member01@demo.com`
**And** the API is configured to respond to the next
        `GET /api/v1/borrowings` with `500 Internal Server Error`
**When** the user visits `/dashboard`
**Then** an element with `role="alert"` appears inside the tabpanel
        with text
        `Could not load your reading room. Check your connection and
        try again.`
**And** the URL remains `/dashboard`
**And** the user's session is still present in `localStorage`

---

## Scenario: Session survives a full page reload on the dashboard

Covers the Zustand `persist` middleware integration (ADR-007) on this
route.

**Given** the user is authenticated as `member01@demo.com` and on
        `/dashboard`
**When** the user triggers a full browser reload
**Then** the browser stays on `/dashboard`
**And** the greeting still displays the same first name
**And** the `Active` tab is selected again (tab state is local to the
        component and resets on reload)
**And** exactly one `GET /api/v1/borrowings?status=active` is
        re-issued after the reload

---

## Scenario: Borrowing card links to the book detail page

Covers navigation integration with the Book Detail slice, from any
tab.

**Given** the user is authenticated as `member01@demo.com` and on
        `/dashboard`
**When** the user clicks the title link of the first borrowing card
        (in any of the three tabs)
**Then** the browser navigates to `/books/<book_id>` for that
        borrowing's book
**And** the Book Detail page renders for that book (or renders the
        not-found message if the book has been soft-deleted)

---

## Scenario: Mobile viewport stacks loans in a single column

Covers the "Responsive strategy" from `docs/stitch_details.md` applied
to the dashboard grid.

**Given** the viewport is resized to `375 × 800` pixels
**And** the user is authenticated as `member01@demo.com` with at
        least two active borrowings
**When** the user visits `/dashboard`
**Then** the borrowing articles are arranged in a single column (each
        article spans the full width of the content area)
**And** the `role="tablist"` fits in the viewport without horizontal
        scroll
**And** every active-loan article is fully visible without horizontal
        scroll
**And** every interactive element on the page has a hit box of at
        least 44 × 44 pixels

---

## Scenario: Desktop viewport arranges loans in up to three columns

Mirror of the mobile scenario for the `lg+` layout.

**Given** the viewport is resized to `1280 × 800` pixels
**And** the user is authenticated as `member01@demo.com` with at
        least three active borrowings
**When** the user visits `/dashboard`
**Then** the first three borrowing articles are laid out side-by-side
        in a single row
**And** the greeting block is constrained to a readable max width
        (the paragraph does not span the full page width)

---

## Execution notes

- Every scenario must run with `onUnhandledRequest: "error"` equivalence
  for any mocked harness: an unexpected API call fails the test.
- The heading assertion `Welcome back, <first_name>` is case-sensitive
  and uses the `name` field from the JWT user payload (the first token
  split on whitespace). Do not hardcode a specific first name unless
  the seed is pinned.
- Persistent storage (`localStorage`) is the contract, not an
  implementation detail: assert on the stored shape, because the
  `apiFetch` interceptor reads it directly.
- Browser console assertions must ignore the automatic
  `Failed to load resource: ... 401` log that Chromium emits for any
  non-2xx `fetch` response. That log is **not** a regression.
- Allowed console noise in dev mode: Vite HMR debug, React DevTools
  info log. Anything else fails the scenario.
- The due-soon heuristic compares calendar days (both dates normalized
  to midnight local time) before rounding. Tests that pin `due_date`
  must account for the harness's local timezone when computing the
  expected badge.
- The subtitle counter is driven by a `useMyBorrowings("active")`
  query that is independent of the currently selected tab. When the
  Active tab is active, that query and the list query share the same
  queryKey (`["borrowings", "mine", "active"]`) and React Query
  de-dupes them into a single network request. On other tabs two
  requests fire: one for the counter, one for the tab's list.
- The `/my-borrowings` redirect uses `<Navigate to="/dashboard"
  replace />`. Any assertion on the history stack must account for the
  `replace` semantics.

## Mapping to requirements

| Scenario | FR covered |
|---|---|
| The dashboard loads cleanly for a signed-in member | FR-DASH-MEM-01 (implicit) |
| Member sees greeting, active count, and active loans | FR-DASH-MEM-01 |
| Overdue loan shows a red OVERDUE badge | FR-DASH-MEM-01 |
| Loan due in three days or fewer shows a due-soon badge | FR-DASH-MEM-01 (UI quality gate) |
| Loan due beyond the due-soon window shows a plain date | FR-DASH-MEM-01 (UI quality gate) |
| Switching to the Returned tab filters to returned loans | FR-BORROW-07 |
| Switching to the All tab combines active and returned | FR-BORROW-07 |
| Empty per-tab state renders a tab-specific message | FR-DASH-MEM-01, FR-BORROW-07 (empty states) |
| Returned borrowing survives a soft-deleted book | FR-BORROW-07 |
| A new borrow from book detail updates the dashboard | FR-BORROW-01 (borrow), cache invalidation contract |
| Unauthenticated visit is redirected to login | FR-AUTH-02, ADR-007 |
| Librarian lands on the librarian view from /dashboard | FR-AUTHZ-01 (role splitter) |
| Legacy /my-borrowings URL redirects to /dashboard | backwards compatibility |
| Expired session on the dashboard signs the user out | ADR-003 (bearer token session) |
| Server error on the dashboard shows an error alert | FR-API-02 |
| Session survives a full page reload on the dashboard | ADR-007 |
| Borrowing card links to the book detail page | FR-BOOK-05 |
| Mobile viewport stacks loans in a single column | docs/stitch_details.md responsive strategy |
| Desktop viewport arranges loans in up to three columns | docs/stitch_details.md responsive strategy |
