---

description: "Task list for feature 001-repository-foundation"
---

# Tasks: Repository foundation

**Input**: Design documents from `specs/001-repository-foundation/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: requested. SC-001 asks for every acceptance scenario and edge case of stories 1, 2, 4 and 5 to give its expected result through the gate, and the plan's *Testing* names `node:test` through `npm test`. Each story writes its suites first; they fail before the check exists.

**Organization**: tasks are grouped by user story, so each story can be implemented and tested on its own.

**Order with the rest of the project**: the requirement citations of the starting documents were swapped for the `FR` form on 2026-11-25, so the `identifiers` check can be green on the project from its first run ([research.md](research.md) §10).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to (US1 to US6)
- **Owner:** the task is the owner's own step; the agent does not do it, and the tasks that depend on it wait (Principle VIII)

## Rules for every task

- **Fixtures built at run time.** Every forbidden sample — a token, a private address, a user-name path, an environment file, a file with metadata — is built by the test from parts, in a temporary git repository under the operating system's temporary folder, and never versioned. The gate reads its own test files, so a literal sample in a test would fail the gate on the project itself ([plan.md](plan.md), *Testing*; [research.md](research.md) §1).
- **No literal sample in the project's text either.** No versioned file, this one included, holds an address in the ranges of FR-005 other than the ranges themselves in CIDR notation, nor a home path with a real user name.
- **Fingerprinted files.** `.claude/settings.json`, `tools/branch-guard/guard.sh` and `tools/branch-guard/verify.sh` are in the branch guard's fingerprint: after any change to them, `tools/branch-guard/guard.sh verify` runs and passes before the next task (`tools/branch-guard/README.md`).
- **Check modules.** Each module in `tools/gate/checks/` exports its identifier, its modes and a function that takes the run context and returns findings, so a suite can run one check against a fixture without a flag that turns the others off ([contracts/gate-cli.md](contracts/gate-cli.md), *Exit codes*).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: the project files every story builds on.

- [X] T001 [P] Confirm the prerequisites of [quickstart.md](quickstart.md) on the owner's machine — Node at the version `.node-version` will name, npm 11.15 or newer, Perl, git, `gh`, bubblewrap and socat. A missing item goes to the owner and blocks only the tasks that run Node or npm; the others go on (Principle VIII)
- [X] T002 [P] Create `.node-version` with the active LTS on the day of the task: `26.13.1`, the latest of the LTS line on 2026-11-26; if a newer patch of that line exists, use it and update [research.md](research.md) §1, the plan's *Technical Context* and the prerequisites of [quickstart.md](quickstart.md), with the date (FR-016)
- [X] T003 [P] Create `.npmrc` with the four settings of [data-model.md](data-model.md) *Version rules*, "npm configuration" row (FR-017), before any npm command runs in the project
- [X] T004 [P] Create `.gitattributes` as [research.md](research.md) §13 decides (FR-018), then confirm with `git ls-files --eol` that no versioned file is stored with CRLF, and report any that is to the owner
- [X] T005 Create `package.json` — private, no dependency in any field, the scripts `verify` (`node tools/gate/cli.mjs`) and `test` (`node --test` over `tools/gate/test/`) — and write `package-lock.json` with `npm install --package-lock-only`, confirming the lock file lists no package (plan, *Project Structure*); depends on T001, T002 and T003
- [X] T006 [P] Add `.tools/` and `node_modules/` to `.gitignore`, keeping its current lines (plan, *Project Structure*)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the gate's skeleton — the command, its output, its file sets and the test harness — which every check plugs into.

**⚠️ CRITICAL**: no user story starts before this phase ends.

- [X] T007 [P] Implement the process runner in `tools/gate/lib/process.mjs`: runs a program with an argument array, never through a shell, and returns its output and exit code; a program that is missing raises the error the CLI turns into exit 2 ([contracts/gate-cli.md](contracts/gate-cli.md), *Exit codes*)
- [X] T008 [P] Implement findings and output in `tools/gate/lib/findings.mjs`: the record of [data-model.md](data-model.md) `Gate finding.check`, `Gate finding.location` and `Gate finding.detail`, printed one per line on standard error in the form and location forms of [contracts/gate-cli.md](contracts/gate-cli.md) *Output*, plus the summary line
- [X] T009 [P] Implement the three file sets in `tools/gate/lib/file-sets.mjs`, as [data-model.md](data-model.md) *File sets* (Working, Staged, History) and [research.md](research.md) §2 define them: NUL-separated paths from git, staged content read from the index, and, for history, over every commit any ref reaches, the lines each commit adds to a text file and each binary file it adds or modifies, merge commits included through their first-parent diff
- [X] T010 [P] Implement the Markdown reader in `tools/gate/lib/markdown.mjs`: sections by heading, tables parsed into rows keyed by column name, the local links Markdown renders as links — none inside a code span or a fenced code block — with their anchors, and the text of fenced and inline code, whose identifiers the checks read like any other text ([research.md](research.md) §10)
- [X] T011 Implement the run context in `tools/gate/lib/context.mjs`: the repository under check from `git rev-parse --show-toplevel` of the working directory, the mode, its file set, and the `.tools/` folder located from the gate's own path (`import.meta.url`), so the suites can run the gate against a temporary repository; depends on T007 and T009
- [X] T012 Implement the entry point in `tools/gate/cli.mjs` and the check registry in `tools/gate/checks/index.mjs`, which starts empty and lists each check with its modes as the stories add them. The CLI realizes [data-model.md](data-model.md) `Gate run.mode`, `Gate run.file set`, `Gate run.checks`, `Gate run.findings` and `Gate run.result`: it accepts only `--staged` and `--history`, exits 2 on any other argument and, as the "Pinned Node" row of [data-model.md](data-model.md) *Version rules* says, when `process.version` differs from `.node-version`, runs the registered checks of the mode in the order of [contracts/gate-cli.md](contracts/gate-cli.md) *Checks per mode*, and exits 0, 1 or 2 as that contract's *Exit codes* say; a check that cannot read a file produces a finding with the `<file>` location form; depends on T008 and T011
- [X] T013 Implement the test harness in `tools/gate/test/helpers/fixture-repo.mjs`: creates a temporary git repository with a local user and no signing, copies the project files a suite names into it, writes, stages and commits files, runs one check module or the CLI against it, and removes it at the end; depends on T011
- [X] T014 Write `tools/gate/test/cli.test.mjs`: the finding line and the summary line in the form of [contracts/gate-cli.md](contracts/gate-cli.md); exit 2 on an unknown argument and on a `.node-version` different from the running Node; exit 0 with the summary line when no registered check finds anything; depends on T012 and T013

**Checkpoint**: `npm test` passes, and `npm run verify` runs with an empty registry.

---

## Phase 3: User Story 1 - The agent acts only within analyzed permissions (Priority: P1) 🎯 MVP

**Goal**: every command and file access of the agent declared and sandboxed, and the gate failing on a too-broad permission.

**Independent Test**: declare an allow of each too-broad shape; the gate fails on each, citing the rule. Then try each minimum case of FR-022 in a session and see the declared decision applied.

### Tests for User Story 1

> Write these suites first; they fail before T017 to T019.

- [X] T015 [P] [US1] Write `tools/gate/test/permissions.test.mjs` for scenarios 6 and 8 of story 1: each of the ten too-broad shapes of FR-021 as an allow, each failing with its shape named; `Bash(npm run verify)` allowed and a broad deny and a broad ask passing; a too-broad allow in `.claude/settings.local.json`, cited with that file; no `.claude/settings.local.json`, with nothing to read (the CI edge case); a too-broad allow in a user-level settings file under a temporary `HOME`, never read (FR-024); and, in staged mode, the settings read from the index
- [X] T016 [P] [US1] Write `tools/gate/test/sandbox-settings.test.mjs` for scenario 11 of story 1: each sandbox setting of [research.md](research.md) §11 missing or set to the other value, `excludedCommands` present, and `permissions.disableBypassPermissionsMode` missing, each failing with the setting cited; a project `.mcp.json` and an `mcpServers` entry (FR-031)

### Implementation for User Story 1

- [X] T017 [P] [US1] Implement the rule parser and classifier in `tools/gate/lib/permission-rules.mjs`: splits a rule into [data-model.md](data-model.md) `Permission rule.tool` and `Permission rule.specifier`, keeps `Permission rule.list`, and classifies an allow rule by the ten shapes of FR-021, naming the shape in the detail; an ask or deny rule is never too broad
- [X] T018 [US1] Implement `tools/gate/checks/permissions.mjs` (FR-020, FR-021, FR-022, FR-023, FR-024): classifies each allow rule of `.claude/settings.json` by the ten shapes of FR-021, and runs the same classification over `.claude/settings.local.json`, cited through `Permission rule.source`; never opens the user-level settings; register it in `tools/gate/checks/index.mjs` for the full and staged modes; depends on T017
- [X] T019 [US1] Implement `tools/gate/checks/sandbox-settings.mjs` (FR-029 to FR-031): the settings of [research.md](research.md) §11 and the refusal of a project `.mcp.json` or an `mcpServers` entry; register it in `tools/gate/checks/index.mjs` for the full and staged modes; depends on T018 (same registry file)
- [X] T020 [US1] Write the permissions of `.claude/settings.json`, deciding each rule exactly: the permissions that already exist, the branch guard's ask rules included (FR-020); the minimum decisions of FR-022, with the secret files of [research.md](research.md) §11; the category denies and asks of FR-023; the denies of FR-025 for every command that shows or changes the GitHub credential, and the `gh` login stored on the owner's machine (FR-020); the asks of FR-031 on editing `tools/branch-guard/**`, `.git/hooks/**`, `.claude/settings.json` and `.claude/settings.local.json`; and the allows to list, search and read the project and to run `npm run verify` and `npm test`; keeping the branch guard's hooks. The settings take effect in the running session, so this file changes only after T015 to T019 pass. The `adr-fact-check` rules stay for T022
- [X] T021 [US1] Write the `sandbox` block and `permissions.disableBypassPermissionsMode` in `.claude/settings.json`, with the settings, paths and domains of [research.md](research.md) §11; then run `npm run verify` and `tools/branch-guard/guard.sh verify`; depends on T020
- [X] T022 [US1] Owner: write the `adr-fact-check` rules — WebSearch, WebFetch and the network of its terminal commands — and their sandbox domains in `.claude/settings.json`, from the owner's own analysis; the agent's earlier proposal is only a starting point (owner's decision, 2026-11-20; [research.md](research.md) §11; FR-028); depends on T021
- [X] T023 [US1] Run, inside the sandbox, `npm run verify`, `npm test`, the git commands the gate and the skills use, and `.specify/scripts/bash/check-prerequisites.sh --json`; for each path or domain the sandbox blocks that a tool needs, such as the pinned Node's folder, add it to `.claude/settings.json` (FR-029), then run `tools/branch-guard/guard.sh verify` again; depends on T021
- [X] T024 [US1] Validate in a new session, with the owner, scenarios 1 to 5, 7, 10 and 12 of story 1 ([quickstart.md](quickstart.md), *Validation scenarios*): reading `.env` by the Read tool, by `cat` and by a script whose command text does not name the file, which the sandbox blocks apart from the deny rules (the sandbox edge case), a push, a forced push, reading project files, `ssh`, an `ssh` allow the owner adds to and then removes from their own user-level settings, a command that shows the GitHub credential, and an edit of `tools/branch-guard/guard.sh` and of `.claude/settings.local.json`; each gives the decision `.claude/settings.json` declares; depends on T023
- [X] T025 [US1] Validate scenario 13 of story 1: run the `adr-fact-check` subagent of `.claude/agents/adr-fact-check.md` on one ADR and confirm that it writes only its two files in `.fact-checks/` and that `git status` shows no project file changed (FR-028); depends on T022

**Checkpoint**: the gate runs `permissions` and `sandbox-settings`, `npm test` passes, and the minimum cases behave as declared (SC-002).

---

## Phase 4: User Story 2 - Nothing sensitive enters the repository (Priority: P1)

**Goal**: the gate refuses secrets, environment files, build artifacts, user-name paths, private addresses and author, path or location metadata, citing the file and the line or field, in the working, staged and history sets.

**Independent Test**: one sample of each forbidden kind in a temporary repository fails, citing the file and the line or field; each allowed look-alike passes.

### Tests for User Story 2

> Write these suites first; they fail before T037 to T042. The `secrets` and `metadata` suites run once T036 has installed the tools.

- [X] T026 [P] [US2] Write `tools/gate/test/env-files.test.mjs` for scenarios 1 and 9 of story 2: a staged `.env`, a `.env.<anything>` in a subfolder, and a new `.env` neither added nor ignored, in the full mode, each failing with the path; an ignored `.env` passing
- [X] T027 [P] [US2] Write `tools/gate/test/build-artifacts.test.mjs` for scenario 8 of story 2: a file under each folder of [research.md](research.md) §6, at the root and nested, each failing with the path
- [X] T028 [P] [US2] Write `tools/gate/test/secrets.test.mjs` for scenarios 2, 3, 4 and 13 of story 2: each form of [contracts/secret-rules.md](contracts/secret-rules.md) built at run time, failing with the file, the line and the rule identifier and never the value; each "Passes" sample of that contract passing; a GitHub token and an npm token assembled from parts, and a private key generated with `node:crypto`, each failing; in the full, staged and history modes; and a stub of each pinned tool reporting another version, such as `1.10.0` for `betterleaks version` and `13.62` for `exiftool -ver`, making the gate exit 2 before any check runs
- [X] T029 [P] [US2] Write `tools/gate/test/user-paths.test.mjs` for scenario 5 of story 2 and its edge cases: each home-path form of [research.md](research.md) §7 with a concrete name failing; the placeholder names of that section and the owner's public GitHub profile address passing (FR-006)
- [X] T030 [P] [US2] Write `tools/gate/test/addresses.test.mjs` for scenario 6 of story 2 and its edge cases: one address in each range of FR-005, with and without a mask, and an IPv6 address in compressed, expanded and upper-case forms, each failing with the file and the line; each range written exactly in CIDR notation, `127.0.0.1`, `::1` and an address-shaped version in `package-lock.json` passing
- [X] T031 [P] [US2] Write `tools/gate/test/metadata.test.mjs` for scenarios 7, 11 and 12 of story 2 and their edge cases, each fixture built at run time: a JPEG with GPS written by ExifTool; a PDF with `Author` in its document information; a PDF with a creator in its XMP; a PDF embedding an image with GPS; a PDF with `Author` in its document information, then `Author` deleted by ExifTool, which writes by incremental update, its finding saying "earlier revision" in the detail; a PDF whose ExifTool update is corrupted, which the revert refuses with "Previous ExifTool update is corrupted", failing as a file the check cannot read; an SVG with an author in `metadata` and one with an absolute path in an editor attribute, each failing with the file and the field; an image with no metadata, a PDF whose `Creator` and `Producer` name a program, and the owner's name in the visible text of a PDF and an SVG, passing ([data-model.md](data-model.md), *Metadata fields*)
- [X] T032 [P] [US2] Write `tools/gate/test/history.test.mjs` for scenario 10 of story 2: a secret added in one commit and removed in the next, a secret introduced in a merge resolution, an environment file and a private address in an old commit, and a secret in a commit that only a ref not checked out reaches, such as a fetched PR ref, each failing in `--history` with the commit, the file and the line (FR-008)

### Implementation for User Story 2

- [X] T033 [P] [US2] Write `.betterleaks.toml`: the maintained rules extended with the five rules of [contracts/secret-rules.md](contracts/secret-rules.md) (ADR-0011; FR-004, FR-009)
- [X] T034 [P] [US2] Write `tools/gate/install/betterleaks.sh` from [data-model.md](data-model.md) `Pinned tool.version`, `Pinned tool.source`, `Pinned tool.integrity`, `Pinned tool.location` and `Pinned tool.ADR` for Betterleaks, with the checksum of [research.md](research.md) §5: it installs into `.tools/` only when the archive matches, and installs nothing otherwise (*Pinned tool* states)
- [X] T035 [P] [US2] Write `tools/gate/install/exiftool.sh` from [data-model.md](data-model.md) `Pinned tool.version`, `Pinned tool.source`, `Pinned tool.integrity`, `Pinned tool.location` and `Pinned tool.ADR` for ExifTool, with the tag and commit of [research.md](research.md) §15: it installs into `.tools/exiftool/` only when the tag resolves to the recorded commit, and installs nothing otherwise
- [X] T036 [US2] Run both install scripts; confirm that `git check-ignore .tools/` names the folder; and prove each refusal by running a temporary copy of each script with one character of its recorded integrity changed, which must install nothing; depends on T034 and T035
- [X] T037 [P] [US2] Implement `tools/gate/checks/env-files.mjs` for [data-model.md](data-model.md) *Sensitive-data rules*, "Environment file" row (FR-003)
- [X] T038 [P] [US2] Implement `tools/gate/checks/build-artifacts.mjs` for [data-model.md](data-model.md) *Sensitive-data rules*, "Build artifact" row (FR-003)
- [X] T039 [P] [US2] Implement `tools/gate/checks/user-paths.mjs` for [data-model.md](data-model.md) *Sensitive-data rules*, "User-name path" row, as [research.md](research.md) §7 decides (FR-003, FR-006)
- [X] T040 [P] [US2] Implement `tools/gate/checks/addresses.mjs` for [data-model.md](data-model.md) *Sensitive-data rules*, "Private address" row, with `net.isIP` and a `BlockList` of the seven ranges, as [research.md](research.md) §7 decides (FR-005)
- [X] T041 [P] [US2] Implement `tools/gate/checks/secrets.mjs` for [data-model.md](data-model.md) *Sensitive-data rules*, "Secret" row, calling Betterleaks in each mode exactly as [research.md](research.md) §5 decides — the full mode over a temporary copy of the working set, with its JSON report mapped back to the repository's paths — and naming each finding by its rule; a missing or rejected binary exits 2; and, from `tools/gate/cli.mjs`, before any check runs, the version check of [contracts/gate-cli.md](contracts/gate-cli.md) *Tools it calls*, exiting 2 when Betterleaks or ExifTool reports a version other than the pinned one (FR-003, FR-004, FR-009)
- [X] T042 [P] [US2] Implement `tools/gate/checks/metadata.mjs` for [data-model.md](data-model.md) *Sensitive-data rules*, "Image or PDF metadata" and "SVG metadata" rows, and its *Metadata fields*: images and PDFs through the ExifTool call of [contracts/gate-cli.md](contracts/gate-cli.md) *Tools it calls*, and each PDF also through its ExifTool update reverted, a status 1 with no previous update read as no earlier revision ([research.md](research.md) §15); SVG read by the gate itself, never its visible text (FR-003, FR-007)
- [X] T043 [US2] Register `env-files`, `build-artifacts`, `secrets`, `user-paths`, `addresses` and `metadata` in `tools/gate/checks/index.mjs` for the full, staged and history modes, with the history location form of [contracts/gate-cli.md](contracts/gate-cli.md) *Output*; depends on T037 to T042
- [X] T044 [US2] Run `npm run verify` and `npm test` on the project; report each finding on the project's own files to the owner, and never silence one (Principle IV); depends on T036 and T043

**Checkpoint**: 100% of the forbidden samples of story 2 fail and 100% of the allowed look-alikes pass (SC-001).

---

## Phase 5: User Story 3 - Every change passes the gate before the owner accepts it (Priority: P2)

**Goal**: the `pre-commit` hook runs the gate's offline checks on every commit; `/suggest-commits` and `/suggest-prs` act only with the gate green and one acceptance at the permission prompt; the GitHub repository exists, private.

**Independent Test**: propose a commit with the gate red and see no plan; refuse a plan and see nothing committed; run a three-commit plan whose second commit fails and see the branch back at its start; open a PR and check its title.

**Depends on**: US1 (the skills' permissions enter its settings) and US2 (the suites below stage a sample a story 2 check refuses).

### Tests for User Story 3

- [X] T045 [P] [US3] Write `tools/gate/test/pre-commit.test.mjs` for scenario 8 of story 3: in a temporary repository holding `tools/branch-guard/` and `tools/gate/`, with the hooks installed through `guard_install_git_hooks` of `tools/branch-guard/lib.sh`, a hand commit with a staged secret is refused, citing the file and the line; a clean commit passes, also with nothing in `specs/` staged; and with the gate removed the hook fails, naming what is missing (FR-002)
- [X] T046 [P] [US3] Write `tools/gate/test/commit-plan.test.mjs` for scenario 7 of story 3: the compound command of [contracts/commit-plan.md](contracts/commit-plan.md) with three commits whose second stages a sample the gate refuses leaves `HEAD` at the recorded start, keeps every change in the working tree and prints `commit 2 of 3` last; with no failing step it makes the three commits

### Implementation for User Story 3

- [X] T047 [US3] Change `hook_pre_commit` in `tools/branch-guard/guard.sh` as [research.md](research.md) §4 decides: keep its own check of staged `specs/` files, then always run `node tools/gate/cli.mjs --staged` — also when nothing in `specs/` is staged and during a merge, where the `specs/` check is skipped — and fail, naming what is missing, when Node or the gate is not found (FR-002)
- [X] T048 [US3] Update `tools/branch-guard/verify.sh`: its throwaway repository has no gate, so the existing "pre-commit accepts the bound feature" commit would fail after T047. Add a stub `tools/gate/cli.mjs` to that repository and the checks that the hook refuses a commit when the stub exits non-zero, fails when the stub is absent and runs it when nothing in `specs/` is staged; then run `tools/branch-guard/guard.sh verify`; the guard tests its own side, and the gate's suites test the gate ([research.md](research.md) §4); depends on T047
- [X] T049 [P] [US3] Write `.claude/skills/suggest-commits/SKILL.md` from [contracts/commit-plan.md](contracts/commit-plan.md) *`/suggest-commits`* and FR-011, realizing [data-model.md](data-model.md) `Commit plan.commits`, `Commit plan.start` and `Commit plan.command`: the full gate first and no plan on a finding; the plan with each commit's paths and message; one compound command, all or nothing, with the failing commit named
- [X] T050 [P] [US3] Write `.claude/skills/suggest-prs/SKILL.md` from [contracts/commit-plan.md](contracts/commit-plan.md) *`/suggest-prs`*, FR-012 and FR-013: the token's expiration read first, the date shown with 14 days or fewer left, a stop before the push with the token expired, and the push and `gh pr create` as one compound command (superseded by T080 on 2026-12-03)
- [X] T051 [US3] Add to `.claude/settings.json` the rules of every command the two skills run, so that each plan's compound command meets exactly one permission prompt (FR-020); then run `npm run verify` and `tools/branch-guard/guard.sh verify`; depends on T021, T049 and T050
- [X] T052 [US3] Owner: create the GitHub repository, private, in the owner's name, with the owner's own login, outside the agent, and add it as the `origin` remote (FR-014; [quickstart.md](quickstart.md), step 3)
- [X] T053 [US3] Owner: create the fine-grained token limited to this repository, with an expiration date and only the permissions of FR-025; export it as `GH_TOKEN` in the environment Claude Code starts from; and add its masking to the owner's user-level settings ([quickstart.md](quickstart.md), step 4; [research.md](research.md) §11); depends on T052
- [X] T054 [US3] With the token in place, run the call of [contracts/commit-plan.md](contracts/commit-plan.md) step 1 of `/suggest-prs` and record in [research.md](research.md) §12 whether the `GitHub-Authentication-Token-Expiration` header comes; if it does not, the task is blocked and goes back to the owner (FR-013). In the same session, validate scenario 9 of story 1: a command that prints `GH_TOKEN` sees only the placeholder; depends on T053
- [X] T080 [US3] Rework `/suggest-prs` as FR-012 and the contract stand since 2026-12-03, once [research.md](research.md) §12 measured that git over HTTPS cannot carry the masked token: the owner pushes the branch from their own terminal; the skill shows that push when `origin/<branch>` does not stand at `HEAD`, and opens the PR with `gh pr create` only when it does, under the ask rule `Bash(gh pr create *)` added to `.claude/settings.json`; depends on T054
- [X] T081 [US3] Owner: lower the token's Contents permission to read, as FR-025 stands since 2026-12-03, on the token Claude Code starts with; depends on T080
- [X] T082 [US3] Add to `/suggest-prs`, after the token's expiration, the check for a PR already open for the branch (`gh pr list --head <branch> --state open`), which shows it and stops with no plan, as FR-012 and the contract stand since 2026-12-03; with the allow rule `Bash(gh pr list --head *)` in `.claude/settings.json`; depends on T080
- [X] T083 [US3] In `/suggest-prs`, take the call's `401` with `Bad credentials` as the expired token and stop before the plan, saying it must be renewed, and stop on a missing expiration header only when the call succeeds, since GitHub refuses an expired token with no header ([research.md](research.md) §12, measured on 2026-12-04); FR-013 and the contract updated with it; depends on T082
- [X] T055 [US3] Validate scenarios 1 to 6 of story 3 with the owner: `/suggest-commits` with a finding shows no plan; a plan refused at the prompt commits nothing; each message and the PR title in English, in `<type>(<scope>): <description>`, with no co-authorship trailer and no tool signature; with a token the owner creates with a short expiration for the test, the date shown within 14 days and the stop once it expires; and, in Claude Code's `dontAsk` mode, a plan's compound command denied and nothing committed (the `dontAsk` edge case); depends on T048, T051, T054, T080 and T083

**Checkpoint**: no commit is made from a plan shown with the gate red or without the owner's acceptance (SC-003).

---

## Phase 6: User Story 4 - The build is reproducible, and each dependency has a reason (Priority: P2)

**Goal**: exact versions, the pinned Node, the npm floor and configuration, registry signatures, an accepted ADR for each dependency and LF line endings, each enforced by the gate or by npm.

**Independent Test**: a ranged dependency, another Node, npm 11.14, a dependency from git and a dependency no ADR cites each fail; exact versions, the pinned Node, npm 11.15 and an ADR-cited dependency pass.

### Tests for User Story 4

- [X] T056 [P] [US4] Write `tools/gate/test/versions.test.mjs` for scenarios 1, 2 and 3 of story 4: each form of [research.md](research.md) §8 *Exact versions* in each dependency kind failing with the dependency named, an exact version passing; a `.node-version` different from the running Node making the gate exit 2; an `npm` stub first on `PATH` printing 11.14.0 failing and 11.15.0 passing
- [X] T057 [P] [US4] Write `tools/gate/test/npmrc.test.mjs`: each of the four settings of [data-model.md](data-model.md) *Version rules*, "npm configuration" row, missing or with another value, failing with the setting named
- [X] T058 [P] [US4] Write `tools/gate/test/adr-dependencies.test.mjs` for scenario 6 of story 4: a dependency no ADR cites failing; one cited in backticks and one as a whole word in an ADR whose status is `accepted` passing; one cited only in a `proposed` ADR or in the template failing; a name that only appears inside a longer word failing ([research.md](research.md) §9)
- [X] T059 [P] [US4] Write `tools/gate/test/line-endings.test.mjs` for scenario 5 of story 4: a file saved with CRLF and committed with the project's `.gitattributes` shows `i/lf` in `git ls-files --eol`; a text file stored with CRLF in the index of a repository without that rule fails the check
- [X] T060 [P] [US4] Write `tools/gate/test/signatures.test.mjs` for scenario 4 of story 4, which needs the network: a lock file with no registry package passes, stating "0 registry packages"; a temporary project that installs one registry package under the project's `.npmrc` and then changes its integrity in the lock file fails; record the exact failing output in [research.md](research.md) §8
- [X] T061 [P] [US4] Write `tools/gate/test/npm-sources.test.mjs` for scenario 7 of story 4: under the project's `.npmrc`, `npm install` of a dependency from a git repository and of one from a tarball URL are both refused (FR-017)

### Implementation for User Story 4

- [X] T062 [P] [US4] Implement `tools/gate/checks/versions.mjs` for [data-model.md](data-model.md) *Version rules*, "Exact dependency version" and "npm floor" rows (FR-015, FR-017); the "Pinned Node" row is the CLI's (T012)
- [X] T063 [P] [US4] Implement `tools/gate/checks/npmrc.mjs` for [data-model.md](data-model.md) *Version rules*, "npm configuration" row (FR-017)
- [X] T064 [P] [US4] Implement `tools/gate/checks/signatures.mjs` for [data-model.md](data-model.md) *Version rules*, "Registry signatures" row, counting the registry packages itself as [research.md](research.md) §8 decides (FR-017)
- [X] T065 [P] [US4] Implement `tools/gate/checks/adr-dependencies.mjs` for [data-model.md](data-model.md) *Version rules*, "Dependency with ADR" row: an ADR counts only when its `**Status:**` value is exactly `accepted` ([research.md](research.md) §9; FR-019)
- [X] T066 [P] [US4] Implement `tools/gate/checks/line-endings.mjs` for [data-model.md](data-model.md) *Version rules*, "Line endings" row, from `git ls-files --eol` (FR-018)
- [X] T067 [US4] Register `versions`, `npmrc`, `signatures`, `adr-dependencies` and `line-endings` in `tools/gate/checks/index.mjs` with the modes of [contracts/gate-cli.md](contracts/gate-cli.md) *Checks per mode*, then run `npm run verify` and `npm test`; depends on T062 to T066

**Checkpoint**: every scenario of story 4 gives its expected result (SC-001).

---

## Phase 7: User Story 5 - Every cited identifier resolves (Priority: P3)

**Goal**: every principle numeral, functional requirement, ADR, constraint and risk cited in a versioned file resolves to a versioned file, and a requirement outside its spec is cited in the link form.

**Independent Test**: a removed requirement still cited, a nonexistent ADR, a link to an ignored path, a principle numeral the constitution lacks and a link whose spec number differs from its folder each fail, naming the file and the identifier.

### Tests for User Story 5

- [X] T068 [P] [US5] Write `tools/gate/test/identifiers.test.mjs` for scenarios 1 to 7 of story 5 and [research.md](research.md) §10: a requirement removed with the constitution's mark and still cited; an ADR number with no file; a link to an ignored folder; a principle numeral the constitution lacks; a valid link citation passing; a spec number in the text that differs from the linked folder; a requirement family no versioned file defines; a bare `FR-NNN` resolving inside its own feature folder and failing outside it; a link to a spec without its `#functional-requirements` heading; a link to a folder that holds a versioned file passing; a `C-NN` missing from `docs/constraints.md` and an `R-NN` missing from `docs/risks.md`; a citation inside a fenced code block read like any other; a link shown in a code span and one in a fenced code block not resolved, while an identifier inside each is still checked; the Spec Kit files of research §10 left out; and, in staged mode, a commit that removes a cited requirement failing in the same commit

### Implementation for User Story 5

- [X] T069 [US5] Implement `tools/gate/checks/identifiers.mjs` for [data-model.md](data-model.md) `Cited identifier.family`, `Cited identifier.citing file and line`, `Cited identifier.target` and `Cited identifier.form`, as [research.md](research.md) §10 decides, and register it in `tools/gate/checks/index.mjs` for the full and staged modes. A requirement is read as removed when its line is struck through from the identifier on, the mark the constitution's "Stable identifiers" rule defines (FR-010)
- [X] T070 [US5] Run `npm run verify` on the project and hand each `identifiers` finding to the owner, never silencing one; depends on T069

**Checkpoint**: the `identifiers` check is green on the project, and every scenario of story 5 gives its expected result.

---

## Phase 8: User Story 6 - Every session starts with the project's rules (Priority: P3)

**Goal**: a `CLAUDE.md` that imports the constitution, names the gate command and points to the architecture and the ADRs, checked by the gate.

**Independent Test**: start a new session in the repository and see the constitution loaded through the import, the **Quality gate:** line and the pointers, with no ADR imported.

### Tests for User Story 6

- [X] T071 [P] [US6] Write `tools/gate/test/project-instructions.test.mjs`: a missing `CLAUDE.md`, one of 200 lines or more, one without the constitution import, one whose **Quality gate:** line is missing or names another command, and one that imports a file from `docs/`, each failing; the file of [research.md](research.md) §14 passing (FR-026, FR-027)

### Implementation for User Story 6

- [X] T072 [P] [US6] Write `CLAUDE.md` as [research.md](research.md) §14 decides: the import `@.specify/memory/constitution.md`, the **Quality gate:** line with `npm run verify`, and pointers, not imports, to `docs/architecture.md` and `docs/adr/`; it copies no principle and no decision (FR-026, FR-027)
- [X] T073 [US6] Implement `tools/gate/checks/project-instructions.mjs` as [research.md](research.md) §14 decides, and register it in `tools/gate/checks/index.mjs` for the full and staged modes; depends on T071
- [X] T074 [US6] Validate scenarios 1 to 3 of story 6 in a new session: `/context all` lists `CLAUDE.md` under *Memory files* and no ADR or `docs/architecture.md`, and the session quotes the **Quality gate:** line and a principle's title without reading any file, which shows the constitution loaded through the import (SC-004). `/memory` lists the memory files' locations, not what loaded: "To confirm the file loaded, run `/context all` in a session and check the list under **Memory files**" ([memory](https://code.claude.com/docs/en/memory), read on 2026-12-02); depends on T072

**Checkpoint**: a new session starts with the constitution in context and no action from the owner.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: the gate whole, measured and validated end to end.

- [X] T075 Write `tools/gate/test/registry.test.mjs`: the registry of `tools/gate/checks/index.mjs` holds exactly the fifteen checks of [contracts/gate-cli.md](contracts/gate-cli.md) *Checks per mode*, each with its modes; and, on a temporary copy of the project's versioned files, the CLI exits 0, and exits 1 with the line form of that contract once one forbidden sample is added
- [X] T076 Measure the performance targets of [plan.md](plan.md) *Performance Goals* — the `pre-commit` checks on a typical commit and the full gate on the project — and record each result in that section with its method, sample size and the commit measured, by files and lines changed (Principle I)
- [X] T077 Run the rows of [quickstart.md](quickstart.md) *Runs* and *Validation scenarios* not yet covered by a suite or by an earlier validation task, and confirm each gives its expected result
- [X] T078 Confirm that the GitHub repository is still private with `gh repo view --json visibility` (SC-005)
- [X] T079 Run `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` on the finished feature; all three pass, with no check downgraded and no finding silenced (FR-001, Principle IV)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 to T004 and T006 start at once; T005 and every later task that runs Node or npm wait for the prerequisites of T001.
- **Foundational (Phase 2)**: depends on Setup; blocks every story.
- **User stories (Phases 3 to 8)**: each starts after Foundational, with the story dependencies below.
- **Polish (Phase 9)**: after every story.

### User Story Dependencies

- **US1 (P1)**: after Foundational; no dependency on another story. T022 waits for the owner, and T025 waits for T022.
- **US2 (P1)**: after Foundational; no dependency on another story.
- **US3 (P2)**: after US1 (T051 adds the skills' rules to the settings T020 writes) and US2 (T045 and T046 stage a sample a story 2 check refuses). T052 and T053 are the owner's.
- **US4 (P2)**: after Foundational; no dependency on another story.
- **US5 (P3)**: after Foundational; no dependency on another story.
- **US6 (P3)**: after Foundational; no dependency on another story.

### Within Each User Story

- The suites first, failing; then the modules; then the registry entry; then the run on the project.
- `tools/gate/checks/index.mjs` is one file: its registry tasks (T018, T019, T043, T067, T069, T073) never run in parallel.
- `.claude/settings.json` changes only after the suites of the checks that read it pass (T020, T021), and every change to it ends with `tools/branch-guard/guard.sh verify`.

### Parallel Opportunities

- Setup: T001, T002, T003, T004 and T006.
- Foundational: T007, T008, T009 and T010.
- US1: T015 and T016; then T017.
- US2: T026 to T032; T033, T034 and T035; then T037 to T042.
- US3: T045 and T046; T049 and T050.
- US4: T056 to T061; then T062 to T066.
- US4, US5 and US6 can run beside US1 and US2 once Foundational ends.

---

## Parallel Example: User Story 2

```text
# The suites, together:
Task: "Write tools/gate/test/env-files.test.mjs"
Task: "Write tools/gate/test/addresses.test.mjs"
Task: "Write tools/gate/test/metadata.test.mjs"

# The pinned tools, together:
Task: "Write tools/gate/install/betterleaks.sh"
Task: "Write tools/gate/install/exiftool.sh"

# The check modules, together, after T036:
Task: "Implement tools/gate/checks/secrets.mjs"
Task: "Implement tools/gate/checks/addresses.mjs"
Task: "Implement tools/gate/checks/metadata.mjs"
```

## Parallel Example: User Story 4

```text
Task: "Write tools/gate/test/versions.test.mjs"
Task: "Write tools/gate/test/adr-dependencies.test.mjs"
Task: "Write tools/gate/test/line-endings.test.mjs"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup.
2. Phase 2: Foundational.
3. Phase 3: User Story 1 — the permissions declared and sandboxed, by the owner's decision the first piece.
4. **Stop and validate**: SC-002 and the minimum cases in a live session.

### Incremental Delivery

1. Setup and Foundational: the gate runs with an empty registry.
2. US1: the agent works inside the analyzed permissions.
3. US2: nothing sensitive enters; with US1, the repository's first layer is in place.
4. US3: every commit and PR goes through the gate and one acceptance; the repository exists on GitHub, private.
5. US4, US5 and US6, in any order.
6. Polish: the whole gate measured and validated.

---

## Notes

- [P] tasks touch different files and depend on no unfinished task.
- Every test fixture lives in a temporary repository, never in the project.
- A task that cannot run as written stops and goes back to the owner; nothing is worked around (Principle VIII; constitution, *Authority*).
- The commits are the owner's: each logical group ends ready for `/suggest-commits` once US3 exists, and by the owner's hand before.
