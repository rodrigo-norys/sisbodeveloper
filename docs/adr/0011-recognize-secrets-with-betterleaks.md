# ADR-0011 — The sensitive-data guard recognizes secrets with Betterleaks

- **Status:** accepted
- **Date:** 2026-11-19
- **Supersedes:** none
- **Affected requirements:** [001 FR-003](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-004](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-008](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-009](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-001](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-002](../../specs/001-repository-foundation/spec.md#functional-requirements), [002 FR-010](../../specs/002-commit-to-production/spec.md#functional-requirements), [001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-020](../../specs/001-repository-foundation/spec.md#functional-requirements)

## Context

The repository is meant to become public, and a secret that reaches a commit stays in the history ([001 FR-008](../../specs/001-repository-foundation/spec.md#functional-requirements)). The quality gate is the first layer: it runs on the editor's machine, before each commit is accepted ([001 FR-001](../../specs/001-repository-foundation/spec.md#functional-requirements)). Secrets come in many forms — private keys, cloud and API keys, GitHub and npm tokens —, each provider with its own format, and new providers keep appearing; one person maintains the repository (`C-02`). GitHub's secret scanning runs automatically for free on public repositories; on a private repository owned by a personal account, it is available only on GitHub Enterprise Cloud with Enterprise Managed Users, or on GitHub Enterprise Server when the enterprise has GitHub Secret Protection ([GitHub](https://docs.github.com/en/code-security/concepts/secret-security/secret-scanning#how-can-i-access-this-feature), read on 2026-11-20), so while the repository is private (`C-06`), it does not run. It also does not recognize the Cloudflare Tunnel credential (source: GitHub's list of supported patterns, read on 2026-10-21), which the site depends on (`ADR-0003`). Every dependency enters through an ADR, with the reason, the weight it adds and what the platform would do in its place ([Principle V](../../.specify/memory/constitution.md)).

## Decision

The gate recognizes secrets with [Betterleaks](https://github.com/betterleaks/betterleaks), on its stable v1 line, at an exact version ([001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements)). The guard uses the rules Betterleaks maintains, extended (`[extend] useDefault = true`) by the project's own rules for the three forms of the Cloudflare Tunnel credential and for the two OAuth tokens of a Claude subscription, which v1.10.1's maintained rules do not match and v2 adds (owner's decision, 2026-12-01). It runs in the gate, in the git `pre-commit` hook and once over every commit of the history, merge commits included, before the repository goes public, and none of those runs needs the network; each run's command and flags, and the install from the release archive checked against its SHA-256, are set in [001 research §5](../../specs/001-repository-foundation/research.md).

Betterleaks is "maintained by the folks who made Gitleaks, including the original author", under the MIT license; v1.10.1, of 2026-11-12, is the latest release of the v1 line, and its default configuration holds 466 rules, among them GitHub tokens, classic and fine-grained, npm tokens and private keys, and none for the Cloudflare Tunnel credential (repository and release, read on 2026-11-19).

**Weight it adds:** nothing to the page; it is a development tool, a Go binary in a 10 MB archive for Linux x64 (v1.10.1), on the editor's machine and in CI.

**What the platform would do instead:** GitHub's secret scanning, with push protection, once the repository is public: it runs on GitHub, at the push — push protection blocks a push that carries a secret of a type it covers, and secret scanning alerts on what gets through —, when the secret is already in a commit on the machine; it does not recognize the Cloudflare Tunnel credential; while the repository is private, it does not run at all.

## Rejected alternatives

### Gitleaks

**Why it was considered:** the scanner Betterleaks comes from, by the same original author, with the same configuration model.
**Why it was rejected:** its README says "Gitleaks is feature complete. I'm not merging new features into Gitleaks. Future releases will be security patches only. I'm shifting my focus to Betterleaks" ([Gitleaks](https://github.com/gitleaks/gitleaks), read on 2026-11-19): new providers' patterns would stop arriving.

### Betterleaks v2

**Why it was considered:** the line that receives the new features.
**Why it was rejected:** it is still in release candidates, marked as pre-release — `v2.0.0-rc.9`, of 2026-11-17 (read on 2026-11-19) —, and its notes warn that "Breaking changes to the CLI, configuration, report formats, and Go API may still land before v2.0.0" ([v2.0.0-rc.1](https://github.com/betterleaks/betterleaks/releases/tag/v2.0.0-rc.1), read on 2026-11-20); the owner chose the stable v1 line (owner's decision, 2026-11-19).

### GitHub's secret scanning alone

**Why it was considered:** no dependency, and it runs on GitHub with push protection.
**Why it was rejected:** it does not run while the repository is private, it acts only at the push, when the secret is already in a commit on the machine, and it does not recognize the Cloudflare Tunnel credential.

### The project's own patterns only

**Why it was considered:** no dependency.
**Why it was rejected:** the maintained set holds 466 rules; with one maintainer (`C-02`), a new provider's pattern would depend on the maintainer noticing it.

### A copy of the default rules, maintained by the project

**Why it was considered:** Betterleaks recommends it for production use: "This keeps your rule set stable across Betterleaks upgrades and lets you review new upstream rules before adopting them" ([README of v1](https://github.com/betterleaks/betterleaks/blob/v1.x/README.md), read on 2026-11-19).
**Why it was rejected:** with the exact version pinned, the rules change only when the version changes, and that change arrives on its own, through the gate, where a new rule that fails is reviewed; a copy would leave every new rule to a manual sync by one person (`C-02`).

## Consequences

**Becomes possible:** catching a common secret before the commit — made by the agent or by hand —, with the same rules on the machine and in CI; reading the whole history, merge commits included, once before the repository goes public; recognizing the Cloudflare Tunnel credential and a Claude subscription's OAuth tokens through the project's own rules, on top of the maintained ones.

**Becomes hard or impossible:** a new version can bring a rule that fails the gate with no change in the code — which is why the version changes on its own, in a change of its own, through the gate. The version is raised by hand, following the releases of the v1 line, and the SHA-256 recorded in the repository changes with it. On the v1 line, a rule Betterleaks adds for a new provider reaches the guard only when it is carried to the `v1.x` branch and released. Git lets a commit made by hand skip the `pre-commit` hook (`git commit --no-verify`); the agent cannot, because the branch guard in `tools/branch-guard/` blocks `--no-verify`, `-n` and a change of the hooks folder. What passes this way is caught only later: by the gate in CI, while it is still in the PR's files, since the gate reads the PR as merged and not each of its commits; by the history scan, once, before the repository goes public; and, once the repository is public, by GitHub's push protection, at the push, for the types it covers.

**What must change with it:** the install step, the project's Betterleaks configuration and the runs of the gate, the `pre-commit` hook and the history scan, as [001 research §5](../../specs/001-repository-foundation/research.md) sets them; the agent's settings declare the command ([001 FR-020](../../specs/001-repository-foundation/spec.md#functional-requirements)).

## Reassessment trigger

The v2 line becoming stable, the v1 line leaving maintenance, a rule the project needs arriving only on v2, a frequent false positive requiring a recurring exception, or GitHub's secret scanning coming to recognize the Cloudflare Tunnel credential and to run on a private repository owned by a personal account.
