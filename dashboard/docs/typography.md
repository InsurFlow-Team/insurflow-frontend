# SAWN Typography System

SAWN has two deliberate typography contexts. Both use self-hosted fonts only.

## Authenticated app (dashboard, auth, back office)

**Inter** for English and **Alexandria** for Arabic. `index.css` selects the
family from the document language and lets controls, tables and dialogs inherit
it, so no component has to restate a font family.

Every authenticated route renders inside `.dashboard-shell`
(`DashboardLayout`), which owns the dashboard type scale. Public routes and
`/login` are outside that scope and keep their own system.

| Role | Size | Weight | Line height |
| --- | ---: | ---: | ---: |
| Display number (large stat) | 26px | 500 | 1.25 |
| Page title | 22px | 500 | 1.3 |
| Section heading | 16–20px | 500 | 1.35–1.4 |
| Card heading | 16px | 500 | 1.4 |
| Body | 14px | 400 | 1.65 (1.8 Arabic) |
| Form label | 13px | 400 | contextual |
| Input / select / textarea | 14px | 400 | contextual |
| Table content | 14px | 400 | 1.65 |
| Navigation | 14px | 400 (500 active) | contextual |
| Buttons | 13–14px | 500 | contextual |
| Supporting / metadata | 11–13px | 400–500 | contextual |

Overall: 400 regular, 500 medium, 600 only for genuine `<strong>`/`<b>`
emphasis. Weights of 700–900 are not used inside the dashboard shell.

## Public website

**IBM Plex Sans Arabic** for Arabic and **Inter** for English. The public voice
is calmer than the dashboard: headings are medium weight and the scale is fixed
rather than fluid, so wide screens never enlarge the type.

`src/styles/public-site.css` is the single source of truth. It owns the
`@font-face` declarations, the size tokens, every public heading, card, form,
navigation and footer rule, and the compact mobile scale. There are no
per-component font declarations to override.

| Role | Size | Weight | Line height |
| --- | ---: | ---: | ---: |
| Home hero H1 | 36px | 500 | 1.4 |
| Page H1 (Platform, About, Contact) | 32px | 500 | 1.4 |
| Section H2 | 26px | 500 | 1.4 |
| Subsection H3 | 20px | 500 | 1.4 |
| Card title | 16px | 500 | 1.4 |
| Body | 15px | 400 | 1.65 English / 1.8 Arabic |
| Card copy | 14px | 400 | 1.6 |
| Navigation, buttons | 14px | 500 | 1.4 |
| Footer text | 13px | 400 | 1.7 |
| Small labels | 12px | 500 | 1.4 |

Public headings never exceed weight 500. On screens at or below 640px the hero
and page H1 become 28px, H2 becomes 22px and H3 becomes 18px; body copy stays
15px. Arabic never receives letter spacing, because tracking breaks cursive
joins.

Spacing is part of the system: 12–16px between a stacked icon and its title,
10px between an inline icon and text, 8–12px between a title and its
description, and 16px between a heading and its paragraph. Icons flex-shrink to
zero and alignment follows the document direction.
