# ADR-0004 — The server pulls each published version; no access to it lives in the repository

- **Status:** superseded by [ADR-0023](../0023-publish-from-github-actions-with-a-token-for-one-worker.md)
- **Date:** 2026-10-20
- **Supersedes:** none
- **Affected requirements:** [002 FR-045](../../../specs/002-commit-to-production/spec.md#functional-requirements), [004 FR-005](../../../specs/004-nothing-ships-broken/spec.md#functional-requirements), [001 FR-003](../../../specs/001-repository-foundation/spec.md#functional-requirements), [002 FR-011](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-014](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-028](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-029](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-042](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-051](../../../specs/002-commit-to-production/spec.md#functional-requirements), [003 FR-011](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [002 FR-026](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-027](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-030](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-031](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-038](../../../specs/002-commit-to-production/spec.md#functional-requirements) to [002 FR-041](../../../specs/002-commit-to-production/spec.md#functional-requirements)

## Context

The publication build runs in CI, on every merge into the main branch: that is where the quality gate and the browser that renders the preview image are (`ADR-0007`). The site is served by a dedicated server, which accepts no connection coming from the internet beyond the administration path the private inventory may name, none by default, and receives visits only through Cloudflare (`ADR-0003`). What remains to decide is how each build reaches it. The repository becomes public once its guards are in place (`C-06`; [002 FR-017](../../../specs/002-commit-to-production/spec.md#functional-requirements)): a secret stored on GitHub that grants write access to the server reaches the whole site if it leaks, and a PR from a fork must not be able to run code with access to it.

## Decision

The site is published by pull. On every merge into the main branch, CI generates the publication build ([002 FR-028](../../../specs/002-commit-to-production/spec.md#functional-requirements)) and attaches it to an immutable release of the repository, with the digest (SHA-256) of each file and the bundle of a provenance attestation signed by the workflow itself, through GitHub's [artifact attestations](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations), with Sigstore. Once the release is published, the tag is locked to the commit and the attachments do not change; the order that gets it there is in [002 research §11](../../../specs/002-commit-to-production/research.md). At a fixed interval, the server checks through the public API whether there is a release with a higher number than the one in use; it downloads it, verifies the attestation through the attached bundle — that the artifact came from the publication workflow, of this repository, identified by its number and its owner's, on the main branch, on a GitHub runner —, each digest and the tag number in the artifact's `version.json`, switches the site at once and keeps the previous version, to go back with a single switch. After the switch, the server purges the Cloudflare cache, with a token that has only that permission, stored only on it (`decisions.md`, *Cloudflare, edge cache*). No credential to access the server lives in the repository or in CI, and no GitHub credential lives on the server.

## Rejected alternatives

### CI pushes the build to the server

**Why it was considered:** the new version would go live as soon as the build finished.
**Why it was rejected:** it requires the server to accept connections coming from CI, which contradicts `ADR-0003`, and CI to have write access to it: through a credential stored on GitHub, which, if leaked, lets whoever holds it replace the site, or, with OIDC, with no stored credential, through a service on the server that accepts the workflow's token.

### A self-hosted GitHub runner on the server

**Why it was considered:** the build and the site switch would happen in the same place, with no transfer.
**Why it was rejected:** GitHub's documentation advises against self-hosted runners on public repositories, because a PR from a fork can run code on them.

### Only the digest, without a provenance attestation

**Why it was considered:** nothing more in CI or on the server.
**Why it was rejected:** the digest travels in the same release as the artifact; whoever managed to publish a fake release would publish the digest with it, and the server would accept it.

### Verifying the attestation through the GitHub API

**Why it was considered:** it is the default mode of `gh attestation verify`, with no extra attachment in the release.
**Why it was rejected:** in the default mode, `gh` requires a login even on a public repository. The bundle can be fetched through the API without a token and verified with `--bundle`, but the server would come to depend on the attestations service, on a download URL that expires and on decompressing the bundle, which comes in snappy. Attached to the immutable release, the bundle stays with the artifact and does not change. With the bundle given as a file, verification passed without a token and refused the wrong workflow, the wrong repository and a file with one extra byte ([002 research §15](../../../specs/002-commit-to-production/research.md)).

### Pulling the release marked as latest

**Why it was considered:** it is what GitHub offers ready-made, at a single URL.
**Why it was rejected:** the latest mark can be edited even on an immutable release; whoever moved it to an old release would make the server go back to it, and every check would pass, because the old release also came from the workflow. The server chooses by number and never goes back on its own. Since `gh` matches the attestation to each file by its digest, not its name, and the provenance records the branch and the commit, not the tag the workflow creates afterwards, it also checks that the verified artifact's `version.json` carries the tag number: without that, a new release with the attachments of an old one would pass every check.

### Building on the server itself

**Why it was considered:** the server would fetch the code and generate the site on its own, with no release.
**Why it was rejected:** the server would come to have Node, the dependencies and the test browser — more exposed software just to serve files —, and the build that goes live would leave the clean, ephemeral GitHub runner the gate also runs on for a long-lived machine.

## Consequences

**Becomes possible:** going back to the previous version with a single switch; proving, through the digest, that what the server delivers is what CI generated, and, through the attestation and the repository's number, that the CI that generated it is this repository's, on the main branch; what reaches the visitor, after the proxy, is left to the weekly check ([003 FR-011](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)); going from the live version to the exact commit, because the release tag does not change; a server that needs no incoming connection to publish and stores no GitHub credential.

**Becomes hard or impossible:** the new version takes up to one pull interval, plus the install and the purge, to appear; with GitHub or Sigstore down, nothing new is published, and the live site carries on; a defective release is not fixed, but replaced by another; an immutable release's tag name is never reused, not even by recreating the repository; the provenance attestation on a private repository requires the GitHub Enterprise Cloud plan, and on the Free, Pro and Team plans exists only on public repositories; that is why the first release comes out after the repository becomes public (`C-06`); and the server also stores the cache purge token, which, if leaked, only allows purging the cache, though as often as the plan allows — on the Free plan, everything 5 times a minute, or 800 URLs a second: until the token is revoked, the visits keep reaching the server, and the cached copy `R-09` counts on may be gone. The attestation does not single out a malicious PR that made it into the main branch: against that stand the gate and the guarding of the accounts (`decisions.md`, *Quality gate*, *Accounts*).

**What must change with it:** the publication workflow ([002 research §11](../../../specs/002-commit-to-production/research.md), [contracts/release.md](../../../specs/002-commit-to-production/contracts/release.md)), the pull service and its schedule, versioned with no address or secret, with a writable folder for `gh`'s Sigstore cache in its read-only container ([002 research §15](../../../specs/002-commit-to-production/research.md), [contracts/server.md](../../../specs/002-commit-to-production/contracts/server.md)), and the check after each publication ([002 research §12](../../../specs/002-commit-to-production/research.md), [002 FR-051](../../../specs/002-commit-to-production/spec.md#functional-requirements)); the repository turns on immutable releases before the first release ([002 FR-026](../../../specs/002-commit-to-production/spec.md#functional-requirements)).

## Reassessment trigger

The pull delay getting in the way of a publication, GitHub changing access to releases, or the site gaining a second server.
