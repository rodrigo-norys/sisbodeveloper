# Data model: The site's shape, on the computer and on the phone

Phase 1 of [plan.md](plan.md). The entities of [spec.md](spec.md), with their fields, rules and states. The fields feature 004-nothing-ships-broken delivered — the number with provenance, the draft mark, the image with its alternative text — keep its rules ([004 data model](../004-nothing-ships-broken/data-model.md)); this feature adds each page's fields. Every value a visitor sees — the token values, the route names, the interface text, the content — is the owner's (Principle VII; C-03); the tables below fix only the shape and the rules.

## Design token

`src/design/tokens.ts`, the one place of every color, type family, size and spacing (FR-008; research §7).

| Group | Shape | Rule |
|---|---|---|
| `colors` | name → `{ dark, light }` | each value `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb(…)` or `rgba(…)` with numeric channels; another syntax fails the build, naming the token |
| `fonts` | name → family stack | the site's own families first, the system's after (FR-010) |
| `sizes`, `spaces` | name → CSS length | — |
| `pageBackground` | a color name | opaque in both themes; the browser bar color and the icon's reference derive from it (FR-041, FR-042) |

The build turns the groups into custom properties — `--color-<name>`, `--font-<name>`, `--size-<name>`, `--space-<name>` — in one stylesheet, `virtual:design-tokens.css`, bundled under `/_astro/` ([contracts/design-tokens.md](contracts/design-tokens.md)).

**Where a color may be written**

| Place | Allowed |
|---|---|
| `src/design/tokens.ts` | any color value of the syntaxes above |
| any other file of `src/` — styles, components, scripts, drawings | `var(--color-…)`, `color-mix()` whose colors are all `var(--color-…)`, `transparent`, `currentColor`, `inherit`; a script reads a token with `getComputedStyle` |
| anything else | fails, `<file>:<line>` (FR-008) |

## Token pair

`src/design/pairs.ts` (FR-009; research §8).

| Field | Rule |
|---|---|
| `foreground` | a color token name |
| `background` | a list of color token names, bottom first; the first is opaque in both themes, and each next one is composited over the ones below it |
| `kind` | `text` (minimum 4.5:1), `large-text` (3:1), `ui` (3:1): the borders of controls, the focus indicator, the state marks, the icons |

The contrast is WCAG 2.2's, computed in each theme on the composited colors; a pair below its kind's minimum fails, `<foreground> on <background>  <theme>  <ratio>`. A name that is not a token is a type error and a build failure.

## Theme choice

| Field | Rule |
|---|---|
| storage key | `sisbodeveloper:theme`, in the browser's `localStorage` |
| value | `dark` or `light`; any other value is ignored |

**States** (FR-011 to FR-015; research §10)

| Stored choice | Script | System preference | Theme shown | Control |
|---|---|---|---|---|
| none | any | dark | dark | shown with script, pressed state "dark" |
| none | any | light | light | same, "light" |
| none | any | none reported | dark | same, "dark" |
| `light` or `dark` | runs | any | the stored one, before `<body>` is parsed | shown |
| any | off, or `/theme.js` fails | any | the system's, as with no choice | absent |
| storage refused | runs | any | the system's; the control switches the open page only | shown |

`<html data-theme>` holds the stored or switched choice; with no attribute, the stylesheet's media query rules.

## Interface text

`src/i18n/interface-text.ts` (FR-001; research §3).

| Field | Rule |
|---|---|
| key | camelCase, unique |
| `values` | one per language of `src/i18n/languages.ts`; trimmed, non-empty; a missing or empty value fails the build, naming the key and the language |

## Route table

`src/i18n/routes.ts` (FR-003; research §2).

| Field | Rule |
|---|---|
| section | `projects`, `notes`, `privacy` and any section the owner adds |
| `segment` | one per language; lowercase words joined by `-`, in the page's language, the owner's; unique within a language |

The home is the language prefix (`/pt-br/`, `/en/`); the "not found" page is `/<language>/404/` ([002 research §2](../002-commit-to-production/research.md)).

## Page

One entry of `src/site/pages.ts`, which every route's `getStaticPaths` reads, so the count of pages and the preview images use the same list (FR-036, FR-039; research §2).

| Field | Rule |
|---|---|
| `language` | one of `src/i18n/languages.ts` |
| `kind` | `home`, `project`, `note`, `privacy`, `not-found`, or a section the owner adds |
| `id` | the item's identifier, the same in both languages, for `project` and `note` |
| `path` | `/<language>/`, `/<language>/<segment>/<id>/`, `/<language>/<privacy segment>/`, `/<language>/404/` |
| `counterpart` | the same `kind` and `id` in the other language; the alternate of FR-037 points to it |
| `languageLink` | the counterpart; for `not-found`, the other language's home, since a missing URL has no counterpart (FR-002, FR-006) |

The root page and the redirect pages Astro writes are not pages of this list: they lead elsewhere, and the page checks leave them out, as feature 004 decided ([004 research §9](../004-nothing-ships-broken/research.md)).

## Page metadata

Per page, written by `src/components/PageHead.astro` (FR-037, FR-038; research §22).

| Field | Rule |
|---|---|
| `<html lang>` | the page's language |
| `<title>`, `meta[name=description]` | in the page's language; empty fails the build, naming the page |
| `link[rel=canonical]` | `https://sisbodeveloper.com.br` plus `path` |
| `link[rel=alternate][hreflang]` | the page itself and its counterpart, each with its language; `x-default` to the Portuguese one |
| `og:*` | `og:title`, `og:description`, `og:url`, `og:type`, `og:image`, `og:image:alt`, `og:image:width`, `og:image:height`, `og:image:type`, each non-empty; `og:url` equals the canonical; `og:type` is `website` for the home, the privacy page and the "not found" page, `article` for a project and a note; `og:image` is the page's preview image |
| `meta[name=theme-color]` | two: one with `media="(prefers-color-scheme: light)"` holding the light page background, one without `media` holding the dark one (FR-041) |

## Preview image

| Field | Rule |
|---|---|
| file | `<path>preview.png`, one per page and per language (FR-039) |
| size | 1200 × 627 pixels, PNG (research §23) |
| source | the template route `src/pages/preview-template/[...page].astro`, built with the page list and the tokens, captured by the gate's Chromium, then removed from the build |

## Project

`src/content/projects/<language>/<id>.md`, one entry per language (FR-021 to FR-023; research §17).

| Field | Type | Rule |
|---|---|---|
| `title`, `description` | string | required, non-empty |
| `order` | integer | required, positive; the position in the place of projects, unique among the published projects of a language |
| `need`, `built` | Markdown | required, non-empty; rendered by Astro's own Markdown processor |
| `decisions` | list of Decision | required, at least one |
| `numbers` | list of Number with provenance | feature 004's; shown as the results; absent or empty, no result block (FR-023) |
| `images`, `draft` | — | feature 004's |
| body | — | must be empty; a body fails the build, naming the file, since no page shows it |

**Decision**

| Field | Rule |
|---|---|
| `id` | kebab-case, unique within the project; the address on the page, `#<id>`, the same in both languages (FR-022) |
| `title` | non-empty |
| `text` | Markdown, non-empty |

The notes that mention a decision are listed under it, generated from the mention in each note (FR-026).

## Note

`src/content/notes/<language>/<id>.md` (FR-024 to FR-028; research §18).

| Field | Type | Rule |
|---|---|---|
| `title`, `description` | string | required, non-empty |
| `date` | date | required; the order is the most recent first, then the identifier; shown as [contracts/pages.md](contracts/pages.md), *Dates shown*, sets |
| `subjects` | list of strings | required, at least one |
| body | Markdown | the text; empty fails the build, naming the file |
| `explanation` | Drawn explanation | required |
| `decisions` | list of `<project id>/<decision id>` | optional; a mention of a decision that does not exist among the published fails the build, naming the file and the decision |
| `numbers`, `images`, `draft` | — | feature 004's |

**Drawn explanation**

| Field | Rule |
|---|---|
| `drawing` | the identifier of a file `src/content/drawings/<drawing>.svg`; a missing file fails the build, naming the note |
| `steps` | list of `{ caption }`, at least one; the caption is text in the note's language; the count equals the drawing's steps, or the build fails, naming the note |

**Drawing** — `src/content/drawings/<drawing>.svg`, language-neutral, shared by both languages of a note.

| Rule | Checked by |
|---|---|
| each step is an element with `data-step="<n>"`, `n` from 1 with no gap | the build (count) and `drawings` |
| no `<text>`, `<script>`, `style` attribute or color value: the colors come from classes and tokens | `drawings`, `color-literals` |
| the root `<svg>` has a `viewBox` | `drawings` |

**Steps** (FR-027, FR-028)

| Script | Drawing | Captions | Step buttons |
|---|---|---|---|
| off, or failing | every step drawn | every caption shown | absent |
| on | the steps up to the active one | every caption shown; the active one marked by `aria-current="step"` and a sign beyond color | shown, `data-script-only`, reachable by keyboard |
| on, reduced motion | each step in its final state at once | same | same |

## Profile

`src/content/profile/<language>/profile.md` (FR-029, FR-031; research §19).

| Field | Rule |
|---|---|
| `focus` | Markdown, non-empty |
| `tools` | list of strings, at least one |
| `experience` | list of `{ title, organization, start, end?, summary? }`, at least one; `start` and `end` as `YYYY-MM`, shown as [contracts/pages.md](contracts/pages.md), *Dates shown*, sets |
| `education` | list of `{ title, institution, end }`, at least one; `end` as `YYYY-MM`, shown as [contracts/pages.md](contracts/pages.md), *Dates shown*, sets |
| `hiring.city`, `hiring.country`, `hiring.availability` | non-empty |
| `hiring.timeZone` | an IANA time zone name, such as `America/Sao_Paulo` |
| `hiring.formats` | list of strings, at least one |

A field missing fails the build, naming the file and the field. The hero presents the profile, so it shows nothing of its own (FR-031).

## Privacy notice

`src/content/privacy/<language>/privacy.md` (FR-046; research §28).

| Field | Rule |
|---|---|
| `title`, `description` | non-empty; the page's title and description (FR-037) |
| body | Markdown, non-empty: what a visit sends and where it goes, as the [threat model](../../docs/threat-model.md) §2, *Visitor data*, lists it, with what for, for how long, who controls it and how to reach the owner |
| `updated` | `YYYY-MM-DD`, the date of the text's last change, shown as [contracts/pages.md](contracts/pages.md), *Dates shown*, sets |

A notice missing in either language fails the build, naming the file.

## Link

`src/content/links/<id>.yaml`, language-neutral, one file per link (FR-030; research §19).

| Field | Rule |
|---|---|
| `url` | an `https:` URL |
| `name` | non-empty; a proper name, the same in both languages |

The entry `linkedin` is required: without it the build fails, since every page's contact link reads it (FR-004).

## Site's own number

Computed by `src/site/own-numbers.ts` at build time (FR-036; research §21).

| Kind | What it counts | Source | Sample |
|---|---|---|---|
| tests | each call to `test` or `it` from `node:test`, and each `t.test`, in the test files of `tests/` and `tools/`, read with the TypeScript compiler | the published version, `SITE_VERSION`; `v0` outside the publication | the whole repository at that version |
| checks | each check in the gate's registry, `tools/gate/checks/index.mjs` | same | same |
| pages | each entry of the page list, both languages, the "not found" pages included | same | same |

The method shown next to each number is interface text, in the page's language.

## Device profile

`tools/gate/device-profiles.mjs`, the one list the gate's browser checks read (FR-017; research §12).

| Field | Rule |
|---|---|
| `name` | a name of Playwright's device registry, at the pinned version |
| engine | the registry entry's `defaultBrowserType` |
| kind | `phone` when the entry's `isMobile` is true, `computer` otherwise |

The starting point: `Desktop Chrome`, `Galaxy S9+` and `iPhone 17`. The list changes only by the owner's decision, after a test run recorded in [verification.md](verification.md).

## Owner approval

| Field | Rule |
|---|---|
| date | `YYYY-MM-DD` |
| part | one of FR-020's visual parts |
| computer step | the development environment, the page and what was approved |
| phone step | the preview on the local network, the device and what was approved |

Recorded in [verification.md](verification.md); a part closes only with both steps on the same line (FR-020, FR-044).

## Verification record

A scenario proven outside the gate's own tests — a test run of FR-017, the bundling proof of FR-035, the LinkedIn card of FR-040 —, with the date, the command or the step, and its result, in [verification.md](verification.md) (FR-044).
