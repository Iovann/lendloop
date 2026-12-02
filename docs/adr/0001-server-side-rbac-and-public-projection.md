# ADR 0001: Server-side RBAC in Convex and minimal public projection

## Status

Accepted

## Context

LendLoop exposes a public, unauthenticated toolboard at `/` alongside authenticated borrowing, tool-management, and stewardship views (`/tools`, `/my-tools`, `/requests`, `/admin`). Clerk manages authentication, while Convex stores application data and executes reads and writes.

Relying on Next.js route gating or UI-side checks alone would leave mutations and queries callable directly via Convex client endpoints, risking IDOR (Insecure Direct Object Reference) and leaking owner names, neighbourhoods, or loan history to unauthenticated callers.

## Decision

1. **Convex is the sole authorization authority.** Every authenticated query, mutation, and action calls a guard from `convex/lib.ts` (`requireUser`, `requireAdmin`, `assertToolOwner`, `assertLoanActor`) before reading or modifying target documents, deriving the actor from `ctx.auth.getUserIdentity()`.
2. **Clerk roles are mirrored in Convex (`users`).** The first verified user matching `INITIAL_ADMIN_EMAIL` (or a one-time `users.bootstrapAdmin` internal mutation) receives `role: "admin"`, and subsequent role or `trusted` changes require `requireAdmin`.
3. **Public reads are projected server-side.** `tools.listPublic` maps each record exclusively to `{ name, category }` so owner identifiers, descriptions, neighbourhoods, and availability never leave Convex on anonymous requests.

## Consequences

- UI conditions (hiding edit/delete buttons or the request button on a user's own tool) improve UX only; all enforcement is verifiable offline in `convex/backend.test.ts`.
- Any new public query or schema field that identifies a neighbour requires explicit review against the minimum-necessary rule.
