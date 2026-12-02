# Contract: the publication

The interface between CI and the server, and the check that closes it (ADR-0004; `docs/decisions.md`, *Release provenance*, *Post-publication check*). The server and feature 004-nothing-ships-broken, which reads the pages of the highest-numbered release, depend on these names.

## The workflow

`.github/workflows/publish.yml`.

| Item | Value |
|---|---|
| triggers | `push` to `main`; `workflow_dispatch` |
| condition | every job runs only when `github.ref` is `refs/heads/main` |
| environment | `production`, limited to `main`, with the site's address |
| concurrency | group `publish`, `cancel-in-progress: false`, `queue: max` |
| workflow permissions | `contents: read` |
| release job permissions | `contents: write`, `id-token: write`, `attestations: write` |
| cache | none: `cache-mode: none` at the workflow level, no `actions/cache`, and `package-manager-cache: false` |
| timeouts | on every job; the check job's covers its 30 minutes |

## The jobs, in order

1. **release**: read and record the live `version.json`; check out without persisted credentials; set up Node from `.node-version`; `npm ci`; build with `SITE_VERSION=v<run number>`, without the placeholder escape; pack and write the digests; sign the attestation; create the draft, upload the three files, publish. On a failure before publishing, delete the draft.
2. **check**: read the live `version.json` every 30 seconds for up to 30 minutes, recording each read; then request a nonexistent URL under `/pt-br/` and under `/en/`.

## The release

| Asset | Content |
|---|---|
| `site-v<N>.tar.gz` | the whole build, paths relative to the site's root |
| `SHA256SUMS` | `<sha256>  <path>`, one line per file of the site, sorted by path |
| `site-v<N>.sigstore.json` | the Sigstore bundle of the provenance attestation; subjects: the archive and `SHA256SUMS` |

Tag `v<N>`, `N` the run number; title `v<N>`; target the run's commit. Published only after the three assets are attached.

## The check's record

One line per read in the job's log and summary:

```text
<time UTC>  version=<value>  cf-ray=<value>  cf-cache-status=<value>
```

| Result | Meaning |
|---|---|
| pass | the tag appeared, and both nonexistent URLs answered 404 with their language's "not found" page |
| fail | the tag did not appear within 30 minutes, or a nonexistent URL answered anything else; GitHub notifies the owner |
