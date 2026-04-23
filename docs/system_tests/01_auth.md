# Feature: Authentication (Login / Register)

End-to-end scenarios that cover **FR-AUTH-01** (public member signup),
**FR-AUTH-02** (login), **FR-AUTH-03** (logout), and the cross-cutting
session / a11y / responsive requirements on the `/login` and `/books`
routes.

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
- A "fresh email" is any address that has never been registered (the
  harness should generate a unique one, e.g. `qa+<timestamp>@example.com`).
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

## Scenario: The login page loads cleanly

Covers the landing experience and verifies baseline accessibility and
console hygiene.

**Given** the user is not authenticated
**When** the user visits `/login`
**Then** the page renders without redirect
**And** exactly one element with `role="heading"` and level 1 is present,
        with text "The Archivist"
**And** two `role="tab"` elements are present, named "Log in" and
        "Register", with "Log in" selected
**And** the submit button is named "Sign in"
**And** the browser console contains no `error` or `warning` messages
        (Vite HMR debug logs and the React DevTools info log are
        expected and ignored)

---

## Scenario: Successful sign in redirects to the catalog

Covers FR-AUTH-02 happy path.

**Given** the user is on `/login`
**When** the user fills the "Email" field with `librarian1@demo.com`
**And** the user fills the "Password" field with `password123`
**And** the user clicks "Sign in"
**Then** a single `POST /api/v1/sessions` is issued to the API
**And** the API responds with `201 Created`
**And** the browser navigates to `/books`
**And** the header displays the logged-in user's name, "María García"
**And** `localStorage["library-auth"]` contains a JSON object whose
        `state.token` is a non-empty string
**And** `state.user.email_address` equals `librarian1@demo.com`
**And** `state.user.role` equals `librarian`

---

## Scenario: Logout clears the session

Covers FR-AUTH-03.

**Given** the user is authenticated and on `/books`
**When** the user clicks "Log out"
**Then** the browser navigates to `/login`
**And** `localStorage["library-auth"]` either is absent or has
        `state.token = null` and `state.user = null`
**And** visiting `/books` again redirects the user back to `/login`

---

## Scenario: Sign in fails with a generic message on bad credentials

Covers FR-AUTH-02 failure path and the "no-leak" rule (the message must
not reveal whether the email exists).

**Given** the user is on `/login`
**When** the user fills "Email" with `librarian1@demo.com`
**And** the user fills "Password" with an incorrect value
**And** the user clicks "Sign in"
**Then** the API responds with `401 Unauthorized`
**And** an element with `role="alert"` appears with the text
        "Invalid email or password."
**And** the URL remains `/login`
**And** no session is persisted in `localStorage`

---

## Scenario: Client-side validation blocks submission

Covers the Zod schemas co-located with the form. The test must fail if
any network request is sent.

**Given** the user is on `/login`
**When** the user fills "Email" with `not-an-email`
**And** the user fills "Password" with `short`
**And** the user clicks "Sign in"
**Then** the "Email" input has `aria-invalid="true"`
**And** an inline alert appears with the text "Enter a valid email
        address"
**And** the "Password" input has `aria-invalid="true"`
**And** an inline alert appears with the text "Password must be at
        least 8 characters"
**And** no request to `/api/v1/sessions` is issued to the API

---

## Scenario: Register as a new member

Covers FR-AUTH-01 happy path.

**Given** the user is on `/login`
**And** the user clicks the "Register" tab
**Then** a "Name" input appears before "Email" and "Password"
**And** the submit button is named "Create account"

**When** the user fills "Name" with `Test Runner`
**And** the user fills "Email" with a fresh email address
**And** the user fills "Password" with `password123`
**And** the user clicks "Create account"
**Then** a single `POST /api/v1/users` is issued to the API with body
        `{ email_address, password, name }` (flat, not wrapped)
**And** the API responds with `201 Created`
**And** the browser navigates to `/books`
**And** the header displays the name `Test Runner`
**And** `localStorage["library-auth"].state.token` is a non-empty string
**And** `localStorage["library-auth"].state.user.role` equals `member`

---

## Scenario: Register fails when the email is already taken

Covers FR-AUTH-01 duplicate-email path and verifies the server error
envelope is rendered.

**Given** the email `<existing_email>` is already registered
**And** the user is on `/login` and has selected the "Register" tab
**When** the user fills the form with `<existing_email>`, any name, and
        a valid password
**And** the user clicks "Create account"
**Then** the API responds with `422 Unprocessable Entity` and body
        `{ "errors": ["Email address has already been taken"] }`
**And** an element with `role="alert"` appears with text
        "Email address has already been taken"
**And** the URL remains `/login`
**And** the Name, Email, and Password inputs retain the submitted values
**And** no session is persisted in `localStorage`

---

## Scenario: Session survives a full page reload

Covers the Zustand `persist` middleware integration (ADR-007).

**Given** the user is authenticated and on `/books`
**When** the user triggers a full browser reload
**Then** the browser stays on `/books`
**And** the header still displays the user's name
**And** `localStorage["library-auth"]` still contains the same
        `state.token` as before the reload

---

## Scenario: Mobile viewport hides the hero panel

Covers the "Responsive strategy" from `docs/stitch_details.md` and the
single-component-responsive-variants rule.

**Given** the viewport is resized to `375 × 800` pixels
**When** the user visits `/login`
**Then** the left hero section is not visible (hidden below the `lg`
        breakpoint)
**And** the brand "The Archivist" is horizontally centered above the
        tabs
**And** the tagline "A sanctuary for the curious mind." is visible
**And** the "Log in" and "Register" tabs are visible in a pill-shaped
        group
**And** the form inputs span the full width of the viewport

---

## Scenario: Desktop viewport shows the hero panel

Mirror of the mobile scenario for the `lg+` layout.

**Given** the viewport is resized to `1280 × 800` pixels
**When** the user visits `/login`
**Then** the left column shows the gradient hero with the copy
        "A sanctuary for the curious mind."
**And** the right column shows the form panel
**And** the form panel contains exactly one `role="heading"` level 1
        ("The Archivist")

---

## Scenario: OAuth buttons are present but do nothing

Documents the explicit decision from the 2026-04-21 pass: the design's
OAuth controls are retained visually but have no backend support.

**Given** the user is on `/login`
**Then** two circular buttons are visible below an "Or continue with"
        divider
**And** both buttons have accessible names ("Continue with institution
        SSO" and "Continue with library card")
**When** the user clicks either OAuth button
**Then** no network request is issued
**And** the URL remains `/login`
**And** no session is established

---

## Execution notes

- Every scenario must run with `onUnhandledRequest: "error"` equivalence
  for any mocked harness: an unexpected API call fails the test. In
  Playwright, use `page.route('**', route => route.continue())` only for
  URLs explicitly allowed per scenario.
- Persistent storage (`localStorage`) is the contract, not an
  implementation detail: assert on the stored shape, because the
  `apiFetch` interceptor reads it directly.
- Browser console assertions must ignore the automatic
  `Failed to load resource: ... 401` log that Chromium emits for any
  non-2xx `fetch` response. That log is **not** a regression.
- Allowed console noise in dev mode: Vite HMR debug, React DevTools
  info log. Anything else fails the scenario.

## Mapping to requirements

| Scenario | FR covered |
|---|---|
| The login page loads cleanly | FR-AUTH-04 (implicit) |
| Successful sign in redirects to the catalog | FR-AUTH-02 |
| Logout clears the session | FR-AUTH-03 |
| Sign in fails with a generic message on bad credentials | FR-AUTH-02 |
| Client-side validation blocks submission | FR-AUTH-01, FR-AUTH-02 (UI quality gate) |
| Register as a new member | FR-AUTH-01 |
| Register fails when the email is already taken | FR-AUTH-01 |
| Session survives a full page reload | ADR-007 |
| Mobile viewport hides the hero panel | docs/stitch_details.md responsive strategy |
| Desktop viewport shows the hero panel | docs/stitch_details.md responsive strategy |
| OAuth buttons are present but do nothing | explicit 2026-04-21 decision (stub per user request) |
