# Implementation Plan: Repository foundation

**Branch**: `001-repository-foundation` | **Date**: 2026-11-20 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-repository-foundation/spec.md`

## Summary

Deliver the repository's first layer of protection while it is still private (C-06): one quality gate command, `npm run verify`, that fails — never warns — on sensitive data, unresolved identifiers, floating versions, dependencies without an ADR and agent permissions too broad; the git `pre-commit` hook running its offline checks on every commit, by the agent or by hand; the agent's permissions analyzed, declared and sandboxed; the `/suggest-commits` and `/suggest-prs` skills, with one acceptance at Claude Code's permission prompt; and the project instructions in `CLAUDE.md`.

The gate is written in JavaScript modules for the pinned Node, with no npm dependency: the platform covers what it needs — `node:test`, `node:net`'s `BlockList`, `node:child_process` and `node:zlib`. Two pinned tools join it, each by its ADR: Betterleaks for secrets ([ADR-0011](../../docs/adr/0011-recognize-secrets-with-betterleaks.md)) and ExifTool for image and PDF metadata ([ADR-0012](../../docs/adr/0012-read-file-metadata-with-exiftool.md)). The details and their sources are in [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ES modules, `.mjs`) on Node 26.13.1, the active LTS, pinned in `.node-version`; npm 11.20.0, the one Node 26.13.1 ships, with a floor of 11.15 checked by the gate; Bash for the install scripts and the branch guard's hook.

**Primary Dependencies**: no npm dependency in this feature. Tools pinned outside npm, each by its ADR: Betterleaks 1.10.1 (ADR-0011), installed from the release archive checked by SHA-256; ExifTool 13.63 (ADR-0012), installed from the official repository's tag checked by commit, running on the system's Perl. Platform tools on the owner's machine: git, `gh`, Perl, bubblewrap and socat (the sandbox's requirements on Linux).

**Storage**: files in the repository; the installed tools live in `.tools/`, and the fact-check reports in `.fact-checks/`, both ignored by git.

**Testing**: `node:test`, the built-in runner, through `npm test`. Every fixture that would trip a guard — a token, an address, an environment file, an image with GPS — is generated at test time in a temporary git repository, never versioned, so the gate never reads a fake secret in the project itself.

**Target Platform**: the owner's machine (Linux, x86_64, Ubuntu 26.04); CI from feature `002-commit-to-production` on.

**Project Type**: repository tooling — a command-line gate, install scripts, git hook integration and the agent's configuration, skills and subagent.

**Performance Goals**: targets: the `pre-commit` offline checks under 10 s for a typical commit; the full gate under 60 s on the current repository. The history scan runs once, with no target. Measured on 2026-12-02 on the owner's laptop (Intel Core i7-1185G7, 8 threads), with the gate of `f904c2d` plus the `secrets` check reading the project's rules from the index in staged mode, both targets hold:
  - the full gate, 15 checks, on the project at `f904c2d`: 10 runs, median 0.73 s, from 0.54 s to 0.83 s;
  - the `pre-commit` checks (`--staged`, 14 checks) over each of the 16 commits of `001-repository-foundation` after `6b39d66`, first parent only, replayed in a clone with `HEAD` at the commit's parent and the index at the commit, 3 runs each: median 0.63 s, largest 0.79 s; the commits go from 1 file and 2 changed lines (`f904c2d`) to 22 files and 1,052 changed lines (`bfd18d0`, 0.79 s).

**Constraints**: the `pre-commit` checks need no network; the gate fails rather than warns (Principle IV); the gate never reads the owner's user-level agent settings (FR-024); no topology in any versioned file; versioned text in English (ADR-0016), dates in YYYY-MM-DD; the agent's terminal commands run in Claude Code's sandbox (FR-029), so every path and domain the gate and the tools need is declared with its reason.

**Scale/Scope**: one maintainer (C-02); the repository had 75 versioned files on 2026-11-20 (`git ls-files`), before this feature's files and the six specs.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design |
|---|---|---|
| I. Every published number carries its provenance | Not applicable: this feature publishes no page | Same; the performance targets are recorded with method and sample when measured |
| II. Nothing simulated is published silently | Pass: test fixtures live only in temporary repositories created by the tests | Same |
| III. Content and navigation live in the HTML | Not applicable: no page | Same |
| IV. The build fails rather than publish something wrong | Pass: every check fails; none warns | Pass: the contract has no warning level ([gate-cli.md](contracts/gate-cli.md)); "no registry dependency to audit" is the absence of anything to check, decided in research §8, not a downgrade |
| V. A dependency enters only with a recorded reason | Pass: Betterleaks by ADR-0011; ExifTool by ADR-0012, written before this plan relies on it; no npm dependency | Same |
| VI. No information depends on color, hover or motion alone | Not applicable | Same |
| VII. The owner decides the visuals | Not applicable | Same |
| VIII. Execution runs from start to finish | Pass: the open points are recorded as owner steps or blocked tasks, not as pauses | Same: the `adr-fact-check` rules wait for the owner's own analysis (owner's decision, 2026-11-20); FR-013's header is measured once the token exists |
| Governance: architecture decisions | Pass: the plan relies on ADR-0003, ADR-0006, ADR-0008, ADR-0011, ADR-0012 and ADR-0016 and on `docs/decisions.md`; research cites them and decides nothing they decide | Same |
| Governance: stable identifiers | Pass: each requirement has one identifier, cited outside the spec in the link form | Same; research §10 records how the identifier check reads a feature folder and leaves out Spec Kit's own files |

No violation; Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-repository-foundation/
├── plan.md              # This file
├── research.md          # Phase 0: decisions, with sources
├── data-model.md        # Phase 1: entities and rules
├── quickstart.md        # Phase 1: owner setup and validation scenarios
├── contracts/
│   ├── gate-cli.md              # the gate command: modes, output, exit codes
│   ├── secret-rules.md          # the project's own Betterleaks rules
│   └── commit-plan.md           # the compound commands of the two skills
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
package.json                 # private; scripts verify and test; no dependencies
package-lock.json
.node-version                # 26.13.1
.npmrc                       # ignore-scripts, min-release-age, allow-git, allow-remote
.gitattributes               # LF for every text file
.gitignore                   # + .tools/, node_modules/
.betterleaks.toml            # the maintained rules plus the project's own
CLAUDE.md
.claude/
├── settings.json            # permissions, sandbox, hooks
├── agents/adr-fact-check.md
└── skills/
    ├── suggest-commits/SKILL.md
    └── suggest-prs/SKILL.md
tools/
├── branch-guard/guard.sh    # hook_pre_commit also runs the gate's staged checks
└── gate/
    ├── cli.mjs              # entry point: full, --staged, --history
    ├── lib/                 # file sets, findings, process runner, Markdown tables
    ├── checks/              # one module per check (data-model.md)
    ├── install/
    │   ├── betterleaks.sh   # version and SHA-256
    │   └── exiftool.sh      # tag and commit
    └── test/                # node:test suites; fixtures built at run time
.tools/                      # ignored: the installed Betterleaks and ExifTool
```

**Structure Decision**: a single tooling tree under `tools/gate/`, beside the existing `tools/branch-guard/`, with one module per check so each FR has one place and one suite. The gate has no build step: the modules run as they are on the pinned Node. The pre-commit integration goes through the branch guard, which owns `.git/hooks/pre-commit` and refuses a hook it did not install (research §4).

## Complexity Tracking

No violation to justify.
