# SAWN Design System — Phase 1 Foundation

## Purpose

This is the single visual foundation for the public website and authenticated
workspace. Extend the Tailwind tokens in `src/index.css` and the primitives in
`src/components/ui`; do not create page-local design systems.

## Tokens

| Concern | Approved token / value | Use |
| --- | --- | --- |
| Brand ink | `navy` / `#111B36` | Product identity, high-emphasis public surfaces |
| Primary action | `primary` / `#2563EB` | Primary buttons, links, selected controls, focus |
| Accent | `accent` / `#06B6D4` | Supporting highlights only, never sole status signal |
| Canvas | `background` / `#F4F6FA` | Application and public-page backgrounds |
| Surface | `surface` / white | Cards, tables, dialogs and form surfaces |
| Neutrals | `text`, `text-muted`, `border`, `surface-soft` | Copy, dividers and quiet structure |
| Feedback | `success-*`, `warning-*`, `danger-*`, `info-*` | Status and feedback families; use semantic names only |

Existing aliases remain for compatibility. New components must use semantic
tokens rather than literal colour utilities.

## Typography and layout

- Inter is used for Latin content; IBM Plex Sans Arabic is used whenever
  `html[lang="ar"]`. Both are loaded in `index.html`.
- Base copy is 14–16px; headings use the existing `text-lg` through
  `text-3xl` scale. Do not apply tracking to Arabic copy.
- Use Tailwind's 4px spacing scale. For common internals use
  `spacing-control-x/y`, `spacing-card`, and `spacing-section`.
- Controls use 8px radius; cards/tables use 12px; dialogs use 16px. Use the
  named radius and shadow tokens, not custom one-off values.

## Component standards

| Component | Standard |
| --- | --- |
| Button / IconButton | Use `Button`; primary for one main action, secondary for alternatives, destructive only after confirmation. Loading disables interaction. |
| Inputs | Use `FormField` with `Input`, `Select`, or `Textarea`; visible label, validation message, disabled/read-only state, and logical start/end spacing. |
| Cards | Start with `ds-card`; interactive cards add `ds-card-interactive`. |
| Badges | Use semantic status/role badge primitives and never colour alone to convey a status. |
| Tables | Use `DataTable`; preserve responsive overflow, skeleton, empty/error/retry states, and tabular numeric alignment. |
| Navigation | Use logical CSS (`start/end`, `ps/pe`, `ms/me`) and preserve RBAC filtering. |
| Dialogs / drawers | Use `Modal` or `Drawer`; title, translated close label, focus trap, Escape, backdrop close, and restored focus are required. |
| Feedback | Use `LoadingState`, `EmptyState`, `ErrorState`, `AlertCard`, and `Toaster`; actionable errors include retry where safe. |

## Accessibility and motion

- All interactive elements retain a visible primary focus ring and meet a
  44px minimum target where practical.
- Icons that are not meaningful are `aria-hidden`; icon-only controls require
  translated `aria-label` text.
- Respect `prefers-reduced-motion`; motion is decorative, short (150–300ms),
  and must not block use.
- Contrast and text labels are required in addition to colour for state.

## Localization and direction

- English is the first-visit default; `sawn.locale` persists the user's
  selection across refresh, navigation, authentication, and logout.
- All user-facing copy must be a typed key in `messages.en.ts` and
  `messages.ar.ts`, accessed through `useTranslation()`.
- `I18nProvider` is the only writer of document `lang` and `dir`. Components
  use logical properties; do not set local direction except for identifiers,
  plates, phone numbers, policy numbers, and codes, which use `dir="ltr"` or
  `dir="auto"` as appropriate.
- Format dates, numbers, and currency with the active locale. Never translate
  backend enum values inline; map them through the localization layer.
