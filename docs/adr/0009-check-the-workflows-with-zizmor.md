# ADR-0009 — The gate checks the GitHub workflows with zizmor

- **Status:** accepted
- **Date:** 2026-10-22
- **Supersedes:** none
- **Affected requirements:** [002 FR-015](../../specs/002-commit-to-production/spec.md#functional-requirements), [001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements), [002 FR-020](../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-025](../../specs/002-commit-to-production/spec.md#functional-requirements)

## Context

GitHub workflows run with permissions over the repository, and the publication workflow, with write access and with the identity that signs the provenance attestation (`ADR-0004`). A mistake in a workflow — an event expression inside `run:` or a cache restored in the publication — becomes third-party code running with that identity, and, in the publication, the contaminated build comes out with a valid attestation; the checkout credential left on disk and permissions beyond what is needed widen what that code, or a leaked artifact, can reach. With the repository public, GitHub's CodeQL checks the workflows on each push and PR to the main branch, except a fork's, and once a week while a push or PR has been scanned in the last 180 days, and, with the code under the MIT license, its command-line tool can also run on the machine; while the repository is private (`C-06`), neither runs. But it flags the checkout's credential only inside an artifact and a permission only when it is missing; and neither tool flags a cache restored in the publication, since zizmor treats as a release only a workflow started by a tag, a release branch or a release event, or a job with a known publishing action. The quality gate is the first layer: it runs on the editor's machine, before each commit is accepted ([001 FR-001](../../specs/001-repository-foundation/spec.md#functional-requirements)). Every dependency enters through an ADR, with the reason, the weight it adds and what the platform would do in its place ([Principle V](../../.specify/memory/constitution.md)).

## Decision

The workflows and `dependabot.yml` are checked with [zizmor](https://docs.zizmor.sh/), in the quality gate, on the editor's machine and in CI, with the rules that run without network. It enters at an exact version in the hashed Python requirements file (`ADR-0008`, [001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements), [002 FR-020](../../specs/002-commit-to-production/spec.md#functional-requirements)), and Dependabot updates it along with the other Python tools.

**Weight it adds:** nothing to the page; it is a development tool, a binary distributed through PyPI; its run over 002's two workflows and `dependabot.yml` took a median of 147 ms on the owner's machine and 211 ms on a GitHub-hosted runner, 10 runs each ([002 research §10](../../specs/002-commit-to-production/research.md#10-zizmor-in-the-gate-fr-015)).

**What the platform would do instead:** CodeQL in the extended suite — 23 security queries for workflows, checked on 2026-10-27 — catches the event expression in `run:`, an action known to be vulnerable, cache poisoning by untrusted code, a workflow without explicit permissions and a secret in an artifact; it does not flag a `write-all`, a `read-all` or a write permission at the workflow level, nor the checkout's credential outside an artifact; whether a job's own permissions exceed its needs is checked by neither tool, and is left to review.

## Rejected alternatives

### CodeQL alone

**Why it was considered:** no dependency, and it already checks the workflows on GitHub.
**Why it was rejected:** it flags the checkout's credential only inside an artifact and a permission only when it is missing, and it cannot run on the machine while the repository is private (`C-06`).

### actionlint

**Why it was considered:** a well-known linter for GitHub workflows, which runs on the machine.
**Why it was rejected:** it checks the syntax and the types of the expressions; on security, it covers the event expression in `run:`, but not the cache, the persisted credential or excess permissions.

### Review alone

**Why it was considered:** no tool.
**Why it was rejected:** one person maintains the repository (`C-02`), and the review has no second pair of eyes; a rule that exists only in prose has no one to check it.

## Consequences

**Becomes possible:** catching a workflow mistake before the commit, with the same rule on the machine and in CI; checking Dependabot's cooldown, and that no job runs with GitHub's default permissions or with `write-all` or `read-all` set on the job itself, at every change. A `write-all`, a `read-all` or a write permission set at the workflow level is flagged only when the workflow has more than one job and some job has no block of its own; in a single-job workflow it is left to review, with the size of each job's own block.

**Becomes hard or impossible:** a new rule in a new zizmor version can fail the gate with no change in the workflow — which is why the new version arrives in a Dependabot PR, through the gate, like the others.

**What must change with it:** zizmor in the hashed requirements file; the gate runs it over `.github/`; the agent's settings declare the command ([001 FR-020](../../specs/001-repository-foundation/spec.md#functional-requirements)); the publication workflow sets `cache-mode: none`, which GitHub enforces, because no tool flags a cache it restores ([002 FR-028](../../specs/002-commit-to-production/spec.md#functional-requirements)).

## Reassessment trigger

CodeQL coming to check what zizmor checks, zizmor ceasing to be maintained, or a frequent false positive requiring a recurring exception.
