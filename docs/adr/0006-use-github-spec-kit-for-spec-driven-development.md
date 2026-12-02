# ADR-0006 — The project follows GitHub Spec Kit, pinned to the commit of a release tag

- **Status:** accepted
- **Date:** 2026-11-18
- **Supersedes:** none
- **Affected requirements:** [001 FR-010](../../specs/001-repository-foundation/spec.md#functional-requirements)

## Context

The project is a portfolio for people who assess technical profiles, AI roles above all, and the owner wants its specification structure to be one such readers can recognize. The code is written by an agent, Claude Code, and the structure has to work inside it, as commands the agent runs. The project's rules — the principles, the requirements, the architecture and the ADRs — need a home that the agent reads at every feature, and two structures cannot hold the same requirements without two sources of truth. A spec-driven tool changes fast: GitHub Spec Kit published eight releases between 2026-11-02 and 2026-11-17 (the `github/spec-kit` releases, read on 2026-11-18), and a new version can change the commands and templates the project depends on. Every dependency enters through an ADR, with the reason, the weight it adds and what the platform would do in its place ([Principle V](../../.specify/memory/constitution.md)).

## Decision

The project follows [GitHub Spec Kit](https://github.com/github/spec-kit) (MIT license), at an exact release tag at least 7 days old; the first pinned was v1.4.2, of 2026-11-17. The `specify` CLI is installed with uv from the commit of that release tag, by the command in `README.md`, since a tag can be moved and the release is not immutable, and the project is initialized with the Claude Code integration, whose commands are skills in `.claude/skills/speckit-*`, the Bash scripts and the git extension: each feature gets its branch and its folder, `specs/NNN-<name>/`, with sequential numbers, the extension's automatic commits stay off, and its commit messages follow Conventional Commits. The principles live in the constitution, `.specify/memory/constitution.md`; each feature's requirements live in its `spec.md`, its design in `plan.md` and its tasks in `tasks.md`. The ADRs, in `docs/adr/`, and the architecture overview, `docs/architecture.md`, with the records it points to, stay outside Spec Kit, whose own templates and installable catalog have no artifact for them — the community catalog lists third-party extensions for ADRs, such as `adrkit`, which Spec Kit marks as unvetted —, and each `plan.md` cites by number the ADRs it relies on.

A new Spec Kit version enters only 7 days after its release, the minimum age the project applies to every pin (`decisions.md`, *Versions*); v1.4.2 entered on 2026-11-18, one day after its release, by the owner's decision that the wait applies from then on. The wait is checked by hand against the release date. A new version enters through `uv tool install --force` from the new tag's commit, read with `git ls-remote` and recorded in `README.md`, `specify integration upgrade claude` and `specify extension update`, and it is done only when `tools/branch-guard/guard.sh verify` passes. The version in use is the one `.specify/init-options.json` records in `speckit_version`, and the git extension's, the one `.specify/extensions/.registry` records.

**Weight it adds:** nothing to the page. The CLI runs on the editor's machine, on Python 3.11 or newer, and the project versions 57 Spec Kit files at v1.4.2, in `.specify/` and `.claude/skills/`.

**What the platform would do instead:** Claude Code reads Markdown and follows `CLAUDE.md` on its own, with no SDD tool; the document templates and the sequence of commands — specify, clarify, plan, tasks, analyze, implement — would be the project's to write and maintain.

## Rejected alternatives

### An in-house SDD method

**Why it was considered:** it binds each state number to its source and checks the copies across documents and the agent's pieces, which Spec Kit's own commands do not do.
**Why it was rejected:** a reader who assesses the portfolio does not recognize it; it is maintained by one person and has no tagged version, so nothing in it is declared stable; and it cannot run alongside Spec Kit without two sources of truth for the same requirements.

### OpenSpec

**Why it was considered:** it is "Spec-driven development (SDD) for AI coding assistants" (the description of the `Fission-AI/OpenSpec` repository), MIT-licensed, and works in Claude Code as skills: installed in the project, one copy goes to `.agents/skills/`, and `.claude/skills/` links to it ([supported tools](https://openspec.dev/docs/supported-tools)); each change is a proposal whose delta specs list only what changes and are merged into the main specs when the change is archived ([glossary](https://openspec.dev/docs/glossary)).
**Why it was rejected:** it has no constitution — the word appears nowhere in its repository —: project-wide constraints go in the `context` field of `openspec/config.yaml`, which reaches every artifact but which its documentation says is not "an enforceable check", while Spec Kit's plan has a Constitution Check gate that must pass before its research phase; it is less recognized: 75,181 GitHub stars, against Spec Kit's 150,474 (the GitHub API, read on 2026-11-18); and its v2.1.0, of 2026-11-17, changed the default of `openspec init` to install the skills on the machine instead of in the repository, with `--scope project` to keep them there, while this project versions the agent's skills in the repository.

### Kiro

**Why it was considered:** its specs hold the requirements, a design and a task list — the same three steps as Spec Kit's spec, plan and tasks —, with the requirements in EARS notation: "The `requirements.md` file uses EARS (Easy Approach to Requirements Syntax) notation" ([feature specs](https://kiro.dev/docs/specs/feature-specs/)).
**Why it was rejected:** its specs run in Kiro's own agent — the IDE, the CLI, the web and mobile, in the capability table of its [specs documentation](https://kiro.dev/docs/specs/) —, and the project's agent is Claude Code; and it is not open source: "The Kiro IDE and Kiro CLI are each licensed to you as “AWS Content” under the AWS Customer Agreement" ([license](https://kiro.dev/license/)). All read on 2026-11-18.

## Consequences

**Becomes possible:** a structure the reader recognizes, with the constitution, the specs, the plans and the tasks in the places Spec Kit documents; running the workflow as commands inside Claude Code; checking spec, plan and tasks against each other before implementing, with `/speckit-analyze`; one branch and one folder per feature, which the branch guard keeps apart.

**Becomes hard or impossible:** a traceability matrix across features: `/speckit-analyze` checks the spec, the plan and the tasks of one feature at a time; a global list of requirements: a requirement that spans features is written whole in the first feature that delivers it, and the next ones carry only what each adds; generated state numbers and the check of copies across documents, which Spec Kit's own commands do not do, and so the check that every cited identifier resolves to a versioned file is the project's own, in the quality gate ([001 FR-010](../../specs/001-repository-foundation/spec.md#functional-requirements)); and keeping up without work: the release pace makes each upgrade a task, with the 7-day wait and the guard's verification (`R-11` in `risks.md`).

**What must change with it:** `.specify/` and the `speckit-*` skills are versioned in the repository; the git extension's configuration keeps the automatic commits off and the Conventional Commits style; the branch guard, `tools/branch-guard/`, fingerprints the Spec Kit files it depends on, and keeps the Spec Kit commands blocked after an upgrade until `guard.sh verify` passes; each feature's `plan.md` cites by number the ADRs it relies on, with `docs/architecture.md` and its records as binding context.

## Reassessment trigger

A Spec Kit release that changes the artifacts' layout or drops the Claude Code integration; Spec Kit ceasing to be maintained; a release the branch guard cannot be adapted to; or Spec Kit gaining, in its own templates or its installable catalog, a record for decisions that bind more than one feature, such as the ADRs, or a check across features.
