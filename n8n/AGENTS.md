# `n8n/` — automations

n8n runs locally through `docker-compose.yml`. Secrets live only in n8n credentials and `.env`;
exported workflow JSON and this directory hold no secret values.

## Workflow contracts

- `request-notification.json`: Convex webhook → HMAC verification → recipient resolution →
  notification → status write-back. Fires on creation and on status change.
- `overdue-reminders.json`: daily cron → Convex HTTP action returning overdue loans → one notification
  per borrower → idempotent write-back of the reminder state.

## Rules

- Verify the shared-secret signature on receipt with constant-time comparison and a timestamp window;
  reject replays by event id before any side effect.
- Send only the fields the step needs. Resolve the recipient in n8n via the authorized Convex query
  instead of putting a borrower email in the webhook payload.
- Give every HTTP and notification node retries with backoff, and connect every workflow to an Error
  Workflow. The Error Workflow records node name, workflow id, and event id as a failed automation
  event, without the raw payload or recipient email. No failure is silent.
- Derive the idempotency key from a stable event id and patch the existing loan document; a retry must
  never create a second reminder.
- Sanitize exported JSON: strip credential ids, webhook ids, tokens, instance URLs, and any value that
  came from `.env`. Keep node parameters and structure.

Completion criterion: a fresh n8n imports each JSON, the operator re-binds credentials, no secret value
appears in the diff, and a replayed payload produces exactly one write-back. Backstop with
`grep -niE '(sk-[A-Za-z0-9]{16,}|ghp_|xox[baprs]-|BEGIN .*PRIVATE KEY)' n8n/*.json`.
