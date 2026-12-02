# Contract: the checks this feature adds to the gate

The gate's interface — modes, output, exit codes, notices — is feature 001's ([its contract](../../001-repository-foundation/contracts/gate-cli.md)), with the site checks of [feature 002](../../002-commit-to-production/contracts/gate-checks.md) and [feature 004](../../004-nothing-ships-broken/contracts/gate-checks.md). This feature adds checks, extends two of feature 004's, and adds no new kind of line.

## Checks added or extended

| Check | Requirement | full | staged | history | What fails |
|---|---|---|---|---|---|
| `page-frame` | FR-004, FR-007 | yes | yes | no | a page without the skip link as its first focusable element, the brand leading to its language's home, the main navigation, the contact link to the LinkedIn address of `src/content/links/linkedin.yaml` or the footer; a navigation link to the page itself without `aria-current="page"`; a section that holds no item |
| `contact` | FR-005 | yes | yes | no | a `mailto:` link anywhere; a `<form>`; an e-mail address in a page's text, `alt`, `title` or `aria-label` outside `<code>` and `<pre>` |
| `language-links` | FR-002, FR-006 | yes | yes | no | a page without exactly one language link; a link to a page the build lacks; a link that is not the page's counterpart, computed from the route table; a "not found" page whose link is not the other language's home |
| `not-found` | FR-006 | yes | yes | no | an `href` or `src` of a "not found" page that does not start with `/`, `#` or `https://`; served at three depths under each prefix and with none: the wrong language's page, a status other than 404, the frame missing, the stylesheet not applied, a link that does not resolve |
| `color-literals` | FR-008, FR-033 | yes | yes | no | a color value in a file of `src/` other than `src/design/tokens.ts`; a `fillText` or `strokeText` call in the site's scripts |
| `token-contrast` | FR-009 | yes | yes | no | a declared pair below its kind's minimum, in either theme; a token value in a syntax the build does not read; a page background that is not opaque |
| `fonts` | FR-010 | yes | yes | no | a font file under `src/fonts/` without a license file in its folder; an `@font-face` source outside the site |
| `theme` | FR-011 to FR-015, FR-041 | yes | yes | no | under every chosen profile: a first visit not in the system's theme; a stored choice applied after `<body>` starts; the control missing with script on, or present with script off; the control without a name in the page's language or without its state; an error when storage is refused; the theme shown differing from the stored choice on the next page; the two themes differing in text or links; the bar color differing from the page background token of the theme shown, before and after the control switches it |
| `highlight` (feature 004's, extended) | FR-016 | yes | yes | no | also: a highlighting role whose computed color is not its token's, in either theme |
| `layout` | FR-017, FR-018, FR-045 | yes | yes | no | under every chosen profile, and with script off under each phone profile: an element past the screen's edge, outside a container that scrolls by itself and is reachable by keyboard; visible text over other visible text; text, a link or a control missing compared with the first computer profile; with script off, a folded navigation that does not open or an item that does not lead to its page |
| `a11y` (feature 004's, extended) | FR-019 | yes | yes | no | also under every chosen phone profile, in its engine: an axe violation in either color preference, the keyboard path, a state shown only by color |
| `home-height` | FR-021, FR-024 | yes | yes | no | on sample content, under every chosen profile: the home's height changing when a project or a note is added; a project or a note of the place that the keyboard walk or the page without script does not reach |
| `drawings` | FR-027 | yes | yes | no | a drawing without `viewBox`; steps not numbered from 1 with no gap; a `<text>`, a `<script>` or a `style` attribute in a drawing |
| `explanation` | FR-027, FR-028 | yes | yes | no | with script off: a step or a caption missing, or a step button present; with script on: a step button the keyboard does not reach, without visible focus, or an active step marked only by color; with reduced motion: a step that does not appear in its final state at once |
| `motion` | FR-032 to FR-034 | yes | yes | no | a `<canvas>` not hidden from assistive technologies after the scripts run; an animated page that does not reach its settled state; on every page, with every script request aborted, a text whose effective opacity is 0, or whose box lies wholly outside the page, focusable elements aside |
| `own-numbers` | FR-036 | yes | yes | no | a published count different from the recount over the repository; a count without its source, method or sample; a page that holds the pages' weight |
| `page-metadata` | FR-037 to FR-039 | yes | yes | no | a page without its title, description, canonical, language, alternates, a share preview field or its preview image; a canonical or `og:url` that is not the domain plus the path; a preview image that is not a 1200 × 627 PNG |
| `icon` | FR-042 | yes | yes | no | a color of `/icon.svg` that is not a token; a color below 3:1 against a reference tab background, in light or in dark mode |

None needs the network, so every one also runs in the `pre-commit` hook ([001 FR-002](../../001-repository-foundation/spec.md#functional-requirements)). The page checks leave out the root page and the redirect pages Astro writes, recognized by the `meta refresh` in their head, as feature 004 decided ([004 research §9](../../004-nothing-ships-broken/research.md)).

## Under which profile each browser check runs

The profiles are `tools/gate/device-profiles.mjs`'s, each in the engine its registry entry names ([data-model.md](../data-model.md), *Device profile*).

| Check | Profiles |
|---|---|
| `layout`, `home-height`, `theme` | every chosen profile |
| `a11y`: axe, the keyboard path, states beyond color | every chosen profile (FR-019) |
| `a11y`: reduced motion, the page without style, the page without the font | the first computer profile |
| `not-found`, `explanation`, `motion`, `highlight`, feature 004's `csp-browser` and feature 002's `no-script` | the first computer profile; `csp-browser` also in WebKit, as feature 004 set |

Every browser check opens the build served as feature 004 set — under `https://sisbodeveloper.com.br/`, from the build folder, with the server's headers and no network ([004 research §10](../../004-nothing-ships-broken/research.md)) —, now through `tools/gate/site-answers.mjs`, which also answers a missing path with the "not found" page of its prefix and status 404, as the web server does ([002 contract](../../002-commit-to-production/contracts/server.md)). Each check opens a page once per profile and runs all its cases on it, and each run emulates `dark` and `light` explicitly: the browsers report `light` when no preference is set (research §10).

## Output

Findings keep feature 001's line. Locations:

| Check | Location of a finding |
|---|---|
| `page-frame`, `contact`, `language-links`, `page-metadata` | `<page>` |
| `not-found` | `<page>` or `<URL asked>` |
| `color-literals`, `fonts` | `<file>:<line>` |
| `token-contrast` | `<foreground> on <background>  <theme>` |
| `theme`, `layout`, `home-height` | `<page>  <profile>` |
| `a11y` | `<page>  <profile>  <scheme>` |
| `highlight` | `<role>  <theme>` |
| `drawings` | `<file>` |
| `explanation`, `motion` | `<page>` |
| `own-numbers` | `<page>  <count>` |
| `icon` | `<color>  <mode>` |

Examples, with placeholders:

```text
contact  en/notes/<note>/index.html  e-mail address in the text
language-links  pt-br/<segment>/<project>/index.html  leads to /en/<segment>/<other>/, not to its counterpart
color-literals  src/components/<Component>.astro:18  #f1af57
token-contrast  muted on paper  light  3.92 below 4.5
layout  pt-br/index.html  Galaxy S9+  past the edge: nav > ul (right 412, screen 320)
layout  en/index.html  iPhone 17  text over text: a "Setup" and a "Rodrigo Norys"
a11y  en/index.html  iPhone 17  dark  target-size  <selector>
home-height  pt-br/index.html  Desktop Chrome  2400 with 2 projects, 2680 with 3
own-numbers  en/index.html  tests  shows 212, recount 214
icon  <color>  dark  2.4 below 3
```

## Tools it calls

| Tool | How | Pinned by |
|---|---|---|
| Astro | the shared build; the sample builds of `home-height`, as feature 004's fixtures are built | ADR-0001 |
| parse5 | the Node API, `scriptingEnabled: false` | ADR-0007 |
| Playwright | Chromium and WebKit from `.tools/playwright/`; the device registry, `devices[<name>]` | ADR-0007 |
| `@axe-core/playwright` | feature 004's tags, unchanged | ADR-0007 |
| TypeScript | the compiler API, for the recount of tests | ADR-0001 |
