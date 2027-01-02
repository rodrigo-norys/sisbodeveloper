# Contract: the publication

The path from a merge to the Worker, and the check that closes it (ADR-0023; `docs/decisions.md`, *Release provenance*, *Post-publication check*). Features 003-hardened-monitored-server and 004-nothing-ships-broken, which read the highest-numbered release, depend on these names.

## The workflow

`.github/workflows/publish.yml`.

| Item | Value |
|---|---|
| triggers | `push` to `main`; `workflow_dispatch` |
| condition | every job runs only when `github.ref` is `refs/heads/main` |
| environment | `production`, limited to `main`, with the site's address |
| concurrency | group `publish`, `cancel-in-progress: false`, `queue: max` |
| workflow permissions | `contents: read` |
| secrets | `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, given only to the deploy job's last step |
| release job permissions | `contents: write`, `id-token: write`, `attestations: write` |
| cache | none: `cache-mode: none` at the workflow level, no `actions/cache`, and `package-manager-cache: false` |
| timeouts | on every job; the check job's covers its 30 minutes |

## The jobs, in order

1. **release**: read and record the live `version.json`; check out without persisted credentials; set up Node from `.node-version`; `npm ci`; build with `SITE_VERSION=v<run number>`, without the placeholder escape; pack and write the digests; sign the attestation; create the draft, upload the three files, publish. On a failure before publishing, delete the draft.
2. **deploy**, in the `production` environment, with read-only permissions: check out without persisted credentials; `npm ci`; fail when the tag is not the highest-numbered release; download the release; verify and unpack it with `tools/release/unpack.mjs`; `wrangler deploy`, labeling the version with the tag. It builds nothing.
3. **check**, after the deploy: read the live `version.json` every 30 seconds for up to 30 minutes, recording each read; then request a nonexistent URL under `/pt-br/` and under `/en/`.

## The release

| Asset | Content |
|---|---|
| `site-v<N>.tar.gz` | the whole build, paths relative to the site's root |
| `SHA256SUMS` | `<sha256>  <path>`, one line per file of the site, sorted by path |
| `site-v<N>.sigstore.json` | the Sigstore bundle of the provenance attestation; subjects: the archive and `SHA256SUMS` |

Tag `v<N>`, `N` the run number; title `v<N>`; target the run's commit. Published only after the three assets are attached.

## The release check

`node tools/release/unpack.mjs <release directory> <tag> <output directory>`, with `GITHUB_REPOSITORY`, `GITHUB_REPOSITORY_ID` and `GITHUB_REPOSITORY_OWNER_ID` from the run. In this order, stopping at the first failure, with exit code 1 and the reason:

1. the attestation of the archive and of `SHA256SUMS`, through the attached bundle: the repository, the publication workflow, the main branch, a GitHub-hosted runner and both numeric identifiers;
2. the archive, unpacked into a folder that did not exist;
3. every file in `SHA256SUMS`, with its digest, and none outside it;
4. `version.json`, holding the tag.

## The Worker's answers

| Request | Status | Answer |
|---|---|---|
| a file of the release | 200 | the file |
| a nonexistent path under `/en/` | 404 | `en/404.html` |
| a nonexistent path under `/pt-br/`, or with no prefix | 404 | `404.html`, in Portuguese |
| `/404` or `/en/404`, with a slash or `.html` too | 302 | that language's home |

Every answer carries `Referrer-Policy: strict-origin-when-cross-origin` and `Permissions-Policy: camera=(), microphone=(), geolocation=()`. `Cache-Control`: `public, max-age=31536000, immutable` under `/_astro/`, `public, max-age=0` elsewhere. `public/_headers` and `public/_redirects` hold them, and `tests/site/answers.test.mjs` reads each one in the gate.

## The check's record

One line per read in the job's log and summary:

```text
<time UTC>  version=<value>  cf-ray=<value>  cf-cache-status=<value>
```

| Result | Meaning |
|---|---|
| pass | the tag appeared, and both nonexistent URLs answered 404 with their language's "not found" page |
| fail | the tag did not appear within 30 minutes, or a nonexistent URL answered anything else; GitHub notifies the owner |
