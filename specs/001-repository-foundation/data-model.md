# Data Model: Repository foundation

Phase 1 of [plan.md](plan.md). The entities of [spec.md](spec.md), with their fields, rules and states. Nothing here is stored in a database: each entity is a file, a run or a line of output.

## Gate run

One execution of `npm run verify` ([contracts/gate-cli.md](contracts/gate-cli.md)).

| Field | Rule |
|---|---|
| mode | `full`, `staged` or `history` |
| file set | working set, staged set or history set (research §2) |
| checks | the checks of the mode; `staged` runs those that need no network (FR-002) |
| findings | zero or more gate findings |
| notices | none in this feature: the notice lines, and the checks that print them, arrive with feature 004-nothing-ships-broken ([its data model](../004-nothing-ships-broken/data-model.md), *Gate finding and gate notice*) |
| result | `pass` only when every check ran and found nothing; otherwise `fail`; notices never count |

**States**: `running` → `pass` | `fail`. A file a check cannot read produces a finding, and the run fails; a pinned tool missing or rejected, git unavailable or a Node other than `.node-version` stops the gate with exit 2 ([contracts/gate-cli.md](contracts/gate-cli.md), *Exit codes*). Either way, nothing passes (FR-001, Principle IV). There is no warning state.

## Gate finding

One failure of a check (spec, *Key Entities*).

| Field | Rule |
|---|---|
| check | the check's identifier, such as `secrets` or `permissions` |
| location | one of: `file:line`, for the text checks; `file [field]`, for metadata; `commit file:line`, for every check in the history; `settings-file rule`, for permissions and sandbox settings; `file`, for environment files, build artifacts and a file a check cannot read ([contracts/gate-cli.md](contracts/gate-cli.md), *Output*); a later feature's contract adds the forms of its own checks, such as `page` for a built page |
| detail | what was found, never the secret itself: a secret is named by its rule |

## File sets

| Set | Source | Content read from |
|---|---|---|
| Working | `git ls-files` plus `git ls-files --others --exclude-standard` | the working tree |
| Staged | `git diff --cached --name-only --diff-filter=ACMR` | the index (`git show :<path>`) |
| History | every commit any ref reaches, merge commits included (FR-008; research §2) | for a text file, the lines each commit adds; for a binary file, the whole file each commit adds or modifies |

## Sensitive-data rules

| Rule | Fails on | Passes | Requirement |
|---|---|---|---|
| Environment file | a path named `.env` or `.env.<anything>`, in any folder | — | FR-003 |
| Build artifact | a path under `dist/`, `build/`, `out/`, `.astro/`, `.output/`, `coverage/` or `node_modules/` | — | FR-003 |
| Secret | a Betterleaks finding with the maintained rules or the project's own ([contracts/secret-rules.md](contracts/secret-rules.md)) | each sample of the Passes column of [contracts/secret-rules.md](contracts/secret-rules.md) | FR-003, FR-004, FR-009 |
| User-name path | `/home/<name>/`, `/Users/<name>/`, `C:\Users\<name>\` with a concrete name | a placeholder name; the public GitHub profile address | FR-003, FR-006 |
| Private address | an address, with or without mask, in one of the seven ranges | each range written exactly in CIDR notation; `127.0.0.1`; `::1`; any line of `package-lock.json` | FR-005 |
| Image or PDF metadata | an author, location or absolute-path field in the ExifTool JSON, and, for a PDF, in the JSON of its ExifTool update reverted (research §15) | a file whose metadata holds none of them; any visible content | FR-003, FR-007 |
| SVG metadata | an author in the `metadata` element; an absolute path in an editor attribute such as `inkscape:export-filename`, `sodipodi:docbase` or `sodipodi:absref` | the visible text and shapes | FR-007 |

**Metadata fields.** Author: `Artist`, `XPAuthor`, `By-line`, `Creator` in the XMP `dc` namespace and `Author` in a PDF's document information. Location: every GPS field, and the place fields of IPTC and XMP, such as `City`, `Sub-location`, `Province-State`, `Country` and `Location`. Path: any field whose value starts with `/`, `~/`, a drive letter followed by `:\`, or `file://`. A PDF's `Creator` and `Producer` name the program, not the person, and are read only by the path rule.

## Version rules

| Rule | Source | Fails on |
|---|---|---|
| Exact dependency version | `package.json`, every dependency kind | a range, `*`, a tag, a git or URL source (FR-015) |
| Pinned Node | `.node-version` | `process.version` different (FR-016); the CLI checks it before any check and exits 2 ([contracts/gate-cli.md](contracts/gate-cli.md), *Exit codes*) |
| npm floor | `npm --version` | below 11.15.0 (FR-017) |
| npm configuration | `.npmrc` | `ignore-scripts`, `min-release-age`, `allow-git` or `allow-remote` missing or different from `true`, `7`, `none`, `none` (FR-017) |
| Registry signatures | `npm audit signatures`, full mode | a non-zero exit while the lock file holds registry packages (FR-017; research §8) |
| Dependency with ADR | `package.json` and the accepted ADRs | a dependency no accepted ADR cites (FR-019) |
| Line endings | `.gitattributes` | a text file stored with CRLF in the index (FR-018) |

## Pinned tool

| Field | Betterleaks | ExifTool |
|---|---|---|
| version | 1.10.1 | 13.63 |
| source | the release archive for Linux x64 | the tag of the official repository |
| integrity | SHA-256 `c174b42d…ce913e` | commit `1da71492…1a16f87b` |
| location | `.tools/`, ignored by git | `.tools/`, ignored by git |
| ADR | ADR-0011 | ADR-0012 |

**States**: `missing` → `installed` (integrity checked) | `rejected` (integrity differs; nothing is installed). At each run, an installed tool whose version — `betterleaks version` or `exiftool -ver` — differs from the row's is also `rejected`. The gate stops with exit 2 when a tool it needs is missing or rejected ([contracts/gate-cli.md](contracts/gate-cli.md), *Exit codes*).

## Cited identifier

| Field | Rule |
|---|---|
| family | principle numeral, `ADR-NNNN`, `C-NN`, `R-NN`, functional requirement, or a requirement family that no versioned file defines |
| citing file and line | a versioned Markdown file of the project (research §10) |
| target | the constitution heading, the ADR file, the row of `docs/constraints.md` or `docs/risks.md`, or the spec's requirement |
| form | for a requirement outside its feature folder, the link `[NNN FR-NNN](<path>/spec.md#functional-requirements)`; inside it, the bare `FR-NNN` |

**Resolves when** the target exists in a versioned file; for a requirement, also when it is not marked as removed and the number in the text matches the linked feature folder (FR-010).

## Permission rule

A rule of `.claude/settings.json` or, for the too-broad check only, of `.claude/settings.local.json`.

| Field | Rule |
|---|---|
| list | `allow`, `ask` or `deny` |
| tool | such as `Bash`, `Read`, `Edit`, `WebFetch`, `Agent` |
| specifier | the text in parentheses, if any |
| source | the settings file |

**Too broad** when the list is `allow` and the rule has one of the ten shapes of FR-021; never for `ask` or `deny`.

## Commit plan

[contracts/commit-plan.md](contracts/commit-plan.md).

| Field | Rule |
|---|---|
| commits | for each, the paths and the message: English, `<type>(<scope>): <description>`, no co-authorship trailer, no tool signature (FR-011) |
| start | the `HEAD` recorded before the first commit |
| command | one compound command that matches an ask rule of the project |

**States**: `shown` → `refused` (nothing committed) | `applied` (every commit made) | `rolled back` (a step failed: the branch is back at `start`, every change kept in the working tree, and the failing commit is named).
