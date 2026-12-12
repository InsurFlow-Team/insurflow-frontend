# SAWN Design System Audit — Phase 1

**Scope:** foundation audit only; no public or dashboard page redesign was
performed. Findings below are the tracked Phase 2/3 cleanup backlog.

## Completed foundation work

- The existing Tailwind v4 `@theme` layer is the single token source for
  public and authenticated surfaces.
- Added the approved navy, blue, cyan, canvas, typography, spacing, focus,
  motion, radius and shadow standards without removing compatibility tokens.
- Added IBM Plex Sans Arabic and Inter, with language-aware font selection.
- English is the first-visit default and the existing `sawn.locale` persistence
  remains the source of truth.
- The shared `LanguageSwitcher` is visible in the public navbar, login page,
  and dashboard header. The account menu retains its explicit language choice.
- Shared loading and overlay close labels now use the central dictionary.

## Localization audit backlog

The dictionaries are typed against English keys, so a missing Arabic key fails
TypeScript. That protects key parity, but it does **not** detect literals in
components. A source scan found the following migration groups still containing
user-facing literals or bilingual helper calls:

| Area | Examples / location | Required follow-up |
| --- | --- | --- |
| Landing sections | `src/components/landing/*` beyond the navbar | Move every heading, paragraph, CTA, alt text and aria label to typed keys before redesign approval. |
| V3 incident / claim workflow | `pages/IncidentClaimNew.tsx`, `IncidentDetails.tsx`, accident and claim-detail sections | Replace `L(en, ar)` helpers and Arabic/English literals with centralized keys; preserve disabled submission flags and workflow behaviour. |
| Users and legacy dialogs | `components/users/*`, legacy `Modal` callers | Move titles, placeholders, field text and actions to keys and supply localized validation. |
| Public tracking | `pages/TrackClaim.tsx` and public components | Remove remaining inline loading and status strings; test direct public routes in both directions. |
| Map, forms and intake | accident, vehicle, party, claim-form, map components | Localize placeholders and helper/error text; force LTR rendering for phone, plate, policy, and identifier values. |

## Style and component cleanup backlog

- Landing styles have page-specific `landing-*` button/card classes. Phase 2
  should consume shared Button/Card standards where visual requirements allow.
- Several older screens use raw `<button>` and per-file input classes instead
  of `Button` / `Input`; migrate incrementally with visual regression tests.
- `index.css` contains V3-scoped presentation rules. Keep them while the V3
  workflow is live; consolidate only after dependency and regression review.
- Documentation comments are generally useful for accessibility and workflow
  constraints. Review verbose component tutorial comments separately; do not
  delete technical or RBAC/contract documentation as cleanup.
- No files were deleted: unused assets/components require import and route
  verification before removal.

## Phase 2 entry checks

1. Redesign one public section at a time using this token layer and shared
   primitives.
2. Add English and Arabic keys before rendering any new user-facing text.
3. Validate desktop, tablet and mobile in LTR and RTL, including keyboard
   focus and reduced-motion behaviour.
4. Retain API contracts, role guards, logo assets, and both disabled submission
   flags. Backend-dependent work remains blocked until the backend owner
   confirms its contract.
