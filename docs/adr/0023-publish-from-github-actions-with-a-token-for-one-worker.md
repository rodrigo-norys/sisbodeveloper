# ADR-0023 — GitHub Actions publishes each version, with a token that reaches only the site's Worker

- **Status:** accepted
- **Date:** 2027-01-02
- **Supersedes:** `ADR-0004`
- **Affected requirements:** [002 FR-026](../../specs/002-commit-to-production/spec.md#functional-requirements) to [002 FR-031](../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-038](../../specs/002-commit-to-production/spec.md#functional-requirements) to [002 FR-042](../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-051](../../specs/002-commit-to-production/spec.md#functional-requirements); [003 FR-031](../../specs/003-hardened-monitored-server/spec.md#functional-requirements)

## Context

The publication build runs in GitHub Actions on every merge into the main branch, after the quality gate, and leaves as an immutable, signed release. With the site on Cloudflare Workers (`ADR-0022`), no server of the owner's is left to fetch that release, so something has to hand each version to Cloudflare, and whatever does needs permission to replace the site. The repository is public (`C-06`): a pull request from a fork must never reach that permission. Cloudflare's documented way to deploy from CI is an API token stored as a secret ([GitHub Actions](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)); a request for deploys with no stored token has been open since 2025-11-26, with no support announced in it ([workers-sdk #11434](https://github.com/cloudflare/workers-sdk/discussions/11434)).

## Decision

The publication workflow deploys each version to the Worker. What already protects a release stays: one build per merge, attached to an immutable release with the SHA-256 digest of each file and a provenance attestation signed by the workflow, numbered by a tag that only grows. Once the release is published, the workflow deploys the files of that release, without building again, so what goes live is what was signed. The deploy is a job of its own, which downloads the published release, checks its attestation and digests, and runs no build. The check after each publication stays. The owner chose it on 2027-01-02: "yes, GitHub Actions publishes".

The token belongs to the Cloudflare account and is limited to this one Worker, with the Editor role, which can "read, update, deploy, and rename existing Workers" and "cannot create or delete Workers" ([Workers roles](https://developers.cloudflare.com/workers/authorization/workers/)). The owner creates the Worker and attaches the domain by hand, and `wrangler`'s configuration names no domain and turns `workers_dev` off once the domain is attached, so the token needs neither permission and a deploy does not put the site back on `workers.dev` ([workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)). It is stored only as a secret of the `production` environment, which accepts only the main branch, and only the deploy job receives it.

The deploy uses [`wrangler`](https://developers.cloudflare.com/workers/wrangler/), Cloudflare's command-line tool, as a development dependency at an exact version.

**Weight it adds:** nothing to the page. In CI and on the owner's machine, 45 packages and 235 MB on disk (4.177.0 on Linux x64, one install without install scripts, measured on 2027-01-02); MIT or Apache 2.0 license, maintained by Cloudflare, published to npm with a provenance attestation.

**What the platform would do instead:** Cloudflare's [upload API](https://developers.cloudflare.com/workers/static-assets/direct-upload/), called with Node's `fetch`: the file list, the uploads in batches and the new version would be this project's own code, on a path Cloudflare calls "an advanced approach which […] most users will not need".

Cloudflare's documentation cited in this record was read on 2027-01-01 and 2027-01-02.

## Rejected alternatives

### Cloudflare builds from the repository (Workers Builds)

**Why it was considered:** no Cloudflare token on GitHub, and 3,000 free build minutes a month ([limits](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/)).
**Why it was rejected:** by default Cloudflare makes its own build, so the files that go live are not the ones the workflow signed; a custom deploy command could fetch the signed release instead, but Cloudflare's page does not describe that path, and starting it after the release would need a deploy hook, one more secret URL. Its token is not narrower either: "only user tokens are supported" today, and the one it creates edits every Worker of the account ([build configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#api-token)).

### A broker that exchanges GitHub's identity for a short-lived token

**Why it was considered:** nothing long-lived on GitHub; [cloudflare-sts](https://github.com/WileyLabs/cloudflare-sts), for one, runs as a Worker in the account and issues short-lived tokens.
**Why it was rejected:** it puts third-party code in the account, trusted to issue its tokens, and one more service to maintain, to protect a token that already reaches a single Worker.

### `cf`, Cloudflare's newer command-line tool

**Why it was considered:** Cloudflare recommends it for new projects ([Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)).
**Why it was rejected:** version 1.0.0 is from 2026-12-08, and four more versions came out by 2026-12-23. It can deploy a folder already built without `wrangler` ([static assets directory](https://developers.cloudflare.com/cf/projects/#deploy-a-static-assets-directory)), but the page on tokens limited to one Worker describes them for `wrangler` and does not mention `cf` ([roles](https://developers.cloudflare.com/workers/authorization/#use-granular-permissions-with-wrangler)).

### The owner deploys by hand

**Why it was considered:** no token on GitHub.
**Why it was rejected:** each publication would depend on the owner's machine and on a manual step, and only the owner's care would tie what goes live to the signed release.

## Consequences

**Becomes possible:** a version goes live in the same run that signs it, with no wait for a server to fetch it; going back to one of the 100 most recent versions, from the dashboard or with `wrangler` ([rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)).

**Becomes hard or impossible:**

- **A credential that can replace the site now lives on GitHub**, which `ADR-0004` had avoided. Whoever obtains it can publish anything on the domain, code included, until the owner revokes it. The token itself changes only this Worker, not the DNS or the domain's settings; but the code it publishes receives the visitors' requests and can be bound to the account's other resources, such as KV, R2 or D1, with no permission on them ([bindings](https://developers.cloudflare.com/workers/authorization/workers/#bindings)).
- Code that runs in the deploy job can take the token, so a compromised `wrangler`, or a package it brings, could (`R-15`); the site's build runs in another job, without it.
- Nothing outside GitHub verifies the attestation before a version goes live, as the server did. It still lets anyone check a release, and the weekly check, once built, compares the scripts and the version of the live pages with it ([003 FR-011](../../specs/003-hardened-monitored-server/spec.md#functional-requirements)).
- With GitHub, Sigstore or Cloudflare's API down, nothing new is published; the live site carries on.
- The token needs an expiry date and a renewal by the owner; once it expires, publications fail until it is replaced.

**What must change with it:** the publication workflow, the requirements of feature 002 on the release's path to the site, the release contract, and the platform settings contract, with the token's scope, expiry and place; the Worker's configuration file, with no domain and, once the domain is attached, `workers_dev` off; in `architecture.md`, the Security priority, the overview, the *Publication* component and *Publishing a change*; `wrangler` in `package.json` and in the dependency table of `constraints.md`; in `decisions.md`, *GitHub*, *Post-publication check*, *Weekly check*, *Release provenance* and *Cloudflare, edge cache*; in `risks.md`, `R-10`, `R-13` and `R-15`, with `R-17` for the token's leak; in `threat-model.md`, THR-04 to THR-07 and the flows F4 and F5, with THR-17 for the same leak; and, in feature 003, a runbook for it ([003 FR-031](../../specs/003-hardened-monitored-server/spec.md#functional-requirements)). The sensitive-data guard already recognizes Cloudflare's account tokens, which start with `cfat_` (`ADR-0011`, tested on 2027-01-02).

## Reassessment trigger

Cloudflare accepting GitHub's identity for deploys with no stored token; Workers Builds accepting an account token limited to one Worker; the token leaking; or Cloudflare ending support for `wrangler` in favor of `cf`.
