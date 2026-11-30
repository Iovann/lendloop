# `app/` — Next.js App Router

## Rendering

Server Components are the default. Put `'use client'` on the smallest leaf that calls a Convex hook
(`useQuery`, `usePaginatedQuery`, `useMutation`), a Clerk hook, or handles DOM events. Keep the client
boundary at the smallest leaf that needs it rather than lifting local state to the page.

Treat Convex subscriptions as the single source of client data: no second client, no mirrored server
state, no parallel cache.

## Component layers

1. `components/ui/` — shadcn primitives, added with the CLI and owned as source. Read the added files,
   keep them close to upstream, and update with `add --dry-run` / `--diff` (never `--overwrite`
   without explicit approval).
2. `app/_components/` — LendLoop domain components (`ToolCard`, `StatusBadge`, `RequestRow`, ...).
   They compose primitives and own the domain state maps.
3. Page files — compose domain components, read data through Convex hooks, and hold no styling logic.

Run `npx shadcn@latest info` for the real aliases, primitive base (`radix` vs `base`), icon library,
and Tailwind version before advising on any component API. Before writing a UI element, run
`npx shadcn@latest docs <name>` and follow the composition rules in the `shadcn` skill: built-in
variants and semantic tokens instead of `className` overrides, `FieldGroup`/`Field` for forms,
`ToggleGroup` for the category filter, `Empty`, `Badge`, `Skeleton`, `Alert`, and `sonner` instead of
hand-rolled equivalents. Use only the official `@shadcn` registry unless the user names another one.

Route groups: `(public)` is read-only and reachable without a session; `(app)` requires Clerk. The
public tool list comes from a Convex query projected to `{ name, category }` — keep that projection
server-side so a later UI edit cannot surface an owner field.

## `useEffect` — hard guardrail

Have no effects by default. Derive values during render, compute expensive ones with `useMemo`, react
in event handlers, and let Convex subscriptions push updates.

Only three cases may use it, each justified in the PR description:

1. Subscribing to or unsubscribing from a non-React external API (browser APIs, an SDK you own).
2. Observing DOM geometry or focus via `ResizeObserver` / `IntersectionObserver` primitives React
   does not expose.
3. Driving an imperative third-party widget with no React binding.

Even then: return cleanup from the same effect, keep dependencies stable, and write state only for
values React cannot derive. The ESLint config carries a `no-restricted-syntax` guard for `useEffect`;
`grep -rn "useEffect" app` is its backstop. Justify an opt-out in the PR description, never in an inline
code comment.

## Forms and mutations

Client validation improves feedback only; Convex validators are the authority. Show server errors
next to the field that caused them. Allow optimistic updates only with a defined rollback. After a
mutation, let the subscription refresh the view instead of patching several lists by hand.

## Accessibility and visual language

Use semantic elements, labelled inputs, visible focus rings, and a complete keyboard path for every
action. Treat loading, empty, error, and success as designed states.

Use the `lendloop-ui` skill for tokens, typography, spacing, motion, and component states before
inventing a local style. Keep motion short, purposeful, and reducible with `prefers-reduced-motion`.
