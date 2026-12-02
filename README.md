# LendLoop

**Borrow what you need. Lend what you don't.**

Next.js App Router + TypeScript, Clerk authentication, Convex backend, n8n automations. The public
catalogue is read-only and anonymous; every write is authorized server-side in Convex.

## Local setup

Requirements: Node 22, pnpm, a Clerk application, a Convex deployment, Docker for local n8n.

1. `pnpm install`
2. Copy `.env.example` to `.env.local` and fill in the Clerk keys. `NEXT_PUBLIC_CONVEX_URL` is written
   by the Convex CLI.
3. Activate the Convex integration in the Clerk dashboard, then run `npx convex dev`. Set the
   deployment-side variables (they are not read by Next.js):

   ```bash
   npx convex env set CLERK_JWT_ISSUER_DOMAIN <your-clerk-frontend-api-url>
   npx convex env set AUTOMATION_HMAC_SECRET <shared-secret>
   npx convex env set INITIAL_ADMIN_EMAIL <your-verified-admin-email>
   ```

4. *(Optional)* Seed sample tools (`npx convex run seed:demo`) and, if your admin account already existed before setting `INITIAL_ADMIN_EMAIL`, promote it once via `npx convex run users:bootstrapAdmin '{"clerkId":"user_..."}'`.
5. `pnpm dev`

Two failure modes worth knowing: without the Clerk publishable key the app cannot start, and without
`CLERK_JWT_ISSUER_DOMAIN` on the Convex deployment `ctx.auth.getUserIdentity()` is always `null`, so
every protected function fails closed.

## Environment

- Next.js reads variables only through `lib/env.ts` (`publicEnv` / `serverEnv`).
- Convex uses the typed `env` from `convex/_generated/server`, declared in `convex/convex.config.ts`,
  with values set per deployment via `npx convex env set`.
- n8n keeps secrets in credentials; exported workflow JSON contains no secret values.

See `convex/.env.example` for the deployment-side variable names.

## Architecture

- `app/(public)/` — anonymous catalogue. Its Convex query projects `{ name, category }` only.
- `app/(app)/` — authenticated surfaces, gated by Clerk's `proxy.ts` middleware.
- `components/ui/` — shadcn primitives copied into the repo as source; `app/_components/` — domain
  components that compose them.
- `convex/` — schema, queries, mutations, internal functions, and HTTP actions for n8n.
- `n8n/` — workflow exports and Docker setup.
- `docs/` — domain glossary (`docs/glossary.md`) and architecture decision records (`docs/adr/`).

Client components subscribe with Convex hooks and call mutations directly. Server Components can read
with `fetchQuery` from `convex/nextjs`, but must pass the Clerk token or the same RBAC checks will
reject them. UI checks are cosmetic; Convex is the authority.

## Security and data minimization

- Every public write reloads its target and checks the caller: `requireUser`, `requireAdmin`,
  `assertToolOwner`, `assertLoanActor`.
- The public projection carries no owner, email, or loan history.
- Automation write-backs are verified with HMAC, a five-minute timestamp window, and replay rejection.
  The write-back patches on a stable `eventId`, so a retry updates one document instead of creating a
  second reminder.
- The overdue endpoint returns borrower Clerk IDs, not email addresses. Recipient resolution belongs
  in n8n, under a credential.
- Loan dates are epoch milliseconds in UTC; one helper defines "overdue" for the cron query and the UI.

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

The tests use `convex-test` and cover RBAC (owner allowed / non-owner rejected / admin allowed), invalid
loan transitions, active-loan deletion guards, paused tools, date overlap and concurrency, HMAC
rejection, idempotent write-back, in-app notifications, and admin bootstrap.

## Current state

- **Public catalogue (`/`)** — reads `api.tools.listPublic`, returning available tools projected server-side to `{ name, category }` only.
- **Connected views (`/tools`, `/my-tools`, `/requests`, `/admin`)** — backed by Convex queries and mutations with Clerk auth gating, category and availability filters, `Trusted lender` badges, tool editing/availability/deletion, borrow requests with overlap protection, in-app notification sheet, and admin stewardship.
- **n8n automations (`n8n/`)** — `docker-compose.yml` plus `request-notification.json`, `overdue-reminders.json`, and `error-workflow.json` wired to Convex HTTP actions with HMAC signatures, replay claim, retries, and idempotent write-backs.

To run the local n8n stack:

1. Copy `n8n/.env.example` to `n8n/.env` and set `AUTOMATION_HMAC_SECRET`, `CONVEX_SITE_URL` (your `.convex.site` HTTP Actions URL, not `.convex.cloud`), and `LENDLOOP_FROM_EMAIL`.
2. Set `AUTOMATION_HMAC_SECRET` and `N8N_WEBHOOK_URL` (`<base-url>/webhook/lendloop-request`) on the Convex deployment (`npx convex env set ...`). Use a tunnel (e.g. `cloudflared` or `ngrok`) if Convex Cloud needs to reach your local n8n instance directly.
3. Run `docker compose up -d` inside `n8n/` to start n8n (`http://localhost:5678`) and Mailpit (`http://localhost:8025`), import the three JSON workflows, and bind the credentials:
   - `Clerk API` (Header Auth): `Authorization: Bearer <CLERK_SECRET_KEY>`
   - `LendLoop SMTP` (SMTP): `host: mailpit`, `port: 1025`, TLS/auth disabled locally
4. Publish `LendLoop — Error workflow` first, select it in each main workflow's settings, open and save `LendLoop — Request notification` once in the editor so n8n assigns a `webhookId` for `/webhook/lendloop-request`, then activate both main workflows.

## What I would change for production

- Sync Clerk user deletion and role changes with a webhook instead of relying on a one-time admin bootstrap.
- Add rate limiting on the public query and on loan creation.
- Replace Mailpit in `n8n/docker-compose.yml` with a production SMTP provider.
