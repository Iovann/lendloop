---
name: LendLoop
description: Warm, practical tool-sharing web app — quiet neutrals, one signal accent, ruled monospace status labels
colors:
  background: "#f1f3f0"
  foreground: "#16201d"
  surface: "#f8f9f7"
  border: "#cfd6d1"
  muted-foreground: "#5b6862"
  signal: "#f05a28"
  patina: "#2e6b5c"
  rust: "#b3452c"
typography:
  display:
    fontFamily: "Barlow Condensed, sans-serif"
    fontWeight: 600
  body:
    fontFamily: "IBM Plex Sans, sans-serif"
    fontSize: "15px"
  meta:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: "14px"
rounded:
  sm: "3.6px"
  md: "4.8px"
  lg: "6px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
---

# Design System: LendLoop

## Overview

Incumbent web interface for neighbours lending tools to neighbours. Warm, practical, calm: generous whitespace, clear type, honest labels, quiet colour. `app/globals.css` and the `lendloop-ui` skill are the source of truth; this file records them for design agents. A CSS change wins over this document, which must then be refreshed.

## Colors

Semantic tokens in `@theme inline` and `:root` of `app/globals.css`: `--background`, `--foreground`, `--card`, `--border`, `--muted-foreground`, `--primary`, `--signal`, `--patina`, `--rust`. Consume them through semantic utilities (`bg-primary`, `text-muted-foreground`, `border-border`), never per-component hex values. `--signal` is reserved for the single primary action in a view. Dark mode is a second token set, not inverted colours.

## Typography

One UI family (IBM Plex Sans) with a system fallback; Barlow Condensed for headings kept below the default scale; IBM Plex Mono for status labels, dates, counts, and due dates so columns align. Body copy 15–16px, metadata never below 14px.

## Layout

4px base unit; prefer 8 / 12 / 16 / 24 / 32. Card padding 20–24px. Keep a readable max width and let lists reflow on narrow screens without horizontal scroll. Touch targets stay at least 44px.

## Elevation & Depth

No heavy drop shadows. Depth comes from 1px hairlines (`ring-1` / `border-border`) and spacing, not from layered cards or tinted panels.

## Shapes

Small radii from the `--radius` scale (6px base, smaller for nested elements). Consistent corner radius across a view; no pill-shaped status badges.

## Components

Primitives live in `components/ui/` via the shadcn CLI; LendLoop pieces compose them in `app/_components/`. `StatusMark` owns the domain state map: a monospace uppercase word with a 1px ruled underline (solid, dashed, or dotted), so state is readable without colour. `ToolCard`, `AvailabilityFilter`, `RequestRow`, `DateRangePicker`, `ConfirmDialog`, and `AutomationActivity` come before any new variant. Built-in variants and tokens beat `className` overrides.

## Do's and Don'ts

Do keep exactly one `signal` button per view, run the five designed states (loading, empty, error, success, disabled), respect `prefers-reduced-motion`, and verify the keyboard path.

Don't add gradients, glow, heavy shadows, cards inside cards, mixed icon sets, emoji in the UI chrome, sparkle icons, staggered entrance choreography, a second accent, or an animation/component library that is not already in `package.json`. Don't apply marketing-site rules (hero entrances, one section per screen, shader scenes) to app screens. External design skills are checks and references; `lendloop-ui`, `DESIGN.md`, and `PRODUCT.md` stay the authority.
