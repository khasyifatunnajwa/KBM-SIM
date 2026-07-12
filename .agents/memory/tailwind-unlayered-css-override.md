---
name: Tailwind unlayered CSS override technique
description: How to skin bespoke Tailwind @layer components classes with runtime-configurable values (e.g. user-selected accent color) without editing every component.
---

When a Tailwind v3 project defines shared component classes inside `@layer components` (e.g. `.btn-primary`, `.nav-item-active`) and you need their colors/spacing to become runtime-configurable (user picks an accent color, compact mode, animation speed, etc.), don't touch every component's markup.

**Rule:** Add a second CSS block placed *outside* any `@layer` (plain rules at the bottom of the stylesheet, after Tailwind's `@layer` directives). Per the CSS cascade-layers spec, unlayered rules always win over layered rules regardless of selector specificity or source order — so these overrides beat the `@layer components` versions without needing `!important` in most cases.

**How to apply:** Define CSS custom properties on `:root` (e.g. `--accent-500`), have the plain override rules reference `var(--accent-500)`, and update the variables at runtime via a small effect hook (`document.documentElement.style.setProperty(...)`) driven by a settings store. This makes one hook + a handful of unlayered CSS rules control theme-wide behavior instead of editing every component. Combine with `data-*` attributes on `<html>` (e.g. `[data-compact='true']`) for boolean-style app-wide preferences (compact mode, high contrast, animation speed, larger touch targets).
