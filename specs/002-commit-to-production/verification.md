# Verification: Commit to production

The record of each scenario of [spec.md](spec.md) proven by a command from outside the server — on GitHub or on the live site (FR-052). The checks made inside the server are recorded only in the owner's private inventory repository, with the whole output. The gate's own checks are not recorded here: their suites are their record.

Each entry: the scenario, the date, the command as run and the lines of the output that show the result. No entry holds an address, machine name, network or identifier of the infrastructure.

## Entries

### Story 2, scenario 11 — a Python package published less than 7 days ago is refused

- **Date:** 2026-12-04, at 16:01 UTC, on the owner's machine (T038).
- **Sample:** a requirements file built at run time, naming `uv==0.13.13` with its wheel's SHA-256; PyPI lists that wheel's upload at 2026-12-04T15:13Z, less than an hour before. The install ran in a new virtual environment, with pip raised by hash from `requirements/pip.txt`.
- **Command:** `pip install --dry-run --require-hashes --only-binary :all: --uploaded-prior-to P7D --requirement young.txt`, the flags `tools/python/install.sh` uses for the tools, which CI runs.
- **Result:** exit 1. The versions pip still saw ended at `0.13.10`:

  ```text
  ERROR: Could not find a version that satisfies the requirement uv==0.13.13 (from versions: 0.0.5, …, 0.13.9, 0.13.10)
  ERROR: No matching distribution found for uv==0.13.13
  ```

- **Control:** the same command without `--uploaded-prior-to P7D` printed `Would install uv-0.13.13` and exited 0.

### Story 3, scenario 1 — a merge produces a new release with a higher number

- **Date:** 2026-12-07, at 16:12 UTC and, for `v3`, at 16:40 UTC, on the owner's machine (T060).
- **Sample:** PR #4, squash-merged into `main` as `d9449ea` and published by run #2; PR #5, merged as `1948ea2` and published by run #3. Run #1, before the repository was public, failed at the attestation and published nothing.
- **Command:** `gh release list --repo rodrigo-norys/sisbodeveloper --json tagName,isDraft,isImmutable,publishedAt` and `git ls-remote origin 'refs/tags/v*'`.
- **Result:** two releases, each published and immutable, each tag on the merge commit that started its run:

  ```text
  {"isDraft":false,"isImmutable":true,"publishedAt":"2026-12-07T15:50:09Z","tagName":"v2"}
  {"isDraft":false,"isImmutable":true,"publishedAt":"2026-12-07T16:37:14Z","tagName":"v3"}
  d9449ea27db499ff845f66c847ef4fdda53646e2	refs/tags/v2
  1948ea246b922a42d89ddbcd0532c8e1f851aabd	refs/tags/v3
  ```

### Story 3, scenario 2 — two merges in a row give two releases, in order, and no run is cancelled

- **Date:** 2026-12-07, on GitHub's Actions page, by the owner, and on the owner's machine (T060).
- **Sample:** PR #4, merged at 15:49 UTC, started run #2; PR #5, merged at 16:36:49 UTC, started run #3.
- **Command:** *Actions → publish*, the list of runs; and the release list of scenario 1.
- **Result:** run #2 published `v2` at 15:50:09 UTC, run #3 published `v3` at 16:37:14 UTC; both runs ended *failed* — 30 min 21 s and 31 min 13 s, the `check` job waiting for a version the domain does not serve yet (T072 to T082) —, and neither ended *cancelled*.
- **Not exercised:** the queue. Run #2 had ended before PR #5 was merged, so run #3 waited behind no run; that `queue: max` keeps a pending run rests on the documentation research §11 quotes.

### Story 3, scenario 3 — an attachment of a published release cannot be replaced

- **Date:** 2026-12-07, by the owner, in their own terminal (T060).
- **Sample:** `v2`'s `SHA256SUMS`, downloaded from the release itself, so an unexpected success would change no byte.
- **Command:** `gh release upload v2 SHA256SUMS --clobber --repo rodrigo-norys/sisbodeveloper`.
- **Result:** refused at the deletion `--clobber` makes first:

  ```text
  HTTP 422: Validation Failed (https://api.github.com/repos/rodrigo-norys/sisbodeveloper/releases/assets/846250593)
  Cannot delete asset from an immutable release
  ```

- **Control:** `gh release view v2 --json isImmutable,assets` afterwards showed the three attachments with the digests they had before, `SHA256SUMS` at `sha256:f5820afa72d089e9b594c6c41c8ae301289e5d0b3cca26a10c62919352d96686`.

### Story 3, scenario 4 — a release's `version.json` carries its tag

- **Date:** 2026-12-07, on the owner's machine (T060).
- **Command:** `gh release download v2` (then `v3`), `tar -xzOf site-v2.tar.gz version.json`, and, unpacked, `sha256sum --check --strict SHA256SUMS`.
- **Result:** each archive's `version.json` holds its own tag, and every one of its 7 files matches `SHA256SUMS`:

  ```text
  {"version":"v2"}
  {"version":"v3"}
  ```

### Story 3, scenario 5 — the attestation confirms the repository, the workflow, the branch and the runner

- **Date:** 2026-12-07, on the owner's machine, with `gh` 2.102.0 and the trust root fetched from GitHub's TUF repository (T060).
- **Command:** for `site-v2.tar.gz` and `SHA256SUMS`, then for `v3`'s two: `gh attestation verify <file> --bundle site-v2.sigstore.json --repo rodrigo-norys/sisbodeveloper --signer-workflow rodrigo-norys/sisbodeveloper/.github/workflows/publish.yml --source-ref refs/heads/main --deny-self-hosted-runners --format json`.
- **Result:** exit 0 for all four files; the certificate carries the repository's and its owner's numeric identifiers, the ones `release_pull` holds:

  ```text
  "sourceRepositoryIdentifier": "1483937049",
  "sourceRepositoryOwnerIdentifier": "77291261",
  "sourceRepositoryRef": "refs/heads/main",
  "buildSignerURI": "https://github.com/rodrigo-norys/sisbodeveloper/.github/workflows/publish.yml@refs/heads/main",
  "runnerEnvironment": "github-hosted",
  ```

### Story 3, scenario 6 — the publication workflow dispatched from another branch does not run

- **Date:** 2026-12-07, by the owner, on GitHub's Actions page (T060).
- **Command:** *Actions → publish → Run workflow*, branch `002-commit-to-production`, at `ef5fbd5`.
- **Result:** run #4, `on: workflow_dispatch`, ended *Skipped* in 2 s, with `release` and `check` both skipped; `gh release list` afterwards still listed only `v2` and `v3`.

### Story 3, scenario 7 — a publication run restores no cache

- **Date:** 2026-12-07, by the owner, on the log of run #3's `release` job (T060).
- **Command:** the log of the steps `actions/setup-node` and `npm ci`.
- **Result:** `setup-node` took Node from the runner's own tool directory and printed no cache line; `npm ci` downloaded every package:

  ```text
  Resolved .node-version as 26.13.1
  Found in cache @ /opt/hostedtoolcache/node/26.13.1/x64
  added 281 packages, and audited 282 packages in 5s
  ```

  The first two lines are the runner's preinstalled Node, not GitHub's Actions cache: no `Cache restored` line appears, as `package-manager-cache: false` and `cache-mode: none` set.

### Research §11, the open point — a draft's tag

- **Date:** 2026-12-07, on the log of run #3's `release` job and on the owner's machine (T060).
- **Command:** the log of the step that runs `gh release create "$TAG" --draft …`; and, from the owner's machine, `git ls-remote` of `refs/tags/v3` and `gh api repos/rodrigo-norys/sisbodeveloper/releases` every second while run #3 ran, each change written with its time.
- **Result:** the draft had no tag — the URL `gh` printed names an untagged release —, and the tag appeared together with the published release:

  ```text
  https://github.com/rodrigo-norys/sisbodeveloper/releases/tag/untagged-058d6a2e28582b5f0946
  2026-12-07T16:32:18.290Z  tag=absent releases=[v2|draft=false|immutable=true]
  2026-12-07T16:37:14.306Z  tag=1948ea246b92 releases=[v3|draft=false|immutable=true v2|draft=false|immutable=true]
  ```

- **Not measured:** whether a deleted draft's name can be reused — no draft has been deleted. Since a draft does not take the tag, its deletion frees no tag name; that is a deduction, not a measurement.
