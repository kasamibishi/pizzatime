# Pizza Time 321: design source of truth

Zero-build static site (HTML5, CSS3, ES6). Interface language is Albanian (`lang="sq"`).
Stage 1 is the pitch demo. Stage 2 is gated on client approval.

## Files

| Path | Role | Phase |
|---|---|---|
| `data/menu.json` | All menu and brand content | 0 |
| `css/design-tokens.css` | Colour, type, spacing, motion values | 0 |
| `assets/logo.png` | Official emblem, 774 x 769 | 0 |
| `index.html` | Static shell | 1 |
| `css/styles.css` | Layout and components, tokens only | 1 |
| `js/app.js` | Load, render, filter, search | 1 |
| `tools/serve.mjs` | Local server: `node tools/serve.mjs` | 1 |
| `tools/screenshot.mjs` | Playwright screenshots, 1440px and 390px | 1 |

Brand copy and the phone number are also written directly in `index.html`, so calling
works even if the JSON fails to load. Change them in both places.

## Colour

| Token | Value | Use |
|---|---|---|
| `--bg-canvas` | `#111111` | Page |
| `--bg-surface` | `#1A1A1A` | Header, sticky nav, row hover |
| `--bg-elevated` | `#222222` | Search field, error panel |
| `--border-subtle` | `#2E2E2E` | Decorative dividers |
| `--border-control` | `#77736A` | Input and button edges, dotted leaders |
| `--ink-primary` | `#F5F2EB` | Names, prices, headings, focus ring |
| `--ink-muted` | `#B8B3A8` | Ingredients, numbers, column headers |
| `--accent-crimson` | `#C81E1E` | Active tab, S/M price pills, section rule |
| `--accent-crimson-hover` | `#A61717` | Hover on crimson controls |
| `--highlight-delivery` | `#FACC15` | `DERGESA FALAS` and the call CTA, nothing else |

Rules:

- Crimson on charcoal is about 3.3:1. It is a fill or a rule, never a text colour.
- Text on crimson is `--ink-primary`.
- Text on yellow is `--ink-on-highlight`.
- Focus rings use `--ink-primary`, because yellow is reserved.
- `--border-control` is an addition to the brief: `#2E2E2E` is too faint to mark an input edge (WCAG 1.4.11).

## Type

| Token | Family | Weights | Use |
|---|---|---|---|
| `--font-display` | Alfa Slab One | 400 | `PIZZA TIME 321` wordmark |
| `--font-heading` | Barlow Condensed | 600, 700 | Category headers, item names, uppercase |
| `--font-body` | Plus Jakarta Sans | 400, 600, 700 | Ingredients, controls, prices |
| `--font-script` | Caveat | 700 | `Shija që na bashkon!`, `Porosit tani!` only |

Load from Google Fonts with `display=swap`. Prices use `font-variant-numeric: tabular-nums`.
Uppercasing is done in CSS. The stored text is never changed.

## Layout

Single column, maximum width `--measure-menu`. Printed-menu lists, no card grid.

Order: header (emblem, wordmark, tagline, delivery and call), sticky category nav,
search, menu sections, footer (`Porosit tani!`, phone).

Below 48rem the header and footer call buttons are hidden; the sticky call bar replaces them.

Pizza row at 390px:

```
Nr.  Pizza / Përbërësit              Pizza S   Pizza M
1.   MARGARITA ....................  [2.50 €]  [4.00 €]
     Sos i kuq, kashkavall
```

- Ingredients wrap under the name. Both price columns keep a fixed `--price-column` width.
- The column header row stays visible under the nav while the pizza list scrolls.
- From 48rem, `Përbërësit` becomes its own column, as on the printed menu.
- Single-price categories: name, dotted leader, price.
- A `null` `displayNumber` renders no number.
- Mobile call bar: fixed bottom, one line, `DERGESA FALAS • 048 401 206`, with safe-area padding.
  The page reserves its height so the last row is never covered.
- Tap targets are at least `--tap-target` (44px).

## Behaviour

- Category nav filters the list: `Të gjitha` plus the five categories. Buttons carry `aria-pressed`.
- Search matches category title, `name`, `ingredients` and `searchTerms`, ignoring case and diacritics
  (`kerpudha` finds `kërpudha`).
- Search runs inside the active category. Empty categories are hidden.
- Transitions use `--duration-ui`. Content is visible on first paint, with no scroll animation.
- All JSON text is written with `textContent` on nodes made by `createElement`.
- The only icons are inline SVG, `stroke-width="2"`, `aria-hidden="true"`.

## UI copy to confirm

These strings are not on the printed menus.

| Where | Text |
|---|---|
| All-categories tab | `Të gjitha` |
| Search label | `Kërko sipas emrit ose përbërësit` |
| No results | `Nuk u gjet asnjë artikull.` |
| Clear search | `Fshij kërkimin` |
| Nav name (screen readers) | `Kategoritë` |
| Logo alt text | `Emblema e Pizza Time 321` |
| Load failure | `Menyja nuk u ngarkua. Hapeni faqen përmes një serveri lokal.` |

The load-failure panel also shows the phone link and the commands
`npx serve` and `python -m http.server`.

## Data schema

- `categories[].items[]`: `id`, `displayNumber`, `name`, `ingredients`, `searchTerms`, `prices[]`.
- `id` is stable and unique. Never derive it, or a number, from the array position.
- `prices[]`: `variantId` (`"s"`, `"m"` or `null`), `cents` (integer), `display` (string).
- Cart math uses `cents`, which avoids floating-point error. A cart line is `id` + `variantId`.
- `searchTerms` are never displayed. They bridge spelling variants on the printed menus.
- Change a price in both `cents` and `display`.

## Printed text kept as is

Do not correct these without written approval from the client.

- Two pizzas are numbered `15.` (`Time`, `Doner`). There is no `16.`.
- `Shtëpis`, `Vegariana`, `DERGESA FALAS` (no diaeresis).
- `Proshutë` / `përshutë` / `Proshut`.
- `Salam` / `sallamë` / `Sallam`.
- `parmezan` (pizza) and `parmesan` (macaroni).
- `Tuna` (name) and `Ton` (macaroni ingredient).
- `Pul kashkavall`.
- Category titles: `Pizza` in mixed case, the other four in capitals.

## Not in Stage 1

Cart, WhatsApp ordering, photos, address, opening hours, map, language switcher.
None of these gets a placeholder.
