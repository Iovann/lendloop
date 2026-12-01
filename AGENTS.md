# LendLoop — agent guide

Next.js App Router + TypeScript, Clerk authentication, Convex backend, n8n automations (local Docker),
shadcn/ui primitives copied into the repo as source. Authorization is criterion #1: enforced in Convex
on every write, never in the UI alone.

## Layout

- `app/` — routes, server components, client leaves → see `app/AGENTS.md`
- `convex/` — schema, queries, mutations, actions, HTTP actions → see `convex/AGENTS.md`
- `n8n/` — workflow JSON, docker-compose, automation contracts → see `n8n/AGENTS.md`
- `docs/` — ADRs (why a choice was made) and the domain glossary

Subdirectory guides are read when work enters that directory. The scaffold creates `package.json`,
`.env.example`, and `docs/glossary.md`: commands come from the scripts in `package.json`, environment
variable names from `.env.example`, and domain names from the glossary. If one of those targets is
missing, create it before relying on the pointer. Secret values are never in the repo.

`PRODUCT.md` and `DESIGN.md` (Impeccable) record product truth and the incumbent visual system; the
`lendloop-ui` skill remains the authority for how LendLoop screens look. Impeccable checks and the
`design-taste-frontend` browser passes are allowed; their visual-direction workflows and marketing-site
house rules are not for LendLoop app screens without an explicit redesign request. External skills
never introduce a token, icon set, or library absent from `app/globals.css`, `components/ui/`, or
`package.json`. Those skills are installed locally and ignored by git; the optional detector, when
present, runs as `.opencode/skills/impeccable/scripts/impeccable detect app components`.

Read Next.js variables only through `lib/env.ts` (`publicEnv` / `serverEnv`). Convex functions read
the typed `env` exported by `convex/_generated/server`, declared in `convex/convex.config.ts`. No
other `process.env` reads.

## Non-negotiables

1. **Server-side RBAC.** Every Convex write reloads its target and checks the caller. Treat the UI
   check as cosmetic; Convex is the authority.
2. **Minimum necessary data.** The public page projects `{ name, category }` only — no owner, no
   email, no loan history. Webhook payloads carry no recipient PII.
3. **Secrets stay out.** Keep them in `.env` and n8n credentials; source and exported workflow JSON
   hold no secret values.
4. **Idempotent write-backs.** Every automation writes against a stable key; a retry produces one
   effect, never a second reminder.
5. **Derive, don't sync.** `useEffect` has three allowed cases listed in `app/AGENTS.md`; anything
   else is computed during render or driven by Convex subscriptions and user events.
6. **Typed at the boundary.** Every public Convex function declares its validators. Keep `any`,
   `@ts-ignore`, and unvalidated webhook bodies out of the codebase.
7. **UTC everywhere.** Store loan dates as epoch milliseconds in UTC; one helper defines "overdue"
   for the cron query, the UI, and the reminders workflow.

## Auth wiring (Clerk ↔ Convex)

`convex/auth.config.ts` and `convex/convex.config.ts` are what make `ctx.auth.getUserIdentity()`
work. Without the Clerk issuer domain set on the Convex deployment, every protected function sees
`null` and fails closed. Sync both configs with `npx convex dev` / `npx convex deploy`.

On Next.js 16 the Clerk middleware file is `proxy.ts`, not `middleware.ts`. `ClerkProvider` sits
inside `<body>`; `ConvexProviderWithClerk` sits in the client component `app/providers.tsx`. Gate UI
with Convex's `Authenticated` / `useConvexAuth()`, which wait for token validation; Clerk's
`useAuth()` alone can render too early. With `cacheComponents: true`, wrap any Server Component that
reads auth in `<Suspense>`.

Server-side reads use `fetchQuery` / `fetchMutation` from `convex/nextjs` with the Clerk token;
without it the same RBAC checks fail. Prefer Convex subscriptions for reactive views.

## Workflow for any non-trivial change

1. Restate the requested behavior and the affected domain objects in one sentence.
2. Read the relevant `AGENTS.md` in the touched directory before editing.
3. Implement in thin slices: schema → Convex function → UI → automation → docs.
4. Verify with the `typecheck`, `lint`, and `test` scripts in `package.json`. For any new write,
   prove owner-allowed, non-owner-rejected, and admin-allowed with `convex-test`. Backstop the diff
   with `grep -rniE '(sk-[A-Za-z0-9]{16,}|ghp_|xox[baprs]-|BEGIN .*PRIVATE KEY)' --include='*.ts' --include='*.tsx' --include='*.json' --exclude-dir=node_modules .`
5. Report files changed, verification results, and anything deliberately left open.

Completion criterion: the behavior is covered by a test, the three checks are green, the diff holds
no secret value, and no unrelated file entered it.

## Delivery discipline

- One concern per commit. Commit only when explicitly asked.
- Prefer existing dependencies; check `package.json` before adding one.
- Name code after domain concepts from `docs/glossary.md`; explain non-obvious decisions in an ADR,
  not in inline code comments.
- If a check cannot be run, say so explicitly rather than reporting success.
- When a requirement is ambiguous, ask before picking an interpretation.
