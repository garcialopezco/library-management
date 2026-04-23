# Feature: Book Form (Create / Edit)

End-to-end scenarios that cover **FR-BOOK-01** (create book),
**FR-BOOK-02** (edit book), and the authorization rule **FR-AUTHZ-02**
(only librarians manage the catalog) on the `/books/new` and
`/books/:id/edit` routes.

Recorded as the manual verification transcript for the integration pass
on 2026-04-22, reformatted as Given / When / Then scenarios so they can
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
- The edit scenarios assume at least one seeded book with id `1`
  ("The Pragmatic Programmer", ISBN `9780135957059`).
- The create scenarios generate a fresh, unused ISBN per run (e.g. a
  random 13-character numeric string).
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

## Scenario: The create form loads cleanly for a librarian

Covers the baseline render and accessibility of `/books/new`.

**Given** the user is signed in as `librarian1@demo.com`
**When** the user visits `/books/new`
**Then** the page renders without redirect
**And** exactly one element with `role="heading"` and level 1 is present,
        with text "Add a new book"
**And** a "Back to catalog" link points to `/books`
**And** the form exposes fields in order: "Title", "Author", "Genre",
        "Copies", "ISBN"
**And** "Genre" is a `<select>` whose options are "Select a genre",
        "Fiction", "Non-fiction", "Science Fiction", "Biography",
        "History", "Children's"
**And** "Copies" is a `spinbutton` with value `1` and minimum `1`
**And** the primary submit button is named "Add to catalog"
**And** a secondary "Discard" button is visible
**And** the browser console contains no `error` or `warning` messages
        (Vite HMR debug logs and the React DevTools info log are
        expected and ignored)

---

## Scenario: Client-side validation blocks submission

Covers the Zod schema co-located with the form. The test must fail if
any network request is sent.

**Given** the user is signed in as `librarian1@demo.com`
**And** the user is on `/books/new`
**When** the user clicks "Add to catalog" without filling any field
**Then** the "Title" input has `aria-invalid="true"` and an inline alert
        appears with text "Title is required"
**And** the "Author" input has `aria-invalid="true"` and an inline alert
        appears with text "Author is required"
**And** the "Genre" select has `aria-invalid="true"` and an inline alert
        appears with text "Pick a genre"
**And** the "ISBN" input has `aria-invalid="true"` and an inline alert
        appears with text "ISBN must be 10 or 13 letters or digits"
**And** no request to `POST /api/v1/books` is issued to the API

---

## Scenario: Create a book and land on its detail page

Covers FR-BOOK-01 happy path.

**Given** the user is signed in as `librarian1@demo.com`
**And** the user is on `/books/new`
**When** the user fills "Title" with `Brave New World`
**And** the user fills "Author" with `Aldous Huxley`
**And** the user selects `Fiction` in "Genre"
**And** the user fills "Copies" with `3`
**And** the user fills "ISBN" with a fresh 13-character ISBN
        (e.g. `9780060850524`)
**And** the user clicks "Add to catalog"
**Then** a single `POST /api/v1/books` is issued with body
        `{ title, author, genre, isbn, total_copies }` (flat, not
        wrapped)
**And** the API responds with `201 Created`
**And** the browser navigates to `/books/<new_id>`
**And** the detail page heading is "Brave New World"
**And** the detail tile "TOTAL COPIES" shows `3`
**And** the detail tile "AVAILABLE" shows `3`

---

## Scenario: Duplicate ISBN surfaces the server error envelope

Covers the 422 path for FR-BOOK-01 (unique ISBN) and verifies the
`{ errors: string[] }` envelope is rendered.

**Given** a book with ISBN `<existing_isbn>` already exists in the
        catalog
**And** the user is signed in as `librarian1@demo.com`
**And** the user is on `/books/new`
**When** the user fills the form with a valid title, author, genre, and
        `<existing_isbn>`
**And** the user clicks "Add to catalog"
**Then** the API responds with `422 Unprocessable Entity` and body
        `{ "errors": ["Isbn has already been taken"] }`
**And** an element with `role="alert"` appears with text
        "Isbn has already been taken"
**And** the URL remains `/books/new`
**And** the Title, Author, Genre, Copies, and ISBN inputs retain the
        submitted values

---

## Scenario: Edit form pre-populates with the existing book

Covers FR-BOOK-02 load path.

**Given** the user is signed in as `librarian1@demo.com`
**And** a book with id `<book_id>` exists in the catalog with title
        `<title>`, author `<author>`, genre `<genre>`, isbn `<isbn>`,
        total_copies `<copies>`
**When** the user visits `/books/<book_id>/edit`
**Then** a single `GET /api/v1/books/<book_id>` is issued
**And** the API responds with `200 OK`
**And** exactly one element with `role="heading"` and level 1 is
        present, with text `Edit <title>`
**And** a "Back to book" link points to `/books/<book_id>`
**And** the "Title" input value is `<title>`
**And** the "Author" input value is `<author>`
**And** the "Genre" select value is `<genre>`
**And** the "Copies" input value is `<copies>`
**And** the "ISBN" input value is `<isbn>`
**And** the primary submit button is named "Save changes"
**And** a secondary "Cancel" button is visible

---

## Scenario: Save edit navigates back to the detail page

Covers FR-BOOK-02 happy path.

**Given** the user is on `/books/<book_id>/edit` with the form
        pre-populated
**When** the user changes "Copies" from `<copies>` to `<new_copies>`
**And** the user clicks "Save changes"
**Then** a single `PATCH /api/v1/books/<book_id>` is issued with body
        `{ title, author, genre, isbn, total_copies: <new_copies> }`
**And** the API responds with `200 OK`
**And** the browser navigates to `/books/<book_id>`
**And** the detail tile "TOTAL COPIES" shows `<new_copies>`

---

## Scenario: Unknown book on edit shows a not-found message

**Given** the user is signed in as `librarian1@demo.com`
**When** the user visits `/books/999/edit` (an id that does not exist
        or has been soft-deleted)
**Then** the API responds with `404 Not Found`
**And** an element with `role="alert"` appears with text
        "We could not find that book on our shelves."
**And** no form inputs are rendered

---

## Scenario: Members cannot reach the form

Covers FR-AUTHZ-02 on the frontend. The route guards are a UX
convenience; the backend remains the authority on role (returns 403
even if the guard is bypassed).

**Given** the user is signed in as `member01@demo.com`
**Then** the `/books` catalog header does not contain an "Add book" link
**And** the `/books/<book_id>` detail panel does not contain an
        "Edit book" link

**When** the user navigates directly to `/books/new`
**Then** the browser redirects to `/books`
**And** no request to `POST /api/v1/books` is issued

**When** the user navigates directly to `/books/<book_id>/edit`
**Then** the browser redirects to `/books`
**And** no request to `PATCH /api/v1/books/<book_id>` is issued

---

## Scenario: Unauthenticated visitors are routed to login

**Given** no user is authenticated
**When** the user visits `/books/new`
**Then** the browser redirects to `/login`
**And** `localStorage["library-auth"]` is absent or has
        `state.token = null`

**When** the user visits `/books/1/edit`
**Then** the browser redirects to `/login`

---

## Scenario: Librarians discover the form through catalog and detail

Covers the discoverability affordances added for this slice.

**Given** the user is signed in as `librarian1@demo.com`
**When** the user visits `/books`
**Then** a link named "Add book" is visible in the page header and
        points to `/books/new`

**When** the user visits `/books/<book_id>`
**Then** a link named "Edit book" is visible on the detail panel and
        points to `/books/<book_id>/edit`

---

## Scenario: Discard and Cancel return the user to safety

Covers the two secondary buttons on the form.

**Given** the user is on `/books/new` and has typed arbitrary values
        into the form
**When** the user clicks "Discard"
**Then** the browser navigates to `/books`
**And** no request to `POST /api/v1/books` is issued

**Given** the user is on `/books/<book_id>/edit` with the form
        pre-populated
**When** the user clicks "Cancel"
**Then** the browser navigates to `/books/<book_id>`
**And** no request to `PATCH /api/v1/books/<book_id>` is issued

---

## Scenario: Mobile viewport stacks the Genre and Copies fields

Covers the "Responsive strategy" from `docs/stitch_details.md` and the
single-component-responsive-variants rule.

**Given** the viewport is resized to `375 × 800` pixels
**And** the user is signed in as `librarian1@demo.com`
**When** the user visits `/books/new`
**Then** the "Genre" and "Copies" fields are stacked vertically
        (one per row)
**And** all form inputs span the full width of the form panel
**And** the "Discard" and "Add to catalog" buttons are stacked
        vertically, with "Add to catalog" above "Discard"

---

## Scenario: Desktop viewport splits Genre and Copies side by side

Mirror of the mobile scenario for the `sm+` layout.

**Given** the viewport is resized to `1280 × 800` pixels
**And** the user is signed in as `librarian1@demo.com`
**When** the user visits `/books/new`
**Then** the "Genre" and "Copies" fields share a single row in a
        two-column grid
**And** the "Discard" and "Add to catalog" buttons share a single row,
        aligned to the right edge of the form panel

---

## Execution notes

- Every scenario must run with `onUnhandledRequest: "error"` equivalence
  for any mocked harness: an unexpected API call fails the test. In
  Playwright, use `page.route('**', route => route.continue())` only for
  URLs explicitly allowed per scenario.
- The happy-path create scenario leaves a new row in the database.
  After the assertions, the harness must issue
  `DELETE /api/v1/books/<new_id>` with the librarian token so the demo
  DB stays deterministic. Soft-delete per ADR-010 removes the row from
  `GET /api/v1/books` but preserves borrowing history.
- The duplicate-ISBN scenario depends on an existing row. Either use a
  seeded ISBN or chain it after the happy-path create and reuse the
  ISBN that was just committed.
- The edit scenarios must not mutate shared seed data beyond the copies
  field; restore the original value before the scenario exits, or run
  against a book created at the start of the suite.
- Browser console assertions must ignore the automatic
  `Failed to load resource: ... 401` or `... 422` log that Chromium
  emits for any non-2xx `fetch` response. That log is **not** a
  regression.
- Allowed console noise in dev mode: Vite HMR debug, React DevTools
  info log. Anything else fails the scenario.

## Mapping to requirements

| Scenario | FR covered |
|---|---|
| The create form loads cleanly for a librarian | FR-BOOK-01, FR-AUTHZ-02 |
| Client-side validation blocks submission | FR-BOOK-01 (UI quality gate) |
| Create a book and land on its detail page | FR-BOOK-01 |
| Duplicate ISBN surfaces the server error envelope | FR-BOOK-01 (unique ISBN) |
| Edit form pre-populates with the existing book | FR-BOOK-02 |
| Save edit navigates back to the detail page | FR-BOOK-02 |
| Unknown book on edit shows a not-found message | FR-BOOK-02 |
| Members cannot reach the form | FR-AUTHZ-02 |
| Unauthenticated visitors are routed to login | FR-AUTH-04 |
| Librarians discover the form through catalog and detail | FR-BOOK-01, FR-BOOK-02 (discoverability) |
| Discard and Cancel return the user to safety | explicit 2026-04-22 decision |
| Mobile viewport stacks the Genre and Copies fields | docs/stitch_details.md responsive strategy |
| Desktop viewport splits Genre and Copies side by side | docs/stitch_details.md responsive strategy |
