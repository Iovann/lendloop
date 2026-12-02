# ADR 0003: UTC epoch timestamps and single overdue definition

## Status

Accepted

## Context

Loan date ranges (`startAt`, `endAt`) are chosen in the browser, validated for overlaps in Convex, displayed in the requests UI, and evaluated daily by the n8n overdue cron job (`/automation/overdue`). Having separate overdue or date calculations in the frontend, backend queries, and n8n workflows risks off-by-timezone mismatches.

## Decision

1. **Store dates as UTC epoch milliseconds.** All loan `startAt` and `endAt` fields store UTC epoch milliseconds (`Date.parse("${yyyyMmDd}T00:00:00Z")`), and loan durations are bounded to 30 days (`validRange` in `convex/lib.ts`).
2. **Single `isOverdue` helper.** `isOverdue(loan, now)` in `convex/lib.ts` (`loan.status === "approved" && loan.endAt < now`) is the sole definition used by `loans.forMe`, `loans.allLoansPaginated`, `loans.overdue`, and `loans.overdueForAutomation`.

## Consequences

- Overdue status is consistent across the UI, Convex queries, and the `07:00 UTC` n8n cron workflow.
- Local timezone formatting remains strictly a presentation concern.
