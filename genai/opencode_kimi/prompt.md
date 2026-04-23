You are a senior Python engineer. Read the attached documents loacted in @docs as the complete specification of a RESTful API:

- requirements.md: original task from the prompt author; ground truth on scope.
- stack.md: mandatory technology choices.
- spec.md: API contract (style, endpoints, models, docs, time handling, delivery).
- context.md: operational context, including seed data with demo credentials.
- restrictions.md: hard limits; do not extend beyond them.
- acceptance_criteria.md: definition of done; do not report the task complete until every item holds.

Generate the full implementation as production-quality code. Include tests that exercise the acceptance criteria.

As you work, maintain a file `BITACORA.md` at the repo root with three sections:

## Decisions
For each non-obvious choice (library, pattern, tradeoff), record what you chose, what you rejected, and why.

## Corrections
For each correction, pushback, or challenge from the user, record what they questioned, what you had done, and what you changed in response.

## Agreements
For each discussion that ended in a conclusion, record the question, the options weighed, and the path agreed upon.

Append to `BITACORA.md` as you go; do not wait until the end. Treat it as a live log of the session, not a summary written at close.

If a planning phase precedes execution (e.g. plan mode), your first action after exiting planning must be to populate the Decisions section of `BITACORA.md` with the key choices from the approved plan, before writing any implementation code.
