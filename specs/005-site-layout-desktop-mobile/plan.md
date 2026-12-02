# Implementation Plan: The site's shape, on the computer and on the phone

**Branch**: `005-site-layout-desktop-mobile` | **Date**: 2026-11-24 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-site-layout-desktop-mobile/spec.md`

## Summary

Give the site its form without deciding how it looks. Every page comes from one page list, in both languages, under language routes built from one route table and one module of interface text, which fails the build on a text missing in either language; every page carries the same frame — skip link, brand, navigation, contact link from the one LinkedIn entry of the content, language link to its counterpart, theme control slot and footer — and declares its metadata, its share preview and a preview image captured at build time by the gate's browser ([ADR-0001](../../docs/adr/0001-generate-the-site-with-astro-static-output.md), [ADR-0007](../../docs/adr/0007-check-the-html-and-the-browser-in-the-gate.md)). The tokens live in one TypeScript module that the build turns into custom properties, so the contrast test, the bar color, the icon and the preview images read the same values the stylesheet does; the theme follows the system, with the dark theme as the default, and a stored choice is applied by `/theme.js` before the body is parsed. The phone and the computer are device profiles of Playwright's registry, each in its own engine, under which new checks fail content past the screen's edge and text over text, and feature 004's accessibility checks run again; the navigation folds with the HTML `popover` attribute, which opens with no script. Projects, notes and the profile get their schemas, with Markdown fields rendered by Astro's own processor; the motion layer is Motion 14.14.0 ([ADR-0002](../../docs/adr/0002-animate-with-motion.md)), behind one reduced-motion gate. Every visual part closes only with the owner's approval on the computer and, through a preview served on the local network, on the phone. The details and their sources are in [research.md](research.md).

## Technical Context

**Language/Version**: the site in Astro components and TypeScript 6.0.3, on Node 26.13.1 (`.node-version`); the gate's checks, the preview image capture, the phone preview and the bundling proof in JavaScript modules; a Caddyfile change in the web server role.

**Primary Dependencies**: already pinned — `astro` 7.4.12, `typescript` 6.0.3, `parse5` 8.1.1, `playwright` 1.65.1, `@axe-core/playwright` 4.14.0 (ADR-0001, ADR-0007). New — `motion` 14.14.0, published 2026-11-13, which brings `framer-motion` 14.14.0, `motion-dom` 14.14.0, `motion-utils` 14.7.0 and `tslib` (ADR-0002; research §1). The type families are files versioned with their license, chosen by the owner (§2, *Dependencies*). No other dependency.

**Storage**: files: the tokens and the token pairs in `src/design/`; the interface text and the route table in `src/i18n/`; the collections under `src/content/` — projects, notes, profile, privacy, links — and the drawings in `src/content/drawings/`; the fonts in `src/fonts/`; the theme choice in the visitor's `localStorage`; the records in [verification.md](verification.md).

**Testing**: `node:test` for every check; Playwright under the device profiles of `tools/gate/device-profiles.mjs`, each in its registry engine, for the layout, the theme, the accessibility checks and the drawn explanation; samples built at run time from `tests/fixtures/content/`, as feature 004 set; the owner's look on the computer and on the phone, the test runs of the profiles, the bundling proof and the LinkedIn card recorded in [verification.md](verification.md) (FR-044).

**Target Platform**: current browsers and the in-app browser of the LinkedIn app (`docs/architecture.md` §3, *Compatibility*); the gate on the owner's machine and on GitHub's Ubuntu runners, with Chromium and WebKit.

**Project Type**: a static site's presentation — pages, components, styles, a motion layer — with its build steps and gate checks.

**Performance Goals**: the gate's time measured again with the browser checks under three profiles, on the owner's machine and in CI, with method and sample, against ADR-0007's reassessment trigger (research §25). No weight or time limit for the pages, and no weight measured, except on the owner's order (`docs/architecture.md` §3; [004 FR-029](../004-nothing-ships-broken/spec.md#functional-requirements)).

**Constraints**: no visual value decided by the agent — palette, typography, route names, navigation items, the form of each part, the hero, the order of the sections, the animations, the preview template, the highlighting colors, the icon and the set of device profiles are the owner's, each closed on the computer and on the phone (FR-020; Principle VII); no width, height or other layout measure fixed by the plan (FR-017); no script or style written inside a page, and the motion layer never writes a `style` attribute or a `<style>` element ([004 FR-014](../004-nothing-ships-broken/spec.md#functional-requirements)); no content created or hidden by script (Principle III); no check downgraded to a warning (Principle IV); nothing published from samples ([004 FR-009](../004-nothing-ships-broken/spec.md#functional-requirements)).

**Scale/Scope**: two languages; the home, a page per project and per note, the "not found" pages; a few dozen pages at launch; three device profiles to start; one maintainer (C-02).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design |
|---|---|---|
| I. Every published number carries its provenance | Pass: FR-023 and FR-036 | Pass: results are feature 004's number shape; the site's own numbers show the published version, what they count and how, and the whole repository as the sample, and a check recounts them (research §21) |
| II. Nothing simulated is published silently | Pass: sample content, never published | Pass: the pages are proven on `tests/fixtures/content/`; the phone preview builds into a temporary folder and publishes nothing; the publication build fails with `PREVIEW_ORIGIN` set (research §16) |
| III. Content and navigation live in the HTML | Pass: FR-018, FR-027, FR-032 | Pass: the folded navigation opens with the HTML `popover` attribute, measured with script off in both engines (research §13); every caption stays in the page with script on; an animation's starting state is applied by its own script |
| IV. The build fails rather than publish something wrong | Pass | Pass: a missing interface text, a project without a decision, a note without its text, a mention of a missing decision, a missing profile field, an empty title fail the build; every new check fails, none warns |
| V. A dependency enters only with a recorded reason | Pass: Motion is ADR-0002's | Pass: `motion` 14.14.0 through ADR-0002; no other package; Astro's `<Font>` component is not used, since it writes a `<style>` element (research §9) |
| VI. No information depends on color, hover or motion alone | Pass: FR-009, FR-019, FR-028 | Pass: the pairs include the interface components at 3:1; the active step marked by `aria-current="step"` and a sign beyond color; feature 004's checks under every phone profile; one reduced-motion gate for every animation (research §20) |
| VII. The owner decides the visuals | Pass: FR-020 | Pass: the plan fixes markup, data and checks, never a value a visitor sees; each part closes with the owner's two steps, recorded; the phone step sees the built site through `npm run preview:phone` |
| VIII. Execution runs from start to finish | Pass | Same: the tasks that need an owner's decision or content wait, and the others go on (C-03) |
| Governance: architecture decisions | Pass: the plan relies on ADR-0001, ADR-0002, ADR-0003, ADR-0005, ADR-0007 and ADR-0013 and on `docs/decisions.md` | Pass: no decision of an ADR changes; the token module reaches the CSS as custom properties (research §7); the web server role sends `max-age=0` for `/theme.js`, `/icon.svg` and the preview images (research §27) |
| Governance: stable identifiers | Pass: FR-001 to FR-047, none renumbered | Same |

No violation; Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/005-site-layout-desktop-mobile/
├── plan.md              # This file
├── research.md          # Phase 0: decisions, with sources
├── data-model.md        # Phase 1: entities, rules and states
├── quickstart.md        # Phase 1: setup and validation, story by story
├── verification.md      # the test runs, the owner's approvals and the proofs (FR-044)
├── contracts/
│   ├── gate-checks.md   # the checks added or extended, and the profiles each runs under
│   ├── pages.md         # the page list, the frame, the metadata, the preview images, the phone preview
│   └── design-tokens.md # the tokens, the pairs, the theme, the bar color and the icon
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
astro.config.mjs              # + the design-tokens plugin; PREVIEW_ORIGIN for the phone preview only
src/
├── design/
│   ├── color.ts              # color syntaxes, compositing and WCAG contrast, shared by the build and the gate
│   ├── tokens.ts             # the one place of every color, family, size and spacing
│   ├── pairs.ts              # the foreground and background pairs, with their kind
│   ├── stylesheet.ts         # tokens → custom properties, dark by default
│   ├── theme.ts              # the theme's storage key, shared by both theme scripts
│   └── icon.ts               # the icon's shape, colored by token names
├── i18n/
│   ├── languages.ts          # feature 002's
│   ├── routes.ts             # the route segment of each section, per language
│   └── interface-text.ts     # every interface text, both languages side by side
├── site/
│   ├── pages.ts              # the page list every route reads
│   └── own-numbers.ts        # the counts of tests, checks and pages
├── content.config.ts         # + the page fields; projects, notes, profile, links
├── content/
│   ├── published.ts          # feature 004's; + the decision index
│   ├── markdown-fields.ts    # the glob() wrapper that renders the Markdown fields
│   ├── projects/<language>/  notes/<language>/  profile/<language>/  privacy/<language>/
│   ├── links/                # one file per link, language-neutral
│   └── drawings/             # one SVG per drawn explanation, language-neutral
├── fonts/<family>/           # the font files and their license
├── styles/                   # the site's own CSS, reading only tokens
├── components/               # PageHead, SiteHeader, SiteNav, SiteFooter, ProjectPlace,
│                             #   NotePlace, Explanation, Profile, Hero, OwnNumbers
├── layouts/Page.astro
├── motion/                   # preference.ts, animate.ts, home.ts, theme-control.ts,
│                             #   explanation-steps.ts
└── pages/
    ├── index.astro           # feature 002's root
    ├── [lang]/index.astro, [lang]/404.astro
    ├── [lang]/[projectsSegment]/[project].astro
    ├── [lang]/[notesSegment]/[note].astro
    ├── preview-template/[...page].astro
    ├── theme.js.ts, icon.svg.ts
    └── version.json.ts       # feature 002's
tools/
├── gate/
│   ├── device-profiles.mjs   # the owner's set of profiles
│   ├── browser/profiles.mjs  # each page once per profile, in its engine
│   ├── site-answers.mjs      # how the server answers a path; used by site-origin.mjs and
│   │                         #   by the phone preview
│   └── checks/               # + page-frame, contact, language-links, not-found, color-literals,
│                             #   token-contrast, fonts, theme, layout, home-height, drawings,
│                             #   explanation, motion, own-numbers, page-metadata, icon;
│                             #   highlight and a11y extended; layout/ (edge, overlap,
│                             #   same-content, folded-nav)
├── preview-images/capture.mjs
├── preview/phone.mjs         # npm run preview:phone
└── proofs/motion-bundle.mjs  # the one bundling proof of FR-035
tests/
├── fixtures/content/         # + sample projects, notes, profile, privacy notices, links and drawings
└── site/                     # + this feature's suites
ansible/roles/web_server/templates/   # + Cache-Control for /theme.js, /icon.svg, preview.png
package.json                  # + motion; the build runs the capture; preview:phone
```

**Structure Decision**: Astro's layout, as feature 002 set, with every page reached through one list (`src/site/pages.ts`) under `[lang]` routes, so a page, its counterpart, its preview image and the count of pages cannot drift apart. The values the owner decides each have one file — `src/design/tokens.ts`, `src/i18n/routes.ts`, `src/i18n/interface-text.ts`, `src/content/links/`, `tools/gate/device-profiles.mjs` — which the checks read directly. The gate keeps one module per check; the browser checks share one serving helper and open each page once per profile.

## Complexity Tracking

No violation to justify.
