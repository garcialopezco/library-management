# Feature: Book return (librarian)

End-to-end scenarios that cover **FR-BORROW-03** (librarian marks a
book as returned) and the dependent state changes across the book
detail page, the librarian dashboard, and the member dashboard of the
borrower.

The return flow is exposed from the book detail page
(`/books/:id`) as an "Active borrowings" panel visible only to
librarians. Each row shows the borrower, the borrowed date, a due
status badge, and a "Mark returned" button that calls
`POST /api/v1/borrowings/:borrowing_id/returns`.

## Background

- The Rails API is running at `http://localhost:3000` with seeds
  loaded.
- The React app is running at `http://localhost:5173` (Vite dev) or is
  served by the production build.
- Seeded accounts used below:
  | Email | Password | Role | Name |
  |---|---|---|---|
  | `librarian1@demo.com` | `password123` | librarian | `María García` |
  | `member01@demo.com` | `password123` | member | `Juan Martínez` |
- Each scenario starts with `localStorage` cleared (no prior session).
- The browser console is cleared at the start of each scenario.
- **Every scenario runs twice**, once per viewport:
  - **Desktop**: `1280 × 800` pixels.
  - **Mobile**: `375 × 800` pixels.
  A passing run means the suite is green on desktop **and** on mobile;
  a desktop-only pass does not count.

---

## Scenario: Members cannot see the active borrowings panel

Covers the role guard on the panel (librarian-only action).

**Given** the user is authenticated as `member01@demo.com`
**And** the user opens a book detail page for a book the member has
        borrowed
**Then** no element with text "Active borrowings" is rendered
**And** no "Mark returned" button is rendered
**And** the `Borrow` panel for members still renders (disabled when
        the member already holds the book)

---

## Scenario: Librarians see the active borrowings panel on book detail

Covers the librarian-only view.

**Given** the user is authenticated as `librarian1@demo.com`
**When** the user opens `/books/:id` for a book with at least one
        active borrowing
**Then** a `region` with accessible name "Active borrowings" is
        present
**And** the region shows the count as "N copy out" (singular) or "N
        copies out" (plural)
**And** each row shows the borrower's name, the borrower's email
        address, the borrowed date formatted as "Borrowed MMM D", a
        due-status badge, and a "Mark returned" button
**And** the due status badge reads one of: "Overdue" (red), "Due
        today" / "Due in N days" (secondary tint), or "Due MMM D"
        (plain)

---

## Scenario: Empty state when no copies are on loan

Covers the empty state of the panel.

**Given** the user is authenticated as a librarian
**When** the user opens `/books/:id` for a book where every copy is
        on the shelf
**Then** the panel shows the message "No one has this book out right
        now."
**And** the count reads "0 copies out"
**And** no "Mark returned" button is rendered

---

## Scenario: Librarian marks an active borrowing as returned

Covers FR-BORROW-03 happy path.

**Given** a librarian is on `/books/:id` for a book with an active
        borrowing held by `member01@demo.com`
**When** the librarian clicks "Mark returned" on that row
**Then** a single `POST /api/v1/borrowings/:borrowing_id/returns` is
        issued to the API
**And** the API responds with `200 OK`
**And** the row for `member01@demo.com` is removed from the panel
**And** the `AVAILABLE` tile on the same page increases by 1
**And** the browser console contains no `error` messages

---

## Scenario: The return propagates to the librarian dashboard

Covers dependent state refresh via query invalidation.

**Given** the librarian has just marked a return from `/books/:id`
**When** the librarian navigates to `/dashboard`
**Then** the "On loan" stat tile shows one fewer than before the
        return
**And** if the returned borrowing was due today, the "Due today" tile
        also decreases by 1
**And** if the returned borrowing was overdue and was the last
        overdue book for that member, the member is removed from
        "Members with overdue books"

---

## Scenario: The return propagates to the borrower's dashboard

Covers member-side freshness.

**Given** `member01@demo.com` had the returned book in their "Active
        loans"
**When** the member signs in and opens `/dashboard`
**Then** the returned book no longer appears in "Active loans"
**And** the "You have N books out on loan" counter reflects the new
        count

---

## Scenario: Server rejects a duplicate return with 422

Covers the error surface and idempotency guard.

**Given** a librarian is on `/books/:id` for a book whose only active
        borrowing has already been returned by another librarian in a
        different tab
**When** the librarian clicks "Mark returned"
**And** the API responds with `422` and body
        `{ "errors": ["Borrowing already returned"] }`
**Then** an alert with text "Borrowing already returned" renders
        inside the panel
**And** no row disappears from the panel yet (the list will refresh
        on the next navigation or refetch)

---

## Scenario: Session expiry during return

Covers the 401 logout path on the mutation.

**Given** a librarian is on `/books/:id` with the session token
        expired on the server
**When** the librarian clicks "Mark returned"
**And** the API responds with `401`
**Then** the auth store is cleared and the user is redirected to
        `/login`
**And** the `Authorization` header is no longer sent on subsequent
        requests

---

## Scenario: Mobile layout stacks the row without truncating the
        borrower

Mobile-specific visual check.

**Given** the viewport is `375 × 800`
**And** the librarian is on `/books/:id` with at least one active
        borrowing
**Then** the borrower name, email, and borrowed date stack vertically
**And** the due-status badge and "Mark returned" button sit on a
        second line below the borrower block
**And** the email address truncates with an ellipsis rather than
        forcing horizontal scroll
