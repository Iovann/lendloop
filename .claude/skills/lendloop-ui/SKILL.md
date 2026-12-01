---
name: lendloop-ui
description: Build or restyle LendLoop screens and components with the project visual language — tokens, typography, spacing, motion, component states and accessibility. Use when creating UI in app/, including tool cards, availability filters, borrow request flows, status badges, dashboards and empty/error states.
---

# LendLoop UI

Rendering rules and the `useEffect` guardrail live in `app/AGENTS.md`. This skill covers only the
visual layer: how a LendLoop screen looks, feels, and behaves for a person using it.

## Direction

Warm, practical, calm. This is neighbours lending tools to neighbours, so the interface should feel
trustworthy and human rather than corporate. Favour generous whitespace, clear type, honest labels,
and quiet colour. A restrained accent carries meaning; it does not decorate every surface.

## Tokens are the single source of truth

shadcn owns the primitive tokens (`--background`, `--foreground`, `--primary`, `--muted`,
`--destructive`, `--border`, `--ring`, ...) in `tailwindCssFile` from `components.json`, declared
under `@theme inline` with Tailwind v4. Consume them through semantic utilities — `bg-primary`,
`text-muted-foreground`, `text-destructive`. LendLoop status tokens (`--status-overdue`,
`--status-trusted`, ...) are added in that same stylesheet, never as per-component hex values.

`className` is for layout only. Use built-in variants first, then semantic tokens, then CSS variables.
Use `gap-*` instead of `space-y-*`, `size-*` for equal dimensions, `truncate`, `cn()` for conditional
classes, and no manual `dark:` colour overrides. Start from a warm neutral base with one confident
accent; record the values once in the stylesheet.

## Type

One legible UI family with a system fallback. Keep headings tight and lower than the default scale;
set body copy at 15–16px and metadata no smaller than 14px. Use tabular figures for dates, counts,
and due dates so columns align.

## Layout and spacing

A 4px base unit; reach for 8 / 12 / 16 / 24 / 32 before inventing a value. Card padding 20–24px.
Keep a readable max content width and let lists reflow on narrow screens without horizontal scroll.
Interactive targets stay at least 44px on touch.

## Status is never colour alone

Domain states are `available`, `on loan`, `requested`, `approved`, `refused`, `returned`, `overdue`,
and `trusted lender`. One `StatusMark` in `app/_components/` owns the mapping: a monospace uppercase
word with a 1px ruled underline — solid, dashed, or dotted. No coloured dots, no pill: the rule
carries the state, so the label stays readable without colour. Contrast stays at least 4.5:1.

## House grammar

Keep the same codes in every connected view: 1px hairlines (`ring-1` / `border-border`), monospace
uppercase badges, no heavy drop shadows, and exactly one `signal` button per view. Every other
action stays `outline` or `ghost`. A card's click target opens a drawer with the full record; the
list itself stays scannable and never carries owner details in its compact rows.

## Motion

150–250ms, ease-out, transform and opacity only. Motion explains a change of state or space; it does
not announce itself. No staggered entrance choreography on data lists. Honour
`prefers-reduced-motion` by removing transitions, not by removing information.

## Interaction feel

Respond on pointer-down, not on release: press feedback (`active:` styles) must land in the same
frame. Keep transitions interruptible — start from the current on-screen value, so never lock input
during a transition. For gesture-driven UI, use a critically damped spring (damping `1.0`, response
`0.3`–`0.4`); reserve bounce (`~0.8`) for flicks that carried momentum. Tracking is size-specific:
negative and tight on large display text, near zero on body copy. Keep tap targets at least 44px.
Reduced motion swaps movement for a short opacity/colour cross-fade; reduced transparency removes
decorative translucency rather than leaving unreadable glass.

## Designed states checklist

Every data view has all of these shaped before it ships:

- loading — `Skeleton` matching the final layout, not a centred spinner replacing content
- empty — `Empty` with title, description, and the action that fills it
- error — `Alert` with retry; `toast.error` for background failures
- success — `toast.success` confirmation that does not block the next action
- disabled — explains why an action is unavailable

## Reusable pieces

Primitives come from `components/ui/` via the shadcn CLI; domain pieces live in `app/_components/`.
Reach for these before building another variant: `ToolCard` (full `Card` composition),
`AvailabilityFilter` (`ToggleGroup`), `StatusMark` (ruled mono label), `RequestRow` (`Table`/`Item`),
`DateRangePicker` (`Calendar` + `Popover`), `ConfirmDialog` (`AlertDialog`), and `AutomationActivity`
for the "Reminder sent 2 days ago" note. Run `npx shadcn@latest docs <component>` before writing each
one and follow the `shadcn` skill's composition rules (groups, titles on overlays, form fields, icons).

## External design skills

`lendloop-ui`, `DESIGN.md` and `PRODUCT.md` are the authority. Impeccable (`audit`, `polish`, `critique`,
`document`, and its mechanical detector) and `design-taste-frontend` (browser checks at 1440/768/390)
are checks and references, not directions. Do not run Impeccable `new-work`, `bolder`, `overdrive`,
`generate` or the Taste Skill's marketing-site house rules on LendLoop screens without an explicit
redesign request. No external skill may introduce a token, icon set, library, or shadow that is not
already in `app/globals.css`, `components/ui/`, or `package.json`.

## Acceptance criterion

Before calling a screen done: keyboard path complete, focus visible, inputs labelled, status readable
without colour, reduced motion respected, all five states present, no hardcoded colour or spacing
value, and no hand-rolled equivalent of an existing shadcn primitive.
