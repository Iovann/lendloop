# LendLoop glossary

Names used in code, Convex tables, and automation contracts. Prefer these words over UI-only labels.

## Tool

A neighbour's item offered for lending. Convex table `tools`. Fields: `name`, `category`, `condition`,
`description`, `neighborhood`, `availability`, `ownerId`. The public catalogue exposes only `name`
and `category`.

## Lender / Owner

The user who listed a tool (`ownerId`). Only the owner may edit or delete the listing, toggle its
availability between `available` and `maintenance`, or approve/refuse a request on it. Either the
owner or the borrower may mark an approved loan returned.

## Borrower

The user who requests a tool for a date range (`borrowerId`). A borrower may create a request on an
available or lent-out tool (for non-overlapping dates), see its status, and mark an approved loan
returned. A borrower cannot borrow their own tool.

## Loan request

A request to borrow one tool between `startAt` and `endAt` (epoch milliseconds, UTC). Convex table
`loans`: `toolId`, `ownerId`, `borrowerId`, `startAt`, `endAt`, `status`. Two active requests on the
same tool may not overlap.

## Loan status

`pending` → `approved` / `refused` → `returned`. Transitions are validated in Convex against the
actor's relation to the loan. Approved loans put the tool in `lent_out`; returning it restores
`available`.

## Availability

`available`, `lent_out`, or `maintenance`. Shown in connected views as a ruled monospace label via
`StatusMark`, never as a coloured dot on the public page.

## Trusted Lender

A user explicitly trusted by an admin (`users.trusted`). It is a grant, not derived from email or
loan count.

## Overdue

An approved loan whose `endAt` is before the current time. One helper in `convex/lib.ts` defines it
for the cron query and the UI.

## Automation event

A record of a notification attempt in `automationEvents`, keyed by a stable `eventId` (`request` or
`reminder`, `sent` or `failed`). A retried write-back patches the same document rather than inserting
another one.

## Reminder

The daily n8n notification to a borrower of an overdue loan. It carries a Clerk identifier, not an
email address; the recipient is resolved in n8n using a credential.
