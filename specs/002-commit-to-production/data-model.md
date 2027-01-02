# Data Model: Commit to production

Phase 1 of [plan.md](plan.md). The entities of [spec.md](spec.md), with their fields, rules and states. Nothing here is stored in a database: each entity is a file, a release on GitHub, a version of the Worker or a line of a record.

## Release

One published version of the site ([contracts/release.md](contracts/release.md)).

| Field | Rule |
|---|---|
| tag | `v<N>`, where `N` is the publication workflow's run number; grows with each run, never repeats, never reused (FR-030; research §11) |
| commit | the merge commit on `main` the run built |
| archive | `site-<tag>.tar.gz`, the whole build |
| digests | `SHA256SUMS`, one line per file of the site: the SHA-256 and the path relative to the site's root |
| attestation | `site-<tag>.sigstore.json`, one provenance attestation whose subjects are the archive and `SHA256SUMS`, signed by `publish.yml` on `main` on a GitHub-hosted runner (FR-031) |

**States**: `draft` (assets being attached; editable) → `published` (tag locked to the commit, assets immutable) | `deleted` (a draft removed by the failure step). A published release never changes; a defect is fixed by a newer one (ADR-0023).

## Version mark

| Field | Rule |
|---|---|
| file | `version.json` at the site's root |
| content | exactly `{"version":"<tag>"}`, nothing else (FR-029) |
| value outside the publication | `v0`, in every build that is not the publication build |

## Worker version

What each deploy gives the site's Worker ([contracts/release.md](contracts/release.md)).

| Field | Rule |
|---|---|
| files | the release's, verified; no code (FR-043, FR-054) |
| tag and message | the release's tag, which names the version in Cloudflare's list (FR-055) |
| configuration | `wrangler.jsonc`: no domain, `workers_dev` and `preview_urls` off (FR-045) |

**States of a release on its way to the site**: `published` → `newest` → `attested` → `unpacked` → `digests checked` → `version checked` → `deployed`; a failure at any step ends the job with nothing deployed, and the live site carries on (FR-054).

**Rollback**: the owner chooses an earlier version, which answers at once; the next deploy replaces it (FR-055).

## Deploy token

| Field | Rule |
|---|---|
| kind | an account API token, created by the owner, with an expiry date |
| reach | *Editor* on the one Worker; nothing on the DNS, the domain's settings or another Worker |
| place | the secret `CLOUDFLARE_API_TOKEN` of the `production` environment, beside `CLOUDFLARE_ACCOUNT_ID`; never in a repository |
| reader | the last step of the deploy job |

## Publication check

One read of the live `version.json` by the publication workflow (FR-051).

| Field | Rule |
|---|---|
| moment | one read before the release is published; after the deploy, one every 30 seconds for up to 30 minutes |
| version | the value read |
| datacenter | the `cf-ray` header |
| cache state | the `cf-cache-status` header |

**Result**: `passed` when the new tag appears and a nonexistent URL under each prefix answers 404 with its language's "not found" page; otherwise `failed`, and GitHub notifies the owner.

## Python requirements file

| Field | Rule |
|---|---|
| direct dependencies | `requirements/tools.in` and `requirements/pip.in`; each cited by an accepted ADR (FR-025) |
| generated file | `requirements/tools.txt` and `requirements/pip.txt`, with every package, the indirect ones included, at an exact version with its hashes |
| header | the `uv pip compile` command line, holding `--no-python-downloads`, `--exclude-newer P7D` and `--python-version` equal to `.python-version` (FR-021) |
| installer | pip 26.1 or newer, with `--require-hashes`, `--only-binary :all:` and `--uploaded-prior-to P7D` (FR-022) |

## Verification record

One scenario proven by a command (FR-052).

| Field | Rule |
|---|---|
| scenario | the story and the scenario number of [spec.md](spec.md) |
| date | YYYY-MM-DD |
| command | as run |
| result | the lines of the output that show the result |
| place | [verification.md](verification.md) |
