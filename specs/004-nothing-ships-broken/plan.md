# Implementation Plan: Nothing ships broken

**Branch**: `004-nothing-ships-broken` | **Date**: 2026-11-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/004-nothing-ships-broken/spec.md`

## Summary

Turn everything that must not reach the visitor into a failure of the build or of the gate, before the site's form exists. The content collections gain the fields the guards read — the number with provenance, the draft mark, the image with its alternative text — under a schema that fails the build, and Node guards outside the generator fail an unquoted source, placeholder text and a Markdown image without text ([ADR-0001](../../docs/adr/0001-generate-the-site-with-astro-static-output.md)); placeholder text is also looked for in every generated page, and the escape is simply the absence of the publication's `SITE_VERSION`. The content security policy names locations, not digests: scripts only from the site's `/_astro/` folder, the theme file and the counter's script, never the whole origin, where Cloudflare serves the scripts it injects; the build writes no script or style inside a page, so the policy is the same for every release, written in each page by Astro and sent, fixed, by the web server in every header (owner's decision, 2026-11-23). Browser checks prove it in Chromium and WebKit, and accessibility in Chromium, both color preferences, with axe-core, the keyboard, states beyond color, reduced motion and the page without style or font ([ADR-0007](../../docs/adr/0007-check-the-html-and-the-browser-in-the-gate.md)). The gate keeps every published URL, reads exposed code in the text and checks the code's names over the TypeScript compiler, with Astro files read by Astro's own compiler ([ADR-0014](../../docs/adr/0014-read-astro-files-with-astrojs-compiler-rs.md)). The weight is a command of its own, run only on the owner's order. The details and their sources are in [research.md](research.md).

## Technical Context

**Language/Version**: the site in Astro components and TypeScript 6.0.3, on Node 26.13.1 (`.node-version`); the gate's checks and the weight command in JavaScript modules; the web server role's Caddyfile template with the security headers snippet, and its defaults in YAML.

**Primary Dependencies**: already pinned — `astro` 7.4.12, `typescript` 6.0.3, `parse5` 8.1.1, `playwright` 1.65.1, now with its WebKit (ADR-0001, ADR-0007). New — `@axe-core/playwright` 4.14.0, which brings `axe-core` 4.14.1 (ADR-0007), and `@astrojs/compiler-rs` 0.5.3 (ADR-0014). Each is the newest version at least 7 days old (research §1). Shiki comes with Astro; Zod comes with Astro as `astro/zod`.

**Storage**: files: the content collections under `src/content/`, the samples under `tests/fixtures/content/`, the policy in `src/security/csp.ts` and in the web server role's defaults; the releases' `SHA256SUMS`, read from GitHub.

**Testing**: `node:test` for every check and for the site's own tests, with each failing sample built at run time in a temporary Astro project from `tests/fixtures/content/`; Playwright in Chromium and WebKit for the policy, in Chromium for accessibility and highlighting; the live proof recorded in [verification.md](verification.md) (FR-033).

**Target Platform**: the owner's machine (Ubuntu 26.04, x86_64) and GitHub's Ubuntu runners, both supported by Playwright's WebKit (research §10), with `@astrojs/compiler-rs`'s Linux binary needing BMI1 and BMI2 at 0.5.3 (research §16); the web server role on the server, AlmaLinux 10, with Caddy in a rootless Podman container (ADR-0020, ADR-0021); browsers.

**Project Type**: a static site's guards — build guards, gate checks, a web server header and a measuring command.

**Performance Goals**: the gate's time measured again with the browser checks, on the owner's machine and in CI, with method and sample, against ADR-0007's reassessment trigger (research §17). No weight or time limit for the pages (`docs/architecture.md` §3).

**Constraints**: no flag turns a check off, and no check becomes a warning (Principle IV); the notices print what the gate lets through without failing; nothing is published that a sample built; the browser checks reach no network; the policy never allows the whole origin; the weight runs only on the owner's order; the agent never runs the playbook ([001 FR-022](../001-repository-foundation/spec.md#functional-requirements)).

**Scale/Scope**: the pages of features 002 and 003 now, every page the later features add; a few dozen pages at launch; one maintainer (C-02).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design |
|---|---|---|
| I. Every published number carries its provenance | Pass: the schema requires source, method and sample size (FR-002) | Pass: one number shape, and a site test fails a numeric field outside it (research §2); the weight is shown only on the owner's order |
| II. Nothing simulated is published silently | Pass: placeholder text fails the publication build (FR-004) | Pass: both guards, content and pages; the samples live outside every collection, and a test fails a build that holds one (research §7) |
| III. Content and navigation live in the HTML | Pass: feature 002's `no-script` keeps guarding | Pass: `no-script` moves to the site's own address, so the policy does not hide its "script on" case (research §10); the counter and the theme become files, and the page still works without them |
| IV. The build fails rather than publish something wrong | Pass | Pass: every new check fails; the notices change no exit code; the escape exists only where `SITE_VERSION` is absent, which the publication build cannot be |
| V. A dependency enters only with a recorded reason | Pass: `@axe-core/playwright` is ADR-0007's | Pass: `@astrojs/compiler-rs` enters through ADR-0014, accepted by the owner on 2026-11-23 |
| VI. No information depends on color, hover or motion alone | Pass: FR-020 and FR-021 | Pass: the states the page marks and the links in text compared with their ordinary version; hover against focus; animations and screenshots with reduced motion (research §13) |
| VII. The owner decides the visuals | Pass: the gate requires a visible focus and a sign beyond color, never which one | Same; each role's highlighting color and the focus style are the owner's (feature 005) |
| VIII. Execution runs from start to finish | Pass | Same: the owner's steps — applying the playbook, the live proof — are marked, and the tasks that depend on them wait |
| Governance: architecture decisions | Pass: the plan relies on ADR-0001, ADR-0004, ADR-0005, ADR-0007, ADR-0013, ADR-0016, ADR-0020 and ADR-0021 and on `docs/decisions.md` | Pass: the list of locations replaces the list of digests `docs/decisions.md` held, by the owner's decision, recorded in ADR-0017; the new dependency has ADR-0014, accepted |
| Governance: stable identifiers | Pass: FR-001 to FR-033, none renumbered after the commit | Same |

No violation; Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/004-nothing-ships-broken/
├── plan.md              # This file
├── research.md          # Phase 0: decisions, with sources
├── data-model.md        # Phase 1: entities, rules and states
├── quickstart.md        # Phase 1: setup and validation, story by story
├── verification.md      # the records of the checks made from outside (FR-033)
├── contracts/
│   ├── gate-checks.md               # the checks and the notices added to the gate
│   ├── content-security-policy.md   # the policy, in the page and in the header
│   └── weight-command.md            # the weight command
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
astro.config.mjs              # + security.csp from src/security/csp.ts; no inlining;
                              #   the Shiki transformer; redirects
src/
├── content.config.ts         # projects, notes, profile: glob loaders, the guarded fields
├── content/
│   ├── published.ts          # the only reader of astro:content; leaves drafts out
│   ├── projects/<language>/
│   ├── notes/<language>/
│   └── profile/<language>/
├── security/csp.ts           # the one list of locations
├── highlight/
│   ├── roles.ts              # (light color, dark color, font style) → role class
│   └── transformer.ts        # moves every token's style to its role class
├── analytics/counter.ts      # feature 003's; read by csp.ts
└── components/Counter.astro  # feature 003's; becomes a processed script and a data block
tools/
├── content-guards/           # yaml-quotes, placeholder (content and pages), markdown-images
├── gate/
│   ├── checks/               # + content-schema, drafts, content-access, exposed-code,
│   │                         #   inline-code, csp-static, csp-sync, csp-browser, highlight,
│   │                         #   a11y, published-urls, naming
│   ├── site-origin.mjs       # serves the build under the site's address, offline
│   └── install/playwright.sh # + WebKit
└── weight/measure.mjs        # npm run weight
tests/
├── fixtures/content/         # the samples; no collection reads them
└── site/                     # + the suites of this feature
ansible/roles/web_server/
├── defaults/main.yml         # + web_server_content_security_policy
└── templates/                # + the Caddyfile template, feature 002's Caddyfile; the security
                              #   headers snippet, in the site and in handle_errors
.github/workflows/verify.yml  # + WebKit; GITHUB_TOKEN to the gate for published-urls
.github/dependabot.yml        # the npm minor-and-patch group excludes @astrojs/compiler-rs (ADR-0014)
package.json                  # + @axe-core/playwright, @astrojs/compiler-rs; the build and
                              #   weight scripts
```

**Structure Decision**: the content guards live under `tools/content-guards/`, outside the generator, because the build command runs them before and after Astro and a generator change must not touch them (ADR-0001, R-02); the gate's checks keep one module per check, as features 001 and 002 set; the policy has one place in the site, `src/security/csp.ts`, and one copy in the web server role, kept equal by `csp-sync`. The serving under the site's own address is one helper shared by every browser check and by the weight command, so they all see what the visitor's browser sees.

## Complexity Tracking

No violation to justify.
