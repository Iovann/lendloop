# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Neighbours who lend tools to neighbours and neighbours who need a tool for a short job. The lender publishes a tool and its availability; the borrower finds it in the public catalogue and sends a borrow request.

## Product Purpose

LendLoop makes the tools already in a street borrowable instead of bought. Success is a completed loan and return, with a clear status on both sides.

## Positioning

Trust plus automatic return reminders: a visible trusted-lender signal and idempotent n8n reminders keyed to the loan, so a retried automation never sends a second reminder.

## Operating Context

- The public catalogue is read-only, anonymous, and projected to `{ name, category }`.
- Signed-in surfaces require Clerk; writes are authorized in Convex, not in the UI.
- Loan dates are epoch milliseconds in UTC; one helper defines overdue for the UI, the cron query, and the reminders workflow.

## Capabilities and Constraints

- Convex is the authority for every write; UI checks are cosmetic.
- The public projection carries no owner, email, or loan history.
- Automation write-backs are idempotent on a stable key.
- Scope is the web; there is no native mobile app.

## Brand Commitments

LendLoop. Voice: warm, practical, calm, honest labels. Visual direction is owned by the `lendloop-ui` skill; one restrained accent (`--signal`) carries meaning and does not decorate every surface.

## Evidence on Hand

`README.md` documents setup, architecture, and the current scope; `docs/glossary.md` defines domain names. No user research, testimonials, or usage data are available; future work must not fabricate them.

## Product Principles

- Trust before decoration: status stays readable without colour, and data exposure stays minimal.
- The server decides: Convex rechecks the caller on every write.
- A retry has one effect: reminders are idempotent.
- Derive state; do not mirror it in a second client cache.

## Accessibility & Inclusion

Status is readable without colour (monospace uppercase label plus ruled underline), contrast is at least 4.5:1, every action has a keyboard path and visible focus, and `prefers-reduced-motion` is honoured.
