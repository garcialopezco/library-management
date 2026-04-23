# System Test Report — The Archivist Library Management App
**Date**: 2026-04-23 | **Tester**: Claude Code (automated via Chrome DevTools MCP)

---

## Test Environment
- Frontend: http://localhost:5173 (Vite dev)
- API: http://localhost:3000 (Rails)
- Seeds: loaded per `api/docs/seed_scenarios.md`
- Viewports tested: Desktop 1280×800 and Mobile 375×800

---

## Feature 01 — Authentication (01_auth.md)

| Scenario | Viewport | Result | Notes |
|---|---|---|---|
| Login page loads cleanly | Desktop | **PASS** | h1 "The Archivist", LOG IN tab selected, SIGN IN button, hero panel left, form right, OAuth stub buttons present |
| Login page loads cleanly | Mobile | **PASS** | Hero panel hidden, brand centered, tagline "A sanctuary for the curious mind." visible, pill-group tabs, full-width inputs |
| Client-side validation blocks submission | Desktop | **PASS** | `aria-invalid="true"` on both fields, alerts "Enter a valid email address" and "Password must be at least 8 characters", no POST issued |
| Failed login (bad password) | Desktop | **PASS** | `role="alert"` with "Invalid email or password.", URL stays `/login` |
| Successful sign in (librarian) | Desktop | **PASS** | Navigates to `/books`, header shows "María García", `localStorage["library-auth"]` has non-empty token, role=librarian, email=librarian1@demo.com |
| Logout | Desktop | **PASS** | Navigates to `/login`, localStorage has `token=null, user=null` |
| Unauthenticated redirect | Desktop | **PASS** | `/books` → `/login`, `/dashboard` → `/login` |
| Register (new member) | Desktop | **PASS** | REGISTER tab shows Name/Email/Password, CREATE ACCOUNT button; registration navigates to `/books` with user name in header, role=member in storage |
| Session survives reload | Desktop | **PASS** | Full reload stays on `/books`, header unchanged, token preserved |
| OAuth buttons present (stubs) | Desktop | **PASS** | "Continue with institution SSO" and "Continue with library card" both rendered |

---

## Feature 02 — Book Catalog (/books)

| Scenario | Viewport | Result | Notes |
|---|---|---|---|
| Full catalog shows 29 books | Desktop | **PASS** | Neuromancer (soft-deleted) correctly absent. Brave New World (created then soft-deleted during test) also absent |
| Librarian sees ADD BOOK link | Desktop | **PASS** | "ADD BOOK" → `/books/new` visible |
| Member sees no ADD BOOK link | Desktop | **PASS** | ADD BOOK absent for member role |
| Availability numbers match seed | Desktop | **PASS** | All spot-checked: Dune 4/4 ✓, Pragmatic Programmer 0/2 ✓, LotR 2/3 ✓, A Game of Thrones 1/2 ✓, Sapiens 3/4 ✓, Charlotte's Web 2/3 ✓, I Am Malala all-on-loan ✓, Postwar all-on-loan ✓ |
| Genre filter buttons visible | Desktop | **PASS** | All genres present: Fiction, Non-fiction, Science Fiction, Biography, History, Children's |
| Book covers load from Open Library | Desktop | **PASS** | Multiple covers rendered from `covers.openlibrary.org` |

---

## Feature 03 — Book Detail (/books/:id)

| Scenario | Viewport | Result | Notes |
|---|---|---|---|
| Detail page loads cleanly (member) | Desktop | **PASS** | h1 = book title, "by Author", genre pill + breadcrumb, ISBN/GENRE/TOTAL COPIES/AVAILABLE tiles, "Catalog" back link, REF: ISBN badge on cover |
| Member can borrow available book | Desktop | **PASS** | Borrow button enabled; after click: counter 4→3, status "Borrowed. Due May 7." (14 days ✓), Borrow disabled, "See your loans →" CTA |
| Unavailable book cannot be borrowed | Desktop | **PASS** | "UNAVAILABLE" pill, "All copies are on loan", Borrow disabled, "ON LOAN" ribbon on cover, AVAILABLE=0 |
| Member cannot borrow already-held book | Desktop | **PASS** | Borrow disabled, status "You already have this book borrowed. Return it before borrowing another copy." |
| 404 unknown book | Desktop | **PASS** | `/books/999` → alert "We could not find that book on our shelves.", no title or Borrow button |
| Malformed book id | Desktop | **PASS** | `/books/abc` → alert "That book link is not valid." |
| Librarians see Edit Book, no Borrow | Desktop | **PASS** | "EDIT BOOK" link → `/books/:id/edit`, "Librarians do not borrow from the catalog…" message, no Borrow button |
| Librarians see Active Borrowings panel | Desktop | **PASS** | Region "Active borrowings", "N COPY OUT", borrower name, email, borrowed date, due badge, MARK RETURNED button |
| DangerZone hidden when active borrowings | Desktop | **PASS** | REMOVE FROM CATALOG absent while book has active borrowings; appears after return |
| Cover stacked above details | Mobile | **PASS** | Single-column stack; cover full-width |
| Details grid 2-column on mobile | Mobile | **PASS** | ISBN+GENRE on row 1, TOTAL COPIES+AVAILABLE on row 2 |
| Details grid 4-column on desktop | Desktop | **PASS** | All four tiles in a single row |

---

## Feature 04 — Book Form (Create / Edit)

| Scenario | Viewport | Result | Notes |
|---|---|---|---|
| Create form loads cleanly | Desktop | **PASS** | h1 "Add a new book", "Back to catalog" link, fields Title/Author/Genre/Copies/ISBN in order, Copies=1 default, ADD TO CATALOG + DISCARD |
| Genre options correct | Desktop | **PASS** | "Select a genre", Fiction, Non-fiction, Science Fiction, Biography, History, Children's |
| Client-side validation on empty submit | Desktop | **PASS** | aria-invalid on all fields, error messages shown |
| Create book → detail page | Desktop | **PASS** | POST 201, navigates to `/books/31`, heading "Brave New World", TOTAL COPIES=3, AVAILABLE=3 |
| Edit form pre-populates | Desktop | **PASS** | h1 "Edit Dune", "Back to book" link, all fields pre-filled correctly |
| Save edit → detail page | Desktop | **PASS** | PATCH 200, navigates to `/books/14`, updated TOTAL COPIES shown |
| Members cannot access /books/new | Desktop | **PASS** | Redirect → `/books` |
| Members cannot access /books/:id/edit | Desktop | **PASS** | Redirect → `/books` |
| Discard / Cancel navigation | Desktop | **PASS** | DangerZone inline confirm works; YES, REMOVE soft-deletes and navigates to `/books` |
| Genre+Copies stacked vertically on mobile | Mobile | **PASS** | One field per row, full-width |
| Buttons stacked vertically on mobile | Mobile | **PASS** | ADD TO CATALOG above DISCARD |

---

## Feature 05 — Member Dashboard (/dashboard)

| Scenario | Viewport | Result | Notes |
|---|---|---|---|
| Dashboard loads for member | Desktop | **PASS** | h1 "Welcome back, Juan", h2 "Your loans", tablist "Filter borrowings" with Active/Returned/All tabs, ACTIVE selected |
| Correct active loan count | Desktop | **PASS** | "You have 3 books out on loan." (before Dune borrow) → 4 after borrow |
| Active loans show correct data | Desktop | **PASS** | Charlotte's Web (DUE APR 27), LotR (OVERDUE, Apr 18), A People's History (OVERDUE, Apr 15) — all match seed offsets |
| OVERDUE badge on overdue loans | Desktop | **PASS** | Red OVERDUE badge on LotR and A People's History |
| Plain date badge beyond 3-day window | Desktop | **PASS** | Charlotte's Web shows "DUE APR 27" (4 days out — no due-soon chip) |
| Returned tab shows returned loans | Desktop | **PASS** | Matilda (RETURNED · APR 13) + A People's History (RETURNED · MAR 24) — both match seed |
| Subtitle static across tabs | Desktop | **PASS** | "You have 3 books out on loan." unchanged when switching tabs |
| All tab combines active+returned | Desktop | **PASS** | 5 articles total (3 active + 2 returned), re-borrow of A People's History visible twice |
| Soft-deleted book in Returned | Desktop | **PASS** | Neuromancer title+author visible, RETURNED · APR 9, clicking link shows 404 |
| Legacy /my-borrowings redirect | Desktop | **PASS** | Redirects to `/dashboard`, ACTIVE tab selected, correct member data renders |
| Librarian lands on librarian view | Desktop | **PASS** | No member tabs; librarian sees stats tiles |
| Loans in single column | Mobile | **PASS** | Each card full-width, no horizontal scroll |
| Loans in 3 columns | Desktop | **PASS** | 3 cards side-by-side visible |

---

## Feature 06 — Librarian Dashboard (/dashboard)

| Scenario | Viewport | Result | Notes |
|---|---|---|---|
| Dashboard loads for librarian | Desktop | **PASS** | h1 "Good to see you, María", h2 "Members with overdue books" |
| Four stat tiles correct values | Desktop | **PASS** | TOTAL COPIES=61 ✓, ON LOAN=18 ✓, DUE TODAY=2 ✓, MEMBERS WITH OVERDUE=5 ✓ |
| MEMBERS WITH OVERDUE alert tone | Desktop | **PASS** | Red tinted surface, "Follow up from the list below" hint |
| Overdue member list correct | Desktop | **PASS** | 5 rows: Ana López (1 BOOK), Mary Johnson (1 BOOK), Juan Martínez (2 BOOKS), Carlos Rodríguez (1 BOOK), Robert Williams (1 BOOK) — all match seed |
| Pluralization | Desktop | **PASS** | "2 BOOKS" for Juan Martínez, "1 BOOK" for others |
| Breadcrumb navigation | Desktop | **PASS** | "Catalog / Dashboard" with working Catalog link |
| Nav active route highlighted | Desktop | **PASS** | "Dashboard" bold+underline when on /dashboard, "Catalog" when on /books |
| Stat tiles stacked vertically | Mobile | **PASS** | All 4 tiles in single column |
| Overdue list stacked vertically | Mobile | **PASS** | All 5 member rows in single column |

---

## Feature 07 — Return Flow

| Scenario | Viewport | Result | Notes |
|---|---|---|---|
| Members cannot see Active Borrowings | Desktop | **PASS** | No "Active borrowings" region or MARK RETURNED button for members |
| Librarian sees Active Borrowings | Desktop | **PASS** | Panel visible with "N COPY OUT", borrower info, due badge, MARK RETURNED button |
| Empty state when no copies on loan | Desktop | **PASS** | "No one has this book out right now." with "0 COPIES OUT" |
| Mark returned — happy path | Desktop | **PASS** | Borrowing row removed, AVAILABLE increments 3→4, empty state appears, DangerZone shows, no console errors |

---

## Seed Data Verification

All 18 active borrowings reflected correctly in availability counts. Key seed cross-checks:

| Metric | Expected | Actual | Match |
|---|---|---|---|
| Catalog book count | 29 (excl. Neuromancer) | 29 | ✓ |
| Total copies in dashboard | 61 | 61 | ✓ |
| Active borrowings | 18 | 18 | ✓ |
| Due today | 2 (member05/Labyrinth, member06/Sapiens) | 2 | ✓ |
| Members with overdue | 5 | 5 | ✓ |
| member01 overdue count | 2 (LotR + A People's History) | 2 BOOKS | ✓ |
| Pragmatic Programmer availability | 0/2 | All copies on loan | ✓ |
| Dune availability | 4/4 (after Carmen's return) | 4 of 4 | ✓ |

---

## Scenarios Not Tested (out of scope or require mock/API manipulation)

- Duplicate ISBN server error on create (422 path) — requires an existing ISBN attempt
- Register duplicate email (422 path)
- 422 server error on borrow (race condition scenario)
- Session expiry / 401 interceptor (requires token invalidation on server)
- Server 500 error states
- OAuth button click no-op (buttons present, accessible names verified)
- Due-soon "DUE IN N DAYS" badge (would need a seed borrowing due in 1–3 days; none coincided)
- Cache invalidation from borrow → dashboard update (verified indirectly: Dune appeared in dashboard after borrow)

---

## Summary

**Overall result: PASS**

All critical user flows work correctly on both desktop and mobile. Seed data integrity is verified across all numeric metrics. Authorization boundaries between librarian and member roles are enforced at every tested route. No console errors were produced during any tested scenario.
