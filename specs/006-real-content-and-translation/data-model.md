# Data model: Real content and translation

Phase 1 of [plan.md](plan.md). The entities of [spec.md](spec.md), with their fields, rules and states. The fields features 004-nothing-ships-broken and 005-site-layout-desktop-mobile delivered keep their rules ([004 data model](../004-nothing-ships-broken/data-model.md), [005 data model](../005-site-layout-desktop-mobile/data-model.md)); this feature adds the kind of each number, three fields of a project, the photo of the profile, the table of text fields and the records. Every text, fact, number and image is the owner's (C-03), and every visual form is the owner's (Principle VII); the tables below fix only the shape and the rules.

## Content item and language pair

| Field | Rule |
|---|---|
| collection | `projects`, `notes`, `profile` or `privacy` |
| identifier | the file's path inside `src/content/<collection>/<language>/`, the same in every language (feature 004) |
| files | one per language of `src/i18n/languages.ts`; a missing one fails the build, naming the file that exists and the path expected (FR-001) |
| text | the fields of the text-field table and the body: free to differ |
| data | every other field: identical in both files (FR-002) |

The content items of this feature:

| Item | Files | Input that unblocks it (FR-015) |
|---|---|---|
| the portfolio | `src/content/projects/<language>/<id>.md`, the identifier the owner's | the owner's text, each fact confirmed |
| the profile | `src/content/profile/<language>/profile.md`; the photo, if any, in `src/content/profile/` | the owner's text, each fact confirmed; the photo does not block it (FR-007) |
| CronosComex | `src/content/projects/<language>/<id>.md` | the owner's confirmation of the content and of each number |
| the first note | `src/content/notes/<language>/<id>.md`; its drawing in `src/content/drawings/` | the owner's text |
| the privacy notice | `src/content/privacy/<language>/privacy.md` ([005 data model](../005-site-layout-desktop-mobile/data-model.md), *Privacy notice*) | the owner's text, each fact confirmed — what the threat model's *Visitor data* lists against it, what each is for and how to reach the owner by the owner (FR-026) |

**States of a pair**

| State | Project or note | Profile or privacy notice | Published |
|---|---|---|---|
| English only | — | — | no: fails the build (FR-001) |
| being translated | `draft: true` in both files | on the feature branch only | no |
| translated, not approved | `draft: true` in both files | on the feature branch only | no |
| approved | `draft: false` in both files, in its own PR | in its own PR | at the merge (FR-023) |

## Text-field table

`src/content/text-fields.ts`, read by the build's schema test and by the pair guard (research §4). Erasable TypeScript only, importable by Node (research §2).

| Field | Rule |
|---|---|
| collection | `projects`, `notes`, `profile`, `privacy` |
| paths | a field path — `title`, `decisions[].text`, `subjects[]` —; `[]` marks each item of a list; the body is the entry `body` |

A path that names no string field, nor list of strings, of the collection's schema fails a site test. A field missing from the table is data: it must be identical (fail closed).

## Number with provenance

Feature 004's shape, with one field more (FR-011; research §7).

| Field | Type | Rule |
|---|---|---|
| `value`, `unit`, `source`, `method`, `sampleSize` | — | feature 004's |
| `kind` | `'real'` or `'simulated'` | required; a number without it fails the build, naming the file |

All six fields are data: identical in both files of a pair. On a page, the element showing a number carries `data-number` and `data-kind`; a `simulated` one holds, next to it, the interface text `simulatedNumber` in the page's language. The site's own numbers are `real`.

## Candidate measure

A number the agent raised during planning (FR-010).

| State | Where it lives | On the page |
|---|---|---|
| raised | outside the repository | no |
| confirmed by the owner, with source, method, sample size and kind | a number of the content, with a line in *Owner confirmations* | yes, once its item is approved |
| refused or not confirmed | outside the repository | no |

## Project

Feature 005's project ([005 data model](../005-site-layout-desktop-mobile/data-model.md), *Project*), with three optional fields (research §8).

| Field | Type | Rule |
|---|---|---|
| `repository` | `https:` URL | the project's public repository |
| `decisions[].documents` | list of paths | each a path in this repository, with an optional `#fragment`; written as a link at the build's commit (*Repository link*) |
| `ownNumbers` | list of `'tests'`, `'checks'`, `'pages'` | shown in the results block, each with its provenance ([005 data model](../005-site-layout-desktop-mobile/data-model.md), *Site's own number*) |

| When | Rule; a breach fails the build, naming the file |
|---|---|
| `repository` is this repository's address, from `src/site/repository.ts` (the portfolio) | each decision has at least one document; `numbers` is absent or empty (FR-020, FR-021) |
| any other project | no `documents`, no `ownNumbers` |

## Repository link

Written by the component from a decision's `documents` (FR-021; research §9).

| Field | Rule |
|---|---|
| address | `https://github.com/<owner>/sisbodeveloper/blob/<commit>/<path>`, plus the fragment |
| `<commit>` | the publication build: `GITHUB_SHA`, 40 hexadecimal characters, or the build fails; any other build: `HEAD` |
| `<path>` | exists in the files the build ran from, or the build fails, naming the page and the link |
| text | inside `<code>`; the form the owner's |

Any link of a generated page into this repository with `/blob/` or `/tree/` follows the same rule, whoever wrote it.

## Profile

Feature 005's profile ([005 data model](../005-site-layout-desktop-mobile/data-model.md), *Profile*), with one optional field (FR-007; research §10).

| Field | Type | Rule |
|---|---|---|
| `photo` | `{ src: image(), alt: string }` | optional; `alt` trimmed and non-empty; `src` the same file in both languages, in `src/content/profile/`; no author, path or location in its metadata (feature 001's guard) |

Without `photo`, no element for it is rendered.

## Pair finding

One line of the gate, in feature 001's format ([contracts/gate-checks.md](contracts/gate-checks.md)).

| Case | Location | Detail |
|---|---|---|
| a file without its counterpart | `<file>` | `no counterpart at <path>` |
| a folder that is no language | `<folder>` | `not a language of src/i18n/languages.ts` |
| a data field that differs | `<file>:<line>` | `<field> differs from <counterpart>:<line>` |
| a field in one file only | `<file>` | `<field> missing; present in <counterpart>:<line>` |
| a code block, a link or an image that differs | `<file>:<line>` | `<field>: code block <n>`, `<field>: link <address>` or `<field>: image <source>`, `not in <counterpart>` |
| a site link to another page | `<file>:<line>` | `<field>: link <address> leads to <page>, the counterpart leads to <page>` |
| a site link in the other language | `<file>:<line>` | `<field>: link <address> is not in <language>` |
| the untranslated copy | `<file>` | `same text as <counterpart>: not translated` |
| a frontmatter that does not parse, or a file opened by `+++` | `<file>:<line>` or `<file>` | `frontmatter does not parse: <message>` or `opened by +++: Astro reads it as TOML` |
| a date not written in its form (FR-024) | `<file>:<line>` | `<field>: <text> is not YYYY-MM-DD` for a value read as a date, a note's `date` and the privacy notice's `updated` among them, `<field>: <text> is not YYYY-MM` for a month of the profile |

`<field>` is a path, such as `numbers[2].source`; the body is `body`.

## Owner confirmation

One line of [verification.md](verification.md), *Owner confirmations*, written before the commit that brings the fact (FR-018).

| Field | Rule |
|---|---|
| date | `YYYY-MM-DD` |
| item | the portfolio, the profile, CronosComex, the note or the privacy notice |
| fact or number | the fact, or the number with its source, method, sample size and kind |
| origin | the owner, or a path of CronosComex's public repository |

## Owner approval

One line of [verification.md](verification.md), *Owner approvals* (FR-016).

| Field | Rule |
|---|---|
| date | `YYYY-MM-DD` |
| item | the content item or the visual part, both languages |
| computer step | the development environment, the pages and what was approved |
| phone step | the preview on the local network, the device and what was approved |
| translation | the Portuguese text reviewed part by part (FR-004) |

An item closes only with both steps on the same line.

## Verification record

A scenario proven outside the gate's own tests — the check before the post (SC-007) —, with the date, the step and its result, in [verification.md](verification.md), *Proofs*.
