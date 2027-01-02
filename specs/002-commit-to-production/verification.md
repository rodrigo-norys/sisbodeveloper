# Verification: Commit to production

The record of each scenario of [spec.md](spec.md) proven by a command on GitHub, in Cloudflare or on the live site (FR-052). The gate's own checks are not recorded here: their suites are their record.

Each entry: the scenario, the date, the command as run and the lines of the output that show the result. No entry holds a token, an account or zone identifier, or an address, machine name or network of an infrastructure.

An entry dated before 2027-01-02 cites its scenario as the spec numbered it then, with the site on a dedicated server; stories 4, 5 and 6 changed that day (ADR-0022, ADR-0023). Its checks made inside the server stay in the owner's private repository.

## Entries

### Story 2 — the throwaway PR of T053

Scenarios 1, 3, 5, 6 and 8 share one sample: branch `t053-proof`, never merged, with one commit the owner made by hand with `git commit --no-verify`, and PR #7, closed after the proof and its branch deleted. The commit, `4f0cdb1`, rebased as `76f01c5` after #8, added `.github/workflows/t053-proof.yml` — triggered only by `workflow_dispatch`, so it never ran — with `uses: actions/checkout@v7` and `run: echo "${{ github.event.pull_request.title }}"`, and `lodash` 4.17.20 as a development dependency.

### Story 2, scenario 1 — the merge of a PR with a red gate is refused

- **Date:** 2026-12-07, by the owner, on PR #7 (T053).
- **Command:** the PR's merge box, after CI.
- **Result:** `Some checks were not successful — 1 failing`, `verify / gate (pull_request) Failing`, *Required*; the *Squash and merge* button disabled.

### Story 2, scenario 2 — a direct push to `main` is refused, the owner's included

- **Date:** 2026-12-07, by the owner, in their own terminal (T053).
- **Sample:** a commit outside any PR, built on `main` without moving a branch: `git commit-tree -p origin/main -m "chore(t053): a direct push to main, refused" "origin/main^{tree}"`, which gave `7cbe459`.
- **Command:** `git push origin 7cbe4597d06c9462b9ea1d1c7a5eb04c8ac6e6ed:refs/heads/main`.
- **Result:** refused, on each of the ruleset's rules:

  ```text
  remote: error: GH013: Repository rule violations found for refs/heads/main.
  remote: - Changes must be made through a pull request.
  remote: - 3 of 3 required status checks are expected.
  remote: - Code scanning is waiting for results from CodeQL for the commit 7cbe459.
   ! [remote rejected] 7cbe4597d06c9462b9ea1d1c7a5eb04c8ac6e6ed -> main (push declined due to repository rule violations)
  ```

- **Also:** `git push origin t053-proof:main`, the head of PR #7, was refused with `Required status check "gate" is failing.`

### Story 2, scenario 3 — a PR that brings a dependency with a known vulnerability is rejected

- **Date:** 2026-12-07, on PR #7's CI, by the owner (T053).
- **First result, a defect:** `dependency-review` passed — `Dependency review did not detect any vulnerable packages with severity level "low" or higher.` —, though `gh api repos/rodrigo-norys/sisbodeveloper/dependency-graph/compare/7234b4d…4f0cdb1` reported the change as `"scope":"development"` with `GHSA-35jh-r3h4-6jhm high`, `GHSA-r5fr-rjxr-66jc high`, `GHSA-29mw-wpgm-hmr9 moderate` and `GHSA-xxjr-mmjv-4gpg moderate`. The action's `fail-on-scopes` defaults to `runtime` (`src/schemas.ts` at the pinned v5.0.1), and every npm package of this project is a development dependency.
- **Fix:** PR #8, `ebbc039`, sets `fail-on-scopes: runtime, development, unknown` ([research.md](research.md) §9).
- **Command:** PR #7 rebased onto `ebbc039` and pushed; its CI ran again.
- **Result:** `dependency-review` failed:

  ```text
  package-lock.json » lodash@4.17.20 – Command Injection in lodash (high severity)
  package-lock.json » lodash@4.17.20 – lodash vulnerable to Code Injection via `_.template` imports key names (high severity)
  package-lock.json » lodash@4.17.20 – Regular Expression Denial of Service (ReDoS) in lodash (moderate severity)
  package-lock.json » lodash@4.17.20 – Lodash has Prototype Pollution Vulnerability in `_.unset`, `_.omit`, and `_.pullAt` functions (moderate severity)
  Error: Dependency review detected vulnerable packages.
  ```

  The PR was then closed without merging.

### Story 2, scenario 4 — the push of a secret is blocked

- **Date:** 2026-12-07, by the owner, in their own terminal, on `t053-proof` (T053).
- **Sample:** a fake token built at run time in the classic personal access token format, `ghp_`, 30 random base62 characters and their CRC32 in 6 base62 characters, 40 in all; never a live credential. Written to `t053-secret.txt` and committed with `--no-verify`, the local hook's secret check skipped, so the push itself is what is tested.
- **Command:** `git push origin t053-proof`.
- **Result:** blocked; the commit never reached GitHub, and was then dropped with `git reset --hard HEAD~1`, the link to allow the secret left unopened:

  ```text
  remote: error: GH013: Repository rule violations found for refs/heads/t053-proof.
  remote: - GITHUB PUSH PROTECTION
  remote:     - Push cannot contain secrets
  remote:       —— GitHub Personal Access Token ——————————————————————
  remote:          - commit: 325e214fac7e1fcaf45407b4249ff97f46415251
  remote:            path: t053-secret.txt:1
  ```

### Story 2, scenarios 5, 6 and 8 — a commit made without the hook is failed by the same checks in CI

- **Date:** 2026-12-07, on PR #7's CI, by the owner (T053).
- **Command:** the `gate` job's `npm run verify`, on a GitHub-hosted runner.
- **Result:** the gate failed, citing the workflow for the action pinned by tag (scenario 5) and the expression inside `run:` (scenario 6), and the dependency no accepted ADR cites; the commit had skipped the hook (scenario 8):

  ```text
  adr-dependencies  package.json:16  lodash is cited by no accepted ADR
  workflows  .github/workflows/t053-proof.yml:16  template-injection: code injection via template expansion
  workflows  .github/workflows/t053-proof.yml:13  unpinned-uses: unpinned action reference
  gate  full: 26 checks, 3 findings, 0 notices
  Error: Process completed with exit code 1.
  ```

### Story 2, scenario 7 — a fork's workflows run only after the owner's approval

- **Date:** 2026-12-07, by the owner, in their own terminal (T053).
- **Sample:** none: a fork's PR needs an account other than the owner's, so the scenario is proven by reading the setting through the API, as T053 allows.
- **Command:** `gh api repos/rodrigo-norys/sisbodeveloper/actions/permissions/fork-pr-contributor-approval`.
- **Result:** every external contributor's run waits for approval ([contracts/platform-settings.md](contracts/platform-settings.md)):

  ```json
  { "approval_policy": "all_external_contributors" }
  ```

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

### Story 5 — the sample of T083

Scenarios 1 to 4, 6, 7 and 9 to 17 were run on 2026-12-29, from 16:16 UTC, on the owner's machine, with `curl` 8.18.0, against the live release `v8`. In the commands, `$site` is `https://sisbodeveloper.com.br`, and `curl -sSI` prints only the headers.

### Story 5, scenario 1 — the root redirects to the Portuguese home

- **Date:** 2026-12-29 (T083).
- **Command:** `curl -sSI $site/`.
- **Result:** the redirect goes to an HTTPS address, which answers 200 (scenario 7):

  ```text
  HTTP/2 301
  location: https://sisbodeveloper.com.br/pt-br/
  ```

### Story 5, scenarios 2, 3 and 4 — a nonexistent URL answers 404 in the language of its prefix, Portuguese when there is none

- **Date:** 2026-12-29 (T083).
- **Command:** `curl -sS -o page -w '%{http_code}' $site<path>` for each path, then `grep` of the page's title and of the brand's link.
- **Result:**

  ```text
  404 /pt-br/missing
  <title>Página não encontrada · Rodrigo Norys</title>
  <body> <a href="/pt-br/">Rodrigo Norys</a>
  404 /en/missing
  <title>Page not found · Rodrigo Norys</title>
  <body> <a href="/en/">Rodrigo Norys</a>
  404 /missing
  <title>Página não encontrada · Rodrigo Norys</title>
  <body> <a href="/pt-br/">Rodrigo Norys</a>
  ```

### Story 5, scenario 5 — not yet provable

- **Date:** 2026-12-29 (T083).
- **Result:** no command proves it yet, because `v8` has no page that exists only in Portuguese: its pages are the home and the "not found" page, each in both languages. Scenario 3 shows that a missing URL with the English prefix gets the English "not found" page. The first page published only in Portuguese gives the sample, and its proof is recorded here.

### Story 5, scenario 6 — no nonexistent URL answers 200

- **Date:** 2026-12-29 (T083).
- **Command:** `curl -sS -o /dev/null -w '%{http_code}' $site<path>` for each path.
- **Result:** the "not found" page's own address answers 404 too:

  ```text
  404 /x
  404 /x/
  404 /pt-br/x/
  404 /en/x/
  404 /en/x.html
  404 /_astro/x.js
  404 /version.json/x
  404 /en/404/
  404 /wp-login.php
  ```

### Story 5, scenario 7 — every page carries the web server's headers

- **Date:** 2026-12-29 (T083).
- **Command:** `curl -sSI $site<path>` for `/pt-br/`, `/en/`, `/en/missing`, `/version.json` and `/robots.txt`.
- **Result:** the five answers carry the same three values, with no `must-revalidate`, `proxy-revalidate` or `s-maxage`:

  ```text
  cache-control: public, max-age=0
  permissions-policy: camera=(), microphone=(), geolocation=()
  referrer-policy: strict-origin-when-cross-origin
  ```

### Story 5, scenario 9 — HTTP redirects to HTTPS

- **Date:** 2026-12-29 (T083).
- **Command:** `curl -sSI http://sisbodeveloper.com.br/`.
- **Result:**

  ```text
  HTTP/1.1 301 Moved Permanently
  Location: https://sisbodeveloper.com.br/pt-br/
  ```

### Story 5, scenario 10 — TLS 1.1 is refused

- **Date:** 2026-12-29 (T083).
- **Command:** `curl -sS --tlsv1.1 --tls-max 1.1 --ciphers 'DEFAULT:@SECLEVEL=0' $site/pt-br/`, the cipher list letting the client offer TLS 1.1; then `--tls-max 1.2` and `--tlsv1.3`.
- **Result:** the refusal is the alert the edge sends, not the client's own limit; 1.2 and 1.3 are accepted:

  ```text
  curl: (35) TLS connect error: error:0A00042E:SSL routines::tlsv1 alert protocol version
  tls 1.1 exit 35
  tls 1.2 200
  tls 1.3 200
  ```

### Story 5, scenario 11 — the DNSSEC chain is valid

- **Date:** 2026-12-29 (T083).
- **Command:** `dig +dnssec sisbodeveloper.com.br A`, `dig +short DS sisbodeveloper.com.br` and `delv sisbodeveloper.com.br A`, each asking Google Public DNS.
- **Result:** the resolver, outside Cloudflare, marks the answer as authenticated (`ad`), and `delv` validates the chain on the owner's machine:

  ```text
  status: NOERROR
  flags: qr rd ra ad;
  2371 13 2 3CE1ED86822B59DAEE33F1D0B72F981DC63A9AF793B8672993B07512 9B8F300C
  ; fully validated
  ```

### Story 5, scenario 12 — the null MX, and only Cloudflare's certificate authorities

- **Date:** 2026-12-29 (T083).
- **Command:** `dig +short MX sisbodeveloper.com.br` and `dig +short CAA sisbodeveloper.com.br`, each asking Google Public DNS.
- **Result:** the owner created the records of `letsencrypt.org`, `pki.goog` and `ssl.com`; Cloudflare adds the others on its own, with the same authorities repeated as `issuewild`:

  ```text
  0 .
  0 issue "comodoca.com"
  0 issue "digicert.com; cansignhttpexchanges=yes"
  0 issue "letsencrypt.org"
  0 issue "pki.goog; cansignhttpexchanges=yes"
  0 issue "ssl.com"
  ```

### Story 5, scenario 13 — HSTS holds 6 months, without preload

- **Date:** 2026-12-29 (T083).
- **Command:** `curl -sSI $site/pt-br/`.
- **Result:** 15,552,000 seconds are 180 days:

  ```text
  Strict-Transport-Security: max-age=15552000
  ```

### Story 5, scenario 14 — the query string is gone before the cache

- **Date:** 2026-12-29 (T083).
- **Command:** `curl -sSI "$site/pt-br/?<query>"` with three query strings never used before, each with a random number.
- **Result:** each first request comes from the cache, with the age of the copy stored without a query string, so the URL Rewrite applies before the cache ([research.md](research.md) §17):

  ```text
  ?first=11650 Age: 710 cf-cache-status: HIT
  ?second=3709 age: 711 cf-cache-status: HIT
  ?utm_source=x&third=25374 Age: 711 cf-cache-status: HIT
  ```

### Story 5, scenarios 15 and 16 — each delivered file is the build's, `robots.txt` included

- **Date:** 2026-12-29 (T083).
- **Command:** `curl -sSL` of `site-v8.tar.gz` from the release, unpacked; then `curl -sS -o page $site<path>` and `cmp` of each one against the build's file.
- **Result:** byte for byte the same, so the edge added no script and no `robots.txt` rule:

  ```text
  identical /pt-br/
  identical /en/
  identical /pt-br/missing
  identical /en/missing
  identical /robots.txt
  identical /version.json
  User-agent: *
  Allow: /
  ```

### Story 5, scenario 17 — LinkedIn's bot receives the page

- **Date:** 2026-12-29, by the owner, on LinkedIn's Post Inspector (T083).
- **Command:** *Post Inspector → Inspect*, with `https://sisbodeveloper.com.br/pt-br/`; and `curl -sS -A 'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)' $site/pt-br/`, compared with the build's file.
- **Result:** LinkedIn's own bot fetched the page in one step, *206 Success*, with no challenge, and built the card with the page's title, "Rodrigo Norys"; the request with the bot's user agent answered 200 with the build's page. The inspector's two warnings ask for `og:description` and `og:image`, which the page does not have yet.

### Story 5, scenario 18 — with the web server down, Cloudflare delivers the cached copy

- **Date:** 2026-12-29, the owner stopping and starting the web server (T083).
- **Command:** `curl -sS -o /dev/null -D - $site<path>` before the stop, during it and after the start; `/en/outage-3824/` is an address that does not exist, first requested during the stop.
- **Result:** the two pages kept coming from the cache, while the address with no copy failed; the error was not stored, although the cache rule keeps such paths for 1 year:

  ```text
  before  16:16:54Z  /pt-br/ 200 age: 746 HIT   /en/ 200 age: 746 HIT
  down    16:19:11Z  /pt-br/ 200 age: 883 HIT   /en/ 200 age: 883 HIT   /en/outage-3824/ 502
  up      16:22:21Z  /pt-br/ 200 age: 1073 HIT  /en/ 200 age: 1073 HIT  /en/outage-3824/ 404 MISS
  ```

### Story 6, scenario 1 — a normal publication passes once the new version is live

- **Date:** 2026-12-29, on run #8 of `publish.yml`, from the merge of #10 (T087).
- **Command:** the `check` job's `node tools/release/check-live.mjs wait v8`, and the `release` job's first read.
- **Result:** the run ended *Success* in 4 min 52 s. The datacenter that answered `v7` from its cache answered `v8` with a `MISS`, which shows the switch and the purge; three of the nine reads of the `check` job:

  ```text
  2026-12-29T15:07:23Z  version=v7  cf-ray=a719b6d03e59a70a-DFW  cf-cache-status=HIT
  2026-12-29T15:10:54Z  version=v7  cf-ray=a719bbf71c2e66e3-DFW  cf-cache-status=HIT
  2026-12-29T15:11:24Z  version=v8  cf-ray=a719bcb3188966e3-DFW  cf-cache-status=MISS
  ```

### Story 6, scenario 2 — a version absent from the live site after 30 minutes fails the workflow

- **Date:** 2026-12-29, on run #9 of `publish.yml`, dispatched on `main` with the pull stopped on the server by the owner (T087).
- **Command:** the `check` job's `node tools/release/check-live.mjs wait v9`; and the run's jobs and steps, read with `curl -sS https://api.github.com/repos/rodrigo-norys/sisbodeveloper/actions/runs/52566951528/jobs`.
- **Result:** the release was published, the live site stayed on `v8`, and the check ended in failure once its 30 minutes were over:

  ```text
  release  success  2026-12-29T16:45:03Z  2026-12-29T16:45:29Z
  check    failure  2026-12-29T16:45:36Z  2026-12-29T17:15:23Z
  ```

  GitHub notified the owner of the failed run by e-mail, as the owner confirmed on the same day.

### Story 6, scenario 3 — a purge that fails leaves the live site on the previous version, and the check fails

- **Date:** 2026-12-29, on run #10 of `publish.yml`, dispatched on `main` with the purge token replaced on the server by an invalid one (T087).
- **Command:** the `check` job's `node tools/release/check-live.mjs wait v10`; the run's jobs, read as in scenario 2, on run 52579213019; and `curl -sSi https://sisbodeveloper.com.br/version.json` after the run.
- **Result:** the server installed `v10` during the check, and its purge was refused, as the private inventory repository records. The edge kept answering `v8` from its cache, and the check failed:

  ```text
  release  success  2026-12-29T17:51:39Z  2026-12-29T17:52:01Z
  check    failure  2026-12-29T17:52:07Z  2026-12-29T18:21:55Z

  2026-12-29T18:37:02Z  {"version":"v8"}  age: 12338  cf-ray: a71ae9ee2bebf744-GIG  cf-cache-status: HIT
  ```

  Three of the check's reads, the first before the install and the other two after it:

  ```text
  2026-12-29T17:52:16Z  version=v8  cf-ray=a71aa85489ad0f79-EWR  cf-cache-status=HIT
  2026-12-29T17:53:46Z  version=v8  cf-ray=a71aaa8c2f3125d1-IAD  cf-cache-status=HIT
  2026-12-29T17:59:47Z  version=v8  cf-ray=a71ab35c0b65e54b-IAD  cf-cache-status=HIT
  ```

  With the real token back and the cache purged, the live site answered `{"version":"v10"}` with a `MISS`, at 19:01 UTC.

### Story 6, scenario 5 — the check requests a nonexistent URL, and the answer is 404 with the "not found" page

- **Date:** 2026-12-29, on run #8 of `publish.yml` (T087).
- **Command:** the same step, which, once the version is live, requests a random address under `/pt-br/` and another under `/en/`, and exits with 1 unless each answers 404 with the page of its language.
- **Result:** the step ended with no failure line, and the job *Success*. Story 5's scenarios 2 and 3 show the two pages.

## The move to Cloudflare Workers

Read on 2027-01-02, over run #16 of `publish.yml` (53326263262), started by the merge of PR #19, which published and deployed `v16` (T112). The release was downloaded with `gh release download v16` and unpacked by `tools/release/unpack.mjs`, and the answers were read with `curl`. Scenario 5 of story 5 still waits for the first page that exists only in Portuguese.

### Story 4, scenario 1 — the deploy job deploys the files of the release, with no build of its own

- **Command:** `gh run view 53326263262 --log`, the `deploy` job's lines; and the SHA-256 of each file served, against the same file of the release.
- **Result:** the job has no build step, and the site serves the release's bytes:

  ```text
  16:41:34Z  v16 verified and unpacked into dist
  16:41:36Z  Success! Uploaded 1 file (6 already uploaded)

  same /en/          2fbb2c43ecc006c4
  same /pt-br/       131cb4c5b6dffad3
  same /robots.txt   16ceb5ee3e0dc13a
  same /version.json 98e2f2352da43cfb
  ```

### Story 4, scenarios 5 and 6, and story 6, scenario 3 — an old run started again deploys nothing, and the live site carries on

- **Command:** with `v17` released, the owner started the `deploy` job of `v16`'s run again (53326263262, attempt 2); then `gh run view 53326263262 --log-failed`, the run's jobs, and `curl -sS -i https://sisbodeveloper.com.br/version.json`.
- **Result:** the job stopped before downloading anything, the check did not run, the run failed, and the site stayed on `v17`. The notice of a failed run is the one story 6's scenario 2 records:

  ```text
  16:52:49Z  v16 is not the newest release, v17: nothing deployed
  deploy  failure    check  skipped

  2027-01-02T16:56:23Z  {"version":"v17"}  cf-ray: a73b4bfa1a146e83-GIG  cf-cache-status: HIT
  ```

### Story 4, scenario 7 — the deploy token is refused on the DNS records and on the zone's settings

- **Command:** `curl` on Cloudflare's API, run by the owner at 2027-01-02T16:55:51Z with a temporary token created with the deploy token's scope and permission, since GitHub does not show a stored secret: `GET /accounts/<account>/tokens/verify`, `GET /zones/<zone>/dns_records` and `GET /zones/<zone>/settings/ssl`. Reading is refused, so changing was not tried.
- **Result:**

  ```text
  token is active   HTTP 200  This API Token is valid and active
  DNS records       HTTP 403  code 10000, Authentication error
  zone settings     HTTP 403  code 9109, Unauthorized to access requested resource
  ```

### Story 4, scenario 8 — no workflow of a pull request receives the deploy token

- **Command:** `grep -n 'secrets\.' .github/workflows/*.yml`.
- **Result:** the token is named only in the last step of `publish.yml`'s `deploy` job, and that workflow runs only on `main`:

  ```text
  publish.yml:124:  CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
  publish.yml:125:  CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
  ```

### Story 4, scenario 9 — the rollback puts the chosen version live at once

- **Command:** the owner's *Rollback* in the Worker's *Deployments*, from `v16` to the version before it, deployed by hand with the files of `v15`; then `curl -sS -i https://sisbodeveloper.com.br/version.json`.
- **Result:** the domain answers the earlier version, with no build, no new release and no purge; then run #17 (53327278358), started by the merge of PR #20, put the newest version live over it (T113):

  ```text
  2027-01-02T16:45:57Z  {"version":"v15"}  cf-ray: a73b3cb07a5c22f3-GIG  cf-cache-status: HIT
  2027-01-02T16:46:01Z  {"version":"v15"}  cf-ray: a73b3ccb0cd32d9d-GIG  cf-cache-status: HIT

  2027-01-02T16:49:20Z  version=v15  cf-ray=a73b41a46b3715d4-SJC  cf-cache-status=HIT
  2027-01-02T16:50:21Z  version=v17  cf-ray=a73b43255c9aa22a-MSP  cf-cache-status=MISS
  ```

### Story 4, scenario 10 — the deploy leaves the domain attached and the `workers.dev` address off

- **Command:** the `deploy` job's log; `curl -s https://sisbodeveloper.com.br/version.json`; and the same path on the Worker's `workers.dev` address.
- **Result:** `No targets deployed for sisbodeveloper` in the log; `{"version":"v16"}` on the domain; `404`, `error code: 1042` on `workers.dev`.

### Story 5, scenarios 1 to 4, 6, 8 and 9 — the redirects and the "not found" pages

- **Command:** `curl -s -o <file> -w '%{http_code} %{redirect_url}'` on each address, and `cmp` of each 404's body with the release's pages.
- **Result:**

  ```text
  /                                    301  https://sisbodeveloper.com.br/pt-br/
  http://sisbodeveloper.com.br/        301  https://sisbodeveloper.com.br/pt-br/
  /pt-br/missing/                      404  404.html
  /en/missing/                         404  en/404.html
  /missing/                            404  404.html
  /404, /404/, /404.html               302  https://sisbodeveloper.com.br/pt-br/
  /en/404, /en/404/, /en/404.html      302  https://sisbodeveloper.com.br/en/
  ```

### Story 5, scenarios 7 and 13 — the headers

- **Command:** `curl -s -o /dev/null -D -` on `/pt-br/` and `/en/missing/`.
- **Result:** the same on both. This release has no file under `/_astro/`, so its year-long `Cache-Control` is read only by the gate, in `tests/site/answers.test.mjs`:

  ```text
  cache-control: public, max-age=0
  permissions-policy: camera=(), microphone=(), geolocation=()
  referrer-policy: strict-origin-when-cross-origin
  strict-transport-security: max-age=15552000
  x-content-type-options: nosniff
  ```

### Story 5, scenarios 14 to 17 — the answer is the build's file, whoever asks

- **Command:** the SHA-256 of `/pt-br/` with and without `?utm=x&a=1`; the comparison of story 4's scenario 1; and `curl -A 'LinkedInBot/1.0 …'` on `/pt-br/`, with `cmp` against the release.
- **Result:** the same digest with the query string; `/pt-br/`, `/en/` and `robots.txt` identical to the release; and `200`, identical, for LinkedIn's bot.

### Story 5, scenario 18, and story 6, scenarios 1 and 4 — the new version answers with no purge

- **Command:** the reads the `release` and `check` jobs wrote to the run's log and summary.
- **Result:** the edge held `v15`; the first read after the deploy gave `v16`, and the run ended in *Success*:

  ```text
  2027-01-02T16:40:44Z  version=v15  cf-ray=a73b350f68403958-IAD  cf-cache-status=HIT
  2027-01-02T16:41:52Z  version=v16  cf-ray=a73b36b68ba30fd5-YUL  cf-cache-status=MISS
  ```

### Story 6, scenario 5 — the check requests a nonexistent URL, and the answer is 404 with the "not found" page

- **Command:** the `check` job's `node tools/release/check-live.mjs wait v16`, which, once the version is live, requests a random address under each prefix.
- **Result:** the step ended with no failure line, and the job *Success*.
