# ADR-0007 — The gate checks the HTML with html-validate and parse5, and the browser behavior with Playwright and axe-core

- **Status:** accepted
- **Date:** 2026-10-20
- **Supersedes:** none
- **Affected requirements:** [005 FR-002](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-037](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements) to [005 FR-039](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [002 FR-008](../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-009](../../specs/002-commit-to-production/spec.md#functional-requirements), [004 FR-018](../../specs/004-nothing-ships-broken/spec.md#functional-requirements) to [004 FR-021](../../specs/004-nothing-ships-broken/spec.md#functional-requirements), [005 FR-009](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-034](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [002 FR-007](../../specs/002-commit-to-production/spec.md#functional-requirements), [001 FR-019](../../specs/001-repository-foundation/spec.md#functional-requirements), [005 FR-013](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [004 FR-013](../../specs/004-nothing-ships-broken/spec.md#functional-requirements), [005 FR-017](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [003 FR-011](../../specs/003-hardened-monitored-server/spec.md#functional-requirements)

## Context

The quality gate checks the generated site before each commit is accepted and in the CI of each PR ([001 FR-001](../../specs/001-repository-foundation/spec.md#functional-requirements) and [002 FR-010](../../specs/002-commit-to-production/spec.md#functional-requirements)). Part of what the requirements ask for can be checked by reading the HTML: validity and links ([002 FR-007](../../specs/002-commit-to-production/spec.md#functional-requirements)), languages and metadata ([005 FR-002](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-037](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements) and [005 FR-038](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements)), the prohibitions found by text search. Another part only exists with the page running: the page without script or with the script failing ([002 FR-008](../../specs/002-commit-to-production/spec.md#functional-requirements)), visible focus, reduced motion and contrast in both themes ([004 FR-018](../../specs/004-nothing-ships-broken/spec.md#functional-requirements), [004 FR-019](../../specs/004-nothing-ships-broken/spec.md#functional-requirements) and [004 FR-021](../../specs/004-nothing-ships-broken/spec.md#functional-requirements)), and the theme that holds across pages ([005 FR-013](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements)). Each page's preview image is generated at build time, from an HTML template (`decisions.md`, *Preview image*; [005 FR-039](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements)). Every library enters through an ADR, with the reason, the weight it adds and what the platform would do in its place ([Principle V](../../.specify/memory/constitution.md)).

## Decision

The gate checks the generated site with four development tools, in `node:test` tests:

- **html-validate**, which checks the HTML against the standard, with no network and no browser ([002 FR-007](../../specs/002-commit-to-production/spec.md#functional-requirements));
- **parse5**, which parses the HTML so the tests can read links, anchors and metadata — a text search lets a broken link through in silence —; outside the gate, the weekly check reads with it the scripts of each live page and of the release in use ([003 FR-011](../../specs/003-hardened-monitored-server/spec.md#functional-requirements));
- **Playwright** (package `playwright`), which opens the generated pages in a headless browser and acts as a visitor: turns script off, turns reduced motion on, switches the theme, navigates by keyboard; and the same browser captures the preview image template at build time;
- **axe-core** (package `@axe-core/playwright`), which runs inside the open page and reports accessibility failures, such as text with contrast below the minimum, in both themes ([004 FR-018](../../specs/004-nothing-ships-broken/spec.md#functional-requirements)). The contrast of user interface components (WCAG 1.4.11), which axe-core does not check, is covered by a test of its own over the token color pairs; and every item axe-core returns for review — such as text over an image, a gradient or another element, whose background it cannot determine — appears in the gate's result, for the editor to review.

**Weight it adds:** nothing to the page; these are development dependencies. Playwright downloads the test browsers on the editor's machine and in CI, and the gate gets slower.

**What the platform would do instead:** Node reads HTML only as text, and the machine's browser can be driven by hand through the Chrome DevTools Protocol, which is what Playwright wraps for Chromium — WebKit and Firefox it drives through builds patched for it —; the waiting, the clicking, the preference emulation and the accessibility rules would be the project's to write.

## Rejected alternatives

### Static tests only

**Why it was considered:** with no browser, the gate stays fast and downloads nothing beyond the packages.
**Why it was rejected:** it does not see the behavior that [002 FR-008](../../specs/002-commit-to-production/spec.md#functional-requirements), [004 FR-021](../../specs/004-nothing-ships-broken/spec.md#functional-requirements) and [005 FR-013](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements) ask for: the script failing, the animation stopped, the theme kept across pages.

### Puppeteer

**Why it was considered:** it drives a headless Chrome, with a mature API.
**Why it was rejected:** it covers Chrome and Firefox, but not Safari's engine, which Playwright covers through its WebKit and which is the engine of the in-app browser of the LinkedIn app on the iPhone.

### Cypress

**Why it was considered:** browser tests, with its own dashboard to follow them.
**Why it was rejected:** it runs as an application of its own and ties the test to its runner, outside `node:test`; its WebKit is an experiment built on Playwright's own WebKit.

### Driving the browser by hand, through the DevTools Protocol

**Why it was considered:** no dependency.
**Why it was rejected:** writing and maintaining the waiting, clicking and emulation that Playwright already provides, for Chrome only.

## Consequences

**Becomes possible:** testing the page's behavior on Chrome's and Safari's engines — Playwright's WebKit, which is not Safari: on Linux, where the gate runs it, what depends on the platform differs from Safari's, and the iPhone's Safari is what the owner checks on the device itself, by seeing and testing ([Principle VII](../../.specify/memory/constitution.md)) —; checking accessibility in both themes; generating the preview image with the same browser.

**Becomes hard or impossible:** a fast gate: the browser is downloaded on the machine and in CI, and each browser test costs time — the first, the page without script over 002's five pages, Chromium's launch included, took a median of 556 ms on the owner's machine and 1,598 ms on a GitHub-hosted runner, 10 runs each ([002 research §6](../../specs/002-commit-to-production/research.md#6-the-page-without-script-fr-008-fr-009)). Animation can make a test flaky (`R-08` in `risks.md`).

**What must change with it:** CI installs the test browsers; the motion tests run with the reduced-motion preference or wait for the final state.

## Reassessment trigger

The owner judging, on the gate's measured time ([002 FR-009](../../specs/002-commit-to-production/spec.md#functional-requirements)), that it gets in the way of accepting a commit; a flaky test with no real defect (`R-08`); or Playwright changing the API in use.
