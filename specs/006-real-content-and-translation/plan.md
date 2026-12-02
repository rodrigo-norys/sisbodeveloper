# Implementation Plan: Real content and translation

**Branch**: `006-real-content-and-translation` | **Date**: 2026-11-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-real-content-and-translation/spec.md`

## Summary

Put the owner's content on the site, every item as a guarded language pair. The guards come first: a Node script outside the generator, run by the build command before Astro, reads each pair with `yaml` 2.9.1 and Astro's own parsing options ([ADR-0015](../../docs/adr/0015-read-the-content-yaml-with-yaml.md)), and fails a file without its counterpart, a pair that differs in anything that is not text — every field outside one table of text fields, each code block, link and image of the Markdown, a site link read as the page it leads to — and a pair whose whole text is the same in both files, and a date not written in its ISO form; a gate check fails a second copy of `yaml`, so the guard and Astro read the content with the same code; each number declares whether it was measured on real or on simulated data, and a simulated one shows its label. The portfolio itself is a project whose decisions link to the versioned documents of this repository at the exact commit the publication build runs from, a link checked against the build's own files after Astro, and whose numbers about the site are only the site's own, counted at build time. Then the content, each item blocked until its input arrives: the portfolio, the profile with an optional photo, CronosComex — read only through its public repository, each number confirmed by the owner —, the first note and the privacy notice. Each item is translated in the working session, part by part, approved on the computer and on the phone, recorded, and merged in its own PR, the portfolio first, so the owner's post waits for it alone. The details and their sources are in [research.md](research.md).

## Technical Context

**Language/Version**: the site in Astro components and TypeScript 6.0.3, on Node 26.13.1 (`.node-version`); the guards and checks in JavaScript modules, importing four erasable TypeScript modules of `src/` through Node's type stripping (research §2).

**Primary Dependencies**: already pinned — `astro` 7.4.12, `typescript` 6.0.3, `parse5` 8.1.1 (ADR-0001, ADR-0007). New — `yaml` 2.9.1, published 2026-09-11, with no dependency of its own (ADR-0015; research §1). No other dependency.

**Storage**: files: the content pairs under `src/content/projects/`, `notes/` and `profile/`, the drawing in `src/content/drawings/`, the photo in `src/content/profile/`; the table of text fields in `src/content/text-fields.ts`; the repository's address and the build's commit in `src/site/repository.ts`; the confirmations, approvals and proofs in [verification.md](verification.md); CronosComex's public repository cloned into `.tools/cronoscomex/`, which git ignores.

**Testing**: `node:test` for every guard and check, over sample pairs under `tests/fixtures/content/pairs/` and sample builds, as feature 004 set; site tests for the schema rules of the portfolio, the kind and the photo; the owner's confirmations, approvals and the check before the post recorded in [verification.md](verification.md) (FR-018).

**Target Platform**: the gate on the owner's machine and on GitHub's Ubuntu runners; the site as feature 005 set.

**Project Type**: the content of a static site, with its build guards and gate checks.

**Performance Goals**: none new; the four checks read files, the installed packages and generated pages, with no browser, so the gate's time is not measured again (research §15).

**Constraints**: no text, fact, number, photo or confirmation produced by the agent (C-03, C-04); each item written in English first and translated into Portuguese in the working session (ADR-0016); no translation tool, skill, subagent or service, nor translation in the browser or at build time (`docs/architecture.md` §4; `docs/decisions.md`, *Translation*); no number about the site typed by hand (FR-020); no link to a document of this repository at a branch (FR-021); no infrastructure named but as "the server" (FR-022; `docs/decisions.md`, *Sensitive-data guard*); no visual decided by the agent — the label of a simulated number, the place of the photo, the form of the document links, the identifier of each item — (Principle VII); no check downgraded to a warning (Principle IV).

**Scale/Scope**: two languages; five content items at the start — the portfolio, the profile, CronosComex, the first note, the privacy notice —, ten files and one drawing; one maintainer (C-02).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design |
|---|---|---|
| I. Every published number carries its provenance | Pass: FR-002, FR-011, FR-020 | Pass: every number's six fields are data, identical in both files; the portfolio holds no typed number, only the site's own; each CronosComex number enters with the owner's confirmation recorded (research §4, §8, §11) |
| II. Nothing simulated is published silently | Pass: FR-011 | Pass: `kind` is required, with no default; `number-kind` fails a simulated number without its label on every generated page; the samples live under `tests/fixtures/` (research §7) |
| III. Content and navigation live in the HTML | Pass | Pass: the content enters through feature 005's pages; the captions stay in the HTML (research §12) |
| IV. The build fails rather than publish something wrong | Pass: FR-017 | Pass: `content-pairs` and `repository-links` run inside the build command, so the publication fails by itself; every finding fails, none is a notice |
| V. A dependency enters only with a recorded reason | Needs an ADR: the pair guard reads YAML | Pass: `yaml` 2.9.1 through ADR-0015, written before this plan relies on it; no other package |
| VI. No information depends on color, hover or motion alone | Pass | Pass: the simulated label is text next to its number |
| VII. The owner decides the visuals | Pass: FR-007, FR-016 | Pass: the plan fixes data and checks; the label's words and form, the photo's place, the document links' form and each item's identifier are the owner's, each closed on the computer and on the phone |
| VIII. Execution runs from start to finish | Pass: FR-015 | Same: each item's task waits for its input, and the others go on (research §13) |
| Governance: architecture decisions | Pass: the plan relies on ADR-0001, ADR-0004, ADR-0007, ADR-0012, ADR-0016 and on `docs/decisions.md` | Pass: ADR-0015 added; `docs/constraints.md` and `docs/decisions.md`, *Translation guards*, cite it; no accepted decision changes |
| Governance: stable identifiers | Pass: FR-001 to FR-026, none renumbered | Same |

No violation; Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/006-real-content-and-translation/
├── plan.md              # This file
├── research.md          # Phase 0: decisions, with sources
├── data-model.md        # Phase 1: entities, rules and states
├── quickstart.md        # Phase 1: setup and validation, story by story
├── verification.md      # the owner's confirmations and approvals, and the proofs (FR-018)
├── contracts/
│   ├── gate-checks.md   # the checks added or extended, where each runs, the build's commit
│   └── language-pairs.md # what the pair guard compares, its findings and its samples
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
tsconfig.json                 # + erasableSyntaxOnly
src/
├── site/repository.ts        # this repository's address; the build's commit
├── content.config.ts         # + kind; a project's repository, documents, ownNumbers;
│                             #   the profile's photo; the portfolio's rules
├── content/
│   ├── text-fields.ts        # per collection, the fields that are text
│   ├── projects/<language>/  # + the portfolio, CronosComex
│   ├── notes/<language>/     # + the first note
│   ├── profile/<language>/   # + the profile
│   ├── profile/<photo>       # the photo, if the owner decides it enters
│   ├── privacy/<language>/   # + the privacy notice
│   └── drawings/             # + the first note's drawing
├── i18n/interface-text.ts    # + simulatedNumber
└── components/               # + data-number, data-kind and the label; the document links;
                              #   the photo; ownNumbers in the results block
tools/
├── content-guards/
│   ├── markdown-parts.mjs    # code blocks, links and images of a Markdown text;
│   │                         #   shared with markdown-images
│   ├── pairs.mjs             # before Astro
│   └── repository-links.mjs  # after Astro
└── gate/checks/              # + content-pairs, repository-links, number-kind,
                              #   yaml-copies; content-schema extended
tests/
├── fixtures/content/pairs/   # one content tree per case
└── site/                     # + text-fields, portfolio, kind, photo
.claude/settings.json         # + the clone of CronosComex's public repository
package.json                  # + yaml; the build runs pairs before Astro and
                              #   repository-links after it
```

**Structure Decision**: the pair guard and the repository link guard live under `tools/content-guards/`, with feature 004's, because the build command runs them before and after Astro and a generator change must not touch them (ADR-0001, R-02). What both the site and the guards read — the languages, the routes, the text fields, the repository and its commit — lives once in `src/`, in erasable TypeScript that Node imports as it is. The content keeps feature 005's layout; the photo and the drawing are language-neutral files beside it.

## Complexity Tracking

No violation to justify.
