# Functional Requirements

Detailed catalog of functional requirements for the Library Management System. Each requirement is atomic, testable, and traceable to the corresponding bullet in the exercise PDF.

This document is the single source of truth to begin implementation. It complements `library_management_user_story.md` (narrative and context, English, the version the panel reads) and `REQUIREMENTS_COVERAGE.md` (mapping to specs). When two documents disagree, this one wins.

## Conventions

- **Requirement ID**: `FR-<CAPABILITY>-<NN>`. For example, `FR-BORROW-03`.
- **Priority**: `MUST` (required by the PDF), `SHOULD` (implicit or strongly suggested), `NICE` (improvement not asked for).
- **Source**: exact section of the PDF that originates the requirement.
- **Acceptance criteria**: verifiable conditions a spec must validate.

## 1. Actors

| Actor | Description | Note |
|-------|-------------|------|
| Guest | Unauthenticated user | Can only sign up or log in. |
| Member | Authenticated user with role `member` | Consumes the catalog and manages their own borrowings. |
| Librarian | Authenticated user with role `librarian` | Manages the catalog and all members' borrowings. |

The role is assigned at signup. There is no role escalation in this MVP.

## 2. Capabilities

Requirements are grouped into seven capabilities:

1. Authentication and Sessions (`FR-AUTH-*`)
2. Authorization (`FR-AUTHZ-*`)
3. Book Catalog (`FR-BOOK-*`)
4. Book Search (`FR-SEARCH-*`)
5. Borrowing (`FR-BORROW-*`)
6. Returning (`FR-RETURN-*`)
7. Dashboards (`FR-DASH-*`)
8. RESTful API (`FR-API-*`)

## 3. Authentication and Sessions

### FR-AUTH-01: Public member signup
- **Priority**: MUST
- **Source**: "Users should be able to register, log in, and log out." Plus the user story: the two librarians are known members of the community, not a self-assignable role from public signup.
- **Description**: A guest creates a **member** account via `POST /api/v1/users` with `email_address`, `password`, and `name` in the JSON payload. Public signup cannot create librarians.
- **Acceptance criteria**:
  - `email_address` is unique across the system (rejected with 422 if it already exists). The column name is `email_address` following the Rails 8 authentication generator convention.
  - `password` meets the minimum length (≥ 8 characters).
  - `name` is required, between 2 and 100 characters (UTF-8). Whitespace-only values are rejected. Leading and trailing whitespace is trimmed on save. The name is immutable after signup in this MVP (no editing endpoint).
  - The resulting role is always `member`. If the client sends `role` in the payload, it is ignored (external input is never trusted for roles).
  - Successful response: `201 Created` with a session token and user data (including `name`, without password).
  - Password is never returned or logged.
- **Note**: Librarian accounts are provisioned exclusively through `db:seed`. Creating a librarian from another librarian (e.g. `POST /api/v1/librarians`) is explicitly out of MVP scope and documented in section 13.

### FR-AUTH-02: Log in
- **Priority**: MUST
- **Source**: "Users should be able to register, log in, and log out."
- **Description**: A guest posts `email_address` and `password` to `POST /api/v1/sessions` and receives a bearer token that authenticates them on protected endpoints.
- **Acceptance criteria**:
  - Correct `email_address` and `password` return `201 Created` with a token and user data.
  - Invalid credentials return `401 Unauthorized` with a generic message (does not leak whether the email exists).
  - The token is used in the `Authorization: Bearer <token>` header on subsequent requests.

### FR-AUTH-03: Log out
- **Priority**: MUST
- **Source**: "Users should be able to register, log in, and log out."
- **Description**: An authenticated user invalidates their active token via `DELETE /api/v1/session`, which destroys the server-side `Session` record backing the bearer token.
- **Acceptance criteria**:
  - `DELETE /api/v1/session` returns `204 No Content`.
  - After logout, the same token returns `401` on protected endpoints.

### FR-AUTH-04: Endpoint protection
- **Priority**: MUST
- **Source**: Implied by "Authentication and Authorization".
- **Description**: Every endpoint except `POST /api/v1/users` (signup) and `POST /api/v1/sessions` (login) requires authentication.
- **Acceptance criteria**:
  - Request without a token or with an invalid token returns `401 Unauthorized`.
  - Request with a token for a non-existent user (e.g. user was deleted) returns `401`.

## 4. Authorization

### FR-AUTHZ-01: Two supported roles
- **Priority**: MUST
- **Source**: "Two types of users: Librarian and Member."
- **Description**: The user model persists a `role` field with values `librarian` or `member`.

### FR-AUTHZ-02: Only librarians manage the catalog
- **Priority**: MUST
- **Source**: "Only Librarian users should be able to add, edit, or delete books."
- **Acceptance criteria**:
  - A member attempting `POST /books`, `PATCH /books/:id`, or `DELETE /books/:id` receives `403 Forbidden`.
  - A guest attempting the same receives `401 Unauthorized` (authentication fails before authorization).

### FR-AUTHZ-03: Only librarians mark returns
- **Priority**: MUST
- **Source**: "Librarian users can mark a book as returned."
- **Acceptance criteria**:
  - A member attempting to mark a return receives `403 Forbidden`, even if the borrowing is theirs.

### FR-AUTHZ-04: Members see and manage only their own borrowings
- **Priority**: SHOULD
- **Source**: Implied by the separation of dashboards.
- **Acceptance criteria**:
  - A member querying the detail of another member's borrowing receives `404 Not Found` (preferred over `403` to avoid leaking existence).
  - Librarians can view any borrowing.

## 5. Book Catalog

### FR-BOOK-01: Create book
- **Priority**: MUST
- **Source**: "Ability to add a new book with details like title, author, genre, ISBN, and total copies."
- **Description**: A librarian creates a book by providing `title`, `author`, `genre`, `isbn`, and `total_copies`.
- **Acceptance criteria**:
  - All fields are required.
  - `total_copies` is an integer ≥ 1.
  - `isbn` is unique in the catalog. A duplicate returns `422`.
  - `isbn` has a valid format (10 or 13 alphanumeric characters; pragmatic validation, no exhaustive check-digit verification).
  - Successful response: `201 Created` with the full book.
  - On creation, `available_copies = total_copies`.

### FR-BOOK-02: Edit book
- **Priority**: MUST
- **Source**: "Ability to edit and delete book details."
- **Acceptance criteria**:
  - A librarian can update `title`, `author`, `genre`, `isbn`, `total_copies`.
  - If `total_copies` decreases below the number of currently borrowed copies, the request is rejected with `422` (active borrowings cannot be "lost").
  - Successful response: `200 OK` with the updated book.

### FR-BOOK-03: Remove book (soft delete)
- **Priority**: MUST
- **Source**: "Ability to edit and delete book details." Plus the pain point from the user story: *"rows get deleted by accident and the history disappears with them"*. Borrowing history must survive a book being removed.
- **Description**: A librarian removes a book from the catalog via soft delete. The record persists in the database with `discarded_at` set; it stops appearing in the catalog and search, but remains referenceable by historical borrowings.
- **Acceptance criteria**:
  - `DELETE /books/:id` sets `discarded_at = now` and returns `204 No Content`.
  - Books with `discarded_at != null` do not appear in `GET /books` or `GET /books/:id` (returns `404`).
  - Associated borrowings (active or returned) remain intact; the member still sees the book in their history even if it is no longer in the catalog.
  - A book with active borrowings cannot be removed: the request is rejected with `422`.
  - There is no public endpoint to reactivate a soft-deleted book (kept in backlog).
- **Decision**: Soft delete is preferred over hard delete to preserve history. The rationale goes in the corresponding ADR.

### FR-BOOK-04: List books
- **Priority**: SHOULD
- **Source**: Implied by "search" and the dashboard.
- **Acceptance criteria**:
  - `GET /books` returns a list with `title`, `author`, `genre`, `isbn`, `total_copies`, `available_copies`.
  - Accessible to authenticated members and librarians.
  - The list has a stable ordering (for example `title ASC`).

### FR-BOOK-05: Show book detail
- **Priority**: SHOULD
- **Source**: Implied by CRUD and UI.
- **Acceptance criteria**:
  - `GET /books/:id` returns the book with the fields from FR-BOOK-04.
  - A non-existent book returns `404`.

## 6. Book Search

### FR-SEARCH-01: Search by title, author, or genre
- **Priority**: MUST
- **Source**: "Users should be able to search for a book by title, author, or genre."
- **Acceptance criteria**:
  - `GET /books?title=<q>` filters by case-insensitive partial match on the title.
  - `GET /books?author=<q>` filters by case-insensitive partial match on the author.
  - `GET /books?genre=<q>` filters by case-insensitive exact match on the genre.
  - All three parameters are combinable (applied with AND).
  - A search with no results returns `200 OK` with an empty array (not an error).
  - A request with no filters returns the full list.

## 7. Borrowing

### FR-BORROW-01: Create borrowing
- **Priority**: MUST
- **Source**: "Member users should be able to borrow a book if it's available."
- **Description**: A member creates a borrowing for a specific book.
- **Acceptance criteria**:
  - `POST /borrowings` with `book_id` creates the borrowing on behalf of the authenticated member.
  - The member cannot specify `user_id` on the borrowing. It is taken from the token (no mass assignment).
  - Successful response: `201 Created` with the borrowing.
  - Librarians may or may not use this endpoint; in this MVP only members create borrowings for themselves.

### FR-BORROW-02: Availability required
- **Priority**: MUST
- **Source**: "Member users should be able to borrow a book if it's available."
- **Acceptance criteria**:
  - If `available_copies = 0`, the system rejects the borrowing with `422` and a clear message.
  - On successful creation, `available_copies` decreases by 1.

### FR-BORROW-03: No simultaneous duplicates
- **Priority**: MUST
- **Source**: "They can't borrow the same book multiple times."
- **Interpretation**: Read as "they cannot hold two active borrowings of the same book at the same time". A member can borrow the same book again after returning it.
- **Acceptance criteria**:
  - If the member already has an active (non-returned) borrowing of the same book, the request is rejected with `422`.
  - If the previous borrowing was already returned, a new one is allowed.

### FR-BORROW-04: Borrow and due dates
- **Priority**: MUST
- **Source**: "The system should track when a book was borrowed and when it's due (2 weeks from the borrowing date)."
- **Acceptance criteria**:
  - `borrowed_at` is set at creation time, using the server timestamp (not the client's).
  - `due_date = borrowed_at + 14 days`.
  - `due_date` is not configurable in this MVP.

### FR-BORROW-05: Borrowing state
- **Priority**: SHOULD
- **Source**: Implied by dashboards and the return flow.
- **Description**: A borrowing has two explicit states: `active` (not returned) and `returned`. It can additionally be `overdue` (derived: `active` with `due_date < today`).
- **Acceptance criteria**:
  - `returned_at` is `null` while the borrowing is active.
  - `returned_at` is set when a librarian marks the return (FR-RETURN-01).
  - `overdue` is computed at read time, never persisted.

### FR-BORROW-06: Concurrency on the last copy
- **Priority**: SHOULD
- **Source**: Good practice under "RESTful API with proper status codes".
- **Description**: Two members borrowing the last copy at the same time must result in exactly one borrowing created.
- **Acceptance criteria**:
  - The system uses a documented concurrency strategy (pessimistic lock on the book row, or DB-level constraint with retry).
  - The specific decision is documented in an ADR.

### FR-BORROW-07: List borrowings with accessible history
- **Priority**: MUST
- **Source**: User story: a member must be able to see their borrowing history even if the book has been removed from the catalog.
- **Acceptance criteria**:
  - `GET /borrowings` for a member returns all of that member's borrowings, both active and returned.
  - `GET /borrowings` for a librarian returns all borrowings in the system.
  - Each borrowing includes book data (title, author, ISBN) even if the book is soft-deleted. The response does not fail because a book is discarded.
  - Supports an optional `?status=active|returned` query param to filter.
  - A member never receives another member's borrowings (this holds with filters applied too).

## 8. Returning

### FR-RETURN-01: Mark borrowing as returned
- **Priority**: MUST
- **Source**: "Librarian users can mark a book as returned."
- **Acceptance criteria**:
  - `POST /borrowings/:borrowing_id/returns` transitions the state to `returned` and sets `returned_at`.
  - Only librarians can execute this action (see FR-AUTHZ-03).
  - The book's `available_copies` increases by 1.
  - Successful response: `200 OK` with the updated borrowing.

### FR-RETURN-02: Defensive idempotency
- **Priority**: SHOULD
- **Source**: Good practice under "proper status codes".
- **Acceptance criteria**:
  - Attempting to mark return on a borrowing that is already returned returns `422` with a clear message.
  - `available_copies` is not modified in that case.

## 9. Dashboards

### FR-DASH-LIB-01: Librarian dashboard
- **Priority**: MUST
- **Source**: "A dashboard showing total books, total borrowed books, books due today, and a list of members with overdue books."
- **Acceptance criteria**:
  - `GET /dashboard` for a librarian returns:
    - `total_books`: sum of `total_copies` across all kept (non-discarded) books. Counts physical copies in the inventory, not distinct titles; parallels `total_borrowed`, which counts active borrowings (copies out) rather than titles.
    - `total_borrowed`: number of active borrowings.
    - `due_today`: number of borrowings with `due_date == today`.
    - `members_with_overdue`: list of members with at least one overdue borrowing, including `name`, `email_address`, and count of overdue items.

### FR-DASH-MEM-01: Member dashboard
- **Priority**: MUST
- **Source**: "A dashboard showing books they've borrowed, their due dates, and any overdue books."
- **Acceptance criteria**:
  - `GET /dashboard` for a member returns only their active borrowings, with `book`, `borrowed_at`, `due_date`, and an `overdue` flag.
  - A member never sees other members' borrowings.

### FR-DASH-01: Same endpoint, role-specific response
- **Priority**: SHOULD
- **Description**: A single `GET /dashboard` endpoint responds with the payload matching the authenticated user's role. An acceptable alternative is two separate endpoints (`/dashboard/librarian` and `/dashboard/member`). The final decision is documented in an ADR.

## 10. RESTful API

### FR-API-01: RESTful endpoints
- **Priority**: MUST
- **Source**: "Develop a RESTful API that allows CRUD operations for books and borrowings."
- **Minimum endpoints**:
  - Auth: `POST /users` (signup), `POST /sessions` (login), `DELETE /session` (logout)
  - Books: `GET /books`, `POST /books`, `GET /books/:id`, `PATCH /books/:id`, `DELETE /books/:id`
  - Borrowings: `GET /borrowings`, `POST /borrowings`, `GET /borrowings/:id`, `POST /borrowings/:borrowing_id/returns`
  - Dashboard: `GET /dashboard`
- **Acceptance criteria**:
  - Resource names are plural and in English.
  - The API is versioned under a prefix (`/api/v1/...`) to demonstrate design judgment.

### FR-API-02: Correct status codes
- **Priority**: MUST
- **Source**: "Ensure proper status codes and responses for each endpoint."
- **Acceptance criteria**:
  - `200 OK` for successful GET and PATCH.
  - `201 Created` for POST that creates a resource.
  - `204 No Content` for successful DELETE and logout.
  - `401 Unauthorized` for missing or invalid token.
  - `403 Forbidden` for role-based permission failures.
  - `404 Not Found` for non-existent resources or resources outside the user's scope.
  - `422 Unprocessable Entity` for validation or business rule violations.

### FR-API-03: Consistent error format
- **Priority**: SHOULD
- **Acceptance criteria**:
  - Error responses return JSON with a uniform shape. Example: `{ "errors": ["No copies available"] }`.
  - No error exposes stack traces or internal details (in production).

### FR-API-04: Spec coverage
- **Priority**: MUST
- **Source**: "Testing should be done with RSPEC. Spec files should be included for all the requirements above."
- **Acceptance criteria**:
  - Every requirement flagged as MUST is covered by at least one RSpec spec.
  - The exact requirement-to-spec mapping lives in `REQUIREMENTS_COVERAGE.md`.
  - The suite passes fully green before delivery.

## 11. Cross-cutting business rules

These rules are domain invariants. Any endpoint that touches them must respect them.

- **BR-01**: `available_copies` is never negative nor greater than `total_copies`.
- **BR-02**: An active borrowing always points to a real copy (if `available_copies + active_borrowings_count == total_copies`, inventory is consistent).
- **BR-03**: `returned_at` is set only once and never unassigned.
- **BR-04**: `due_date` is immutable after the borrowing is created.
- **BR-05**: A user's role is immutable in the MVP (no promotion or demotion).

## 12. Borrowing state machine

```
       POST /borrowings
            │
            ▼
       ┌─────────┐
       │ active  │  (returned_at = null)
       └─────────┘
            │
            │  POST /borrowings/:borrowing_id/returns   (librarian only)
            ▼
       ┌──────────┐
       │ returned │  (returned_at = now)
       └──────────┘
            │
            │  any subsequent POST /returns ⇒ 422
            ▼
         (terminal)
```

The `overdue` state is derived: an `active` borrowing with `due_date < today`. It is not persisted; it is computed at read time.

## 13. Out of scope

Aligned with `library_management_user_story.md`. Explicitly NOT implemented:

- Email or SMS notifications.
- Reservations of borrowed books.
- Late fees.
- Public catalog without authentication.
- Bulk import or export (CSV, Excel).
- Additional roles (admin, contributor).
- Multi-tenancy.
- Changing a user's role after signup.
- Endpoint to create librarians from another librarian. The two librarians are provisioned via seeds; API-based promotion is future work.
- Optimistic locking on concurrent book edits. Row-level DB transactions are sufficient for this MVP; if concurrency grows, Rails' `lock_version` can be added.
- Reactivating soft-deleted books from the API.
- Advanced pagination and sorting (acceptable if the seed dataset is small; documented as backlog).

## 14. Traceability to the exercise PDF

| PDF bullet | Functional requirements that cover it |
|------------|----------------------------------------|
| Register, log in, log out | FR-AUTH-01, FR-AUTH-02, FR-AUTH-03 |
| Two types of users: Librarian and Member | FR-AUTHZ-01 |
| Only Librarian can add, edit, delete books | FR-AUTHZ-02 |
| Add a new book (title, author, genre, ISBN, total copies) | FR-BOOK-01 |
| Edit and delete books | FR-BOOK-02, FR-BOOK-03 |
| Search by title, author, or genre | FR-SEARCH-01 |
| Member can borrow if available, no duplicates | FR-BORROW-01, FR-BORROW-02, FR-BORROW-03 |
| Track borrowed_at and due_date (2 weeks) | FR-BORROW-04 |
| Librarian can mark a book as returned | FR-RETURN-01, FR-AUTHZ-03 |
| Librarian dashboard (totals, due today, overdue members) | FR-DASH-LIB-01 |
| Member dashboard (their borrowings, due dates, overdue) | FR-DASH-MEM-01, FR-BORROW-07 |
| RESTful API with CRUD and proper status codes | FR-API-01, FR-API-02, FR-API-03 |
| Tests with RSPEC, spec files per requirement | FR-API-04 |

## 15. MVP "done" criteria

The project is ready to deliver when:

1. All MUST requirements are implemented and backed by green specs.
2. Seeds align with the scale from the user story (a representative subset sized for a live demo, not a production load):
   - **2 librarians**: `librarian1@demo.com` and `librarian2@demo.com`, both with password `password123`. Matches the two part-time librarians in the scenario.
   - **12 members**: `member01@demo.com` through `member12@demo.com`, all with password `password123`.
   - **30 books** distributed across 6 genres (Fiction, Non-fiction, Science Fiction, Biography, History, Children's), some with multiple copies (`total_copies` ranging from 1 to 4) to give the inventory texture.
   - **At least 1 book with `available_copies = 0`** to demonstrate the 422 from FR-BORROW-02 during the demo.
   - **At least 1 soft-deleted book with historical borrowings** to demonstrate FR-BOOK-03 and prove history survives.
   - **Borrowing distribution** that makes the librarian dashboard visually interesting:
     * 2 overdue (one 5 days late, one 15 days late), belonging to different members.
     * 2 due today, so the "due today" card shows `> 0` regardless of demo date.
     * 3 active within the loan window, at different stages of the 14-day cycle.
     * 4 already returned (with `returned_at` populated) to verify history survives and the member dashboard reflects the past.
   - Total ≥ 11 borrowings distributed across ≥ 6 members, so some have several borrowings and others have none. This allows the member dashboard to demonstrate varied states.
3. The README documents demo credentials and reproducible setup steps.
4. The cross-cutting business rules (section 11) are protected by explicit specs.
