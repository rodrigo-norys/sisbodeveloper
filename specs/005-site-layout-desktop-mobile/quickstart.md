# Quickstart: The site's shape, on the computer and on the phone

How to set up and prove this feature, story by story. The checks and their output are in [contracts/gate-checks.md](contracts/gate-checks.md); the pages, their frame and what they declare in [contracts/pages.md](contracts/pages.md); the tokens, the theme, the bar color and the icon in [contracts/design-tokens.md](contracts/design-tokens.md); the entities in [data-model.md](data-model.md).

## Prerequisites

- Features 001 to 004 implemented: the gate, the site build with its content collections and guards, the policy, the browser checks and the counter.
- Node 26.13.1 (`.node-version`), then `npm ci`, which now installs `motion` 14.14.0.
- `tools/gate/install/playwright.sh`, with Chromium and WebKit in `.tools/playwright/`.
- Sample content under `tests/fixtures/content/`: no build publishes it ([004 FR-009](../004-nothing-ships-broken/spec.md#functional-requirements)).

## The visual pass, for every part of FR-020

1. **Computer:** `npm run dev`, then open the part in the development environment and see it in both themes. The policy is not applied in `dev` (Astro's `security.csp`, research §16); the next step sees the built site with it.
2. **Phone:** `npm run preview:phone`, then open the address it prints on the phone, on the same network. It serves the built site, with the policy and the server's answers, only while it runs.
3. With both approved, the owner's line goes into [verification.md](verification.md), *Owner approvals*. A part closes only with both steps.

## First, the test run of the device profiles (FR-017)

With the shared parts built on sample pages, run the gate's browser checks under the starting point — `Desktop Chrome`, `Galaxy S9+` and `iPhone 17` — and under any profile the owner wants to see:

```bash
npm run verify -- --staged
```

Record in [verification.md](verification.md) what each profile provided and how the pages behaved; the owner decides the set, and `tools/gate/device-profiles.mjs` changes only with that decision.

## Story 1 — every page, in both languages, with the same frame

`npm run verify` runs `page-frame`, `contact`, `language-links` and `not-found`. To see each failure on a scratch branch: point a language link to another project; remove a text from one language of `src/i18n/interface-text.ts` (the build fails, naming the key); write an e-mail address in a paragraph and inside `<code>` (only the first fails); write a relative `href` in the frame. The `not-found` check asks for missing URLs at three depths under `/pt-br/`, `/en/` and with no prefix.

## Story 2 — the look comes from one place, in two themes

- `token-contrast` reads `src/design/tokens.ts` and `src/design/pairs.ts`; lower a text token until a pair fails, naming the pair and the theme.
- Write `#fff` in a component: `color-literals` names the file and the line.
- `theme` runs the theme scenarios under every chosen profile; `highlight` compares each role's color with its token.
- In the browser: with a light choice stored and the system in dark mode, reload with the network slowed; the page never shows the dark theme.

## Story 3 — on the phone as on the computer

`layout` and the extended `a11y` run under every chosen profile. Plant, on a sample page, an element wider than the screen and a navigation item positioned over the brand: each fails, naming the page, the profile and the elements. With script off under a phone profile, open the folded navigation and follow each item.

## Story 4 — the projects

`home-height` builds the sample content with two projects and with three, and with two notes and with three, and compares the home's height under every chosen profile. A project file without `need`, `built` or a decision fails the build, naming the file; a project with `numbers` shows each with its source, method and sample size, and one without shows no result block.

## Story 5 — the notes

Two notes on the same date come in the same order in both languages. A note mentioning `<project>/<missing decision>` fails the build, naming the file and the decision. `explanation` opens a note with script off, by keyboard and with reduced motion; `drawings` reads every drawing.

## Story 6 — the profile

Remove `hiring.timeZone` from the sample profile: the build fails, naming the file and the field. Change the address in `src/content/links/linkedin.yaml`: every page's contact link follows.

## Story 7 — a shared link shows a card

`page-metadata` reads every page's declarations and its preview image; `icon` reads `/icon.svg`. Once the site is live, paste the link of the home, of a project and of a note, in each language, into a LinkedIn post (or LinkedIn's Post Inspector) and record each card in [verification.md](verification.md), *Proofs* (FR-040).

## Story 8 — motion that never hides the content

Feature 002's `no-script` compares each page with script on, off and with every script request aborted; feature 004's `a11y` runs reduced motion; `motion` checks the canvas, waits for the settled state and, with every script request aborted, fails a text left at zero opacity or off the page (research §20). With the first animated page, run the bundling proof once and record it (FR-035):

```bash
node tools/proofs/motion-bundle.mjs
```

It lists the Motion modules each generated script holds, next to a build that imports every Motion export.

## Story 9 — the site's own numbers

Add a test to a suite and a page to the sample content, then build: the counts change with no text edited, and `own-numbers` recounts them.

## Story 10 — the privacy page

On sample content, follow the footer's privacy link from a page of each language and see the privacy page of that language, with its language link; remove the English sample notice and build: the build fails, naming the file.

## The gate's time

Run `npm run verify` three times on the owner's machine and read the CI runs of the PR; record the times, with the method, the sample and the number of profiles, against ADR-0007's reassessment trigger (research §25).
