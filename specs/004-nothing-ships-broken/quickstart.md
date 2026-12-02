# Quickstart: Nothing ships broken

How to set up and prove this feature, story by story. The checks and their output are in [contracts/gate-checks.md](contracts/gate-checks.md); the policy in [contracts/content-security-policy.md](contracts/content-security-policy.md); the weight command in [contracts/weight-command.md](contracts/weight-command.md).

## Prerequisites

- Features 001 to 003 implemented: the gate, the site build, the release, the web server role and the counter.
- Node 26.13.1 (`.node-version`), then `npm ci`.
- `tools/gate/install/playwright.sh`, which now installs Chromium and WebKit into `.tools/playwright/`.

## First, the two measurements the plan relies on (research §10)

1. A Playwright test that fulfills `https://sisbodeveloper.com.br/` from a fixture with a `Content-Security-Policy` header, in Chromium and in WebKit: an inline script in the page must not run. If it runs, switch the gate's serving to the HTTPS fallback of research §10 before any other browser check.
2. The same page with a violation listener added by `page.addInitScript`: the listener must record the blocked script. If it records nothing, read the violations from the console messages instead.

Record both results in [verification.md](verification.md).

## Story 1 — content that is not ready never goes live

```bash
npm run verify -- --staged
SITE_VERSION=v999 COUNTER_TOKEN=test-token npm run build
```

- The gate passes and prints a `pending` notice for each file and page with placeholder text; the second command, a build with the publication's variables, fails on the same text. The build command runs the content guards before Astro and the page guard after it, with `NODE_ENV=production`.
- `tests/site/` builds the samples of `tests/fixtures/content/` in temporary projects: a number without `sampleSize`, an unquoted `source`, an empty `alt`, a Markdown image without text, a draft note and a draft project, "PLACEHOLDER" in a footer label and in an image's `alt` in a component. Each failing sample fails, naming its file or page; the draft is absent from the build and present in `astro dev`; no fixture reaches `dist/`.

## Story 2 — only the build's scripts run

```bash
npm run verify
```

- `inline-code`, `csp-static`, `csp-sync`, `csp-browser` and `highlight` pass.
- To see a failure: put a `<script>` with a body in a component, or a `style` attribute, and run the gate; `inline-code` names the page. Change one source in the role's value and `csp-sync` names the file.
- Live, once the policy is deployed, follow the cases of [contracts/content-security-policy.md](contracts/content-security-policy.md) and record them in [verification.md](verification.md).

## Story 3 — every reader reaches the content

`npm run verify` runs `a11y` over every page, in both color preferences. To see each failure, add a sample page under the fixtures: text below 4.5:1, a link with `tabindex="-1"`, a focus with `outline: none` and nothing else, a current item that only changes color, a tooltip shown only on `:hover`, an animation that ignores `prefers-reduced-motion`, a block hidden without the style, and a `@font-face` without `font-display`. Each fails, naming the page and the element; axe's incomplete items print `review` notices.

## Story 4 — a published URL keeps leading to a page

With at least one published release:

```bash
npm run verify
```

- Rename a page without a redirect: `published-urls` names the old URL. Add the redirect to `astro.config.mjs` and it passes; the built `old/index.html` holds `content="0;url=…"`.
- Point a redirect to a missing page: it fails, naming both.
- Run it offline: it fails, naming the cause.

## Story 5 — no code shows in the text

Build a sample page with `&amp;apos;` in a paragraph, `&lt;br&gt;` in a heading and `FR-007` in an `alt`: `exposed-code` names each. The same three inside `<code>` pass, and "T480" in a paragraph passes.

## Story 6 — the weight, when the owner asks

```bash
npm run weight
```

The table of [contracts/weight-command.md](contracts/weight-command.md), one line per page. `npm run verify` prints no weight.

## Story 7 — the code's names

Add, in a scratch branch, a `for` loop of 11 lines with `i`, a `const t` at a module's top level and `{items.map((p) => (` spanning 12 lines in an Astro template: `naming` names each with its line and span. A 10-line loop and `(a, b) => a.index - b.index` pass. A callback holding `<br>` fails, naming its line, and passes once written `<br />`.

## The gate's time

Run `npm run verify` three times on the owner's machine and read the CI runs of the PR; record the times, with the method and the sample, against ADR-0007's reassessment trigger (research §17).
