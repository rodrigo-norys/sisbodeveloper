---

description: "Task list for feature 006-real-content-and-translation"
---

# Tasks: Real content and translation

**Input**: Design documents from `specs/006-real-content-and-translation/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: requested. SC-002 asks every forbidden sample pair of this feature to fail the build, naming the files and the field, and every allowed one to pass, and the plan's *Testing* names `node:test` for every guard and check and site tests for the schema rules of the portfolio, the kind and the photo. Each story writes its suites first; they fail before the code exists. What the gate's tests cannot prove — the owner's confirmations, the owner's approvals and the check before the post — is recorded in [verification.md](verification.md) (FR-018).

**Organization**: tasks are grouped by user story, so each story can be implemented and tested on its own. Stories 2 to 4 have two parts: *Guards*, which enter with no content, and *Content*, which waits for the owner's input.

**Order with the rest of the project**: this feature is implemented after features 001 to 005, whose checks the real content must pass, and it unblocks feature 005's T094, the LinkedIn card, once the portfolio and the first note are live.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to (US1 to US6)
- **Owner:** the task is the owner's own step; the agent does not do it, and the tasks that depend on it wait while the others go on (Principle VIII)

## Rules for every task

- **No text, fact, number, photo or confirmation produced by the agent** (C-03, C-04). The agent writes a content file only from what the owner gave in the working session, and a fact or a number enters a commit only after its line in [verification.md](verification.md), *Owner confirmations* ([data-model.md](data-model.md) `Owner confirmation.date`, `Owner confirmation.item`, `Owner confirmation.fact or number` and `Owner confirmation.origin`).
- **The translation happens in the working session, part by part** ([research.md](research.md) §14): the agent writes the Portuguese counterpart one field, paragraph or caption at a time, changing only the text fields of `src/content/text-fields.ts` and the body's prose; the owner reads each part on the screen and approves or corrects it before the next. Code, technical terms, names and quotes stay in English. No translation tool, skill, subagent or service, and no translation in the browser or at build time (FR-004).
- **No visual decided by the agent** (Principle VII). The label of a simulated number, the place and form of the photo, the form of the document links and each item's identifier are proposals until the owner approves them, on the computer (`npm run dev`) and right after on the phone (`npm run preview:phone`).
- **Samples apart from the site's content.** Every failing and passing sample lives under `tests/fixtures/content/` or in a build folder the test writes; no build publishes them ([004 FR-009](../004-nothing-ships-broken/spec.md#functional-requirements); FR-005).
- **Check modules.** A new module in `tools/gate/checks/` exports its identifier, its modes and a function that takes the run context and returns findings, like features 001 to 005's; each is registered in `tools/gate/checks/index.mjs` and in `tools/gate/test/registry.test.mjs`, in `full` and `staged`, in the same task.
- **No flag turns a check off, and no check becomes a warning** (Principle IV).
- **One item per PR.** The guards merge first, in a PR with no content; then each content item merges in its own PR, once approved, the portfolio first ([research.md](research.md) §13). After each merge, the owner creates this feature's branch again from the updated main branch and binds it with `tools/branch-guard/guard.sh bind specs/006-real-content-and-translation`.
- **Nothing names the infrastructure but "the server"** (FR-022): no address, machine name or network in the content, in [verification.md](verification.md) or in any versioned file.
- **The agent never reaches the server, never runs `npm run preview:phone` and never merges**: those are the owner's.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: the starting point, the new dependency, the TypeScript rule and the permission to read CronosComex's public repository.

- [ ] T001 Confirm the prerequisites of [quickstart.md](quickstart.md): features 001 to 005 implemented on `main` — `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` pass —, feature 005's data model fixing `education[].end` as `YYYY-MM` and its [contracts/pages.md](../005-site-layout-desktop-mobile/contracts/pages.md), *Dates shown*, in place (FR-024), and this branch bound to `specs/006-real-content-and-translation`. A missing item goes to the owner and blocks only the tasks that need it (Principle VIII)
- [ ] T002 Add to `package.json`, as an exact dependency, `yaml` 2.9.1 (ADR-0015), run `npm ci`, and confirm `npm ls yaml` resolves one 2.9.1, shared with `@astrojs/internal-helpers`, and the gate's `adr-dependencies` check passes ([research.md](research.md) §1); depends on T001
- [ ] T003 [P] Set `"erasableSyntaxOnly": true` in `tsconfig.json` and confirm `astro check` passes over `src/` ([research.md](research.md) §2); depends on T001
- [ ] T004 [P] Add to the agent's settings of feature 001, `.claude/settings.json`, the ask rule of [research.md](research.md) §16 — the shallow clone of CronosComex's public repository into `.tools/cronoscomex/` and its update, starting from asking, with the reason C-04 gives —, an edit the owner approves; confirm `git check-ignore .tools/cronoscomex/` matches and the `permissions` check passes; depends on T001

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the modules both the site and the guards read, the reader of the Markdown's parts, and the kind of each number, which the profile, CronosComex and the note all carry.

**⚠️ CRITICAL**: no story starts before this phase ends.

- [ ] T005 [P] Write `tools/content-guards/src-modules.test.mjs`: an `.mjs` file imports `src/i18n/languages.ts`, `src/i18n/routes.ts`, `src/content/text-fields.ts` and `src/site/repository.ts` on Node 26.13.1 with no flag; none of the four imports from `astro:*`, and each imports the others with the `.ts` extension ([research.md](research.md) §2)
- [ ] T006 [P] Write `tests/site/text-fields.test.mjs`, walking each collection's schema as feature 004's test of numeric fields does: a path of the table that names no string field nor list of strings of its collection fails, naming the collection and the path; `body` is accepted where the table lists it; a string field the table leaves out is not an error, since it is data ([data-model.md](data-model.md) `Text-field table.collection` and `Text-field table.paths`; [research.md](research.md) §4)
- [ ] T007 Implement `src/content/text-fields.ts`, in erasable TypeScript only, with the table of [research.md](research.md) §4 for `projects`, `notes`, `profile` and `privacy` ([data-model.md](data-model.md) `Text-field table.collection` and `Text-field table.paths`), and run the suite of T006 green; depends on T003 and T006
- [ ] T008 Write `tests/site/repository.test.mjs` and implement `src/site/repository.ts`, in erasable TypeScript only: this repository's public address, as the owner gives it (C-06), and the build's commit — with `SITE_VERSION` set, `GITHUB_SHA`, failing, naming the variable, when it is missing or not 40 hexadecimal characters; otherwise `HEAD` ([data-model.md](data-model.md) `Repository link.<commit>`; [contracts/gate-checks.md](contracts/gate-checks.md), *The build's commit*); then run the suite of T005 green; depends on T003, T005 and T007
- [ ] T009 [P] Write `tools/content-guards/markdown-parts.test.mjs`: from a text, each fenced code block — opened by three or more backticks or tildes, closed by the same character at least as many times — with its info string, content and line, in order; each link — inline, reference definition, autolink, bare `https://` address and `href` of an `<a>` written in the Markdown —; each image — inline, reference image and `src` of an `<img>` written in the Markdown —; each with its line; nothing inside a code block is a link or an image ([research.md](research.md) §5)
- [ ] T010 Implement `tools/content-guards/markdown-parts.mjs`, with parse5's fragment parser for the HTML written in the Markdown and no Markdown parser, and change feature 004's `tools/content-guards/markdown-images.mjs` to read the fenced code through it; run the suite of T009 and feature 004's `tools/content-guards/markdown-images.test.mjs` green ([research.md](research.md) §5 and §17); depends on T009
- [ ] T011 [P] Add `kind` to feature 004's number with provenance in `src/content.config.ts` — `z.enum(['real', 'simulated'])`, required, with no default ([data-model.md](data-model.md) `Number with provenance.kind`) —; add `kind` to every number of features 004's and 005's samples under `tests/fixtures/content/`; extend `tests/site/content-schema.test.mjs`: a number without `kind`, and one with another value, fail the build naming the file; confirm feature 004's `content-schema` check reports it, naming the file ([research.md](research.md) §7); depends on T001

**Checkpoint**: Node imports the four shared modules as they are; the table of text fields matches the schemas; the Markdown's parts have one reader; every number declares its kind.

---

## Phase 3: User Story 1 - Every content item, the same in both languages (Priority: P1) 🎯 MVP

**Goal**: the pair guard, run by the build command before Astro and reported by the gate: no content file without its counterpart, no pair that differs in anything that is not text, no site link to another page or in the other language, and no untranslated copy.

**Independent Test**: on the sample pairs under `tests/fixtures/content/pairs/`, run `node --test tools/content-guards/pairs.test.mjs`: each forbidden case fails, naming its files and field, and each allowed case passes.

**Depends on**: Foundational.

### Tests for User Story 1

- [ ] T012 [P] [US1] Write the samples under `tests/fixtures/content/pairs/`, one folder per case, each a small content tree with `projects/`, `notes/`, `profile/` and `privacy/` under their language folders, covering both columns of [contracts/language-pairs.md](contracts/language-pairs.md), *Samples*: the failing cases — a file removed from a pair in each language; in one file a number's `value`, `unit`, `source`, `method`, `sampleSize` and `kind`, one at a time; a date, an image file, a code block, a decision mention and the draft mark, one at a time; an external link changed; a site link to the counterpart's address, in each language; the English file copied over the Portuguese one; a folder named for a language not in the list; a note's date written `2026-1-5`, the privacy notice's `updated` written `2026-11-5` and a profile's month written `2024-3`, in both files — and the passing cases — text fields and body prose only; each file linking to the same site page in its own language; each file linking to the privacy page in its own language; the tools, a name and a quote in English with the rest translated; a link moved inside its paragraph; a date written the same in both files; a paragraph left in English inside a translated text; a translated draft pair
- [ ] T013 [P] [US1] Write `tools/content-guards/pairs.test.mjs` over the samples of T012: each failing case exits with an error and prints the finding of [contracts/language-pairs.md](contracts/language-pairs.md), *Findings*, with its files, field and lines ([data-model.md](data-model.md) `Pair finding`); each passing case exits clean; rules 3 to 7 run on drafts; a frontmatter that does not parse fails, naming the file and the line; a file opened by `+++` fails, naming it; a frontmatter after blank lines names each line in the file; a field brought by a merge key (`<<`) is compared by the value `toJS()` gives; a `.yaml` file is read as data; `src/content/links/`, `src/content/drawings/` and a file outside a language folder are not read
- [ ] T014 [P] [US1] Write `tools/gate/test/content-pairs.test.mjs`: the gate reports each finding of the run's shared build once, in `full` and `staged` modes, as a failure and never as a notice; the build command, and so the publication build, fails on a pair finding ([contracts/gate-checks.md](contracts/gate-checks.md), *Checks added or extended*)
- [ ] T015 [P] [US1] Write `tools/gate/test/yaml-copies.test.mjs` over `npm ls yaml --all --json` outputs the test writes: one version of `yaml` passes; two versions fail, naming both and `package-lock.json`; in `full` and `staged` modes, as a failure and never as a notice ([contracts/gate-checks.md](contracts/gate-checks.md), *Checks added or extended*; FR-025)

### Implementation for User Story 1

- [ ] T016 [US1] Implement `tools/content-guards/pairs.mjs`, rules 1 to 3 of [contracts/language-pairs.md](contracts/language-pairs.md): the folders and the counterparts from `src/i18n/languages.ts` ([data-model.md](data-model.md) `Content item and language pair.collection`, `Content item and language pair.identifier` and `Content item and language pair.files`), the frontmatter Astro's reader captures, from right after the opening `---`, a file opened by `+++` failing, parsed with `parseDocument(source, { customTags: ['timestamp'], merge: true, schema: 'core', lineCounter })`, its values taken from `toJS()`, its nodes read only for each line — the lines before the opening fence added — and for each date's written text, and every field outside `src/content/text-fields.ts` compared as data — scalars by value, dates by time, maps key by key, lists item by item and in order ([data-model.md](data-model.md) `Content item and language pair.text` and `Content item and language pair.data`; [research.md](research.md) §2 to §4); and rule 8, each date's written form, `YYYY-MM-DD` for every value read as a date, a note's `date` and the privacy notice's `updated` among them, and `YYYY-MM` for the profile's `experience[].start`, `experience[].end` and `education[].end` (FR-024; [research.md](research.md) §4); depends on T002, T007, T008, T012 and T013
- [ ] T017 [US1] Add to `tools/content-guards/pairs.mjs` rules 4 to 6, through `tools/content-guards/markdown-parts.mjs`, in each text field and in the body: the code blocks equal and in order; the links and images the same multiset; a site link — the home, a project, a note, the privacy page or the "not found" page —, read through `src/i18n/routes.ts` with or without `https://sisbodeveloper.com.br`, counted by the page, identifier and fragment it leads to and required to start with its own file's language prefix and segment ([contracts/language-pairs.md](contracts/language-pairs.md), *Site links*; [research.md](research.md) §5); depends on T010 and T016
- [ ] T018 [US1] Add to `tools/content-guards/pairs.mjs` rule 7, the untranslated copy: each file's whole text, built from the text fields in the table's order and then the body, with the code blocks, the link and image destinations and every whitespace character removed, keeping the words of each link; equal text in both files fails, naming both ([research.md](research.md) §6); run the suite of T013 green; depends on T017
- [ ] T019 [US1] Change the `build` script of `package.json` to run `tools/content-guards/pairs.mjs` before `astro build`, beside feature 004's content guards, failing on any finding; implement `tools/gate/checks/content-pairs.mjs`, which reports the shared build's findings without running the guard again; register it; run the suite of T014 and `npm run verify` green ([contracts/gate-checks.md](contracts/gate-checks.md), *Where each runs*); depends on T014 and T018
- [ ] T020 [US1] Implement `tools/gate/checks/yaml-copies.mjs`, which runs `npm ls yaml --all --json` and fails when the tree holds more than one version of `yaml`, naming each; register it; run the suite of T015 and `npm run verify` green (FR-025; ADR-0015); depends on T002, T019 and T015

**Checkpoint**: every forbidden sample pair fails the build and the gate, naming its files and field, and every allowed one passes (SC-002); a second copy of `yaml` fails the gate.

---

## Phase 4: User Story 2 - The portfolio itself, as a project (Priority: P1)

**Goal**: the portfolio's project page, in both languages, with each decision linking to its versioned document at the build's commit and the site's own numbers in its results; live and approved before the owner's post.

**Independent Test**: build the portfolio's page in both languages and follow each decision's link; rename a document the page links to and run `npm run verify`; give the portfolio a typed number or a decision without documents; plant a private-network address in its text; read the owner's approval line.

**Depends on**: Foundational and T019 (US1); its *Content* part on the guards PR, T028.

### Tests for User Story 2

- [ ] T021 [P] [US2] Add to `tests/fixtures/content/projects/<language>/` a valid portfolio sample, whose `repository` is the address of `src/site/repository.ts`, and its failing variants, and extend `tests/site/content-schema.test.mjs`: the portfolio with a decision without `documents`, and with `numbers`, fail the build naming the file; another project with `documents` or with `ownNumbers` fails naming the file; the valid sample builds ([data-model.md](data-model.md) `Project.repository`, `Project.decisions[].documents` and `Project.ownNumbers`; [research.md](research.md) §8)
- [ ] T022 [P] [US2] Write `tools/content-guards/repository-links.test.mjs` over build folders the test writes: a link into this repository with `/blob/` or `/tree/` at `main` fails with `not at the build's commit`; one at the build's commit to a path missing from the files the build ran from fails with `no such file`, in full mode against the working tree and in `--staged` mode against the index export; the repository's home and its releases pass; the root page and Astro's redirect pages, recognized by their `meta refresh`, are left out; no network is read ([data-model.md](data-model.md) `Repository link.address`, `Repository link.<commit>` and `Repository link.<path>`; [contracts/gate-checks.md](contracts/gate-checks.md), *Output*)
- [ ] T023 [P] [US2] Write `tests/site/portfolio.test.mjs` over the portfolio sample: each decision's documents become links `https://github.com/<owner>/sisbodeveloper/blob/<commit>/<path>`, the fragment kept, the link's text inside `<code>`; the commit is `HEAD` outside the publication and `GITHUB_SHA` in it; the publication build without `GITHUB_SHA`, or with a value that is not 40 hexadecimal characters, fails naming the variable; the `ownNumbers` appear in the results block with their provenance ([data-model.md](data-model.md) `Repository link.text`; [research.md](research.md) §8 and §9)

### Guards of User Story 2

- [ ] T024 [US2] Add to the `projects` collection in `src/content.config.ts` the fields `repository`, `decisions[].documents` and `ownNumbers`, and the rules of [data-model.md](data-model.md) `Project` that tie them to the address of `src/site/repository.ts` (`Project.repository`, `Project.decisions[].documents`, `Project.ownNumbers`); run the samples of T021 green; depends on T008, T011 and T021
- [ ] T025 [US2] Write each decision's document links in `src/pages/[lang]/[projectsSegment]/[project].astro`, from `decisions[].documents` and the commit of `src/site/repository.ts`, the text inside `<code>`, and show the `ownNumbers` in the results block through `src/components/OwnNumbers.astro` ([data-model.md](data-model.md) `Repository link.address` and `Repository link.text`); run the suite of T023 green; depends on T023 and T024
- [ ] T026 [US2] Implement `tools/content-guards/repository-links.mjs` with parse5 over every generated page ([data-model.md](data-model.md) `Repository link.<commit>` and `Repository link.<path>`), add it to the `build` script of `package.json` after `astro build`, implement `tools/gate/checks/repository-links.mjs`, which reports the shared build's findings, and register it; run the suite of T022 and `npm run verify` green; depends on T019, T022 and T025
- [ ] T027 [US2] Build the proposal of the document links' form on the portfolio sample, in the development environment (Principle VII); the owner decides it with the portfolio's page, in T032; depends on T025

### Content of User Story 2

- [ ] T028 [US2] Close the guards PR, with no content file ([research.md](research.md) §13): bring `content-pairs`, `repository-links`, `number-kind`, `yaml-copies` and the extended `content-schema` into `docs/architecture.md` §6 and `docs/decisions.md`, *Quality gate*, each pointing to [contracts/gate-checks.md](contracts/gate-checks.md) and not repeating it; run `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify`; suggest the commits and the PR with `/suggest-commits` and `/suggest-prs`. **Owner:** merge the PR, then create this feature's branch again from the updated main branch and bind it; depends on T019, T020, T026, T027, T036 (US3) and T048 to T050 (US4)
- [ ] T029 [US2] **Owner:** give, in English, the portfolio's need, what was built, its decisions — each with the constitution, spec or ADR paths it links to —, the site's own numbers its results show, and its identifier, for `src/content/projects/en/<id>.md`, confirming each fact (FR-015, FR-020)
- [ ] T030 [US2] Write each fact the owner confirmed in [verification.md](verification.md), *Owner confirmations* ([data-model.md](data-model.md) `Owner confirmation.date`, `Owner confirmation.item`, `Owner confirmation.fact or number` and `Owner confirmation.origin`), then `src/content/projects/en/<id>.md` with `draft: true`, `repository` from `src/site/repository.ts`, each decision's `documents`, the `ownNumbers` and no `numbers`; each plan identifier — `FR-NNN`, `ADR-NNNN` and the like — as inline code; the infrastructure named only as "the server" (FR-020 to FR-022; [research.md](research.md) §8); the English file committed only with the first reviewed Portuguese part of T031, since a file without its counterpart fails ([research.md](research.md) §3); depends on T028 and T029
- [ ] T031 [US2] Translate `src/content/projects/pt-br/<id>.md` part by part, the owner reviewing each part, `draft: true` in both files, `npm run verify -- --staged` green at each commit (FR-004); depends on T030
- [ ] T032 [US2] **Owner:** see and test the portfolio's page in both languages on the computer, then on the phone — its text, its identifier in the address and the document links' form of T027 —, following each document link; approve or ask for changes, which go back to T027, T030 or T031; the agent records the approval in [verification.md](verification.md), *Owner approvals* ([data-model.md](data-model.md) `Owner approval.date`, `Owner approval.item`, `Owner approval.computer step`, `Owner approval.phone step` and `Owner approval.translation`); depends on T027 and T031
- [ ] T033 [US2] Set `draft: false` in `src/content/projects/en/<id>.md` and `src/content/projects/pt-br/<id>.md`, run the gate green, and suggest the commits and the item's own PR. **Owner:** merge it, which publishes the page, then create this feature's branch again and bind it (FR-023); depends on T032
- [ ] T034 [US2] **Owner:** with the portfolio's page live, open it in both languages and follow each document link; the agent records the live version, the approval line and the result in [verification.md](verification.md), *Proofs* ([data-model.md](data-model.md) `Verification record`; SC-007); depends on T033. The owner's post waits only for this task (FR-023)

**Checkpoint**: the portfolio's page is live in both languages, approved, with every document link leading to a file at the build's commit (SC-007).

---

## Phase 5: User Story 3 - The owner's real profile (Priority: P2)

**Goal**: the owner's profile in both languages, each fact confirmed, and the photo only if the owner decides it enters, with no empty place without it.

**Independent Test**: build the profile in both languages with and without the photo; leave placeholder text in it and run the publication build; give the photo author or location metadata and run the gate; read the confirmation and approval lines.

**Depends on**: Foundational and T019 (US1); T036 after T024 (US2), in `src/content.config.ts`; its *Content* part on the guards PR, T028.

### Tests for User Story 3

- [ ] T035 [P] [US3] Add to `tests/fixtures/content/profile/<language>/` a profile sample with a photo and one without, and extend feature 005's `tests/site/profile.test.mjs`: with the photo, the profile shows it as a file served by the site, with the alternative text of each language; a blank `photo.alt` fails the build naming the file; without `photo`, no element for it is rendered ([data-model.md](data-model.md) `Profile.photo`; [research.md](research.md) §10)

### Guards of User Story 3

- [ ] T036 [US3] Add the optional `photo: { src: image(), alt }` to the `profile` collection in `src/content.config.ts`, `alt` trimmed and non-empty ([data-model.md](data-model.md) `Profile.photo`), and render it in `src/components/Profile.astro` only when present; run the suite of T035 green; depends on T024 and T035

### Content of User Story 3

- [ ] T037 [US3] **Owner:** give, in English, the profile's focus, tools, experience, education and hiring conditions, and the hero's presentation, for `src/content/profile/en/profile.md`, confirming each fact (FR-006, FR-015)
- [ ] T038 [US3] Write each fact the owner confirmed in [verification.md](verification.md), *Owner confirmations* ([data-model.md](data-model.md) `Owner confirmation.date`, `Owner confirmation.item`, `Owner confirmation.fact or number` and `Owner confirmation.origin`), then `src/content/profile/en/profile.md`, with no fact the owner did not give, committed only with the first reviewed Portuguese part of T039, since a file without its counterpart fails ([research.md](research.md) §3); depends on T028 and T037
- [ ] T039 [US3] Translate `src/content/profile/pt-br/profile.md` part by part, the owner reviewing each part, the profile kept on the feature branch, since it has no draft mark; `npm run verify -- --staged` green at each commit, with placeholder text only as a `pending` notice (FR-004; [research.md](research.md) §10); depends on T038
- [ ] T040 [US3] **Owner:** see and test the profile and the hero in both languages on the computer, then on the phone; approve or ask for changes, which go back to T038 or T039; the agent records the approval in [verification.md](verification.md), *Owner approvals* ([data-model.md](data-model.md) `Owner approval.date`, `Owner approval.item`, `Owner approval.computer step`, `Owner approval.phone step` and `Owner approval.translation`); depends on T039
- [ ] T041 [US3] Run the publication build of [quickstart.md](quickstart.md), *The guards first*, with no placeholder text left, and suggest the commits and the profile's own PR. **Owner:** merge it, then create this feature's branch again and bind it (FR-023); depends on T040
- [ ] T042 [US3] **Owner:** seeing the profile in the development environment, decide whether the photo enters, and if so give its file for `src/content/profile/` and, in English, its `alt` text, confirming it; the agent records the confirmation in [verification.md](verification.md), *Owner confirmations* ([data-model.md](data-model.md) `Owner confirmation.date`, `Owner confirmation.item`, `Owner confirmation.fact or number` and `Owner confirmation.origin`); the profile does not wait for this decision (FR-007); depends on T039
- [ ] T043 [US3] If the photo enters: place it in `src/content/profile/`, set `photo` in both `src/content/profile/<language>/profile.md` files, the owner's English `alt` of T042 translated into Portuguese part by part, the owner reviewing each part, confirm feature 001's sensitive-data guard passes on it, and build the proposal of its place and form ([data-model.md](data-model.md) `Profile.photo`); depends on T036 and T042
- [ ] T044 [US3] **Owner:** see and test the photo's place and form in both languages on the computer, then on the phone; approve or ask for changes, which go back to T043; the agent records the approval in [verification.md](verification.md), *Owner approvals*, runs the publication build of [quickstart.md](quickstart.md), *The guards first*, with no placeholder text left, and suggests its own PR; the owner merges it and binds the branch again; depends on T043

**Checkpoint**: the profile is live in both languages, every fact confirmed and recorded, and the photo either approved or absent with no place for it.

---

## Phase 6: User Story 4 - CronosComex, the real project (Priority: P2)

**Goal**: the CronosComex page in both languages, every fact from its public repository or from the owner, every number confirmed with its kind, a simulated number labeled in the page's language, and the demo only a link.

**Independent Test**: build the CronosComex page in both languages and read each number with its provenance and kind; remove a number's `kind`; mark a number as simulated and read its label; read the confirmation of each fact and number.

**Depends on**: Foundational and T019 (US1); T048 after T026 (US2), in `tools/gate/checks/index.mjs`; its *Content* part on the guards PR, T028.

### Tests for User Story 4

- [ ] T045 [P] [US4] Write `tools/gate/test/number-kind.test.mjs` over build folders the test writes: an element with `data-number` without `data-kind` fails, naming the page; a `data-kind="simulated"` element without the `simulatedNumber` text of the page's language — none, or the other language's — fails, naming the page and the value; a `real` number and a labeled simulated one pass; the root page and Astro's redirect pages are left out ([data-model.md](data-model.md) `Number with provenance.kind`; [research.md](research.md) §7)
- [ ] T046 [P] [US4] Extend feature 005's `tests/site/projects.test.mjs` over a sample project with a `real` and a `simulated` number: each shows with `data-number` and its `data-kind`, the simulated one with the `simulatedNumber` text in the page's language next to it; the site's own numbers carry `data-kind="real"` ([data-model.md](data-model.md) `Number with provenance.kind`)

### Guards of User Story 4

- [ ] T047 [US4] Add `simulatedNumber` to `src/i18n/interface-text.ts`, in both languages, its words a proposal — the English words, and the Portuguese ones their translation, reviewed in T049 —, and mark every element that shows a number with its provenance with `data-number` and `data-kind`, writing the label next to a simulated one — in `src/pages/[lang]/[projectsSegment]/[project].astro`, `src/pages/[lang]/[notesSegment]/[note].astro` and `src/components/Profile.astro` —, and the site's own numbers as `real` in `src/components/OwnNumbers.astro`; run the suite of T046 green; depends on T011, T025, T036 and T046
- [ ] T048 [US4] Implement `tools/gate/checks/number-kind.mjs` with parse5 over the shared build's pages and register it; run the suite of T045 and `npm run verify` green ([contracts/gate-checks.md](contracts/gate-checks.md)); depends on T026, T045 and T047
- [ ] T049 [US4] Build the proposal of the simulated-number label's words and form, in the development environment, on the sample project of T046 (Principle VII): the words of `simulatedNumber` in English first, then translated into Portuguese, the owner reviewing the translation; depends on T047
- [ ] T050 [US4] **Owner:** see and test the label in both languages on the computer, then on the phone; approve or ask for changes, which go back to T049; the agent records the approval in [verification.md](verification.md), *Owner approvals* ([data-model.md](data-model.md) `Owner approval.date`, `Owner approval.item`, `Owner approval.computer step`, `Owner approval.phone step` and `Owner approval.translation`); depends on T049

### Content of User Story 4

- [ ] T051 [US4] **Owner:** allow the shallow clone of CronosComex's public repository into `.tools/cronoscomex/`; the agent reads it and presents, in the working session and outside the repository, each fact it finds with its path and each candidate measure it raised, with the source, method, sample size and kind each would need ([data-model.md](data-model.md) `Candidate measure`; [research.md](research.md) §11); depends on T004
- [ ] T052 [US4] **Owner:** confirm or refuse each fact and each candidate measure, with its source, method, sample size and kind, and give, in English, the need, what was built, the decisions, the demo's address and the identifier, for `src/content/projects/en/<id>.md` (FR-009, FR-010, FR-015); depends on T051
- [ ] T053 [US4] Write each confirmed fact and number in [verification.md](verification.md), *Owner confirmations*, its origin the owner or a path of the public repository ([data-model.md](data-model.md) `Owner confirmation.date`, `Owner confirmation.item`, `Owner confirmation.fact or number` and `Owner confirmation.origin`), then `src/content/projects/en/<id>.md` with `draft: true`, `repository` the public repository's address, each number with its `kind` ([data-model.md](data-model.md) `Number with provenance.kind`), no `documents` nor `ownNumbers`, the demo only as a link and every image served by the site; nothing refused or unconfirmed enters (FR-008 to FR-012); the English file committed only with the first reviewed Portuguese part of T054, since a file without its counterpart fails ([research.md](research.md) §3); depends on T028 and T052
- [ ] T054 [US4] Translate `src/content/projects/pt-br/<id>.md` part by part, the owner reviewing each part, `draft: true` in both files, `npm run verify -- --staged` green at each commit (FR-004); depends on T053
- [ ] T055 [US4] **Owner:** see and test the CronosComex page in both languages on the computer, then on the phone, each number with its provenance and, for a simulated one, its label; approve or ask for changes, which go back to T053 or T054; the agent records the approval in [verification.md](verification.md), *Owner approvals* ([data-model.md](data-model.md) `Owner approval.date`, `Owner approval.item`, `Owner approval.computer step`, `Owner approval.phone step` and `Owner approval.translation`); depends on T050 and T054
- [ ] T056 [US4] Set `draft: false` in both `src/content/projects/<language>/<id>.md` files of CronosComex, run the gate green, and suggest the commits and the item's own PR. **Owner:** merge it, then create this feature's branch again and bind it (FR-023); depends on T055

**Checkpoint**: the CronosComex page is live in both languages; every number has its confirmation recorded, and every simulated one its label (SC-003, SC-004).

---

## Phase 7: User Story 5 - The first real note (Priority: P3)

**Goal**: the owner's first note in both languages, with its drawn explanation — one drawing, the captions in each language — and, if tied to a project's decision, the links both ways.

**Independent Test**: build the note's page in both languages; read each part and each caption with script off; follow the link to the decision and back; plant a number without provenance in the note's data.

**Depends on**: the guards PR, T028; the project its decision belongs to live, T033 or T056, when the note is tied to one.

### Content of User Story 5

- [ ] T057 [US5] **Owner:** give, in English, the note's title, date, subjects, text and the steps of its drawn explanation with their captions, the drawing or the sketch it starts from, the decision it is tied to, if any, and its identifier, for `src/content/notes/en/<id>.md` (FR-013, FR-015)
- [ ] T058 [US5] Write `src/content/notes/en/<id>.md` with `draft: true` and the drawing in `src/content/drawings/<drawing>.svg` — the owner's, or a proposal drawn from the owner's sketch —, with no word in it but names and technical terms, drawn as shapes, since feature 005's `drawings` check fails any `<text>`; the decision mention as `<project id>/<decision id>` ([research.md](research.md) §12); the English file committed only with the first reviewed Portuguese part of T059, since a file without its counterpart fails ([research.md](research.md) §3); depends on T028 and T057
- [ ] T059 [US5] Translate `src/content/notes/pt-br/<id>.md` part by part — the text, the subjects and each step's caption —, the owner reviewing each part, `draft: true` in both files, the same drawing file, `npm run verify -- --staged` green at each commit (FR-004, FR-014); depends on T058
- [ ] T060 [US5] **Owner:** see and test the note and its drawn explanation in both languages on the computer, then on the phone, and with script off; follow the link to the decision and back; approve or ask for changes, which go back to T058 or T059; the agent records the approval in [verification.md](verification.md), *Owner approvals* ([data-model.md](data-model.md) `Owner approval.date`, `Owner approval.item`, `Owner approval.computer step`, `Owner approval.phone step` and `Owner approval.translation`); depends on T059
- [ ] T061 [US5] Set `draft: false` in both `src/content/notes/<language>/<id>.md` files, run the gate green — the `drafts` check fails while the decision's project is a draft —, and suggest the commits and the item's own PR. **Owner:** merge it, then create this feature's branch again and bind it (FR-023); with the portfolio and the note live, feature 005's T094 can run; depends on T060

**Checkpoint**: the note is live in both languages, with the same drawing and each caption in its own language.

---

## Phase 7b: User Story 6 - The privacy notice, in the owner's words (Priority: P3)

**Goal**: the owner's privacy notice in both languages, each fact the same as the threat model's *Visitor data* and confirmed.

**Independent Test**: build the privacy page in both languages; leave placeholder text in the notice and run the publication build; remove its Portuguese file and build.

**Depends on**: the guards PR, T028; feature 005's privacy page, its T117.

- [ ] T065 [US6] **Owner:** give, in English, the privacy notice's title, description and text for `src/content/privacy/en/privacy.md`, and confirm each fact: what a visit sends, where it goes, for how long and who controls it against [`docs/threat-model.md`](../../docs/threat-model.md) §2, *Visitor data*; what each is for and how to reach the owner, which the table does not list (FR-026, FR-015)
- [ ] T066 [US6] Write each fact the owner confirmed in [verification.md](verification.md), *Owner confirmations* ([data-model.md](data-model.md) `Owner confirmation.date`, `Owner confirmation.item`, `Owner confirmation.fact or number` and `Owner confirmation.origin`), then `src/content/privacy/en/privacy.md`, with no fact the owner did not give, committed only with the first reviewed Portuguese part of T067, since a file without its counterpart fails ([research.md](research.md) §3); depends on T028 and T065
- [ ] T067 [US6] Translate `src/content/privacy/pt-br/privacy.md` part by part, the owner reviewing each part, the notice kept on the feature branch, since it has no draft mark; `npm run verify -- --staged` green at each commit (FR-004); depends on T066
- [ ] T068 [US6] **Owner:** see and test the privacy page in both languages on the computer, then on the phone; approve or ask for changes, which go back to T066 or T067; the agent records the approval in [verification.md](verification.md), *Owner approvals* ([data-model.md](data-model.md) `Owner approval.date`, `Owner approval.item`, `Owner approval.computer step`, `Owner approval.phone step` and `Owner approval.translation`); depends on T067
- [ ] T069 [US6] Run the publication build of [quickstart.md](quickstart.md), *The guards first*, with no placeholder text left, and suggest the commits and the notice's own PR. **Owner:** merge it, then create this feature's branch again and bind it (FR-023); depends on T068

**Checkpoint**: the privacy page is live in both languages, every fact confirmed against the threat model and recorded.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: the whole feature validated and its records complete.

- [ ] T062 Run the steps of [quickstart.md](quickstart.md) not yet covered by a suite — on a scratch branch: a pair file deleted, a source changed, the English file copied over the Portuguese one, a link from the Portuguese file to an `/en/` page, a document the portfolio links to renamed, a private-network address in the portfolio's text, a photo with a GPS tag and an author, the demo in a frame; and the publication build with `SITE_VERSION` and `GITHUB_SHA` —, and confirm each gives its expected result
- [ ] T063 Confirm that [verification.md](verification.md) holds a confirmation line for every fact of the portfolio, the profile, CronosComex and the privacy notice and for every CronosComex number, an approval line with both steps for every content item, for the simulated-number label and, if the photo entered, for the photo (T044), and the proof of T034; that no candidate measure appears on a page without its line; and that nothing in it names the server, its network or an address of the local network (SC-004, SC-005, FR-018)
- [ ] T064 Run `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` on the finished feature; all three pass, with no check downgraded and no finding silenced (Principle IV)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 first; then T002 to T004.
- **Foundational (Phase 2)**: after Setup; blocks every story. T006 before T007; T005 and T007 before T008; T009 before T010.
- **User stories (Phases 3 to 7b)**: after Foundational, with the cross-story dependencies below.
- **Polish (Phase 8)**: after every story.

### The guards PR, then one PR per item

- The guards PR, closed by T028, holds Phases 1 to 3 and the *Guards* parts of Phases 4 to 6: T001 to T027, T035, T036 and T045 to T050. It holds no content file.
- Every *Content* task waits for T028. The content items then merge one at a time, each in its own PR, in the order their input arrives; the portfolio's, T033, is the one the owner's post waits for.
- Each item's **Owner** input task — T029, T037, T051 and T052, T057, T065 — can be asked at once; while one waits, the others go on (Principle VIII).

### User Story Dependencies

- **US1 (P1)**: after Foundational.
- **US2 (P1)**: after Foundational and T019 (US1); T028 also after T036 (US3) and T048 to T050 (US4).
- **US3 (P2)**: after Foundational and T019 (US1); T036 after T024 (US2); its content after T028.
- **US4 (P2)**: after Foundational and T019 (US1); T047 after T025 (US2) and T036 (US3); T048 after T026 (US2); its content after T028.
- **US5 (P3)**: after T028; a note tied to a decision after that project's PR, T033 or T056.
- **US6 (P3)**: after T028 and feature 005's privacy page (its T117).
- Every **Owner** approval needs feature 005's phone preview, `npm run preview:phone`.

### Within Each User Story

- The suites first, failing; then the guard or the schema; then the gate green; then the proposal and the owner's approval.
- Each content item: the owner's input, the confirmations recorded, the English file, the Portuguese file part by part, the owner's approval, then its own PR.
- `src/content.config.ts` is changed by T011, T024 and T036; `package.json` by T002, T019 and T026; `tools/gate/checks/index.mjs` and `tools/gate/test/registry.test.mjs` by T019, T020, T026 and T048; `tests/site/content-schema.test.mjs` by T011 and T021: in that order.
- `src/pages/[lang]/[projectsSegment]/[project].astro` and `src/components/OwnNumbers.astro` are changed by T025 and T047; `src/components/Profile.astro` by T036 and T047: in that order.
- `tools/content-guards/pairs.mjs` is changed by T016, T017 and T018: in that order.
- [verification.md](verification.md) is written by every content task; two such tasks never run in parallel.

### Parallel Opportunities

- Setup: T003 and T004.
- Foundational: T005, T006, T009 and T011 together; T008 once T007 is done.
- US1: T012 to T014 and T015 together.
- US2: T021 to T023 together; T035 (US3) and T045 and T046 (US4) beside them.
- The owner's input tasks T029, T037, T051, T057, T065 at once.

---

## Parallel Example: User Story 1

```text
# The samples and the suites, together:
Task: "Write the samples under tests/fixtures/content/pairs/"
Task: "Write tools/content-guards/pairs.test.mjs"
Task: "Write tools/gate/test/content-pairs.test.mjs"
Task: "Write tools/gate/test/yaml-copies.test.mjs"
```

## Parallel Example: the guards of stories 2 to 4

```text
# Once T019 is done:
Task: "Extend tests/site/content-schema.test.mjs with the portfolio samples"
Task: "Write tools/content-guards/repository-links.test.mjs"
Task: "Write tests/site/portfolio.test.mjs"
Task: "Extend tests/site/profile.test.mjs with the photo samples"
Task: "Write tools/gate/test/number-kind.test.mjs"
Task: "Extend tests/site/projects.test.mjs with the number's kind"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup.
2. Phase 2: Foundational.
3. Phase 3: User Story 1 — the pair guard.
4. **Stop and validate**: every sample pair gives its result, and the build and the gate fail every forbidden one.

### Incremental Delivery

1. US1, then the *Guards* parts of US2 to US4: the guards PR, with no content (T028).
2. US2: the portfolio, in its own PR; with T034, the owner can post.
3. US3: the profile, in its own PR; the photo later, if the owner decides it enters.
4. US4: CronosComex, in its own PR.
5. US5: the first note, in its own PR; then feature 005's LinkedIn card.
6. US6: the privacy notice, in its own PR.
7. Polish: the quickstart, the records and the gate on the finished feature.

---

## Notes

- [P] tasks touch different files and depend on no unfinished task.
- An **Owner** task is never done by the agent; the agent records what waits for it and moves on (Principle VIII). A proposal is not a decision: no visual value is final until the owner's approval is recorded.
- A content item blocked on its input stays off the site, and the site stays without it (R-01).
- Every check that fails names what failed; none is downgraded to a warning (Principle IV).
