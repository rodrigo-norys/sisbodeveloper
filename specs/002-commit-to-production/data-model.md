# Data Model: Commit to production

Phase 1 of [plan.md](plan.md). The entities of [spec.md](spec.md), with their fields, rules and states. Nothing here is stored in a database: each entity is a file, a release on GitHub, a state on the server or a line of a record.

## Release

One published version of the site ([contracts/release.md](contracts/release.md)).

| Field | Rule |
|---|---|
| tag | `v<N>`, where `N` is the publication workflow's run number; grows with each run, never repeats, never reused (FR-030; research §11) |
| commit | the merge commit on `main` the run built |
| archive | `site-<tag>.tar.gz`, the whole build |
| digests | `SHA256SUMS`, one line per file of the site: the SHA-256 and the path relative to the site's root |
| attestation | `site-<tag>.sigstore.json`, one provenance attestation whose subjects are the archive and `SHA256SUMS`, signed by `publish.yml` on `main` on a GitHub-hosted runner (FR-031) |

**States**: `draft` (assets being attached; editable) → `published` (tag locked to the commit, assets immutable) | `deleted` (a draft removed by the failure step). A published release never changes; a defect is fixed by a newer one (ADR-0004).

## Version mark

| Field | Rule |
|---|---|
| file | `version.json` at the site's root |
| content | exactly `{"version":"<tag>"}`, nothing else (FR-029) |
| value outside the publication | `v0`, in every build that is not the publication build |

## Release on the server

The state the pull keeps ([contracts/server.md](contracts/server.md)).

| Field | Rule |
|---|---|
| in use | the tag `/srv/site/current` points to |
| previous | the tag kept for the rollback; every older release is removed; empty after the first install and after a rollback, and then a rollback fails and changes nothing (FR-041) |
| withdrawn | the tags the owner rolled back from; never installed again by the pull, and the folder of each removed at the rollback (research §15) |
| state file | `state.json` in the service's state directory, written by renaming a complete new file over the old one |
| repository identifiers | the numeric identifiers of this repository and of its owner, which the attestation's `sourceRepositoryIdentifier` and `sourceRepositoryOwnerIdentifier` must equal (FR-031); the `release_pull` role's defaults, read once with `gh api repos/<owner>/<repo> --jq '.id, .owner.id'` when T068 writes the role; public, they name no infrastructure; overridden only in T075's test (research §15) |

**States of a candidate release**: `listed` → `downloaded` → `attested` → `unpacked` → `digests checked` → `version checked` → `installed`; a failure at any step makes it `discarded`, with the reason in the service's log, and the pull moves to the next lower candidate (FR-039). Candidates are the tags above the one in use and not withdrawn, from highest to lowest; the "latest" mark is never read (FR-038).

**Switch**: a new symbolic link renamed over `/srv/site/current`; the rename is atomic, so a request reads one release or the other (FR-040).

## Purge

| Field | Rule |
|---|---|
| when | after each switch, the rollback included, and after a change to the web server's configuration (FR-042) |
| call | `POST /zones/<zone>/purge_cache` with `{"purge_everything": true}` |
| token | permission "Cache Purge" on the zone only; a Podman secret of the `site-release` user, mounted in the job at `/run/secrets/purge-token`; never in a repository |
| zone | the zone identifier, from the private inventory, in the Quadlet unit's environment |

## Publication check

One read of the live `version.json` by the publication workflow (FR-051).

| Field | Rule |
|---|---|
| moment | one read before the release is published; then one every 30 seconds for up to 30 minutes |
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

## Galaxy collections

| Field | Rule |
|---|---|
| file | `ansible/requirements.yml` |
| each entry | a `name` and an exact `version`; a range, a missing version or a git source without a commit fails (FR-024) |
| today | `collections: []`: the roles use `ansible.builtin` only (research §13) |

## Image pins

| Field | Rule |
|---|---|
| files | the roles' Quadlet files (`*.container`, `*.pod`, `*.build`, `*.image`) and `ansible/roles/release_pull/files/Containerfile` |
| each image | every `Image=` and `FROM` names a tag and `@sha256:<digest>`; an `Image=` naming a `.build` unit is exempt, since that image is built on the server (FR-024; research §13) |
| each download | every `ADD` of a URL carries `--checksum=sha256:<digest>` (FR-024; research §23) |

## Verification record

One scenario proven by a command (FR-052).

| Field | Rule |
|---|---|
| scenario | the story and the scenario number of [spec.md](spec.md) |
| date | YYYY-MM-DD |
| command | as run |
| result | the lines of the output that show the result |
| place | [verification.md](verification.md) for a check made from outside (GitHub, the live site); the private inventory repository, with the whole output, for a check made inside the server |
