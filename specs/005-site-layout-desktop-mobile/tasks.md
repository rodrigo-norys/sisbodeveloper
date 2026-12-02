---

description: "Task list for feature 005-site-layout-desktop-mobile"
---

# Tasks: The site's shape, on the computer and on the phone

**Input**: Design documents from `specs/005-site-layout-desktop-mobile/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: requested. SC-006 asks every forbidden sample of this feature to fail the build or the gate, naming what failed, and every allowed one to pass, and the plan's *Testing* names `node:test` for every check and Playwright under the device profiles for the browser checks. Each story writes its suites first; they fail before the code exists. What the gate's tests cannot prove — the test runs of the profiles, the owner's approvals, the bundling proof, the LinkedIn card — is recorded where FR-044 sets.

**Organization**: tasks are grouped by user story, so each story can be implemented and tested on its own.

**Order with the rest of the project**: this feature is implemented after feature 004, whose checks every page of it passes, and before feature 006-real-content-and-translation, which brings the real content into the schemas this feature defines.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to (US1 to US10)
- **Owner:** the task is the owner's own step; the agent does not do it, and the tasks that depend on it wait (Principle VIII)

## Rules for every task

- **No visual value decided by the agent.** A *proposal* task builds one proposal of a visual part in the development environment, starting from the prototype the owner saw and tested (ADR-0002, *Context*) where it covers the part, with no alternative the owner did not ask for; the owner's approval task closes the part, first on the computer (`npm run dev`) and right after on the phone (`npm run preview:phone`), and a change the owner asks for goes back to the proposal task (FR-020; Principle VII).
- **Samples built at run time.** Every failing and passing sample lives under `tests/fixtures/content/` or is written by the test into a temporary Astro project built with the project's configuration, as feature 004's suites do; no build publishes them ([004 FR-009](../004-nothing-ships-broken/spec.md#functional-requirements)).
- **No measure of the layout in the code.** A check reads each profile's viewport from the registry entry; no width, height or breakpoint is a constant of a check (FR-017).
- **No color outside `src/design/tokens.ts`, no script or style inside a page** ([data-model.md](data-model.md) `Design token`, *Where a color may be written*; [004 FR-014](../004-nothing-ships-broken/spec.md#functional-requirements)); a script writes styles only through `element.style` properties, never a `style` attribute or a `<style>` element ([research.md](research.md) §20).
- **Every browser check goes through `tools/gate/browser/profiles.mjs`**, served by `tools/gate/site-origin.mjs` with no network ([contracts/gate-checks.md](contracts/gate-checks.md), *Under which profile each browser check runs*).
- **No flag turns a check off, and no check becomes a warning** (Principle IV).
- **Check modules.** A new module in `tools/gate/checks/` exports its identifier, its modes and a function that takes the run context and returns findings, like features 001 to 004's.
- **Every pin is the newest version at least 7 days old when the task pins it** ([research.md](research.md) §1).
- **The agent never reaches the server** ([001 FR-022](../001-repository-foundation/spec.md#functional-requirements)), nor applies the playbook, nor runs `npm run preview:phone`: those are the owner's.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: the starting point, the new dependency and the permissions.

- [ ] T001 [P] Confirm the prerequisites of [quickstart.md](quickstart.md): features 001 to 004 implemented on `main` — `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` pass —, and feature 002's server contract aligned with [research.md](research.md) §27 (the pass after this feature's merge). A missing item goes to the owner and blocks only the tasks that need it (Principle VIII)
- [ ] T002 Add to `package.json`, as an exact dependency, `motion` 14.14.0, which the build bundles into the site (ADR-0002), run `npm ci`, and confirm `npm ls --all` resolves `framer-motion` 14.14.0, `motion-dom` 14.14.0, `motion-utils` 14.7.0 and `tslib` with no conflict and the gate's `adr-dependencies` check passes ([research.md](research.md) §1)
- [ ] T003 [P] Add to the agent's settings of feature 001, `.claude/settings.json`, the rules of [research.md](research.md) §26: `npm run preview:phone`, the owner's, which listens on the local network, starting from denying it to the agent; `node tools/proofs/motion-bundle.mjs`; and the Chromium the build launches to capture the preview images; the `permissions` check passes

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the server's answers in the gate, the tokens and their stylesheet, the interface text, the page list and the language routes, the device profiles and their runner, the Markdown fields, the reduced-motion gate and the phone preview.

**⚠️ CRITICAL**: no story starts before this phase ends.

- [ ] T004 Write `tools/gate/test/site-answers.test.mjs`: a path of the build answers its file with the web server role's headers; a missing path under `/en/` answers `/en/404/index.html` with status 404; under `/pt-br/`, or with no prefix, `/pt-br/404/index.html` with 404; `/pt-br/404/` and `/en/404/` asked directly answer 404 ([002 contract](../002-commit-to-production/contracts/server.md); [research.md](research.md) §5)
- [ ] T005 Implement `tools/gate/site-answers.mjs`, the rules of T004 in one module, and change feature 004's `tools/gate/site-origin.mjs` to answer through it; feature 004's browser suites and feature 002's `no-script` stay green; depends on T004
- [ ] T006 [P] Write `tests/site/design-color.test.mjs` and implement `src/design/color.ts`, in TypeScript with only erasable syntax, so the build and the gate's checks both import it on Node 26: the color syntaxes of [data-model.md](data-model.md) `Design token.colors`, another syntax rejected with the token's name, a translucent color composited over an opaque one, and WCAG 2.2's relative luminance and contrast ratio with the constants of [research.md](research.md) §8
- [ ] T007 Write `tests/site/design-tokens.test.mjs` over a temporary build: the stylesheet holds every token as a custom property, the dark values on `:root` outside every media query, the light ones under `@media (prefers-color-scheme: light)` for `:root:not([data-theme="dark"])` and under `:root[data-theme="light"]`; it is bundled into one `/_astro/*.css` linked from the page, with no `<style>` element; a token in another syntax fails the build naming it; a translucent page background fails ([contracts/design-tokens.md](contracts/design-tokens.md), *The stylesheet*)
- [ ] T008 Implement `src/design/tokens.ts` with the shape of [data-model.md](data-model.md) `Design token.colors`, `Design token.fonts`, `Design token.sizes, spaces` and `Design token.pageBackground` — its first values are the owner's prototype's, a proposal until T042 —, `src/design/stylesheet.ts`, and the `design-tokens` plugin in `astro.config.mjs` that serves `virtual:design-tokens.css`, loads the tokens module fresh on each load and, in `configureServer`, invalidates the virtual module in every Vite environment and sends a full reload when the module changes ([research.md](research.md) §7); run the suite of T007 green, and record once in [verification.md](verification.md), *Proofs*, that a token edited while `astro dev` runs changes the page's computed color with no reload by hand ([data-model.md](data-model.md) `Verification record`); depends on T006 and T007
- [ ] T009 [P] Write `tests/site/interface-text.test.mjs` and implement `src/i18n/interface-text.ts`, both languages side by side under each key and the self-check that throws `interface text "<key>" is missing in <language>` on a missing or blank value, so the build fails naming it (FR-001; [data-model.md](data-model.md) `Interface text.key` and `Interface text.values`; [research.md](research.md) §3)
- [ ] T010 Write `tests/site/page-list.test.mjs` and implement `src/i18n/routes.ts` ([data-model.md](data-model.md) `Route table.section` and `Route table.segment`; the segments are a proposal until T027) and `src/site/pages.ts` ([data-model.md](data-model.md) `Page.language`, `Page.kind`, `Page.id`, `Page.path`, `Page.counterpart` and `Page.languageLink`): every page has its counterpart in the other language, a "not found" page's language link is the other language's home, and no two pages share a path ([research.md](research.md) §2)
- [ ] T011 Move feature 002's `src/pages/pt-br/` and `src/pages/en/` into `src/pages/[lang]/index.astro` and `src/pages/[lang]/404.astro`, each `getStaticPaths` reading `src/site/pages.ts`; write `src/layouts/Page.astro`, which imports `virtual:design-tokens.css` first, and `src/components/PageHead.astro`, which writes the charset, the viewport, the title and the description and keeps feature 003's `src/components/Counter.astro`; feature 002's root page, its "not found" paths and its site tests, and feature 003's `tests/site/counter.test.mjs`, stay green ([contracts/pages.md](contracts/pages.md), *Where each page comes from*); depends on T008 to T010
- [ ] T012 [P] Write `tools/gate/test/device-profiles.test.mjs` and implement `tools/gate/device-profiles.mjs` with the starting point `Desktop Chrome`, `Galaxy S9+` and `iPhone 17` ([data-model.md](data-model.md) `Device profile.name`, `Device profile.engine` and `Device profile.kind`): each name exists in Playwright's registry at the pinned version, its engine is the entry's `defaultBrowserType`, and no other module of the gate names a profile ([research.md](research.md) §12)
- [ ] T013 Write `tools/gate/test/browser-profiles.test.mjs` and implement `tools/gate/browser/profiles.mjs`: one browser per engine, each page opened once per profile with the rest of the registry entry, `dark` and `light` emulated explicitly, the build served through `tools/gate/site-origin.mjs`, every case run on the open page, and each finding named with the page and the profile ([contracts/gate-checks.md](contracts/gate-checks.md), *Under which profile each browser check runs*; [research.md](research.md) §10 and §12); depends on T005 and T012
- [ ] T014 [P] Write `tests/site/markdown-fields.test.mjs` and implement `src/content/markdown-fields.ts`, the loader that wraps `glob()`: it runs `glob()`'s `load`, renders the listed frontmatter fields with `renderMarkdown()` and stores each entry again with `generateDigest(data)`; a field with a link and a code block comes out rendered, the code highlighted by feature 004's transformer with no `style` attribute and `tabindex="0"` on the `<pre>`, and an entry that fails its schema names its file ([research.md](research.md) §17)
- [ ] T015 [P] Write `tests/site/motion-preference.test.mjs` and implement `src/motion/preference.ts`, the one reduced-motion gate: with `prefers-reduced-motion: reduce`, an animation request calls nothing of Motion and applies its final state at once through `element.style`; without it, the request goes to Motion ([research.md](research.md) §20)
- [ ] T016 Implement `npm run preview:phone`, `tools/preview/phone.mjs`, and `PREVIEW_ORIGIN` in `astro.config.mjs`: the machine's address on the local network read at run time and never written to a file; a build into a temporary folder with `NODE_ENV=production` and Astro's `site` set to the preview's origin; served on that address only, through `tools/gate/site-answers.mjs`, with the policy naming the preview's origin; stopped by Ctrl+C. Write `tests/site/preview-origin.test.mjs`: the publication build, with `SITE_VERSION` set, fails with `PREVIEW_ORIGIN` set; the command, run in the test with the loopback address, serves a page whose own scripts and styles load under the policy; no address of the local network appears in a versioned file ([contracts/pages.md](contracts/pages.md), *The phone preview*; [research.md](research.md) §16); depends on T005 and T011

**Checkpoint**: every page comes from the page list, under its language's route, with the tokens' stylesheet; the gate opens each page under each profile; the owner can see the built site on the phone.

---

## Phase 3: User Story 1 - Every page, in both languages, with the same frame (Priority: P1) 🎯 MVP

**Goal**: every page, the "not found" pages included, in Portuguese and in English, with the skip link, the brand, the navigation, the contact link from the one LinkedIn entry, the language link to its counterpart and the footer; no e-mail address and no form.

**Independent Test**: build the site on sample content; on each page of each language, press Tab once and follow the brand, the current navigation item, the contact link and the language link; open missing URLs at several depths under each prefix and with none; search the generated site for an e-mail address and a form.

**Depends on**: Foundational.

### Tests for User Story 1

- [ ] T017 [P] [US1] Write the samples of story 1 under `tests/fixtures/content/links/`: a valid `linkedin.yaml`, one with an `http:` address and one without `name`
- [ ] T018 [P] [US1] Write `tools/gate/test/page-frame.test.mjs`: a page without the skip link as its first focusable element, a skip link not leading to `<main id="main">`, a brand not leading to its language's home, no main navigation, a section holding the page without `aria-current="true"`, a link to the page itself without `aria-current="page"`, a contact link differing from `linkedin.yaml`, no footer and a `data-section` place with no item each fail naming the page; a redirect page Astro writes, recognized by its `meta refresh`, is left out; the complete frame passes, on a home and on a "not found" page (FR-004, FR-007)
- [ ] T019 [P] [US1] Write `tools/gate/test/contact.test.mjs`: a `mailto:` link, a `<form>`, and an e-mail address in a paragraph, an `alt`, a `title` and an `aria-label` fail naming the page; the same address inside `<code>` and `<pre>` passes (FR-005; [research.md](research.md) §4)
- [ ] T020 [P] [US1] Write `tools/gate/test/language-links.test.mjs`: a page with no language link, with two, with one to a page the build lacks, and with one to another item of the other language — even when that item links back — fail naming the page; a "not found" page whose link is not the other language's home fails; a redirect page Astro writes, recognized by its `meta refresh`, is left out; the counterpart computed through the route table passes (FR-002, FR-006; [research.md](research.md) §4)
- [ ] T021 [P] [US1] Write `tools/gate/test/not-found.test.mjs`: a relative `href` or `src` in a "not found" page fails; asked at three depths under `/pt-br/`, `/en/` and with no prefix, the right language's page, status 404, the frame, the stylesheet applied and every link resolving pass, and a stylesheet linked by a relative path fails naming the URL asked (FR-006; [research.md](research.md) §5)
- [ ] T022 [P] [US1] Write `tests/site/frame.test.mjs` over the built samples, on each page of each language: the first Tab reaches the skip link and Enter moves focus to the main content; the brand leads to the language's home; the contact link carries the address of `linkedin.yaml` and its label in the page's language; the language link is named in its own language and its counterpart leads back; a build without `linkedin.yaml`, and one with an interface text missing in one language, fail naming the file and the text (scenarios 1 to 7, 9 and 10 of story 1)

### Implementation for User Story 1

- [ ] T023 [US1] Add the `links` collection to `src/content.config.ts`, with `glob()` over `src/content/links/*.yaml` ([data-model.md](data-model.md) `Link.url` and `Link.name`), and `src/content/links/linkedin.yaml` with the owner's address, the one feature 002's minimal page carries (C-03); `src/content/published.ts` gains the reader of a link by its identifier and fails the build when `linkedin` is missing ([research.md](research.md) §19); depends on T017
- [ ] T024 [US1] Implement `src/components/SiteHeader.astro`, `src/components/SiteNav.astro` and `src/components/SiteFooter.astro` per [contracts/pages.md](contracts/pages.md), *The frame of every page* — the skip link, the brand, the navigation from the route table with only the sections that have a published item, the contact link, the language link from [data-model.md](data-model.md) `Page.languageLink` with `hreflang`, `lang` and the language's own name from `src/i18n/languages.ts`, the `[data-theme-control]` slot with its labels, and the footer —, every `href` and `src` root-relative or absolute, every label from `src/i18n/interface-text.ts`; use them in `src/layouts/Page.astro` in place of feature 002's minimal page; depends on T023 and T011
- [ ] T025 [US1] Implement `tools/gate/checks/page-frame.mjs`, `contact.mjs`, `language-links.mjs` and `not-found.mjs` — the browser part of `not-found` through `tools/gate/browser/profiles.mjs`, under the first computer profile — per [contracts/gate-checks.md](contracts/gate-checks.md), register them in `tools/gate/checks/index.mjs`, and run the gate and the suites of T018 to T022 green; depends on T018 to T022, T024 and T013
- [ ] T026 [US1] Build the proposal of the shared parts' form — the header, the brand, the navigation items, the contact link, the language link and the footer — and of the route names of `src/i18n/routes.ts`, in the development environment, on sample content (FR-003, FR-004, FR-020); depends on T024
- [ ] T027 [US1] **Owner:** see and test the shared parts and the route names on the computer, with `npm run dev`, then on the phone, with `npm run preview:phone`; approve both or ask for changes, which go back to T026; the agent records the approval in [verification.md](verification.md), *Owner approvals* ([data-model.md](data-model.md) `Owner approval.date`, `Owner approval.part`, `Owner approval.computer step` and `Owner approval.phone step`); depends on T026 and T016

**Checkpoint**: every page holds the frame and a language link to its counterpart; no e-mail address or form reaches the site (SC-001, in part; SC-006 for story 1).

---

## Phase 4: User Story 2 - The look comes from one place, in two themes (Priority: P1)

**Goal**: every color, family and spacing from the tokens, every declared pair at its minimum in both themes, the site's own fonts, and the theme that follows the system, is switched by the control and holds across pages.

**Independent Test**: on sample pages, open the site with the system in dark and in light; switch with the control, open another page and come back later; turn the script off; refuse the browser's storage; plant a color outside the tokens and a pair below its minimum; block the site's font.

**Depends on**: Foundational; T036 also after T024 (US1), whose header holds the control's slot.

### Tests for User Story 2

- [ ] T028 [P] [US2] Write `tools/gate/test/color-literals.test.mjs`: a hexadecimal color, an `rgb()` or `oklch()` with a literal channel and a named color written as a declaration's value, as an SVG `fill` and as a whole string literal fail with `<file>:<line>`, in a `.css`, an `.astro`, a `.ts` and an `.svg` file; `var(--color-…)`, `color-mix()` over token references, `transparent`, `currentColor` and `inherit` pass; `src/design/tokens.ts` is not read (FR-008; [research.md](research.md) §7)
- [ ] T029 [P] [US2] Write `tools/gate/test/token-contrast.test.mjs`: a `text` pair below 4.5:1, a `large-text` and a `ui` pair below 3:1 fail naming the pair and the theme; a translucent layer is composited over the stack before measuring; a pair over a stack whose bottom is translucent fails; a pair naming a token that does not exist fails the build (FR-009; [research.md](research.md) §8)
- [ ] T030 [P] [US2] Write `tools/gate/test/fonts.test.mjs`: a font file under `src/fonts/<family>/` without a license file in its folder fails, and an `@font-face` source outside the repository fails, each with `<file>:<line>` (FR-010; [research.md](research.md) §9)
- [ ] T031 [P] [US2] Write `tools/gate/test/theme.test.mjs`, under every profile of `tools/gate/device-profiles.mjs`: the system in dark shows dark and in light shows light; the generated stylesheet keeps the dark values outside every media query; with script on, every page offers the control with its name in the page's language and `aria-pressed`; light chosen on the home holds on a project's page and, in a new page load with the system in dark, `data-theme` is set before `<body>` exists, read by a mutation observer added with `page.addInitScript`; with storage throwing, the control switches the open page with no error and the next page follows the system; with script off, the system's theme and no control; with `/theme.js` aborted and light stored, the system's theme on that page, and light again on the next page that loads it; a stored value other than `dark` or `light` is ignored; the two themes hold the same text and links (FR-011 to FR-015; [research.md](research.md) §10)
- [ ] T032 [P] [US2] Extend feature 004's `tools/gate/test/highlight.test.mjs`: a highlighting role whose computed color differs from its token fails, naming the role and the theme, in each theme (FR-016)

### Implementation for User Story 2

- [ ] T033 [US2] Write `src/design/pairs.ts` with the pairs of the frame and of the text ([data-model.md](data-model.md) `Token pair.foreground`, `Token pair.background` and `Token pair.kind`) and implement `tools/gate/checks/token-contrast.mjs` over `src/design/color.ts`, also failing a token syntax the build does not read and a translucent page background; depends on T029 and T008
- [ ] T034 [P] [US2] Implement `tools/gate/checks/color-literals.mjs` over every file of `src/` but `src/design/tokens.ts` ([data-model.md](data-model.md) `Design token`, *Where a color may be written*; [research.md](research.md) §7); depends on T028
- [ ] T035 [US2] Write `src/design/theme.ts` with the storage key and the accepted values ([data-model.md](data-model.md) `Theme choice.storage key` and `Theme choice.value`), the endpoint `src/pages/theme.js.ts`, which writes `/theme.js` from that module, and the `<script is:inline src="/theme.js">` element in `src/components/PageHead.astro` before the title ([contracts/design-tokens.md](contracts/design-tokens.md), *The theme*; [research.md](research.md) §10); depends on T011
- [ ] T036 [US2] Implement `src/motion/theme-control.ts`, a processed script imported by `src/components/SiteHeader.astro`: it creates a `<button data-script-only aria-pressed>` inside `[data-theme-control]`, named by the slot's label; a press sets `data-theme` and stores the choice inside a `try`, and a refused storage still switches the open page ([data-model.md](data-model.md) `Theme choice`, *States*); depends on T035 and T024
- [ ] T037 [US2] Implement `tools/gate/checks/theme.mjs` through `tools/gate/browser/profiles.mjs`, under every chosen profile; depends on T031, T036 and T013
- [ ] T038 [US2] Add one color token per highlighting role of feature 004's table to `src/design/tokens.ts`, the `.hl-<role>` rules that read them in `src/styles/code.css`, and the role-color comparison to `tools/gate/checks/highlight.mjs` ([contracts/design-tokens.md](contracts/design-tokens.md), *The highlighting roles*); depends on T032 and T008
- [ ] T039 [US2] Add the type families of the owner's prototype as the proposal: each family's files and its license in `src/fonts/<family>/`, from the family's official release — the owner places them when the agent's sandbox does not reach that release's host —, the `@font-face` rules in `src/styles/fonts.css` with `font-display: swap` and sources inside the repository, and the family stacks in [data-model.md](data-model.md) `Design token.fonts`; implement `tools/gate/checks/fonts.mjs`; depends on T030 and T008
- [ ] T040 [US2] Register `color-literals`, `token-contrast`, `fonts` and `theme` in `tools/gate/checks/index.mjs`, rewrite every color the site's styles hold outside the tokens, and run the gate and the suites of T028 to T032 green; depends on T033, T034 and T036 to T039
- [ ] T041 [US2] Build the proposal of the palette in both themes, the typography and the spacing, the theme control's form and each highlighting role's color, in the development environment, with every pair of `src/design/pairs.ts` at its minimum (FR-008, FR-013, FR-016, FR-020); depends on T040
- [ ] T042 [US2] **Owner:** choose the type families and see and test the palette, the typography, the spacing, the theme control and the highlighting colors on the computer, then on the phone; approve or ask for changes, which go back to T039 or T041; the agent records each approval in [verification.md](verification.md), *Owner approvals* ([data-model.md](data-model.md) `Owner approval.part`); depends on T041 and T016

**Checkpoint**: the site's source holds no color outside the tokens, every declared pair reaches its minimum in both themes, and every theme scenario passes (SC-002, SC-003).

---

## Phase 5: User Story 3 - On the phone as on the computer (Priority: P1)

**Goal**: every page under every chosen profile, each in its engine, with nothing past the screen's edge, no text over other text, the same content as on the computer, a navigation that folds and opens without script, and feature 004's accessibility checks run again.

**Independent Test**: run the test run of FR-017 and read what each profile provides; plant an element wider than the screen and a text over another; fold the navigation under a phone profile and open it with script off; run the gate's browser checks under the phone profiles.

**Depends on**: Foundational and T024 (US1), the navigation it folds.

### Tests for User Story 3

- [ ] T043 [P] [US3] Write `tools/gate/test/layout.test.mjs` over fixture pages, under each starting profile: an element past the edge — the page scrolling sideways, the element cut off with `overflow-x: hidden` on `html` and `body`, an element left of zero — fails naming the page, the profile and the element; the same element with script off under a phone profile fails too; a wide element inside a container with `overflow-x: auto` that fits and is reachable by keyboard passes; the cases of [research.md](research.md) §15 give its table's results, and a visually hidden text clipped to 1 px passes; a text, a link or a control hidden under a phone profile and shown under the computer profile fails; with script off under a phone profile, a folded navigation that opens with a click and with Enter, each item leading to its page, passes, and one whose items stay hidden fails (FR-017, FR-018, FR-045)
- [ ] T044 [P] [US3] Extend feature 004's `tools/gate/test/a11y.test.mjs`: axe, the keyboard path and the states beyond color run under each phone profile in its engine, each finding naming the profile; a touch target below axe's `target-size` fails under a phone profile; the `Tab` walk presses Enter on a closed `popovertarget` button and reaches the links inside; reduced motion, the page without style and the page without the font run only under the first computer profile (FR-019; [research.md](research.md) §14)

### Implementation for User Story 3

- [ ] T045 [P] [US3] Implement `tools/gate/checks/layout/edge.mjs`: each element's box against `document.documentElement.clientWidth`, the scrolling containers that fit and are reachable by keyboard left out, with script on under every chosen profile and again with script off under each phone profile ([research.md](research.md) §12); depends on T043
- [ ] T046 [P] [US3] Implement `tools/gate/checks/layout/overlap.mjs`: the line boxes of each visible text node, shrunk by half the leading when `line-height` is not `normal`, clipped by every ancestor that clips its overflow, and two boxes of elements neither containing the other intersecting by more than 1 CSS pixel in width and in height ([research.md](research.md) §15); depends on T043
- [ ] T047 [P] [US3] Implement `tools/gate/checks/layout/same-content.mjs`: every popover and `<details>` opened, the text blocks, the link targets and the controls compared with the first computer profile's ([research.md](research.md) §12); depends on T043
- [ ] T048 [P] [US3] Implement `tools/gate/checks/layout/folded-nav.mjs`: with script off, under each phone profile, each `popovertarget` button opened by click and by Enter, each item visible and leading to its page ([research.md](research.md) §13); depends on T043
- [ ] T049 [US3] Implement `tools/gate/checks/layout.mjs`, running T045 to T048 through `tools/gate/browser/profiles.mjs` under every chosen profile, register it in `tools/gate/checks/index.mjs`, and run the suite of T043 green; depends on T045 to T048 and T013
- [ ] T050 [US3] Extend feature 004's `tools/gate/checks/a11y.mjs` per [contracts/gate-checks.md](contracts/gate-checks.md), *Under which profile each browser check runs*, with the keyboard walk opening a closed `popovertarget` button, and run the suite of T044 green; depends on T044 and T013
- [ ] T051 [US3] Fold the navigation in `src/components/SiteNav.astro`: the list inside an element with the `popover` attribute, opened by a `<button popovertarget>` named from `src/i18n/interface-text.ts`, and the site's CSS resetting the user agent's popover rules where the owner's form shows it unfolded ([research.md](research.md) §13); `layout` and `a11y` pass under every chosen profile; depends on T024, T049 and T050
- [ ] T052 [US3] Run the test run of FR-017: the gate's browser checks over the frame's pages under the starting point and under any profile the owner asks to see, and record in [verification.md](verification.md), *Test runs of the device profiles*, what each profile provided — the viewport, the scale, mobile, touch and the engine — and how the pages behaved ([data-model.md](data-model.md) `Device profile.name`, `Device profile.engine` and `Device profile.kind`); depends on T049 to T051
- [ ] T053 [US3] **Owner:** decide the set of profiles from T052's record — `tools/gate/device-profiles.mjs` changes only by this decision, and each further run is recorded the same way — and see and test the navigation's fold on the computer, then on the phone; the agent records the decision and the approval in [verification.md](verification.md) ([data-model.md](data-model.md) `Owner approval.phone step`); depends on T052 and T016

**Checkpoint**: under every chosen profile, no page holds content past the edge or text over text, and the navigation opens without script (SC-004, SC-005, in part).

---

## Phase 6: User Story 4 - The projects, in one place and each on its own page (Priority: P1)

**Goal**: the published projects in one place of the home that does not grow with their number, and a page per project with the need, what was built, the decisions — each with its own address — and the results with their provenance.

**Independent Test**: on sample content, publish two projects and a draft, then add a third; compare the home's height under each profile; open each project's page; give one project numbers and another none.

**Depends on**: Foundational and T024 (US1).

### Tests for User Story 4

- [ ] T054 [P] [US4] Write the samples of story 4 under `tests/fixtures/content/projects/<language>/`: two valid projects in both languages, with `need` and `built` in Markdown holding a link and a code block, two decisions and numbers with provenance; a third valid project; a draft; a project without `need`, one without `built`, one with `decisions: []`, one with a decision `id` in uppercase, one with two decisions sharing an `id`, one with a body, one without numbers, and two published projects of a language sharing an `order`
- [ ] T055 [P] [US4] Write `tests/site/projects.test.mjs`: the place lists the published projects by `order`, each linking to its page; the draft is absent; a project's page shows the need, what was built and each decision under `<section id="<decision id>">`, the same `id` in both languages; each number shows its source, method and sample size on the page or one link away; a project without numbers shows no result block; each failing sample fails the build naming its file; with no published project, neither the place nor its navigation item appears (FR-007, FR-021 to FR-023)
- [ ] T056 [P] [US4] Write `tools/gate/test/home-height.test.mjs`: on sample content with two projects and with three, a home whose height is the same under every profile passes, and a place that grows fails naming the page and the profile; a project of the place that the `Tab` walk does not reach, or that is missing with script off, fails (FR-021)

### Implementation for User Story 4

- [ ] T057 [US4] Add to the `projects` collection in `src/content.config.ts`, through `src/content/markdown-fields.ts`, the fields of [data-model.md](data-model.md) `Project.title, description`, `Project.order`, `Project.need, built`, `Project.decisions` and `Project.body` — with feature 004's `Project.numbers` and `Project.images, draft` kept — and of `Decision.id`, `Decision.title` and `Decision.text`; a non-empty body and two decisions sharing an `id` fail the build naming the file, and two published projects of a language sharing an `order` fail it naming both files; depends on T014 and T054
- [ ] T058 [US4] Add the published projects to `src/site/pages.ts` and write `src/pages/[lang]/[projectsSegment]/[project].astro` and its page per [contracts/pages.md](contracts/pages.md), *A project's page and a note's page*, the results through feature 004's number shape; depends on T057 and T010
- [ ] T059 [US4] Implement `src/components/ProjectPlace.astro` in `src/pages/[lang]/index.astro`: the published projects by `order`, rendered only when there is one, with the navigation item only then ([contracts/pages.md](contracts/pages.md), *The home*); depends on T058 and T024
- [ ] T060 [US4] Implement `tools/gate/checks/home-height.mjs`, which builds the sample content with two projects and with three in temporary projects and compares the home under every chosen profile through `tools/gate/browser/profiles.mjs`, register it in `tools/gate/checks/index.mjs`, and run the suites of T055 and T056 green; depends on T055, T056, T059 and T013
- [ ] T061 [US4] Build the proposal of the place of the projects and of a project's page, in the development environment, on sample content (FR-020, FR-021); depends on T060
- [ ] T062 [US4] **Owner:** see and test the place of the projects and a project's page on the computer, then on the phone; approve or ask for changes, which go back to T061; the agent records the approval in [verification.md](verification.md) ([data-model.md](data-model.md) `Owner approval.computer step`); depends on T061 and T016

**Checkpoint**: every published project is reachable from the home, its page holds its decisions and its numbers with provenance, and adding one leaves the home's height unchanged (SC-004, SC-005, in part).

---

## Phase 7: User Story 5 - The notes, with the idea drawn step by step (Priority: P2)

**Goal**: the published notes, newest first, in a place that does not grow, each on its own page with its drawn explanation, and each note tied to a project's decision linked both ways.

**Independent Test**: on sample content, publish two notes with different dates and two with the same date, then add one more; tie a note to a decision; open a note with script off, with reduced motion and by keyboard only.

**Depends on**: Foundational, T015, T024 (US1) and T057 (US4), whose decisions a note mentions.

### Tests for User Story 5

- [ ] T063 [P] [US5] Write the samples of story 5 under `tests/fixtures/content/notes/<language>/` and `tests/fixtures/content/drawings/`: notes with different dates, two with the same date, one to add; a note without each of `title`, `date`, `subjects` and `explanation`, one with an empty body, one whose captions outnumber its drawing's steps and one naming a missing drawing; a note mentioning an existing decision, one mentioning a missing decision and one mentioning a decision of a draft project; a valid drawing of three steps, and drawings with a `<text>`, a `<script>`, a `style` attribute, steps 1 and 3 only, and no `viewBox`
- [ ] T064 [P] [US5] Write `tests/site/notes.test.mjs`: the most recent note comes first, and two notes of the same date come in the same order in both languages, by identifier; a note's page shows its title, its date in `<time datetime>` — `2026-11-20` shown as `20/11/2026` in pt-br and `Nov 20, 2026` in en, the build run with `TZ=America/Sao_Paulo` ([contracts/pages.md](contracts/pages.md), *Dates shown*) —, its subjects, its text and its explanation; a note tied to a decision links to `#<decision id>` and the decision lists the note; a mention of a missing decision fails the build naming the file and the decision, and so does a decision of a draft project in the gate's build; each failing sample names its file (FR-024 to FR-026)
- [ ] T065 [P] [US5] Write `tools/gate/test/drawings.test.mjs`: each failing drawing of T063 fails naming the file; the valid one passes (FR-027)
- [ ] T066 [P] [US5] Write `tools/gate/test/explanation.test.mjs`: with script off, every step drawn, every caption shown and no step button; with script on, step buttons marked `data-script-only`, reached by `Tab` with visible focus, the drawing showing the steps up to the active one, every caption in the page and the active one with `aria-current="step"` and a sign beyond color; with reduced motion, a step change shows its final state at once and the buttons still move (FR-027, FR-028)
- [ ] T067 [P] [US5] Extend `tools/gate/test/home-height.test.mjs` with notes: two notes and three, the same height under every profile, and each note of the place reached by the `Tab` walk and present with script off (FR-024); after T056

### Implementation for User Story 5

- [ ] T068 [US5] Add to the `notes` collection in `src/content.config.ts`, through `src/content/markdown-fields.ts`, the fields of [data-model.md](data-model.md) `Note.title, description`, `Note.date`, `Note.subjects`, `Note.body`, `Note.explanation` and `Note.decisions` — with feature 004's `Note.numbers, images, draft` kept — and of `Drawn explanation.drawing` and `Drawn explanation.steps`; an empty body, a missing drawing and a caption count differing from the drawing's `data-step` count fail the build naming the note ([research.md](research.md) §18); depends on T014 and T063
- [ ] T069 [US5] Add the decision index to `src/content/published.ts`: each mention resolved among the published projects, a missing one throwing `<file>: decision "<mention>" does not exist`, and the notes that mention each decision; depends on T068 and T057
- [ ] T070 [US5] Add the published notes to `src/site/pages.ts`, write `src/pages/[lang]/[notesSegment]/[note].astro` and its page, `src/components/NotePlace.astro` in the home — newest first, then by identifier, rendered only when there is one —, and the list of mentioning notes under each decision of the project page, each date formatted as [contracts/pages.md](contracts/pages.md), *Dates shown*, sets ([contracts/pages.md](contracts/pages.md)); depends on T069 and T058
- [ ] T071 [US5] Implement `src/components/Explanation.astro` — a `<figure>` with the drawing read by `import.meta.glob(…, { query: '?raw', import: 'default', eager: true })`, hidden from assistive technologies, and the ordered captions — and `src/motion/explanation-steps.ts`, the processed script that creates the step buttons and moves the active step through `src/motion/preference.ts` ([data-model.md](data-model.md) `Drawn explanation`, *Steps*; [research.md](research.md) §18); depends on T070 and T015
- [ ] T072 [US5] Implement `tools/gate/checks/drawings.mjs` over `src/content/drawings/` ([data-model.md](data-model.md) `Drawing`) and `tools/gate/checks/explanation.mjs` under the first computer profile, add the notes to `tools/gate/checks/home-height.mjs`, register the new checks in `tools/gate/checks/index.mjs`, and run the suites of T064 to T067 green; depends on T065 to T067, T071 and T060
- [ ] T073 [US5] Build the proposal of the place of the notes, a note's page and the drawn explanation with a sample drawing, in the development environment (FR-020, FR-024, FR-027); depends on T072
- [ ] T074 [US5] **Owner:** see and test the place of the notes, a note's page and the drawn explanation on the computer, then on the phone; approve or ask for changes, which go back to T073; the agent records the approval in [verification.md](verification.md) ([data-model.md](data-model.md) `Owner approval.part`); depends on T073 and T016

**Checkpoint**: every published note is reachable from the home and from the decisions it mentions, and its explanation reads the same with and without script.

---

## Phase 8: User Story 6 - The profile, from one place (Priority: P2)

**Goal**: the owner's profile — focus, tools, experience, education and hiring conditions — with every link from one place in the content, and the hero presenting it.

**Independent Test**: on sample profile content, see each field shown; remove one and build; change the LinkedIn link in its one place and see every page follow.

**Depends on**: Foundational and T023 to T024 (US1).

### Tests for User Story 6

- [ ] T075 [P] [US6] Write the samples of story 6 under `tests/fixtures/content/profile/<language>/`: a valid profile in both languages; a profile without each of `focus`, `tools`, `experience`, `education` and each `hiring` field; one with `hiring.timeZone: Brasilia`; one with an experience `start` of `2024`
- [ ] T076 [P] [US6] Write `tests/site/profile.test.mjs`: the profile shows the focus, the tools, the experience, the education and the hiring conditions — city and country, time zone, hiring formats and availability; a month `2024-03` of the experience and of the education shows as `03/2024` in pt-br and `Mar 2024` in en, the build run with `TZ=America/Sao_Paulo` ([contracts/pages.md](contracts/pages.md), *Dates shown*); each failing sample fails the build naming the file and the field; a new address in `linkedin.yaml` reaches every page's contact link and the profile with no other file edited; with no published profile, neither the hero nor the profile appears (FR-029 to FR-031)

### Implementation for User Story 6

- [ ] T077 [US6] Add to the `profile` collection in `src/content.config.ts`, through `src/content/markdown-fields.ts`, the fields of [data-model.md](data-model.md) `Profile.focus`, `Profile.tools`, `Profile.experience`, `Profile.education`, `Profile.hiring.city, hiring.country, hiring.availability`, `Profile.hiring.timeZone` — checked with `Intl.supportedValuesOf('timeZone')` — and `Profile.hiring.formats` ([research.md](research.md) §19); depends on T014 and T075
- [ ] T078 [US6] Implement `src/components/Profile.astro` and `src/components/Hero.astro`, which shows the profile and nothing of its own, in `src/pages/[lang]/index.astro`, each link read from the `links` collection, each month formatted as [contracts/pages.md](contracts/pages.md), *Dates shown*, sets, both rendered only with a published profile, and run the suite of T076 green; depends on T077 and T023
- [ ] T079 [US6] Build the proposal of the profile and the hero, in the development environment, on sample content (FR-020, FR-029, FR-031); depends on T078
- [ ] T080 [US6] **Owner:** see and test the profile and the hero on the computer, then on the phone; approve or ask for changes, which go back to T079; the agent records the approval in [verification.md](verification.md) ([data-model.md](data-model.md) `Owner approval.date`); depends on T079 and T016

**Checkpoint**: the profile shows every field from its file, and each link has one place.

---

## Phase 9: User Story 7 - A shared link shows a card (Priority: P2)

**Goal**: every page declares its metadata and share preview with a preview image of its own, the browser bar takes the page background of the theme in use, and the tab shows the site's icon, distinguishable in light and dark mode.

**Independent Test**: build the site and read each page's declarations; remove a page's preview image and a field; switch the theme and read the bar color; measure the icon's colors against the reference tab backgrounds; once live, paste the link of each kind of page into a LinkedIn post.

**Depends on**: Foundational; T086 also after T035 and T036 (US2).

### Tests for User Story 7

- [ ] T081 [P] [US7] Write `tools/gate/test/page-metadata.test.mjs`: a page without its title, description, canonical, `<html lang>`, an alternate, `x-default`, or any `og:` field, a canonical or `og:url` other than the domain plus the path, and a missing or wrongly sized preview image each fail naming the page and the field; a redirect page Astro writes, recognized by its `meta refresh`, is left out (FR-037 to FR-039; [research.md](research.md) §22)
- [ ] T082 [P] [US7] Write `tests/site/preview-images.test.mjs`: the build writes one `<path>preview.png` per page and language, a PNG of 1200 × 627 read from its header; no `preview-template/` page remains in the build; each page's `og:image` points to its own image; changing a sample page's title changes its image (FR-039; [research.md](research.md) §23)
- [ ] T083 [P] [US7] Extend `tools/gate/test/theme.test.mjs` with the bar color: the first matching `theme-color` meta equals the page background of the theme shown, with the system in dark and in light, with a stored choice, and after the control switches; with script off it follows the system (FR-041; [research.md](research.md) §24); after T031
- [ ] T084 [P] [US7] Write `tools/gate/test/icon.test.mjs`: a color of `/icon.svg` that is not a token fails; a color below 3:1 against a reference tab background of its mode fails, naming the color and the mode; the dark rule switches the colors under `colorScheme: 'dark'` (FR-042; [research.md](research.md) §24)

### Implementation for User Story 7

- [ ] T085 [US7] Complete `src/components/PageHead.astro` per [contracts/pages.md](contracts/pages.md), *What every page declares* ([data-model.md](data-model.md) `Page metadata.<html lang>`, `Page metadata.<title>, meta[name=description]`, `Page metadata.link[rel=canonical]`, `Page metadata.link[rel=alternate][hreflang]` and `Page metadata.og:*`), throwing on an empty title or description, naming the page; depends on T011
- [ ] T086 [US7] Add the two `theme-color` metas to `src/components/PageHead.astro`, before the theme script ([data-model.md](data-model.md) `Page metadata.meta[name=theme-color]`), and to `src/pages/theme.js.ts` and `src/motion/theme-control.ts` the update of both metas to the chosen theme's background, read from the metas ([contracts/design-tokens.md](contracts/design-tokens.md), *The bar color*); depends on T085, T035 and T036
- [ ] T087 [US7] Write `src/pages/preview-template/[...page].astro`, one template per entry of `src/site/pages.ts` with its title, description, the tokens and the site's fonts, and `tools/preview-images/capture.mjs`, which serves the build under the `site` it was built for — the site's address, or the preview's origin in a `preview:phone` build —, captures each template in Chromium at 1200 × 627 with a scale of 1 into `<path>preview.png` and removes `preview-template/` from the build ([data-model.md](data-model.md) `Preview image.file`, `Preview image.size` and `Preview image.source`); add the capture after Astro in the `build` script of `package.json`, so feature 002's `site-build` builds through it, and have `.github/workflows/publish.yml` install Chromium through `tools/gate/install/playwright.sh` before the publication build, with no cache; zizmor passes; depends on T082 and T085
- [ ] T088 [US7] Write `src/design/icon.ts`, the icon's shape with color names, and the endpoint `src/pages/icon.svg.ts`, which writes `/icon.svg` with each token's light value and a `<style>` whose `@media (prefers-color-scheme: dark)` rule switches to the dark ones; link it from `src/components/PageHead.astro`; implement `tools/gate/checks/icon.mjs` with the reference tab backgrounds of [contracts/design-tokens.md](contracts/design-tokens.md), *The icon*, over `src/design/color.ts`; depends on T084, T085 and T006
- [ ] T089 [US7] Implement `tools/gate/checks/page-metadata.mjs`, add the bar color cases to `tools/gate/checks/theme.mjs`, register `page-metadata` and `icon` in `tools/gate/checks/index.mjs`, and run the gate and the suites of T081 to T084 green; depends on T081, T083, T086 to T088 and T037
- [ ] T090 [P] [US7] Add to the `web_server` role's Caddyfile template `Cache-Control: public, max-age=0` for `/theme.js`, `/icon.svg` and every `preview.png`; `caddy validate` and `ansible-lint` pass; the edge's rule for the three files is feature 002's, applied by its T081 ([contracts/design-tokens.md](contracts/design-tokens.md), *Cache*; [research.md](research.md) §27)
- [ ] T091 [US7] **Owner:** apply the playbook with the change of T090, from the private inventory repository, with `--check --diff` first; its handler reloads Caddy and purges the cache ([002 FR-042](../002-commit-to-production/spec.md#functional-requirements)); depends on T090
- [ ] T092 [US7] Build the proposal of the preview template and of the icon, in the development environment — each template at its route, the icon in a browser tab in light and in dark mode (FR-020, FR-039, FR-042); depends on T089
- [ ] T093 [US7] **Owner:** see and test the preview template and the icon on the computer, then on the phone; approve or ask for changes, which go back to T092; the agent records the approval in [verification.md](verification.md) ([data-model.md](data-model.md) `Owner approval.part`); depends on T092 and T016
- [ ] T094 [US7] **Owner:** once the site is live with a published project and note (feature 006-real-content-and-translation), paste the link of the home, of a project and of a note, in each language, into a LinkedIn post or LinkedIn's Post Inspector, and report each card; the agent records each in [verification.md](verification.md), *Proofs* ([data-model.md](data-model.md) `Verification record`; FR-040, FR-044); depends on T093

**Checkpoint**: every page holds its complete metadata and its own preview image, the bar follows the theme in use, and the icon reaches 3:1 in both modes (SC-001; SC-008 once live).

---

## Phase 10: User Story 8 - Motion that never hides the content (Priority: P2)

**Goal**: the hero and the sections in the owner's order, animated over the finished page by one motion layer, which never creates or hides content, runs nothing with reduced motion and lets the tests reach its final state; the bundling of Motion proven once.

**Independent Test**: load an animated page with script off, with its script blocked and with reduced motion, and compare its text and links with the page at rest; run its browser test repeatedly with no change; run the bundling proof.

**Depends on**: Foundational, T002 and T078 (US6), the hero it animates.

### Tests for User Story 8

- [ ] T095 [P] [US8] Write `tools/gate/test/motion.test.mjs`: a `<canvas>` without `aria-hidden="true"` after the scripts run fails; an animated fixture page reaches `data-motion="settled"`, and one that never does fails naming the page; with every script request aborted, an element whose stylesheet starts it at `opacity: 0`, or with a `transform` that puts it off the page, fails naming the page and the element, and a skip link placed off the screen passes; and extend `tools/gate/test/color-literals.test.mjs` with `fillText` and `strokeText` in a site script, which fail with `<file>:<line>` (FR-033, FR-034; [research.md](research.md) §20); after T028
- [ ] T096 [P] [US8] Write `tests/site/motion-layer.test.mjs` over an animated fixture page: with script off and with every script request aborted, the same text and links as at rest, and no text with an effective opacity of 0 or outside the page ([research.md](research.md) §20); with reduced motion, no running animation and every piece in its final state; with motion on, the final state equal to the page at rest (FR-032)

### Implementation for User Story 8

- [ ] T097 [US8] Implement `src/motion/animate.ts`: every animation through `src/motion/preference.ts`, the starting state as the first keyframe written by the script, each `finished` collected and `data-motion="settled"` set on `<html>` when all resolve; it never calls `animateView` or `scopeMotion` ([research.md](research.md) §20); depends on T015 and T002
- [ ] T098 [US8] Animate, through `src/motion/animate.ts`, the hero's entrance and the sections in the order the owner's prototype shows, in `src/motion/home.ts`, imported by `src/pages/[lang]/index.astro`; a canvas drawing, if the proposal has one, carries `aria-hidden="true"` and reads its colors with `getComputedStyle` (FR-032, FR-033); depends on T097 and T078
- [ ] T099 [US8] Implement `tools/gate/checks/motion.mjs` under the first computer profile, with the hidden-text rule of [research.md](research.md) §20 over every page with every script request aborted, and the `fillText` and `strokeText` rule in `tools/gate/checks/color-literals.mjs`, register `motion` in `tools/gate/checks/index.mjs`, and run the gate — feature 004's `csp-browser` included, which proves Motion's writes under the policy in both engines — and the suites of T095 and T096 green; depends on T095, T096, T098 and T034
- [ ] T100 [US8] Run the animated page's suites 20 times in a row with no change, and record the results in [verification.md](verification.md), *Proofs* ([data-model.md](data-model.md) `Verification record`; FR-034); depends on T099
- [ ] T101 [US8] Write `tools/proofs/motion-bundle.mjs`, which builds the site with a Vite plugin listing, in `generateBundle`, each chunk's modules from `motion`, `framer-motion`, `motion-dom` and `motion-utils` with a `renderedLength` above zero, next to a build of the same page importing every Motion export; run it once and record in [verification.md](verification.md), *Proofs*, the functions the pages import and the module counts of both builds — modules, not bytes (FR-035; [research.md](research.md) §20); depends on T099
- [ ] T102 [US8] Build the proposal of the hero's motion, the other animations and the order of the sections, in the development environment (FR-020, FR-032); depends on T099
- [ ] T103 [US8] **Owner:** see and test the hero, the animations and the order of the sections on the computer, then on the phone, with motion on and with reduced motion; approve or ask for changes, which go back to T102; the agent records the approval in [verification.md](verification.md) ([data-model.md](data-model.md) `Owner approval.computer step`); depends on T102 and T016

**Checkpoint**: every animated page is the same, still and complete, without script, with the script failing and with reduced motion; the gate's motion tests are stable; the bundling is proven.

---

## Phase 11: User Story 9 - The site's own numbers come from the site (Priority: P3)

**Goal**: the counts of tests, checks and pages, computed at build time from the repository, each with its source, method and sample.

**Independent Test**: build the site and read each number with its provenance; add a test to the gate and a page to the sample content; build again and see the numbers change with no text edited.

**Depends on**: Foundational and T024 (US1).

### Tests for User Story 9

- [ ] T104 [P] [US9] Write `tools/gate/test/own-numbers.test.mjs`: a published count that differs from the recount fails naming the page and the count; a count without its source, method or sample fails; a test added to a suite and a page added to the sample content change the counts with no text edited; the count of pages equals the built pages that are not redirects; no page holds the pages' weight (FR-036; [research.md](research.md) §21)

### Implementation for User Story 9

- [ ] T105 [US9] Implement `src/site/own-numbers.ts` ([data-model.md](data-model.md) `Site's own number.tests`, `Site's own number.checks` and `Site's own number.pages`), with the tests counted over the TypeScript compiler and the source taken from `SITE_VERSION`, and `src/components/OwnNumbers.astro`, each number with its source, its method from `src/i18n/interface-text.ts` and its sample; depends on T104
- [ ] T106 [US9] Implement `tools/gate/checks/own-numbers.mjs`, register it in `tools/gate/checks/index.mjs`, and run the suite of T104 green; depends on T105
- [ ] T107 [US9] Build the proposal of the site's own numbers and where they show, in the development environment (FR-020, FR-036); depends on T106
- [ ] T108 [US9] **Owner:** see and test the site's own numbers on the computer, then on the phone; approve or ask for changes, which go back to T107; the agent records the approval in [verification.md](verification.md) ([data-model.md](data-model.md) `Owner approval.phone step`); depends on T107 and T016

**Checkpoint**: every number about the site changes with the repository and shows its provenance (SC-007).

---

## Phase 11b: User Story 10 - The visitor reads what a visit sends and where it goes (Priority: P3)

**Goal**: a privacy page in each language, linked from every page's footer.

**Independent Test**: on sample content, follow the footer's privacy link from each page of each language and see the privacy page of that language; remove one language's sample notice and see the build fail.

**Depends on**: Foundational and T024 (US1).

### Tests for User Story 10

- [ ] T115 [P] [US10] Write the samples of story 10 under `tests/fixtures/content/privacy/`: a notice in each language, and a pair missing the English one ([data-model.md](data-model.md) `Privacy notice.title`, `Privacy notice.description`, `Privacy notice.body`, `Privacy notice.updated`)
- [ ] T116 [P] [US10] Write `tools/gate/test/privacy-link.test.mjs`: a page whose footer lacks the privacy link, and one whose link leads to the other language's privacy page, fail naming the page; the "not found" pages are checked too (FR-047)

### Implementation for User Story 10

- [ ] T117 [US10] Add the `privacy` collection to `src/content.config.ts` ([data-model.md](data-model.md) `Privacy notice.title`, `Privacy notice.description`, `Privacy notice.body`, `Privacy notice.updated`), the `privacy` section to `src/i18n/routes.ts`, the page to `src/site/pages.ts` and `src/pages/[lang]/[privacySegment].astro`, and the link to `src/components/SiteFooter.astro`, with its label in `src/i18n/interface-text.ts` (FR-046); depends on T024, T115
- [ ] T118 [US10] Implement `tools/gate/checks/privacy-link.mjs`, register it in `tools/gate/checks/index.mjs`, and run the suite of T116 green; depends on T116, T117
- [ ] T119 [US10] Build the proposal of the privacy page's form and of its route names, in the development environment (FR-020, FR-003); depends on T118
- [ ] T120 [US10] **Owner:** see and test the privacy page on the computer, then on the phone; approve or ask for changes, which go back to T119; the agent records the approval in [verification.md](verification.md) ([data-model.md](data-model.md) `Owner approval.phone step`); depends on T119

**Checkpoint**: every page links to the privacy page of its language, and the page exists in both (SC-010).

---

## Phase 12: Polish & Cross-Cutting Concerns

**Purpose**: the registry, the documents, the gate's time and the whole feature validated.

- [ ] T109 Update `tools/gate/test/registry.test.mjs` to the registry with the checks of [contracts/gate-checks.md](contracts/gate-checks.md) added to those of features 001 to 004, each in `full` and `staged` (FR-043)
- [ ] T110 Bring the gate's new checks into `docs/architecture.md` and `docs/decisions.md`, each pointing to its detail and not repeating it: `docs/architecture.md` §6, *Quality gate*, and `docs/decisions.md`, *Quality gate* — the frame, the languages, the tokens and their contrast, the themes, the layout under the device profiles, the metadata, the icon, the motion and the site's own numbers
- [ ] T111 Measure the gate's time on the owner's machine, three runs of `npm run verify`, and in the CI runs of the PR, and record it, with the method, the sample and the number of profiles, in ADR-0007, against its reassessment trigger ([research.md](research.md) §25)
- [ ] T112 Run the steps of [quickstart.md](quickstart.md) not yet covered by a suite or an earlier task, and confirm each gives its expected result
- [ ] T113 Confirm that [verification.md](verification.md) holds an approval line, with both steps, for every visual part of FR-020 — the tokens, the fonts, the shared parts, the theme control, the hero and the order of the sections, the projects, the notes and the drawn explanation, the profile, the site's own numbers, the preview template and the icon —, the test runs and the owner's decision on the profiles, and the proofs of T008, T100 and T101; and that nothing in it names the server, its network or an address of the local network (SC-009, FR-044)
- [ ] T114 Run `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` on the finished feature; all three pass, with no check downgraded and no finding silenced (Principle IV)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 to T003 start at once, except T002, which T001 precedes.
- **Foundational (Phase 2)**: after Setup; blocks every story. T004 and T005 come before T013 and T016; T006 and T007 before T008; T008 to T010 before T011.
- **User stories (Phases 3 to 11)**: all start after Foundational, with the cross-story dependencies below.
- **Polish (Phase 12)**: after every story; T113 waits for every **Owner** approval but T094, which waits for feature 006.

### User Story Dependencies

- **US1 (P1)**: after Foundational. Its header, T024, is where US2's control, US3's fold and US4 to US9's navigation items go.
- **US2 (P1)**: after Foundational; T036 after T024 (US1).
- **US3 (P1)**: after Foundational and T024 (US1).
- **US4 (P1)**: after Foundational and T024 (US1).
- **US5 (P2)**: after Foundational, T024 (US1) and T057 (US4); T067 after T056, T072 after T060.
- **US6 (P2)**: after Foundational and T023 to T024 (US1).
- **US7 (P2)**: after Foundational; T086 after T035 and T036 (US2); T089 after T037 (US2); T094 after feature 006 is live.
- **US8 (P2)**: after Foundational and T078 (US6); T099 after T034 (US2).
- **US9 (P3)**: after Foundational and T024 (US1).
- **US10 (P3)**: after Foundational and T024 (US1); the real notice is feature 006's.
- Every **Owner** approval needs T016, the phone preview.

### Within Each User Story

- The suites first, failing; then the code; then the gate green; then the proposal; then the owner's approval; then, where there is one, the proof.
- `tools/gate/checks/index.mjs` is changed by T025, T040, T049, T060, T072, T089, T099 and T106: they never run in parallel.
- `src/content.config.ts` is changed by T023, T057, T068 and T077; `src/content/published.ts` by T023 and T069; `src/site/pages.ts` by T010, T058 and T070: in that order.
- `src/components/PageHead.astro` is changed by T011, T035, T085, T086 and T088; `src/components/SiteHeader.astro` and `SiteNav.astro` by T024, T036 and T051; `src/pages/[lang]/index.astro` by T059, T070, T078, T098 and T105: never in parallel.
- `src/design/tokens.ts` is changed by T008, T038, T039 and the owner's decisions of T042: in that order.
- `src/i18n/interface-text.ts` is changed by every task that adds a label; two such tasks never run in parallel.
- `tools/gate/test/theme.test.mjs` by T031 and T083; `tools/gate/test/home-height.test.mjs` by T056 and T067; `tools/gate/test/color-literals.test.mjs` by T028 and T095; `tools/gate/checks/color-literals.mjs` by T034 and T099; `tools/gate/checks/theme.mjs` by T037 and T089: in that order.
- `package.json` is changed by T002, T016 and T087; `astro.config.mjs` by T008 and T016: never in parallel.

### Parallel Opportunities

- Setup: T001 and T003.
- Foundational: T006, T009, T012, T014 and T015 together; T004 beside them.
- US1: T017 to T022 together.
- US2: T028 to T032 together; T034 beside T033.
- US3: T043 and T044 together; then T045 to T048 together.
- US4: T054 to T056 together. US5: T063 to T067 together. US6: T075 and T076. US7: T081 to T084 together, and T090 beside the rest. US8: T095 and T096.
- After US1, the suites of US2 to US10 can be written side by side; their implementation follows the shared files above.

---

## Parallel Example: User Story 1

```text
# The samples and the suites, together:
Task: "Write the samples of story 1 under tests/fixtures/content/links/"
Task: "Write tools/gate/test/page-frame.test.mjs"
Task: "Write tools/gate/test/contact.test.mjs"
Task: "Write tools/gate/test/language-links.test.mjs"
Task: "Write tools/gate/test/not-found.test.mjs"
Task: "Write tests/site/frame.test.mjs"
```

## Parallel Example: User Story 3

```text
# After the suite of T043:
Task: "Implement tools/gate/checks/layout/edge.mjs"
Task: "Implement tools/gate/checks/layout/overlap.mjs"
Task: "Implement tools/gate/checks/layout/same-content.mjs"
Task: "Implement tools/gate/checks/layout/folded-nav.mjs"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup.
2. Phase 2: Foundational.
3. Phase 3: User Story 1 — every page, in both languages, with the same frame.
4. **Stop and validate**: every page holds the frame and the language link to its counterpart, no e-mail address or form exists, and the owner approved the shared parts on the computer and on the phone.

### Incremental Delivery

1. US1: the frame, in both languages.
2. US2: the tokens, the fonts and the themes.
3. US3: the device profiles, the layout checks and the folded navigation, with the owner's decision on the set of profiles.
4. US4: the projects.
5. US5: the notes and the drawn explanation.
6. US6: the profile and the hero.
7. US7: the metadata, the preview images, the bar color and the icon; the LinkedIn card once feature 006 is live.
8. US8: the motion layer and its proofs.
9. US9: the site's own numbers.
10. US10: the privacy page.
10. Polish: the registry, the documents, the gate's time and the whole feature validated.

---

## Notes

- [P] tasks touch different files and depend on no unfinished task.
- An **Owner** task is never done by the agent; the agent records what waits for it and moves on (Principle VIII). A proposal is not a decision: no visual value is final until its owner's approval is recorded (FR-020).
- Every check that fails names what failed; none is downgraded to a warning (Principle IV).
