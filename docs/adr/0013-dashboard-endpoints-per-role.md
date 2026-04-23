# ADR-013: Two Dashboard Endpoints, One Per Role

## Status
Accepted

## Date
2026-04-22

## Context

FR-DASH-LIB-01 and FR-DASH-MEM-01 define two dashboards with distinct payloads. The librarian dashboard returns `total_books`, `total_borrowed`, `due_today`, and a top list of members with overdue items. The member dashboard returns the caller's own active borrowings with an `overdue` flag. FR-DASH-01 leaves the transport shape open: either a single `GET /dashboard` endpoint that branches on the authenticated role, or two endpoints, one per role. The requirement is explicit that the decision be recorded in an ADR.

The project already set its contract posture in ADR-011. Section 2 of that ADR rejects treating dashboards as REST resources and states that a dashboard endpoint "declares its own schema in `components/schemas` and serializes exactly what the UI needs". That framing is neutral on the endpoint-count question, but it closes the door on any `resource :dashboard` ceremony and on serving "a User with dashboard data" from `/users/:id/dashboard`.

A single endpoint that inspects `Current.user.role` and returns one of two shapes is possible to implement in Rails; the cost lands in three other places. First, the OpenAPI response schema becomes `oneOf: [LibrarianDashboard, MemberDashboard]`, which the rswag DSL can express but code-generation tools and humans parse less cleanly than two typed paths. Second, the controller action holds a conditional on role plus two render branches, violating the thin-controller rule from `api/CLAUDE.md` (5 to 8 lines per action, RESTful intent). Third, authorization becomes more complex: one action serving two roles means the policy has to answer "can this user see some dashboard?" rather than "can this user see this dashboard?", and a bug that returns the wrong shape for the role is silent (200 with the wrong payload) instead of loud (403).

This ADR resolves the ambiguity.

## Decision

Two endpoints, one per role, both GET, both under `/api/v1/dashboard/<role>`:

- `GET /api/v1/dashboard/librarian` returns the `LibrarianDashboard` envelope.
- `GET /api/v1/dashboard/member` returns the `MemberDashboard` envelope.

A single controller `Api::V1::DashboardsController` owns both actions (`#librarian`, `#member`). Each action is 4 to 6 lines: `authorize :<dashboard_name>, :show?`, build the serializer, render. Two headless Pundit policies guard access:

- `LibrarianDashboardPolicy#show?` returns `user.role_librarian?`.
- `MemberDashboardPolicy#show?` returns `user.role_member?`.

Both policies are plain `Struct.new(:user, :dashboard)` POROs with a single predicate; they do not inherit from `ApplicationPolicy` because there is no ActiveRecord record to guard, and this is the Pundit-documented pattern for non-AR resources. A member hitting `/dashboard/librarian` receives 403. A librarian hitting `/dashboard/member` receives 403. No cross-role reads, no role-branching inside the controller.

Routes live as explicit `get` entries in `api/config/routes.rb`, not as `resource :dashboard`, because the actions are not CRUD on a resource and any `resources :dashboard` incantation would need `only: []` plus custom member routes, which is ceremony for no gain.

## Consequences

### Positivas
- One response shape per URL. OpenAPI stays straightforward: two paths, two `$ref`s, no `oneOf`.
- Controller actions stay thin and readable. Each action serves exactly one role.
- Each policy has exactly one responsibility and one predicate. 403 is produced by the authorization layer, not by a post-hoc shape check inside the controller.
- The frontend has two typed clients it can call unconditionally for the role it is rendering; no runtime shape inspection is needed.
- Adding a third dashboard later (for example an admin view, if the role set grows) is additive: new action, new policy, new route. No conditional in existing code grows.
- Role drift is caught at the routing/authorization layer rather than silently at serialization.

### Negativas
- The FR-DASH-01 acceptance criterion says "`GET /dashboard`" verbatim. The endpoint path lands at `/api/v1/dashboard/<role>` instead. The FR is the source for the behavior set; the ADR owns the URL shape, as the FR expects. `FUNCTIONAL_REQUIREMENTS.md` is amended to name this ADR as the record of the decision.
- A caller that does not know its own role cannot ask "give me my dashboard" at a single URL. The frontend knows the authenticated user's role (it's in `AuthSuccess`) and routes to the right endpoint; this cost is absorbed there in one `if` on the client. Non-browser callers in the same position do the same check.
- Two schemas to maintain in `components/schemas` instead of one union. This is roughly the same amount of YAML; the union would need both member schemas inline anyway.

### Neutrales
- The controller file is plural (`dashboards_controller.rb`) even though each action serves a "one" dashboard. Rails convention for non-resource controllers with multiple actions is plural; the file name is a grouping, not a claim that dashboards are a resource.
- The routes are manual `get` entries. `resources :dashboards` would also work with `only: []` and custom collection routes, but it reads worse than two explicit `get` lines.

## Alternatives considered

### Alternativa A: Single `GET /dashboard` with role branching
The simplest URL shape and the one FR-DASH-01 names directly. Rejected because the response shape becomes a `oneOf`, the controller holds role conditionals, and the policy has to answer a coarser question. Every layer pays a small tax to save one URL. The FR explicitly allows two endpoints as an acceptable alternative.

### Alternativa B: `GET /users/:id/dashboard` nested under the user
REST-purist framing: a dashboard belongs to a user. Rejected because a dashboard is not a resource owned by a user; it is a view assembled for a user. `/users/:id/dashboard` invites GETs for other users' dashboards (authorization must then refuse them, a more complex policy predicate than "this role can see this kind of dashboard"), and the librarian dashboard is not even a view of a specific user. The framing is wrong.

### Alternativa C: One endpoint per metric (`/dashboard/totals`, `/dashboard/overdue_members`, `/dashboard/active_borrowings`)
Maximally granular. Rejected because the frontend would make four GETs to render one page, and the UI would flicker as each response lands. The endpoint count has to match the UI composition, not the metric count.

### Alternativa D: A singular `resource :dashboard` with `show` doing the role branching
A half-step between A and the decision. Same costs as A plus a route ceremony that claims dashboard is a singleton REST resource, which it is not. Rejected for the same reasons ADR-011 §2 rejects REST-resource framing for dashboards.

## References
- `docs/FUNCTIONAL_REQUIREMENTS.md` §9 (FR-DASH-LIB-01, FR-DASH-MEM-01, FR-DASH-01).
- `docs/adr/0011-api-request-and-response-shape.md` §2 (dashboards are not REST resources; custom envelope in `components/schemas`).
- `docs/adr/0004-authorization-with-pundit.md` (Pundit posture; `Current.user` as `pundit_user`).
- `docs/adr/0008-serializers-as-poros.md` (serializer shape for the two dashboard serializers).
- `docs/adr/0005-business-rules-placement.md` (aggregations live as model class methods, not service objects).
- `docs/plans/slice_08_dashboard.md` (plan that applies this ADR).
- `api/config/routes.rb` (where the two `get "dashboard/..."` entries land).
- `api/app/controllers/api/v1/books_controller.rb` (canonical thin-controller shape mirrored by the new controller).
