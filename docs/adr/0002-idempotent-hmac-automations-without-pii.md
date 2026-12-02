# ADR 0002: Idempotent HMAC automations without recipient PII in webhooks

## Status

Accepted

## Context

Borrow requests, approvals/refusals, and daily overdue reminders trigger email notifications via a local n8n instance (`n8n/`). Sending borrower or owner email addresses in Convex webhook payloads or storing secrets in exported workflow JSON would expose PII in logs and risk leaking credentials. Retries in n8n or Convex could also emit duplicate emails or duplicate reminder records.

## Decision

1. **HMAC-SHA256 authentication on every boundary.** Both outbound Convex webhooks (`automation.dispatchRequestEvent`) and inbound n8n HTTP calls (`/automation/claim`, `/automation/recipient`, `/automation/overdue`, `/automation/event`) sign `${timestamp}.${payload}` using Web Crypto `crypto.subtle` and validate signatures with constant-time comparison and a 5-minute timestamp window (`verifyWebhook` in `convex/lib.ts`).
2. **Claim before side effects.** n8n calls `POST /automation/claim` keyed by a stable `eventId` (e.g. `${loanId}:requested`, `overdue:${loanId}:${YYYY-MM-DD}`). `automation.claimEvent` inserts into `automationEvents` once and returns `false` on replay so no duplicate email or overdue notification is sent.
3. **Idempotent write-back and explicit failures.** `POST /automation/event` patches the existing `automationEvents` document by `eventId` (`sent` or `failed`). All workflows bind `LendLoop — Error workflow` so failed executions record `failed` status without raw payloads.
4. **Recipient resolution inside n8n.** Convex returns only `clerkId` and loan context from `/automation/recipient` and `/automation/overdue`. n8n fetches the email address from the Clerk API using a credential bound inside n8n.

## Consequences

- Exported workflow JSON files (`n8n/*.json`) contain no secrets or personal data.
- `AUTOMATION_HMAC_SECRET` must match between Convex deployment environment variables and `n8n/.env`.
