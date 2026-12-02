# Contract: the tokens, the theme, the bar color and the icon

The one place of the site's look, and everything derived from it (FR-008 to FR-016, FR-041, FR-042). The values are the owner's (Principle VII); this contract fixes where they live and what reads them. Entities and rules: [data-model.md](../data-model.md); decisions and sources: [research.md](../research.md), items 7 to 11 and 24.

## The one place: `src/design/tokens.ts`

| Export | Holds | Read by |
|---|---|---|
| `colors` | each color, `{ dark, light }` | the stylesheet, `token-contrast`, the bar color, the icon, the preview template, the highlighting roles |
| `fonts`, `sizes`, `spaces` | the type families, sizes and spacing | the stylesheet |
| `pageBackground` | the name of the page background color | the bar color, the icon's references, `token-contrast` |

`src/design/pairs.ts` declares the pairs `token-contrast` checks; `src/design/icon.ts` holds the icon's shape with color names.

## The stylesheet

The plugin `design-tokens`, in `astro.config.mjs`, serves `virtual:design-tokens.css`, which `src/layouts/Page.astro` imports first; the build bundles it with the site's CSS under `/_astro/`. In `astro dev`, a change to `src/design/tokens.ts` invalidates it and reloads the page.

```css
:root { color-scheme: dark; --color-<name>: <dark>; …; --font-<name>: …; --size-<name>: …; --space-<name>: … }
@media (prefers-color-scheme: light) {
  :root:not([data-theme="dark"]) { color-scheme: light; --color-<name>: <light>; … }
}
:root[data-theme="light"] { color-scheme: light; --color-<name>: <light>; … }
```

Every other style of the site reads `var(--…)`; `color-literals` fails a color written anywhere else in `src/`.

## The theme

| Piece | Where | Does |
|---|---|---|
| storage key | `src/design/theme.ts`, `THEME_STORAGE_KEY = 'sisbodeveloper:theme'` | the one name both scripts use |
| `/theme.js` | `src/pages/theme.js.ts`; a classic script in `<head>`, after the two `theme-color` metas | inside a `try`: reads the key; on `dark` or `light`, sets `data-theme` on `<html>` and points both metas to that theme's background, read from the metas |
| the control | a processed script under `/_astro/`, imported by the header | creates a `<button data-script-only aria-pressed>` in the `[data-theme-control]` slot, named by its interface text; a press sets `data-theme`, updates the metas and stores the choice inside a `try` |

| Case | Expected |
|---|---|
| no stored choice | the system's theme; dark when the browser reports no preference |
| a stored choice | applied before `<body>` is parsed, on every page |
| storage refused | no error; the open page switches; the next page follows the system |
| script off, or `/theme.js` failing | the system's theme; no control |
| either theme | the same text and links |

## The bar color

```html
<meta name="theme-color" media="(prefers-color-scheme: light)" content="<colors[pageBackground].light>">
<meta name="theme-color" content="<colors[pageBackground].dark>">
```

The first matching meta wins; `/theme.js` and the control change both when a choice is stored or made. `theme` checks, under every chosen profile, that the first matching meta equals the page background of the theme shown, before and after a switch.

## The icon: `/icon.svg`

Written by `src/pages/icon.svg.ts` from `src/design/icon.ts`: each shape's color is a token's light value, and a `<style>` with `@media (prefers-color-scheme: dark)` switches each to its dark value. Linked from every page with `<link rel="icon" href="/icon.svg" type="image/svg+xml">`.

| Mode | Reference tab backgrounds | Minimum |
|---|---|---|
| light | `#FFFFFF`, `#D3E3FD`, the light page background | 3:1 for every color |
| dark | `#3C3C3C`, `#1F2020`, the dark page background | 3:1 for every color |

The references are Chromium's active and inactive tab colors and Safari's tab bar, which takes the page background (research §24); `icon` fails a color that is not a token, or below 3:1 against any reference of its mode.

## The highlighting roles

Each role class of feature 004's table reads one token, `color: var(--color-code-<role>)` ([004 data model](../../004-nothing-ships-broken/data-model.md), *Highlight role table*); `highlight` fails a role whose computed color differs from its token, in either theme.

## Cache

`/theme.js`, `/icon.svg` and every `preview.png` keep their names across releases, so the web server sends them `Cache-Control: public, max-age=0`, like the HTML, and the edge keeps them under feature 002's first cache rule, with the HTML, for 1 year, renewed by each purge ([002 platform settings](../../002-commit-to-production/contracts/platform-settings.md), [002 FR-048](../../002-commit-to-production/spec.md#functional-requirements); research §27).
