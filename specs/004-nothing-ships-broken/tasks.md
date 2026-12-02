---

description: "Task list for feature 004-nothing-ships-broken"
---

# Tasks: Nothing ships broken

**Input**: Design documents from `specs/004-nothing-ships-broken/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: requested. SC-001 asks every forbidden sample of stories 1, 2, 3, 4, 5 and 7 to fail and every allowed one to pass, and the plan's *Testing* names `node:test` for every check and Playwright for the browser checks. Each story writes its suites first; they fail before the code exists. The live proof of the policy is recorded where FR-033 sets.

**Organization**: tasks are grouped by user story, so each story can be implemented and tested on its own.

**Order with the rest of the project**: this feature is implemented after feature 003, whose counter it changes, and before feature 005, whose pages, theme script and motion layer pass under its checks.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to (US1 to US7)
- **Owner:** the task is the owner's own step; the agent does not do it, and the tasks that depend on it wait (Principle VIII)

## Rules for every task

- **Samples built at run time.** Every failing and passing sample lives under `tests/fixtures/content/` or is written by the test into a temporary Astro project built with the project's configuration; no collection reads them, and no build publishes them (FR-009).
- **No network in a check or a suite**, except `published-urls` in `full` mode; the browser checks serve the build under the site's own address through `tools/gate/site-origin.mjs` ([research.md](research.md) §10).
- **No flag turns a check off, and no check becomes a warning** (Principle IV); a notice never changes the exit code ([contracts/gate-checks.md](contracts/gate-checks.md), *Output*).
- **Every pin is the newest version at least 7 days old when the task pins it** ([research.md](research.md) §1).
- **Check modules.** A new module in `tools/gate/checks/` exports its identifier, its modes and a function that takes the run context and returns findings and notices, like features 001 and 002's.
- **The agent never reaches the server** ([001 FR-022](../001-repository-foundation/spec.md#functional-requirements)), nor applies the playbook: every task that does is the owner's.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: the starting point, the new dependencies and the browsers.

- [ ] T001 [P] Confirm the prerequisites of [quickstart.md](quickstart.md): features 001 to 003 implemented on `main` — `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` pass —, and the documents of features 001 to 003 aligned with this feature's: 001's `contracts/gate-cli.md` with the notice lines, 002's `research.md` with Dependabot's exclusion of `@astrojs/compiler-rs`, and 003's `contracts/counter.md` with the counter as a processed script ([research.md](research.md) §19). A missing item goes to the owner and blocks only the tasks that need it (Principle VIII)
- [ ] T002 Add to `package.json`, as exact development dependencies, `@axe-core/playwright` 4.14.0 (ADR-0007) and `@astrojs/compiler-rs` 0.5.3 (ADR-0014), run `npm ci`, and confirm `npm ls --all` resolves `axe-core` 4.14.1 and `@astrojs/compiler-binding` 0.5.3 with no conflict and the gate's `adr-dependencies` check passes ([research.md](research.md) §1)
- [ ] T003 [P] Change `tools/gate/install/playwright.sh` to install `chromium webkit` into `.tools/playwright/`, with `--with-deps` in CI, and `.github/workflows/verify.yml` to call it with both browsers; zizmor passes ([research.md](research.md) §10)
- [ ] T004 [P] Add to `.github/dependabot.yml`, in the npm group of minor and patch versions, `exclude-patterns: ["@astrojs/compiler-rs"]`, so each new version comes in a PR of its own (ADR-0014)
- [ ] T005 [P] Add to the agent's settings of feature 001, `.claude/settings.json`, the rules of [research.md](research.md) §18: `npm run weight`, the WebKit install of `tools/gate/install/playwright.sh`, and the network domains `published-urls` reads — `api.github.com` and the release asset host, measured in T051 —; the `permissions` check passes

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the two measurements the browser checks rely on, the serving under the site's own address, the page-text reader and the gate's notices.

**⚠️ CRITICAL**: no story starts before this phase ends.

- [ ] T006 Measure, in a throwaway Playwright test under `tests/site/`, in Chromium and in WebKit: a page fulfilled by `route.fulfill()` under `https://sisbodeveloper.com.br/` with a `Content-Security-Policy` header that forbids inline script, holding an inline script that sets a flag — the flag must stay unset; and a violation listener installed with `page.addInitScript` — it must record the blocked script. If the first fails, also measure, in each engine, how the test browser resolves `sisbodeveloper.com.br` to the loopback address for the HTTPS fallback of [research.md](research.md) §10. Record the results, with the command and the browser versions, in [verification.md](verification.md) ([data-model.md](data-model.md) `Verification record`; [research.md](research.md) §10), and remove the throwaway test
- [ ] T007 Write `tools/gate/test/site-origin.test.mjs`: a page of a built fixture is served under the site's address with the header given, a request to the counter's origin gets the stub, any other origin is aborted, and a missing path answers 404 with the "not found" page of its prefix ([contracts/gate-checks.md](contracts/gate-checks.md), *How the browser checks see the site*)
- [ ] T008 Implement `tools/gate/site-origin.mjs`, the serving helper of [research.md](research.md) §10 — with the fallback of serving over HTTPS on the loopback address, under the site's own name, when T006's first measurement failed — the policy's origin stays the same —, and reading violations from console messages when its second failed —, taking the policy header from `web_server_content_security_policy` in `ansible/roles/web_server/defaults/main.yml`; while the role has no such key, before T036 adds it, the helper sends no `Content-Security-Policy` header, so T008 and T009 do not wait for US2; depends on T006 and T007
- [ ] T009 Move feature 002's `no-script` check, in `tools/gate/checks/no-script.mjs`, and feature 003's counter suite, `tests/site/counter.test.mjs`, to `tools/gate/site-origin.mjs`, and run them green; depends on T008
- [ ] T010 [P] Write `tools/content-guards/page-text.test.mjs` and implement `tools/content-guards/page-text.mjs`: parse5 with `scriptingEnabled: false`, `<template>` content skipped, each text node and each `alt`, `title` and `aria-label` value with its page and whether it sits inside `<code>` or `<pre>` ([research.md](research.md) §8); a `<noscript>` element's text is read
- [ ] T011 [P] Write `tools/gate/test/notices.test.mjs` and add to the gate's output, in `tools/gate/cli.mjs` and its report module, the notice lines `<check>  <location>  pending: <detail>` and `review: <detail>`, which never change the exit code and which the summary line counts apart from the findings ([data-model.md](data-model.md) `Gate finding and gate notice.finding` and `Gate finding and gate notice.notice`; [contracts/gate-checks.md](contracts/gate-checks.md), *Output*)

**Checkpoint**: the browser checks see the site under its own address, offline; the gate prints notices without failing on them.

---

## Phase 3: User Story 1 - Content that is not ready never goes live (Priority: P1) 🎯 MVP

**Goal**: a number without provenance, an unquoted source, placeholder text anywhere, a draft and a content image without alternative text never reach the visitor; the gate names the placeholder text it lets through, and the development environment shows the drafts.

**Independent Test**: add each sample of story 1 to the fixtures and see the publication build fail naming the file or the page, the draft absent from the build and present in `astro dev`, and the gate pass with a `pending` notice for each placeholder.

**Depends on**: Foundational.

### Tests for User Story 1

- [ ] T012 [P] [US1] Write the samples of story 1 under `tests/fixtures/content/`: a valid project, note and profile in each language; a number without `sampleSize`, with `sampleSize: 0`, with `sampleSize: 2.5` and with `unit: "  "`; `source` and `method` unquoted, in block style and in flow style, and one with " #"; each placeholder mark in a data value, in a body and in a code block, one with a decomposed `Í`, and "draft" in lowercase running text; a draft note and a draft project; an image in the data without `alt`, with `alt: ""` and with `alt: "   "`; a Markdown image with empty text, a reference image with empty text and an `<img>` without `alt` written in the Markdown
- [ ] T013 [P] [US1] Write `tests/site/content-schema.test.mjs`: the build of each failing sample exits 1 and names its file, `sampleSize: 0`, `sampleSize: 2.5` and `unit: "  "` included; the valid samples build; a `file()` loader in `src/content.config.ts` fails; a numeric field outside the number with provenance fails (FR-001, FR-002, FR-008; [research.md](research.md) §2)
- [ ] T014 [P] [US1] Write `tools/content-guards/yaml-quotes.test.mjs`: each unquoted `source` or `method` fails with `<file>:<line>`, in a `.yaml` file and in a Markdown frontmatter, block and flow style and block scalars included; quoted values pass; the same keys in a Markdown body pass (FR-003; [research.md](research.md) §3)
- [ ] T015 [P] [US1] Write `tools/content-guards/placeholder.test.mjs`: with `SITE_VERSION` set, each mark fails in a content file with `<file>:<line>` and in a generated page — visible text, code included, `alt`, `title` and `aria-label`, a footer label and a component's text — with `<page>`; without `SITE_VERSION`, the same samples pass, each with one `pending` notice; "draft" in lowercase, a field named `draft` and "DRAFTED" pass (FR-004, FR-005; [research.md](research.md) §4)
- [ ] T016 [P] [US1] Write `tools/content-guards/markdown-images.test.mjs`: an empty or blank image text, an empty reference image text and an `<img>` without or with a blank `alt` in the Markdown fail with `<file>:<line>`; the same inside a fenced code block pass (FR-008; [research.md](research.md) §6)
- [ ] T017 [P] [US1] Write `tools/gate/test/drafts.test.mjs` and `tools/gate/test/content-access.test.mjs`: a generated page whose path ends in a draft's identifier, and an internal link to one, fail naming the page; a module of `src/` other than `src/content/published.ts` importing `getCollection`, `getEntry`, `getEntries` or `render` from `astro:content` fails with `<file>:<line>` (FR-007; [research.md](research.md) §5)
- [ ] T018 [P] [US1] Write `tests/site/drafts.test.mjs`: the draft note is absent from the home page, the list of notes and its own URL, and no page links to it, in a build with `NODE_ENV` unset and in one with `NODE_ENV=production`; the draft project is absent from the set of projects; both are present in `astro dev`; and `tests/site/fixtures-unpublished.test.mjs`: the publication build's `dist/` holds no page built from `tests/fixtures/content/` (FR-006, FR-009; [research.md](research.md) §5 and §7)

### Implementation for User Story 1

- [ ] T019 [US1] Write `src/content.config.ts` with `projects`, `notes` and `profile`, each with the `glob()` loader over `src/content/<collection>/<language>/`, and their schemas from `astro/zod`: the number with provenance ([data-model.md](data-model.md) `Number with provenance.value`, `Number with provenance.unit`, `Number with provenance.source`, `Number with provenance.method` and `Number with provenance.sampleSize`), the draft mark in `projects` and `notes` ([data-model.md](data-model.md) `Content collections.draft`), the list of numbers ([data-model.md](data-model.md) `Content collections.numbers`) and the list of images with `image()` and their alternative text ([data-model.md](data-model.md) `Content collections.images`); create the empty folders of each collection and language; depends on T012 and T013
- [ ] T020 [US1] Write `src/content/published.ts`, the only reader of `astro:content`, whose `getPublished(collection)` leaves out the items with `draft: true` unless `import.meta.env.DEV` ([data-model.md](data-model.md) `Content collections.draft`, *Draft states*); depends on T019
- [ ] T021 [P] [US1] Implement `tools/content-guards/yaml-quotes.mjs` ([research.md](research.md) §3); depends on T014
- [ ] T022 [P] [US1] Implement `tools/content-guards/placeholder.mjs`, with a content mode over `src/content/` and a pages mode over a build folder through `tools/content-guards/page-text.mjs`, failing when `SITE_VERSION` is set and printing `pending` notices otherwise ([data-model.md](data-model.md) `Placeholder mark`; [research.md](research.md) §4); depends on T015 and T010
- [ ] T023 [P] [US1] Implement `tools/content-guards/markdown-images.mjs` ([research.md](research.md) §6); depends on T016
- [ ] T024 [US1] Change the `build` script of `package.json` so it sets `NODE_ENV=production`, runs `yaml-quotes`, `placeholder` (content) and `markdown-images` before `astro build` and `placeholder` (pages) after it, and fails on any of them; change feature 002's `site-build` check, in `tools/gate/checks/site-build.mjs`, to build through the same pipeline; depends on T021 to T023
- [ ] T025 [P] [US1] Implement `tools/gate/checks/content-schema.mjs`, `yaml-quotes.mjs`, `placeholder.mjs` and `markdown-images.mjs`, which report what the run's shared build found — its schema and its guards — without running them again, so a defect is one finding and a placeholder one notice, in the `full` and `staged` modes ([contracts/gate-checks.md](contracts/gate-checks.md)); depends on T024
- [ ] T026 [P] [US1] Implement `tools/gate/checks/drafts.mjs` and `tools/gate/checks/content-access.mjs` ([research.md](research.md) §5); depends on T017 and T020
- [ ] T027 [US1] Register the checks of T025 and T026 in `tools/gate/checks/index.mjs`, and run the gate, `npm test` and the suites of T013 to T018 green; depends on T019 to T026

**Checkpoint**: a publication build that completes holds no placeholder text, number without provenance, content image without alternative text or draft (SC-002), and every sample of story 1 gives its result (SC-001).

---

## Phase 4: User Story 2 - Only the scripts the build produced run in the visitor's browser (Priority: P1)

**Goal**: the policy by location in every page and in every header, no script or style written inside a page, code highlighting by class, and the proof that nothing added on delivery runs, in Chromium and in WebKit.

**Independent Test**: on a built page, add scripts at the start of the document, in the head, in the body and from `/cdn-cgi/`, and see none run in either engine; see the site's own script and the counter's stub run; put a script or a `style` attribute in a page and a code block with an unknown color, and see the gate and the build fail.

**Depends on**: Foundational.

### Tests for User Story 2

- [ ] T028 [P] [US2] Write `tools/gate/test/inline-code.test.mjs`: a `<script>` with a body, a `<script type="importmap">`, a `<style>`, a `style` attribute and an `onclick` attribute fail naming the page and the element; `<script src="/_astro/…">`, `application/json` and `application/ld+json` blocks pass (FR-014)
- [ ] T029 [P] [US2] Write `tools/gate/test/csp-static.test.mjs` and `tools/gate/test/csp-sync.test.mjs`: a page without the policy, with another, or with `'self'` in `script-src` or `style-src` fails; a role value that differs from the page's policy in any directive fails, Astro's `'sha256-…'` tokens aside; a Caddyfile template that does not import the security headers snippet both in the site and in `handle_errors` fails; the role's defaults without `web_server_content_security_policy` fail; a redirect page Astro writes, recognized by its `meta refresh`, passes without a policy of its own (FR-011; [contracts/content-security-policy.md](contracts/content-security-policy.md))
- [ ] T030 [P] [US2] Write `tools/gate/test/csp-browser.test.mjs`, in Chromium and in WebKit, over a fixture built with the policy: scripts added as the first child of `<head>`, the last child of `<head>` and the last child of `<body>`, and one from `/cdn-cgi/`, never run; a processed script of the fixture and the counter's stub run; a resource from another domain is blocked and fails the check, naming the page, the engine and the resource (FR-012, FR-013)
- [ ] T031 [P] [US2] Write `tests/site/highlight.test.mjs`: a Markdown fixture with code in eight languages, a `diff` block included, builds with no `style` attribute; a code block whose colors the role table lacks fails the build naming the file and the colors; with the role tokens set to the colors of `github-dark` and `github-light`, the Chromium captures in each color preference are byte-identical to Astro's default highlighting with no policy (FR-015, FR-016; [research.md](research.md) §11)

### Implementation for User Story 2

- [ ] T032 [US2] Write `src/security/csp.ts` with `SCRIPT_SOURCES`, `STYLE_SOURCES` and `DIRECTIVES` from Astro's `site` and `src/analytics/counter.ts` ([data-model.md](data-model.md) `Content security policy.default-src`, `Content security policy.script-src`, `Content security policy.style-src`, `Content security policy.connect-src` and `Content security policy.object-src, base-uri, form-action`; [contracts/content-security-policy.md](contracts/content-security-policy.md))
- [ ] T033 [US2] Change `astro.config.mjs`: `security.csp` with `scriptDirective.resources`, `styleDirective.resources` and `directives` from `src/security/csp.ts`, `vite.build.assetsInlineLimit: 0` and `build.inlineStylesheets: 'never'` ([research.md](research.md) §9); depends on T032
- [ ] T034 [US2] Write `src/highlight/roles.ts`, keyed by the light color, the dark color and the font style of each token of `github-light` and `github-dark` ([data-model.md](data-model.md) `Highlight role table.key` and `Highlight role table.role`), and `src/highlight/transformer.ts`, a normal transformer whose `span` hook reads `htmlStyle`, deletes `style` and adds the role class, throwing on an unknown key, whose `pre` hook deletes `style`, and whose `line` hook deletes `style` from every descendant; set `markdown.shikiConfig.themes` and the transformer in `astro.config.mjs` ([research.md](research.md) §11); depends on T031 and T033
- [ ] T035 [US2] Change feature 003's counter, `src/components/Counter.astro`, to a processed `<script>` that reads the token from a `<script type="application/json">` block the component writes, applies the owner's mark and adds the counter's script, and run `tests/site/counter.test.mjs` green ([contracts/content-security-policy.md](contracts/content-security-policy.md), *The pieces that depend on it*); depends on T033 and T009
- [ ] T036 [P] [US2] Add to the `web_server` role `web_server_content_security_policy` in `ansible/roles/web_server/defaults/main.yml`; turn feature 002's Caddyfile into a template the role renders with `ansible.builtin.template`, so the header's value comes from the defaults; and add a security headers snippet, holding the policy and feature 002's headers, imported in the site and in `handle_errors` of the template, so a "not found" answer carries it; `ansible-lint` passes. Caddy exists only in its image, on the server, so the rendered Caddyfile is validated by the role's handler in T038 ([002 research](../002-commit-to-production/research.md) §16) ([contracts/content-security-policy.md](contracts/content-security-policy.md), *In the header*)
- [ ] T037 [US2] Implement `tools/gate/checks/inline-code.mjs`, `csp-static.mjs`, `csp-sync.mjs`, `csp-browser.mjs` and `highlight.mjs`, the last reporting the shared build's transformer failure without building again ([contracts/gate-checks.md](contracts/gate-checks.md)), register them in `tools/gate/checks/index.mjs`, and run the gate and the suites of T028 to T031 green; depends on T028 to T036
- [ ] T038 [US2] **Owner:** apply the playbook with the security headers snippet, from the private inventory repository, with `--check --diff` first; its handler validates the Caddyfile with `caddy validate` in the pinned image, then reloads Caddy and purges the cache ([002 FR-042](../002-commit-to-production/spec.md#functional-requirements); [002 research](../002-commit-to-production/research.md) §16; [002 contracts/server.md](../002-commit-to-production/contracts/server.md)); depends on T036
- [ ] T039 [US2] Prove on the live site, from outside, scenarios 9 and 10 of story 2: `curl -sI` of a page, of a nonexistent URL and of a redirect shows the policy in the header, equal to the page's; **Owner:** open a page with the counter in a browser and confirm, in its console, that the counter loads and nothing is blocked, Speed Brain's speculation rules included; record both in [verification.md](verification.md) ([data-model.md](data-model.md) `Verification record`; FR-017, FR-033); depends on T037 and T038

**Checkpoint**: no script runs beyond the build's and the counter's, and no page has a policy violation, in the gate and live (SC-003).

---

## Phase 5: User Story 3 - Every reader reaches the content (Priority: P2)

**Goal**: every page checked in Chromium, in both color preferences, for WCAG 2.2 AA violations, the keyboard path, states beyond color, hover, reduced motion and the page without style or font.

**Independent Test**: plant each failing sample of story 3 in a fixture page and see the gate fail naming the page and the element; with everything in order, see it pass in both color preferences, with axe's incomplete items as `review` notices.

**Depends on**: Foundational.

### Tests for User Story 3

- [ ] T040 [P] [US3] Write `tools/gate/test/a11y.test.mjs` over fixture pages served through `tools/gate/site-origin.mjs`: text below 4.5:1 and large text below 3:1 fail in the preference they occur in; a link the `Tab` walk misses, two stops against the visual order and a focus with no visible change fail; a current menu item, a pressed button, a selected language and an active step that change only color fail, and one with an underline, the weight, a bar, an outline, a marker, a text or a fill at 3:1 or more passes; a link to the page itself inside a `<nav>` without `aria-current="page"` fails; a redirect page Astro writes, with no `<html lang>`, is left out of every part; a link in a paragraph distinguished only by color fails; content shown only on `:hover` fails and on `:hover` and `:focus` passes; a CSS animation, a transition and a `requestAnimationFrame` animation that ignore reduced motion fail; a block that appears only without the style fails; text invisible with the font blocked fails; a `@font-face` without `font-display: swap` fails naming the file; an axe incomplete item prints a `review` notice and passes (FR-018 to FR-023; [research.md](research.md) §13)

### Implementation for User Story 3

- [ ] T041 [P] [US3] Implement `tools/gate/checks/a11y/axe.mjs`, with `AxeBuilder.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])` in each color preference, violations as findings and incomplete nodes as `review` notices (FR-018); depends on T040
- [ ] T042 [P] [US3] Implement `tools/gate/checks/a11y/keyboard.mjs`, the `Tab` walk with its visual order and the screenshot comparison of each stop (FR-019); depends on T040
- [ ] T043 [P] [US3] Implement `tools/gate/checks/a11y/states.mjs`, comparing each marked state and each link in running text with its ordinary version, color properties apart and a fill at 3:1 counted as shape, the `aria-current="page"` of a link to the page itself inside a `<nav>`, and the hover against focus comparison (FR-020); depends on T040
- [ ] T044 [P] [US3] Implement `tools/gate/checks/a11y/motion.mjs`: `getAnimations()`, two screenshots 500 ms apart and the text with motion on (FR-021); depends on T040
- [ ] T045 [P] [US3] Implement `tools/gate/checks/a11y/without-style.mjs` and `tools/gate/checks/a11y/without-font.mjs`, with the static `@font-face` read of the built CSS (FR-022, FR-023); depends on T040 and T033, since the page without style relies on the build writing no style inside the page
- [ ] T046 [US3] Implement `tools/gate/checks/a11y.mjs`, which runs the parts of T041 to T045 over every page in Chromium but the redirect pages Astro writes, recognized by their `meta refresh`, register it in `tools/gate/checks/index.mjs`, and run the gate and the suite of T040 green; depends on T041 to T045

**Checkpoint**: every page passes story 3 in both color preferences (SC-004).

---

## Phase 6: User Story 4 - A published URL keeps leading to a page (Priority: P2)

**Goal**: every URL of the highest-numbered release leads to a page of the build, directly or through a redirect with no wait, and a read that fails never passes.

**Independent Test**: against a stand-in of GitHub's API, rename a published page with and without a redirect, point a redirect at a missing page, move the "latest" mark to an old release and cut the network, and see each give its result.

**Depends on**: Foundational.

### Tests for User Story 4

- [ ] T047 [P] [US4] Write `tools/gate/test/published-urls.test.mjs` against a stand-in of GitHub's API on the loopback address: the URLs come from the `SHA256SUMS` of the highest-numbered published release, not the one marked latest, and draft releases are ignored; a URL missing from the build and not redirected fails naming it; a removed redirect fails; a redirect to a missing page or to another redirect fails naming both; no published release passes; a connection error, an error status and a rate limit each fail naming the cause (FR-024 to FR-027)
- [ ] T048 [P] [US4] Write `tests/site/redirects.test.mjs`: a `redirects` entry builds `old/index.html` with `content="0;url=…"`, `noindex` and the absolute canonical ([research.md](research.md) §14)

### Implementation for User Story 4

- [ ] T049 [US4] Implement `tools/gate/checks/published-urls.mjs`, in the `full` mode only, reading the repository from `GITHUB_REPOSITORY` or `git remote get-url origin` and `GITHUB_TOKEN` when present ([data-model.md](data-model.md) `Published URL set.release`, `Published URL set.pages`, `Redirect.from` and `Redirect.to`, and the *States of a read*), register it in `tools/gate/checks/index.mjs`, and run the suites of T047 and T048 green; depends on T047 and T048
- [ ] T050 [US4] Pass `GITHUB_TOKEN` to the gate step of `.github/workflows/verify.yml`, with the job's `contents: read`; zizmor passes; depends on T049
- [ ] T051 [US4] Measure the host a release asset download redirects to, with `curl -sI` of the `SHA256SUMS` of the highest-numbered release, add it to the agent's sandbox network domains in `.claude/settings.json`, and run `published-urls` green on the owner's machine through `/suggest-commits` and in the CI of the PR ([research.md](research.md) §18); depends on T049 and T005

**Checkpoint**: 100% of the URLs of the highest-numbered release lead to a page of the build (SC-005).

---

## Phase 7: User Story 5 - No code shows in the text (Priority: P2)

**Goal**: no entity, tag or identifier of the plan shows as text outside a code element.

**Independent Test**: plant an apostrophe escaped twice, a tag in a heading and an existing identifier in an `alt`, and see each fail; the same inside `<code>`, an "&" and "T480" pass.

**Depends on**: Foundational.

### Tests for User Story 5

- [ ] T052 [P] [US5] Write `tools/gate/test/exposed-code.test.mjs`: `&amp;apos;` in a paragraph, `&lt;br&gt;` in a heading, an existing `FR-NNN`, `SC-NNN`, `TNNN`, `C-NN`, `R-NN` or `ADR-NNNN` in the text, in an `alt` and in an `aria-label`, and the same inside `<noscript>`, fail naming the page and the text; the same inside `<code>` or `<pre>`, an "&" written in the text, "T480" and an identifier that exists nowhere in the repository pass (FR-010; [research.md](research.md) §8)

### Implementation for User Story 5

- [ ] T053 [US5] Implement the identifier index, `tools/gate/plan-identifiers.mjs` — every `FR-NNN` and `SC-NNN` of `specs/*/spec.md`, every task of `specs/*/tasks.md`, every `C-NN` of `docs/constraints.md` and `R-NN` of `docs/risks.md` and every ADR of `docs/adr/` —, reusing feature 001's `identifiers` check's reading where it already exists; depends on T052
- [ ] T054 [US5] Implement `tools/gate/checks/exposed-code.mjs` through `tools/content-guards/page-text.mjs` and the index of T053, register it in `tools/gate/checks/index.mjs`, and run the suite of T052 green; depends on T053 and T010

**Checkpoint**: every sample of story 5 gives its result (SC-001).

---

## Phase 8: User Story 6 - The weight of each page, measured when the owner asks (Priority: P3)

**Goal**: a command of its own measures each page's weight by file type, at phone width, and nothing runs it on its own.

**Independent Test**: run `npm run weight` and read the table; add a script to a page and see its weight grow; run the gate and see no weight.

**Depends on**: Foundational.

### Tests for User Story 6

- [ ] T055 [P] [US6] Write `tools/weight/measure.test.mjs` over a fixture build: each page's bytes per type equal the sizes of the files it loads; a script added to one page raises only that page's weight; a file loaded by two pages counts in each; an image with a `srcset` counts only the candidate the phone viewport picks; a file from another origin is listed by address, outside the sum; the first line states the method; and `tools/gate/test/registry.test.mjs` asserts no gate mode, no hook and no workflow calls it, and that neither the `build` script nor any module under `src/` reaches `tools/weight/`, so no page holds the weight (FR-028, FR-029)

### Implementation for User Story 6

- [ ] T056 [US6] Implement `tools/weight/measure.mjs` per [contracts/weight-command.md](contracts/weight-command.md) — the temporary build with `NODE_ENV=production`, the serving of `tools/gate/site-origin.mjs`, Chromium at 390 × 844 with scale 3 and `isMobile` ([data-model.md](data-model.md) `Page weight.page`, `Page weight.per type`, `Page weight.total`, `Page weight.other origins` and `Page weight.method`) —, add the `weight` script to `package.json`, and run the suite of T055 green; depends on T055

**Checkpoint**: each run of the weight command shows every page's weight by type, and no gate run measures it (SC-006).

---

## Phase 9: User Story 7 - The code's names say what they hold (Priority: P3)

**Goal**: a one-letter name outside a scope of 10 lines fails, in TypeScript, JavaScript and Astro files and in the generated markup; an Astro template expression the TypeScript compiler cannot read fails, naming its line.

**Independent Test**: plant each sample of story 7, the Astro ones included, and see each give its result with the file, the line and the span.

**Depends on**: Foundational, and T002 for `@astrojs/compiler-rs`.

### Tests for User Story 7

- [ ] T057 [P] [US7] Write `tools/gate/test/naming.test.mjs` with the samples of [research.md](research.md) §16: a 10-line loop's `i` passes and an 11-line one fails with its span; `(a, b) => a.index - b.index` passes; `const t` at a module's top level fails; a one-letter import, export alias, type alias, interface, class, function, method, enum, enum member, class property, object property, shorthand property and `x.k = …` fail; a type parameter follows the scope rule; a label, `_` and `$` pass; `{ x, y }` passed where an outside library's type imposes them passes; in an Astro file, a frontmatter name has the whole file as its scope, a 14-line template callback's `p` fails on its line, a template expression holding `<br>`, `<!-- -->` or `@click` fails naming its line and passes once written `<br />` or `{/* … */}`, and a `<script>`'s names are measured; a shorthand attribute holding quotes or a line break, on which `parse()` throws (compiler-rs issue #232), fails naming the file; in a generated page, a one-letter class token or `id` fails, inside `<template>` and `<noscript>` included (FR-030, FR-031; ADR-0014)

### Implementation for User Story 7

- [ ] T058 [P] [US7] Implement `tools/gate/naming/declarations.mjs`, the TypeScript walker over `ts.createSourceFile` with parent nodes, each declaration kind and its scope and span, and the exemption read from a `ts.Program` over `tsconfig.json` ([data-model.md](data-model.md) `Name declarations`, every row; [research.md](research.md) §16); depends on T057
- [ ] T059 [P] [US7] Implement `tools/gate/naming/astro-regions.mjs`: `@astrojs/compiler-rs`'s `parse()` over each `.astro` file, each region — the frontmatter, each template expression and each `<script>` of JavaScript type — handed to the walker with its offset, a region with a TypeScript parse error reported as a finding naming its line, and a `parse()` that throws, such as on a shorthand attribute holding quotes or a line break (research §16), reported as a finding naming the file, never skipped (ADR-0014); depends on T057
- [ ] T060 [P] [US7] Implement `tools/gate/naming/markup.mjs`, the one-letter class token and `id` read of every generated page with parse5, `scriptingEnabled: false`, descending into `<template>`'s content; depends on T057
- [ ] T061 [US7] Implement `tools/gate/checks/naming.mjs` over every TypeScript, JavaScript and Astro file of the repository and the shared build, register it in `tools/gate/checks/index.mjs`, run the suite of T057 green, rename every one-letter name the check finds in the repository's own code, the gate's included, and confirm that `naming` runs in the CI of the PR; if `@astrojs/compiler-rs`'s binary stops there with `SIGILL` ([research.md](research.md) §16), the task stops and goes to the owner, since the pinned version is ADR-0014's decision (Principle VIII); depends on T058 to T060

**Checkpoint**: the code the check reads holds no one-letter name outside a scope of 10 lines (SC-007).

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: the registry, the documents, the gate's time and the whole feature validated.

- [ ] T062 Update `tools/gate/test/registry.test.mjs` to the registry with the checks of [contracts/gate-checks.md](contracts/gate-checks.md) added to those of features 001 to 003, `published-urls` in `full` only and every other one in `full` and `staged`
- [ ] T063 Bring the gate's new checks into `docs/architecture.md` and `docs/decisions.md`, each pointing to its detail and not repeating it: `docs/architecture.md` §6, *Quality gate*, and `docs/decisions.md`, *Quality gate* — content, placeholder text, drafts, exposed code, the content security policy and accessibility — and the notices
- [ ] T064 Measure the gate's time on the owner's machine, three runs of `npm run verify`, and in the CI runs of the PR, and record it, with the method and the sample, in ADR-0007, against its reassessment trigger ([research.md](research.md) §17)
- [ ] T065 Run the steps of [quickstart.md](quickstart.md) not yet covered by a suite or an earlier task, and confirm each gives its expected result
- [ ] T066 Confirm that [verification.md](verification.md) holds every scenario proven by a command outside the gate's tests, with its command and result, and nothing that names the server or its network (SC-008)
- [ ] T067 Run `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` on the finished feature; all three pass, with no check downgraded and no finding silenced (Principle IV)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 to T005 start at once, except T002, which T001 precedes.
- **Foundational (Phase 2)**: after Setup; blocks every story. T006 comes first, since T008's shape depends on its two results.
- **User stories (Phases 3 to 9)**: all can start after Foundational; US7 also needs T002.
- **Polish (Phase 10)**: after every story.

### User Story Dependencies

- **US1 (P1)**: after Foundational.
- **US2 (P1)**: after Foundational; T035 also after T009. T038 and part of T039 are the owner's.
- **US3 (P2)**: after Foundational; T045 also after T033 (US2), which stops the build from writing style inside the page.
- **US4 (P2)**: after Foundational; T051 after T005.
- **US5 (P2)**: after Foundational; reuses the reader of T010.
- **US6 (P3)**: after Foundational.
- **US7 (P3)**: after Foundational and T002.

### Within Each User Story

- The suites first, failing; then the code; then the gate green; then the owner's application; then the proof.
- `tools/gate/checks/index.mjs` is changed by T027, T037, T046, T049, T054 and T061: they never run in parallel.
- `astro.config.mjs` is changed by T033 and T034, in that order.
- `package.json` is changed by T002, T024 and T056, never in parallel.
- `.github/workflows/verify.yml` is changed by T003 and T050, never in parallel.
- `.claude/settings.json` is changed by T005 and T051, in that order.

### Parallel Opportunities

- Setup: T003, T004 and T005.
- Foundational: T010 and T011, beside T006 to T009.
- US1: T012 to T018 together; then T021 to T023; then T025 and T026.
- US2: T028 to T031 together; T036 beside T032 to T035.
- US3: T041 to T045 together, after T040.
- US7: T058 to T060 together, after T057.
- US3, US4, US5 and US6 can be implemented side by side once Foundational ends.

---

## Parallel Example: User Story 1

```text
# The suites and samples, together:
Task: "Write the samples of story 1 under tests/fixtures/content/"
Task: "Write tests/site/content-schema.test.mjs"
Task: "Write tools/content-guards/yaml-quotes.test.mjs"
Task: "Write tools/content-guards/placeholder.test.mjs"
Task: "Write tools/content-guards/markdown-images.test.mjs"
Task: "Write tools/gate/test/drafts.test.mjs and content-access.test.mjs"
Task: "Write tests/site/drafts.test.mjs and fixtures-unpublished.test.mjs"

# The guards, together, each after its suite:
Task: "Implement tools/content-guards/yaml-quotes.mjs"
Task: "Implement tools/content-guards/placeholder.mjs"
Task: "Implement tools/content-guards/markdown-images.mjs"
```

## Parallel Example: User Story 3

```text
Task: "Implement tools/gate/checks/a11y/axe.mjs"
Task: "Implement tools/gate/checks/a11y/keyboard.mjs"
Task: "Implement tools/gate/checks/a11y/states.mjs"
Task: "Implement tools/gate/checks/a11y/motion.mjs"
Task: "Implement tools/gate/checks/a11y/without-style.mjs and without-font.mjs"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup.
2. Phase 2: Foundational.
3. Phase 3: User Story 1 — nothing provisional, unproven or drafted goes live.
4. **Stop and validate**: every sample of story 1 gives its result, and the publication build refuses placeholder text (SC-001, SC-002).

### Incremental Delivery

1. US1: the content guards.
2. US2: the policy, in the page and in the header, proven in both engines and live.
3. US3: every reader reaches the content.
4. US4: published URLs kept.
5. US5: no code shown in the text.
6. US6: the weight, on the owner's order.
7. US7: the code's names, Astro files included.
8. Polish: the registry, the documents, the gate's time and the whole feature validated.

---

## Notes

- [P] tasks touch different files and depend on no unfinished task.
- An **Owner** task is never done by the agent; the agent records what waits for it and moves on (Principle VIII).
- Every check that fails names what failed; none is downgraded to a warning, and a notice changes no exit code (Principle IV).
