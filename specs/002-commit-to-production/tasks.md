---

description: "Task list for feature 002-commit-to-production"
---

# Tasks: Commit to production

**Input**: Design documents from `specs/002-commit-to-production/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: requested. SC-001 asks for every acceptance scenario the gate checks, in stories 1, 2 and 4, to give its expected result, and the plan's *Testing* names `node:test`, Playwright and `wrangler dev`. Each story writes its suites first; they fail before the check exists. The scenarios on GitHub, in Cloudflare and on the live site are proven by a command and recorded (FR-052).

**Organization**: tasks are grouped by user story, so each story can be implemented and tested on its own.

**Order with the rest of the project**: this feature is implemented after feature 001, whose gate, guards and permissions it extends.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to (US1 to US6)
- **Owner:** the task is the owner's own step; the agent does not do it, and the tasks that depend on it wait (Principle VIII)

## Rules for every task

- **Fixtures built at run time.** Every failing sample — a broken page, a type error, a workflow pinned by tag, a role without `changed_when`, a forged release, an archive that escapes its folder — is built by the test in a temporary folder, never versioned, so the gate never reads a sample in the project itself (feature 001's rule).
- **Nothing versioned names an account or a secret.** No file holds a token, the Cloudflare account's or the zone's identifier, or an address, machine name or network (FR-052, FR-054).
- **Every pin is the newest version at least 7 days old when the task pins it**, read again from the registry or the release page at that moment ([research.md](research.md) §1).
- **Fingerprinted files.** After any change to `.claude/settings.json`, `tools/branch-guard/guard.sh verify` runs and passes before the next task; an edit to the agent settings is asked ([001 FR-031](../001-repository-foundation/spec.md#functional-requirements)).
- **Check modules.** Each new module in `tools/gate/checks/` exports its identifier, its modes and a function that takes the run context and returns findings, like feature 001's ([contracts/gate-checks.md](contracts/gate-checks.md)).
- **The agent uses no Cloudflare credential**: every task that creates a token, changes a setting in Cloudflare or rolls back is the owner's.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: the project files every story builds on.

- [X] T001 [P] Confirm the prerequisites of [quickstart.md](quickstart.md): feature 001 implemented on `main` — `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` pass —, Python 3.14 on the owner's machine and `gh` logged in with the owner's account. A missing item goes to the owner and blocks only the tasks that need it; the others go on (Principle VIII)
- [X] T002 [P] Add `dist/` and `.astro/` to `.gitignore`, keeping its current lines, so the build's output and Astro's generated types are not new files for the build-artifact check of [001 FR-003](../001-repository-foundation/spec.md#functional-requirements)
- [X] T003 [P] Create `.python-version` with `3.14` ([research.md](research.md) §1 and §8)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the agent's permissions for the new commands, and the test runner over the new suites.

**⚠️ CRITICAL**: no user story starts before this phase ends.

- [X] T004 Add to `.claude/settings.json` the rules and sandbox domains of [research.md](research.md) §20 — the commands `npm ci`, `tools/gate/install/playwright.sh`, `tools/python/install.sh`, `tools/python/install-uv.sh` and `tools/python/compile.sh`; the network domains `pypi.org`, `files.pythonhosted.org`, Playwright's download host, read from its installer, and `sisbodeveloper.com.br` —, each with its decision; then run `tools/branch-guard/guard.sh verify` and confirm that the `permissions` and `sandbox-settings` checks pass
- [X] T005 [P] Extend the `test` script of `package.json` to run `node --test` over `tools/release/test/` besides `tools/gate/test/`

**Checkpoint**: `npm run verify` passes with the new rows, and the agent can run the new commands.

---

## Phase 3: User Story 1 - A minimal page is built and checked by the gate (Priority: P1) 🎯 MVP

**Goal**: the site built as static files — the minimal page in both languages, the root page and a "not found" page per language — and the gate failing on a type diagnostic, invalid HTML, a broken link and content that needs script.

**Independent Test**: build the site and run the gate; then break each rule with a sample built at run time and see the gate fail on each, naming the file or the page.

### Tests for User Story 1

- [X] T006 [P] [US1] Write `tools/gate/test/site-build.test.mjs`: a temporary Astro project with the project's configuration and a page that does not compile fails with `site-build`; in `--staged` mode, a page fixed only in the working tree still fails, because the build reads the index ([research.md](research.md) §3)
- [X] T007 [P] [US1] Write `tools/gate/test/types.test.mjs`: a global variable without a declared type and a call to a deprecated API each fail with `types <file>:<line>`; a page with no diagnostic passes (FR-001)
- [X] T008 [P] [US1] Write `tools/gate/test/html.test.mjs`: an unclosed tag and an invalid attribute each fail with `html <page>:<line>`; a valid page passes (FR-007)
- [X] T009 [P] [US1] Write `tools/gate/test/links.test.mjs`: a link to a missing page fails with `links <page>  <link>`, and a fragment with no matching `id` fails; `<path>/index.html` resolves; links to other origins, `mailto:` and `tel:` are not read ([research.md](research.md) §5)
- [X] T010 [P] [US1] Write `tools/gate/test/no-script.test.mjs`: text inserted by script fails; content hidden until a script runs fails when every script request is aborted; an element marked `data-script-only` is not required without script; a page with no script passes (FR-008; [research.md](research.md) §6)
- [X] T011 [P] [US1] Write `tools/gate/test/site-tests.test.mjs`: a failing suite in a fixture's `tests/site/` fails with `site-tests <suite file>`
- [X] T012 [P] [US1] Write `tests/site/root.test.mjs` over the built root page: the refresh to `/pt-br/` after 2 seconds, `robots` `noindex` and the canonical `https://sisbodeveloper.com.br/pt-br/`; and the built `robots.txt` allows every agent (FR-004, FR-049; [research.md](research.md) §2)
- [X] T013 [P] [US1] Write `tests/site/languages.test.mjs` over each home: the brand "Rodrigo Norys" leading to its own home, the link to the other language named "English" or "Português" and the way back, the contact link to LinkedIn, the page's `lang`, and no stylesheet (FR-003)
- [X] T014 [P] [US1] Write `tests/site/not-found.test.mjs`: `pt-br/404/index.html` and `en/404/index.html` exist, each says in its language that the URL was not found, and each brand leads to that language's home (FR-005)
- [X] T015 [P] [US1] Write `tests/site/whitespace.test.mjs`: a temporary Astro project with the project's configuration and a fixture page with two inline elements written on separate lines builds HTML that keeps a space between them (FR-002)

### Implementation for User Story 1

- [X] T016 [US1] Add `astro`, `@astrojs/check`, `typescript` (6.x), `@types/node`, `html-validate`, `parse5` and `playwright` to `package.json` as development dependencies at exact versions (`npm install --save-exact --save-dev`), each the newest at least 7 days old ([research.md](research.md) §1), and confirm that `versions`, `npmrc`, `signatures` and `adr-dependencies` pass (FR-006; [001 FR-015](../001-repository-foundation/spec.md#functional-requirements), [001 FR-019](../001-repository-foundation/spec.md#functional-requirements))
- [X] T017 [US1] Create `astro.config.mjs` and `tsconfig.json` as [research.md](research.md) §2 sets them — static output, `site`, `compressHTML: true`, the i18n routing of ADR-0001 —, and the `build` script `astro build` in `package.json` (FR-001, FR-002); depends on T016
- [X] T018 [P] [US1] Create `src/i18n/languages.ts`, the one list of languages with each one's own name ([research.md](research.md) §2; FR-003)
- [X] T019 [US1] Create `src/components/MinimalPage.astro`, `src/pages/pt-br/index.astro` and `src/pages/en/index.astro`: the brand, the contact link and the other language's link, with no style and no placeholder text (FR-003, Principle II). The LinkedIn profile address comes from the owner (C-03); the task waits for it, and the rest goes on; depends on T017 and T018
- [X] T020 [P] [US1] Create `src/pages/index.astro`, which Astro's routing requires and replaces with the redirect page (FR-004; [research.md](research.md) §2), and `public/robots.txt` with `User-agent: *` and `Allow: /`, the build's own file, which the edge serves instead of a managed one (FR-049; `docs/decisions.md`, *Cloudflare, AI bots*); depends on T017
- [X] T021 [P] [US1] Create `src/pages/pt-br/404.astro` and `src/pages/en/404.astro` (FR-005); depends on T017 and T018
- [X] T022 [US1] Implement `tools/gate/lib/site.mjs`: one build per gate run into a temporary folder; in `--staged` mode, an export of the index with `git checkout-index --all --prefix=<temp>/` and the project's `node_modules` linked into it ([research.md](research.md) §3); depends on T016 and T017
- [X] T023 [P] [US1] Write `tools/gate/install/playwright.sh`: sets `PLAYWRIGHT_BROWSERS_PATH` to `.tools/playwright` and installs Chromium, with `--with-deps` when given ([research.md](research.md) §6); depends on T016
- [X] T024 [P] [US1] Implement `tools/gate/checks/site-build.mjs` and `tools/gate/checks/types.mjs`, the latter with `astro check --minimumFailingSeverity hint` (FR-001; [research.md](research.md) §4); depends on T022
- [X] T025 [P] [US1] Implement `tools/gate/checks/html.mjs` with html-validate's `html-validate:standard` preset and `tools/gate/checks/links.mjs` with parse5 (FR-007; [research.md](research.md) §5); depends on T022
- [X] T026 [P] [US1] Implement `tools/gate/checks/no-script.mjs` with Playwright and Chromium from `.tools/playwright/` (FR-008; [research.md](research.md) §6); depends on T022 and T023
- [X] T027 [P] [US1] Implement `tools/gate/checks/site-tests.mjs`, which runs `node --test` over `tests/site/` against the run's build; depends on T022
- [X] T028 [US1] Register `site-build`, `types`, `html`, `links`, `no-script` and `site-tests` in `tools/gate/checks/index.mjs`, in the order and modes of [contracts/gate-checks.md](contracts/gate-checks.md); depends on T024 to T027
- [X] T029 [US1] Prove scenario 13 of story 1: in a temporary clone, `npm ci` with the project's `.npmrc` and then `npm run build` pass. If a package fails without its install script, stop and take it to the owner: it enters only by a new decision, with an ADR that changes [001 FR-017](../001-repository-foundation/spec.md#functional-requirements) (FR-006; spec, *Clarifications*)
- [X] T030 [US1] Time the first browser test on the owner's machine and record the measure, with method and sample size, for ADR-0007 (FR-009, Principle I); the CI measure follows in T051
- [X] T031 [US1] Run `npm run verify` and `npm test` on the project: every check of story 1 passes, and every suite of T006 to T015 passes

**Checkpoint**: the site builds, and every scenario of story 1 gives its expected result through the gate (SC-001).

---

## Phase 4: User Story 2 - Only a PR with the gate green reaches the main branch (Priority: P1)

**Goal**: the gate in the CI of every PR, the Python tools from the hashed file, GitHub's guards on, and the repository public.

**Independent Test**: on GitHub, a red PR, a direct push, a vulnerable dependency, a secret in a push and a workflow pinned by tag are each refused, and a green PR is merged by squash.

**Depends on**: US1 (the gate in CI runs the site checks).

### Tests for User Story 2

- [X] T032 [P] [US2] Write `tools/gate/test/python-requirements.test.mjs`: a header without `--no-python-downloads`, one without `--exclude-newer P7D`, and one with `--python-version 3.13` against `.python-version` `3.14` each fail, citing the file; a stub virtual environment whose `pip` reports 26.0 fails and one that reports 26.1 passes ([data-model.md](data-model.md) `Python requirements file.header` and `Python requirements file.installer`; FR-021)
- [X] T033 [P] [US2] Write `tools/gate/test/workflows.test.mjs`: an action pinned by tag and `${{ github.event.pull_request.title }}` inside `run:` each fail with `workflows <file>:<line>`; with `GH_TOKEN` set in the environment, zizmor still runs offline (FR-015; [research.md](research.md) §10)
- [X] T034 [P] [US2] Extend `tools/gate/test/adr-dependencies.test.mjs`: a Python package in `requirements/tools.in` that no accepted ADR cites fails, citing it; one cited by an accepted ADR passes (FR-025)

### Implementation for User Story 2

- [X] T035 [P] [US2] Create `requirements/tools.in` with `ansible-core`, `ansible-lint` and `zizmor`, and `requirements/pip.in` with `pip`, as [data-model.md](data-model.md) `Python requirements file.direct dependencies` sets them (FR-020)
- [X] T036 [P] [US2] Write `tools/python/install-uv.sh`: downloads the uv release binary, checks it with `gh attestation verify <file> --repo astral-sh/uv` before installing it into `.tools/uv/`, and refuses it when the check fails; prove the refusal once with a copy changed by one byte (FR-023; [research.md](research.md) §8)
- [X] T037 [US2] Write `tools/python/compile.sh` with the `uv pip compile` command line of [research.md](research.md) §8 for each file, and run it to generate `requirements/tools.txt` and `requirements/pip.txt`, whose header holds the flags of [data-model.md](data-model.md) `Python requirements file.header` (`Python requirements file.generated file`; FR-020); depends on T035 and T036
- [X] T038 [US2] Write `tools/python/install.sh`: a virtual environment in `.tools/python/` from the Python `.python-version` names, pip raised from `requirements/pip.txt` with `--require-hashes`, then the tools from `requirements/tools.txt` as [data-model.md](data-model.md) `Python requirements file.installer` sets (FR-022); prove scenario 11 of story 2 once: the install command CI runs refuses a requirements file, built at run time, that names a version published less than 7 days before; record it in [verification.md](verification.md); depends on T037
- [X] T039 [P] [US2] Implement `tools/gate/checks/python-requirements.mjs` (FR-021); depends on T038
- [X] T040 [P] [US2] Implement `tools/gate/checks/workflows.mjs`: zizmor over `.github/` with `--offline` (FR-015; [research.md](research.md) §10); depends on T038
- [X] T041 [P] [US2] Extend `tools/gate/checks/adr-dependencies.mjs` to read `requirements/tools.in` and `requirements/pip.in` (FR-025)
- [X] T042 [US2] Register `python-requirements` and `workflows` in `tools/gate/checks/index.mjs`; depends on T039 and T040
- [X] T043 [P] [US2] Write `.github/workflows/verify.yml` as [research.md](research.md) §9 shapes it — jobs `gate`, `server-python` and `dependency-review`, actions pinned by SHA, read-only permissions, credentials not persisted, no `${{ github.event.* }}` inside `run:`, its values passed through `env:`, `package-manager-cache: false`, a timeout on each job, the PR's previous run cancelled — so that zizmor passes on it (FR-010, FR-012, FR-014)
- [X] T044 [P] [US2] Write `.github/dependabot.yml` as [research.md](research.md) §9 sets it: npm, the actions, `uv` and `docker` for the jobs' `Containerfile`, weekly, with the 7-day cooldown and the groups (FR-016)
- [X] T045 [P] [US2] Write `LICENSE` (MIT), `CONTENT-NOTICE.md` (the content keeps all rights reserved) and `SECURITY.md` (private vulnerability reporting) (FR-013, FR-017; `docs/decisions.md`, *License*)
- [X] T046 [US2] Run `npm run verify` and `npm test` with the new checks and files: all pass; depends on T038 to T045
- [X] T047 [US2] **Owner:** confirm that the credential of the owner's own push can add and update workflow files — the `workflow` scope of an OAuth or classic token, or the Workflows permission at write level of a fine-grained one ([contracts/platform-settings.md](contracts/platform-settings.md), *The owner's push*; FR-018)
- [X] T048 [US2] **Owner:** confirm on the GitHub account the `noreply` address in commits and "Block command line pushes that expose my email" (FR-019)
- [X] T049 [US2] **Owner:** apply the GitHub settings of [contracts/platform-settings.md](contracts/platform-settings.md) that a private repository accepts — Dependabot alerts and security updates, Actions limited to GitHub's own and the explicit list, empty today —, leaving CodeQL, push protection, private vulnerability reporting, the public fork option and the ruleset for T052 ([research.md](research.md) §21)
- [X] T050 [US2] Through `/suggest-prs`, open the PR with this story's files; the `gate` and `server-python` jobs pass in CI, and `dependency-review` cannot pass while the repository is private ([research.md](research.md) §21); the owner merges it; depends on T046 and T047
- [X] T051 [US2] Time the zizmor run and the first browser test in CI, from the logs of T050's run, and write each measure, with method and sample size, into ADR-0009 and ADR-0007, the machine's from T030 included (FR-009, FR-015, Principle I)
- [X] T052 [US2] **Owner:** fetch every PR's commits (`git fetch origin '+refs/pull/*/head:refs/remotes/origin/pull/*'`), run `npm run verify -- --history` and, only when it passes, make the repository public; in the same pass turn on CodeQL's default setup with the "Extended" suite, secret scanning with push protection, private vulnerability reporting, "Require approval for all external contributors" and the ruleset of [contracts/platform-settings.md](contracts/platform-settings.md) (FR-011 to FR-017; [001 FR-008](../001-repository-foundation/spec.md#functional-requirements); C-06)
- [X] T053 [US2] Prove scenarios 1 to 8 of story 2 from outside and record each in [verification.md](verification.md) as [data-model.md](data-model.md) `Verification record.scenario`, `Verification record.date`, `Verification record.command` and `Verification record.result` set, in the place `Verification record.place` gives: a red PR's merge refused; a direct push refused and the push of a secret built for the test blocked, both by the owner, on a branch never merged; a PR that brings a dependency with a known vulnerability rejected, then closed; a commit made by hand without the hook caught by the gate in CI. The fork scenario needs an account other than the owner's: it is proven by reading the setting through the API, and the record says so; depends on T052

**Checkpoint**: the repository is public, and no change reaches `main` except through a PR with the gate green (SC-005).

---

## Phase 5: User Story 3 - Each merge becomes an immutable, attested release (Priority: P2)

**Goal**: every merge into `main` publishes an immutable release with the site, its digests, its version mark and its provenance attestation.

**Independent Test**: merge two PRs in a row and inspect both releases; verify each attestation; try to replace an attachment and to run the workflow from another branch.

**Depends on**: US1 (the build) and US2 (the repository public, since the attestation on a private repository needs GitHub Enterprise Cloud, ADR-0004).

### Tests for User Story 3

- [X] T054 [P] [US3] Write `tools/release/test/pack.test.mjs`: over a fixture build, the archive holds every file with paths relative to the site's root, and `SHA256SUMS` lists every file once, sorted by path, with its correct digest ([data-model.md](data-model.md) `Release.archive` and `Release.digests`)
- [X] T055 [P] [US3] Write `tests/site/version.test.mjs`: `version.json` holds exactly `{"version":"v0"}` without `SITE_VERSION`, the given tag with `SITE_VERSION=v7`, and the build fails with a value that is not `v<N>` ([data-model.md](data-model.md) `Version mark.content` and `Version mark.value outside the publication`)

### Implementation for User Story 3

- [X] T056 [US3] Create `src/pages/version.json.ts`, the static endpoint of [research.md](research.md) §2, writing [data-model.md](data-model.md) `Version mark.file` with `Version mark.content`, and `Version mark.value outside the publication` when `SITE_VERSION` is not set (FR-029)
- [X] T057 [US3] Write `tools/release/pack.mjs`: `site-<tag>.tar.gz` and `SHA256SUMS` from a build folder, as [contracts/release.md](contracts/release.md) names them ([data-model.md](data-model.md) `Release.archive` and `Release.digests`; FR-030)
- [X] T058 [US3] Write the `release` job of `.github/workflows/publish.yml` as [contracts/release.md](contracts/release.md) and [research.md](research.md) §11 set it — the triggers and the `main` condition, `cache-mode: none` at the workflow level, the `production` environment, `queue: max`, [data-model.md](data-model.md) `Release.tag` from the run number and `Release.commit` as its target, the build with `SITE_VERSION`, failing when it is missing, the pack, [data-model.md](data-model.md) `Release.attestation` over both files, the draft, the three uploads, the publication, the draft deleted on failure, and no `${{ github.event.* }}` inside `run:`, its values passed through `env:` — so that zizmor passes on it (FR-014, FR-026 to FR-031); depends on T056 and T057
- [X] T059 [US3] **Owner:** turn on immutable releases and limit the `production` environment to `main` ([contracts/platform-settings.md](contracts/platform-settings.md); FR-026, FR-027)
- [X] T060 [US3] Through `/suggest-prs`, merge this story's PR; the owner merges a second one right after; prove scenarios 1 to 7 of story 3 and record each in [verification.md](verification.md) with the command run (FR-052); record also when the draft's tag appeared, the open point of [research.md](research.md) §11; depends on T052, T058 and T059

**Checkpoint**: two merges in a row give two releases, in order, each with an attestation that verifies.

---

## Phase 6: User Story 4 - The server installs only a release that proves its origin (Priority: P2)

> **Ended on 2027-01-02**: the site left the server (ADR-0022, ADR-0023). The roles, their checks and the inventory hook left the repository. The tasks stay as the record of what was done; they cite the spec, the data model and the contracts as they stood then. Phase 10 replaces them.

**Goal**: the server provisioned by the roles, from the private inventory, and the release service installing only what passes every check.

**Independent Test**: offer forged releases beside a legitimate one and see only the legitimate one installed; apply the playbook twice and see no change in the second pass.

**Depends on**: US2 (the Python tools run ansible-lint) and, for the live proof, US3 (releases exist).

### Tests for User Story 4

- [X] T061 [P] [US4] Write `tools/gate/test/ansible-lint.test.mjs`: a fixture role with `command` and no `changed_when`, `creates` or `removes` fails on `no-changed-when`; one with `command` where a module does the same fails on `command-instead-of-module`; a `.ansible-lint` without a profile or with one below `shared` fails; a clean role passes (FR-032)
- [X] T062 [P] [US4] Write `tools/gate/test/galaxy-pins.test.mjs`: an entry without a version, with a range, or from git without a commit fails; an exact version passes; `collections: []` passes; an `Image=` or a `FROM` with a tag and no digest fails, one with a digest and no tag fails, one with a tag and `@sha256:` passes, and an `Image=` naming a `.build` unit passes; an `Image=` with a tag and no digest in a `.image` file fails; an `ADD` of a URL without `--checksum=sha256:` fails ([data-model.md](data-model.md) `Galaxy collections.each entry`, `Image pins.files`, `Image pins.each image` and `Image pins.each download`)
- [X] T063 [P] [US4] Write `ansible/roles/release_pull/files/tests/test_site_release.py` with `unittest`, fake releases built at run time, served by a local HTTP server on the loopback address, and `gh` replaced by a stub: a release from another workflow is discarded and the next legitimate one installed; a release whose `sourceRepositoryIdentifier` or `sourceRepositoryOwnerIdentifier`, in the stub's output, differs from the identifier fixed in the role is discarded; a file with one extra byte, a file outside `SHA256SUMS` and a `version.json` different from the tag each discard the release; the "latest" mark is never read; only older releases change nothing; with no release that passes, `current` stays; an archive with an absolute path, a `..` path or a link outside its folder is refused before any file is written; the switch replaces `current` by a rename; the rollback switches to the previous release, marks the one it left as withdrawn and removes its folder, which the next pull does not reinstall while a higher one installs; a rollback with no previous release kept, after the first install and after another rollback, exits 1 and leaves `current`, the state file and the purge untouched; the purge runs after each switch and reads the token from `/run/secrets/purge-token` ([data-model.md](data-model.md) `Release on the server.in use`, `Release on the server.previous`, `Release on the server.withdrawn`, `Release on the server.state file`, `Purge.when`, `Purge.call` and `Purge.token`; FR-038 to FR-042)
- [X] T064 [P] [US4] Write `tools/gate/test/server-scripts.test.mjs`: a failing test in a fixture's `site-release` suite fails with `server-scripts <test name>`

### Implementation for User Story 4

- [X] T065 [P] [US4] Create `ansible/site.yml`, `ansible/requirements.yml` with `collections: []` and `ansible/.ansible-lint` with `profile: shared` ([research.md](research.md) §13; [data-model.md](data-model.md) `Galaxy collections.file` and `Galaxy collections.today`)
- [X] T066 [P] [US4] Write the `base` role in `ansible/roles/base/`: the system's packages and time through `dnf`, Podman, the `acl` package for `become` to the containers' users, the administration user's authorized key through `template`, the `site-release` and `site-web` users, each with linger, and SSH with key-only login and no root login, with `ansible.builtin` modules only (FR-032; [research.md](research.md) §13 and §23)
- [X] T067 [US4] Write `ansible/roles/release_pull/files/site_release.py` with the commands and order of [contracts/server.md](contracts/server.md) and [research.md](research.md) §15: download, verify the attestation, unpack with the `data` filter, check the digests and the version, switch, keep the previous release, purge ([data-model.md](data-model.md) `Release on the server.in use`, `Release on the server.previous`, `Release on the server.withdrawn`, `Release on the server.state file`, `Release on the server.repository identifiers`, `Purge.when` and `Purge.call`; FR-038 to FR-042); depends on T063
- [X] T068 [US4] Write the rest of the `release_pull` role: `ansible/roles/release_pull/files/Containerfile`, the jobs' image, from `docker.io/almalinux/10-minimal:10` pinned by its tag and digest ([data-model.md](data-model.md) `Image pins.each image`), with AlmaLinux's default `python3` (3.12) and `gh` added with `ADD --checksum=sha256:…` ([research.md](research.md) §23); the folders and modes of [contracts/server.md](contracts/server.md) *Files*, with the SELinux label of `/srv/site` that lets the job write it and the web server read it; the `site-jobs.build`, `site-release@.container` and timer of *Units*, with the container options of [research.md](research.md) §15, `Environment=XDG_CACHE_HOME=/var/lib/site-release/cache` included, and [data-model.md](data-model.md) `Purge.token` as a Podman secret; `Purge.zone` from the inventory; the role's defaults holding [data-model.md](data-model.md) `Release on the server.repository identifiers`, read once with `gh api repos/<owner>/<repo> --jq '.id, .owner.id'`; and the purge token asked at application time only when its secret is missing (FR-038, FR-042); depends on T067
- [X] T069 [P] [US4] Implement `tools/gate/checks/ansible-lint.mjs` (`ansible-lint --offline`), `tools/gate/checks/galaxy-pins.mjs`, which enforces [data-model.md](data-model.md) `Galaxy collections.each entry`, `Image pins.files`, `Image pins.each image` and `Image pins.each download`, and `tools/gate/checks/server-scripts.mjs` (`.tools/python/bin/python -m unittest`) ([contracts/gate-checks.md](contracts/gate-checks.md))
- [X] T070 [US4] Register `ansible-lint`, `galaxy-pins` and `server-scripts` in `tools/gate/checks/index.mjs`, and run the gate green on the project; depends on T065 to T069
- [X] T093 [US4] Write the `smoke` role in `ansible/roles/smoke/` and its play at the end of `ansible/site.yml`, with the pull's checks of [contracts/server.md](contracts/server.md) *The smoke* — the timer active and one run of `site-release@pull.service` ending in `Result=success` —, skipped in a check run and reporting no change ([research.md](research.md) §13), and run the gate green (FR-053); depends on T065 and T068
- [X] T094 [US4] Add to the `base` role the extra packages the inventory lists in `base_extra_packages`, empty by default, installed through `dnf` only when the list is not empty, so the role names nothing that belongs to one machine ([research.md](research.md) §13), and run the gate green; depends on T066
- [X] T071 [P] [US4] Write `tools/inventory-repo/.gitignore` and `tools/inventory-repo/pre-commit`: the hook runs Betterleaks over the staged content with the maintained rules and this project's own, without the address and user-name rules ([research.md](research.md) §18)
- [X] T072 [US4] **Owner:** create the private inventory repository: its first commit holds the files of T071 and this repository as a submodule pinned by commit; prove that its hook refuses a secret built for the test (scenario 5) and record it there
- [X] T073 [US4] **Owner:** create the Cloudflare API token with the "Cache Purge" zone permission only ([contracts/platform-settings.md](contracts/platform-settings.md)), keep it where the inventory says, and give it at the first application (FR-042)
- [X] T074 [US4] **Owner:** from the private inventory repository, run the playbook with `--check --diff`, apply it, apply it again and see no change, with the smoke passing at the end of each application (scenarios 6, 7 and 17); record the job container's options with `podman inspect`, and the release folder's label with `ls -Z`; record each result there (FR-034, FR-053); depends on T068, T070, T072, T073, T093, T094, T095, T096, T097 and T098
- [X] T075 [US4] **Owner:** prove scenarios 8 to 16 and 18 of story 4 on the server — 18 first, while the release T074 installed has no previous one kept —, with the service pointed, for the test only, at a scratch repository of the owner's, with that repository's numeric identifiers beside its name, so the forged releases never enter this repository, whose immutable tag names are never reused; pointed at it by name alone, with this repository's identifiers kept, see every release there discarded, the negative test of the identifier check; then point it back, name and identifiers, and see the legitimate release of T060 installed; record each result in the private inventory repository (FR-038 to FR-041); depends on T060 and T074

**Checkpoint**: 100% of the forged releases are discarded, and the legitimate one is installed (SC-003).

---

## Phase 7: User Story 5 - The domain serves the page through the tunnel and the edge (Priority: P2)

> **Ended on 2027-01-02**: the site left the server (ADR-0022, ADR-0023). The web server and the tunnel left with the server; the DNS, HTTPS and root redirect of T081 stay in force. The tasks stay as the record of what was done; they cite the spec, the data model and the contracts as they stood then. Phase 10 replaces them.

**Goal**: the visitor reaches the Portuguese home at `https://sisbodeveloper.com.br`, only through Cloudflare and the tunnel, and a missing URL gets its language's "not found" page with 404.

**Independent Test**: from outside, request the root, the homes, missing URLs under each prefix and with none, `http://`, TLS 1.1 and the DNS records, and read each answer.

**Depends on**: US4 (the server provisioned and a release installed).

### Implementation for User Story 5

- [X] T076 [P] [US5] Write the `web_server` role in `ansible/roles/web_server/`: the Caddyfile of [research.md](research.md) §16 answering as [contracts/server.md](contracts/server.md) *How the web server answers* says; `caddy.container` in the `site-web` pod, with Caddy's official image pinned by its `-alpine` tag and digest (ADR-0013; [research.md](research.md) §16; [data-model.md](data-model.md) `Image pins.each image`), the container options, the read-only mounts and `ReloadSignal=SIGUSR1` of [research.md](research.md) §16, and `[Install]` with `WantedBy=default.target` of [contracts/server.md](contracts/server.md) *Units*; and the handler that validates the Caddyfile in the same image, reloads Caddy and then starts `site-release@purge.service` (FR-042 to FR-044)
- [X] T077 [P] [US5] Write the `tunnel` role in `ansible/roles/tunnel/`: `site-web.pod` and `cloudflared.container`, with cloudflared's official image pinned by its tag and digest ([data-model.md](data-model.md) `Image pins.each image`), `tunnel --no-autoupdate run --token-file /run/secrets/tunnel-token`, `Restart=on-failure` and the container options of ADR-0021, started at boot through linger and `[Install]` with `WantedBy=default.target` ([contracts/server.md](contracts/server.md) *Units*); and the token asked at application time only when its Podman secret is missing (FR-045; [research.md](research.md) §14 and §23)
- [X] T078 [US5] Add both roles to `ansible/site.yml`, and to the `smoke` role their units and the request inside the pod of [contracts/server.md](contracts/server.md) *The smoke*, and run the gate green (FR-053); depends on T076, T077 and T093
- [X] T095 [US5] Write the Caddyfile in the `web_server` role first as a candidate in `.config/caddy-candidate/`, owned by the web server's user, validate it as that user in Caddy's image, then copy it where Caddy reads it, notifying the reload and the purge, since Ansible's `validate` on a template run as an unprivileged user fails with `EPERM` on its temporary file ([research.md](research.md) §16), and run the gate green (FR-042); found by T074
- [X] T096 [US4] Copy `site_release.py` into the jobs' image with `COPY --chmod=0755` in `ansible/roles/release_pull/files/Containerfile`, since `COPY` keeps the `0644` mode the role writes and crun refuses an entry point that is not executable ([research.md](research.md) §23), and run the gate green (FR-038); found by T074
- [X] T097 [US5] Give cloudflared `--no-autoupdate` before `run` in `ansible/roles/tunnel/templates/cloudflared.container.j2` and in [contracts/server.md](contracts/server.md) *Units*, since it is an option of the `tunnel` command and, after `run`, cloudflared exits with its usage and status 0 ([research.md](research.md) §14), and run the gate green (FR-045); found by T074
- [X] T098 [US5] Give the `web_server` role's shared folders (`.config`, `.config/containers`, `.config/containers/systemd`) the `0700` the `tunnel` role gives them, keeping `0755` only on Caddy's own folders, which the container's user reads as other, so the two roles stop changing each other's modes on every application (FR-034); found by T074
- [X] T079 [US5] **Owner:** create the remotely-managed tunnel in Cloudflare, with the public hostname and the service of [contracts/platform-settings.md](contracts/platform-settings.md), and keep its token where the inventory says (FR-045)
- [X] T080 [US5] **Owner:** apply the playbook with both roles; prove scenario 8 of story 5 on the server — the web server cannot write in the site, and its admin API does not listen —, see the web server read the release folder under SELinux in enforcing mode, and record it in the private inventory repository; depends on T078 and T079
- [X] T081 [US5] **Owner:** apply the Cloudflare rows of [contracts/platform-settings.md](contracts/platform-settings.md) — the redirect, SSL/TLS and HSTS, DNSSEC with the DS at Registro.br, CAA, SPF, DMARC and the null MX, the cache rules, the Browser Cache TTL at Respect Existing Headers, the URL rewrite, Tiered Cache, the performance settings, what stays off and AI Crawl Control —; if the dashboard does not offer an edge time of 1 year, set it through the API or decide another value ([research.md](research.md) §17; FR-045 to FR-049)
- ~~T082 [US5] **Owner:** put two physical security keys as second factors on the accounts~~ Removed on 2026-12-29: the owner decided not to add them, and the requirement left the spec.
- [X] T083 [US5] Prove scenarios 1 to 7 and 9 to 17 of story 5 from outside, and record each in [verification.md](verification.md) with the command run (FR-052); for scenario 14, prove that the query string is gone before the cache, and if the proof fails, take the alternative of [research.md](research.md) §17 to the owner; for scenario 18, the owner stops the web server on the server, the page is requested from outside and recorded in [verification.md](verification.md), and the owner starts it again, recording the server side in the private inventory repository; scenario 5 waits for the first page that exists only in Portuguese, as [verification.md](verification.md) records; depends on T080 and T081

**Checkpoint**: 100% of the missing URLs answer 404 with the right language's page, and none answers 200 (SC-004).

---

## Phase 8: User Story 6 - Each publication is confirmed on the live site (Priority: P3)

**Goal**: the publication workflow reads the live version before and after each release and fails, notifying the owner, when the new version does not arrive.

**Independent Test**: publish a change and watch the check read the live version until it matches; then stop the pull or break the purge for one publication and see the check fail.

**Depends on**: US3, US4 and US5.

### Tests for User Story 6

- [X] T084 [P] [US6] Write `tools/release/test/check-live.test.mjs` against a local server on the loopback address: the tag appears and the check passes; the tag never appears and the check fails at a short deadline the test gives; each read is one line with the time, the version, `cf-ray` and `cf-cache-status`; a missing URL that answers 200, or 404 with the other language's page, fails ([data-model.md](data-model.md) `Publication check.moment`, `Publication check.version`, `Publication check.datacenter` and `Publication check.cache state`)

### Implementation for User Story 6

- [X] T085 [US6] Write `tools/release/check-live.mjs`, with the reads, the 30-minute deadline and the 404 requests of [contracts/release.md](contracts/release.md) ([data-model.md](data-model.md) `Publication check.moment`, `Publication check.version`, `Publication check.datacenter` and `Publication check.cache state`; FR-051); depends on T084
- [X] T086 [US6] Add to `.github/workflows/publish.yml` the first read, as the first step of the `release` job, and the `check` job after it, with a timeout that covers its 30 minutes and no `${{ github.event.* }}` inside `run:`, its values passed through `env:`, so that zizmor passes (FR-014, FR-051); depends on T085
- [X] T087 [US6] Prove scenarios 1 to 5 of story 6: a normal publication; a publication with the owner's timer stopped on the server, which fails and is notified; a publication with the purge token replaced by an invalid one, which fails; the purge token refused for another Cloudflare action, tried by the owner and recorded without the token; and a missing URL on the live site. The checks made from outside go into [verification.md](verification.md), and those made inside the server into the private inventory repository; depends on T075, T083 and T086

**Checkpoint**: a merge shows on the live site within 30 minutes, with no action from the owner after it (SC-002).

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: the whole path measured and validated end to end.

- [X] T088 Update `tools/gate/test/registry.test.mjs` to the registry of both contracts: feature 001's fifteen checks and the eleven of [contracts/gate-checks.md](contracts/gate-checks.md), each with its modes
- [X] T089 Measure the `pre-commit` checks on a typical commit and the full gate on the project, now with the site checks, and record each in [plan.md](plan.md) *Performance Goals* with method, sample size and the commit measured; take the result to the owner, who judges it against ADR-0007's reassessment trigger (Principle I)
- [X] T090 Run the steps of [quickstart.md](quickstart.md) not yet covered by a suite or an earlier task, and confirm each gives its expected result
- [X] T091 Confirm that [verification.md](verification.md) holds no record of a check made inside the server, and that the gate passes over it (SC-006)
- [X] T092 Run `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` on the finished feature; all three pass, with no check downgraded and no finding silenced (Principle IV)

---

## Phase 10: The move to Cloudflare Workers (stories 4, 5 and 6, as of 2027-01-02)

**Purpose**: each merge reaches the site's Worker by itself, from the signed release, and the server's code leaves the repository.

**Independent Test**: merge a PR and see its version live with no action of the owner's; run the release check over altered releases and see each refused.

**Already done by the owner, by hand, on 2027-01-02**: the Worker created with the files of `v15`, and the domain attached to it.

### Tests

- [X] T099 [P] [US4] Write `tools/release/test/unpack.test.mjs`, releases built at run time and `gh` replaced by a stub: a release that matches is unpacked; an attestation that does not verify, or that names another repository or owner identifier, is refused before unpacking; one extra byte, a file outside `SHA256SUMS` and a `version.json` different from the tag are each refused; the command asks for the publication workflow, the main branch and a GitHub-hosted runner (FR-031, FR-054)
- [X] T100 [P] [US5] Write `tests/site/answers.test.mjs`: the built site in `wrangler dev`, with the versioned configuration and no request to the network, answers as [contracts/release.md](contracts/release.md) *The Worker's answers* says (FR-043, FR-044, FR-048)
- [X] T101 [P] [US5] Update `tests/site/not-found.test.mjs` to `404.html` and `en/404.html` (FR-005, FR-044)

### Implementation

- [X] T102 [US5] Add `wrangler` to `package.json` at an exact version, with the `ws` override of [research.md](research.md) §24, and confirm that `npm audit` shows no vulnerability `main` does not have (FR-006; ADR-0023)
- [X] T103 [US5] Write `wrangler.jsonc`, `public/_headers` and `public/_redirects`, set `build.format` and `trailingSlash` in `astro.config.mjs`, and move the Portuguese "not found" page to `src/pages/404.astro` ([research.md](research.md) §24; [data-model.md](data-model.md) `Worker version.configuration`; FR-043 to FR-045); depends on T102
- [X] T104 [US4] Write `tools/release/unpack.mjs` in the order of [contracts/release.md](contracts/release.md) *The release check*, and run it over the real `v15`; depends on T099
- [X] T105 [US4] Add the `deploy` job to `.github/workflows/publish.yml`, between `release` and `check`, so that zizmor passes on it ([data-model.md](data-model.md) `Worker version.files`, `Worker version.tag and message`, `Deploy token.reader`; FR-014, FR-051, FR-054, FR-055); depends on T103 and T104
- [X] T106 [P] Remove the server: `ansible/`, `tools/inventory-repo/`, the checks `ansible-lint`, `galaxy-pins` and `server-scripts` with their suites, the `server-python` job, Dependabot's `docker` entry, and `ansible-core` and `ansible-lint` from `requirements/tools.in`, regenerated by `tools/python/compile.sh` (ADR-0022)
- [X] T107 [P] Bring `docs/`, `README.md` and ADR-0022's sentence on attaching the domain to what serves the site now
- [X] T108 Run `npm run verify` and `npm test`, and `/speckit-analyze` with no CRITICAL finding; depends on T099 to T107

### The switch

- [X] T109 [US4] **Owner:** create the deploy token and store it, with the account's identifier, as secrets of the `production` environment ([contracts/platform-settings.md](contracts/platform-settings.md); [data-model.md](data-model.md) `Deploy token.kind`, `Deploy token.reach`, `Deploy token.place`; FR-054)
- [X] T110 [US5] **Owner:** in Cloudflare, delete the cache rules and the query-string rewrite ([contracts/platform-settings.md](contracts/platform-settings.md); FR-048)
- [X] T111 **Owner:** take `server-python` out of the required checks of `main`'s ruleset, then merge the PR; depends on T108 to T110
- [X] T112 [US4] [US5] [US6] Prove from outside, over that merge, scenarios 1, 8 and 10 of story 4, 1 to 4, 6 to 9 and 13 to 18 of story 5, and 1, 4 and 5 of story 6, and record each in [verification.md](verification.md) (FR-052); depends on T111
- [ ] T113 [US4] **Owner:** prove scenario 9 of story 4, one rollback and the next publication; then, with that newer release out, scenarios 5 and 6 of story 4 and 3 of story 6, by starting the previous run's `deploy` job again and seeing it fail with the live site unchanged; and scenario 7 of story 4, the token refused on the DNS records. The agent records each in [verification.md](verification.md), with no token and no identifier (FR-052, FR-054, FR-055); depends on T112

**Checkpoint**: a merge shows on the live site with no action from the owner after it (SC-002), from a release that proved its origin (SC-003).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 to T003 start at once.
- **Foundational (Phase 2)**: after Setup; blocks every story.
- **User stories (Phases 3 to 8)**: in the order of the path, with the story dependencies below.
- **Polish (Phase 9)**: after every story.
- **The move (Phase 10)**: after Phase 9, in place of Phases 6 and 7; T109 and T110 wait only for the owner.

### User Story Dependencies

- **US1 (P1)**: after Foundational. T019 waits for the LinkedIn address from the owner.
- **US2 (P1)**: after US1, whose checks the gate runs in CI. T047 to T049 and T052 are the owner's; T053 waits for T052.
- **US3 (P2)**: after US1 and US2; the first release waits for the repository to be public (T052). T059 is the owner's.
- **US4 (P2)**: its code and suites after US2's Python tools (T038); its proof on the server after US3 (T060). T072 to T075 are the owner's.
- **US5 (P2)**: its roles beside US4; its proof after US4 (T074). T079 to T081 are the owner's; T082 was removed.
- **US6 (P3)**: after US3, US4 and US5.

### Within Each User Story

- The suites first, failing; then the modules; then the registry entry; then the run on the project; then the proof outside the gate.
- `tools/gate/checks/index.mjs` is one file: its registry tasks (T028, T042, T070) never run in parallel.
- `.github/workflows/publish.yml` is one file: T058 and T086 never run in parallel.
- `ansible/site.yml` is one file: T065, T093 and T078 never run in parallel.

### Parallel Opportunities

- Setup: T001, T002 and T003.
- US1: T006 to T015; then T018, T020, T021 and T023; then T024 to T027.
- US2: T032, T033 and T034; T035 and T036; then T039, T040 and T041; T043, T044 and T045.
- US3: T054 and T055.
- US4: T061 to T064; T065, T066 and T071; then T069.
- US5: T076 and T077, beside US4's implementation.

---

## Parallel Example: User Story 1

```text
# The suites, together:
Task: "Write tools/gate/test/types.test.mjs"
Task: "Write tools/gate/test/html.test.mjs"
Task: "Write tools/gate/test/links.test.mjs"
Task: "Write tools/gate/test/no-script.test.mjs"
Task: "Write tests/site/root.test.mjs"

# The check modules, together, after T022:
Task: "Implement tools/gate/checks/site-build.mjs and types.mjs"
Task: "Implement tools/gate/checks/html.mjs and links.mjs"
Task: "Implement tools/gate/checks/site-tests.mjs"
```

## Parallel Example: User Story 4

```text
Task: "Write tools/gate/test/ansible-lint.test.mjs"
Task: "Write tools/gate/test/galaxy-pins.test.mjs"
Task: "Write ansible/roles/release_pull/files/tests/test_site_release.py"
Task: "Write tools/inventory-repo/.gitignore and tools/inventory-repo/pre-commit"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup.
2. Phase 2: Foundational.
3. Phase 3: User Story 1 — the site builds, and the gate holds every later page to valid HTML, resolving links and content without script.
4. **Stop and validate**: every scenario of story 1 through the gate (SC-001).

### Incremental Delivery

1. US1: the minimal page, checked by the gate.
2. US2: the gate in CI, GitHub's guards, the repository public.
3. US3: each merge is an attested release.
4. US4: the server installs only a verified release.
5. US5: the domain serves it through the tunnel and the edge.
6. US6: each publication is confirmed on the live site; the walking skeleton is complete.
7. Polish: the whole path measured and validated.

---

## Notes

- [P] tasks touch different files and depend on no unfinished task.
- An **Owner** task is never done by the agent; the agent records what waits for it and moves on (Principle VIII).
- Every check that fails names what failed; none is downgraded to a warning (Principle IV).
