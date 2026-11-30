# `convex/` — backend, schema, and RBAC

## Public surface

Files directly under `convex/` are the only modules the client may import. Helpers live in
`convex/lib/` and stay out of `app/`. `schema.ts` owns tables and indexes: every query filter or sort
has a matching index, and list views paginate instead of collecting an unbounded table.

## Authorization (criterion #1)

`convex/lib/auth.ts` owns `requireIdentity`, `requireAdmin`, and `assertOwned`. Call one of them as the
first statement of every mutation and action, before reading an argument-controlled document.

- Mirror roles from Clerk into a `userProfiles` table and read them from Convex; derive the actor and
  role from `ctx.auth`, never from a client claim.
- Anti-IDOR: load the document by id, compare its owner or borrower with the authenticated identity,
  then act. Validate every requested status transition server-side against the actor's relation to
  the loan.
- Public queries return an explicit `{ name, category }` projection with no owner fields, emails, or
  unrequested IDs.
- Grant `admin` explicitly in Convex (seed or admin action); do not infer it from an email domain.

Completion criterion: each new write has `convex-test` cases for owner-allowed, non-owner-rejected,
admin-allowed, and invalid-transition-rejected.

## Identity and time

On the first authenticated call, upsert a `userProfiles` row keyed by the Clerk identity subject.
Store loan dates as epoch milliseconds in UTC and define "overdue" once in `convex/lib/dates.ts`,
reused by the cron HTTP action and the UI. Local timezone is a display concern only.

## HTTP actions and automations

Verify HMAC before parsing the body: Web Crypto `crypto.subtle`, constant-time comparison, a timestamp
window, and replay rejection by stable `eventId`. Keep the payload minimal; resolve the recipient in
n8n through a query authorized by a service token instead of embedding an email in the webhook.

Write back with `ctx.db.patch` keyed by a stable event id so a retry updates one document instead of
inserting a second reminder. Record automation state and timestamp on the loan so the UI can show the
last activity; record a failure as failed rather than dropping it. Log event ids, loan ids, and status
transitions; keep emails, tokens, and raw webhook bodies out of logs.

## Testing

Use `convex-test` with Vitest, files named `*.test.ts`. Cover RBAC, date overlap, idempotence, and the
HMAC rejection path. Tests stay offline.

## Schema changes

Add the index in the same change as the query that needs it. Prefer `v.union(v.literal(...))` over
free strings for status and category. Any new field that can identify a person is a prompt to re-check
the minimum-necessary rule before committing it.
