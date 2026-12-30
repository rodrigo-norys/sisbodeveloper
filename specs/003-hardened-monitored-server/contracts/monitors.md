# Contract: the scheduled checks

The two workflows that watch the live site from outside (`docs/decisions.md`, *Availability check*, *Weekly check*; ADR-0004). Both follow [002 FR-014](../../002-commit-to-production/spec.md#functional-requirements) and pass the gate's zizmor check (FR-015), keep no state between runs and fail their run to notify the owner (research §11).

## Common shape

| Item | Value |
|---|---|
| triggers | `schedule` and `workflow_dispatch` |
| permissions | `contents: read`; the weekly check also `actions: read`, to read the workflows' state; nothing else |
| credentials | checkout without persisted credentials; the weekly check reads GitHub's API with the run's own token, read-only |
| cache | none: no `actions/cache`, and `package-manager-cache: false` |
| timeout | on the job: 5 minutes for the hourly check, which covers its three requests, and 15 for the weekly one |
| Node | from `.node-version` |
| result | exit 0 passes; exit 1 fails the run, and GitHub notifies the owner (research §11) |
| record | one line per finding in the job's log and summary; no line names the server, its network or the rate limit's value |

## `availability.yml` — every hour

`cron: '17 * * * *'`: minute 17 of every hour, off the zero minute (research §11). Runs `node tools/monitor/availability.mjs`.

| Step | Rule |
|---|---|
| request | `GET https://sisbodeveloper.com.br/_health`, no query string, redirects not followed, 20-second timeout |
| pass | status `200`; body exactly `{"version":"v<N>"}`, `N` ≥ 1; `cf-cache-status` `DYNAMIC` or `BYPASS`, the answers of a request the cache did not serve (research §6) |
| fail | any other status — `502` (the tunnel is up and the web server is not), `530` (the tunnel is down), a redirect —, no answer, another body, or another cache state, `HIT` and `STALE` included (FR-009, FR-010) |
| retry | three requests at most: the normal one; a second, 60 seconds later, when the first fails; a third, 60 seconds after that, to confirm. The run passes at the first request that passes and fails only when all three fail; every request's line is recorded |

Line:

```text
<time UTC>  status=<code|none>  version=<value|->  cf-cache-status=<value|->  cf-ray=<value|->  <pass|fail: reason>
```

## `weekly.yml` — once a week

`cron: '41 9 * * 1'`: Mondays at 09:41 UTC. Runs `npm ci`, then `node tools/monitor/weekly.mjs`. The six parts always run; the run fails when any of them fails (FR-011, FR-012, FR-016).

### 1. The live version

| Rule | Result |
|---|---|
| the live `version.json`, read through the edge like a visitor | `version=<live>` |
| the highest-numbered published release `v<N>`, from the repository's releases; drafts and the "latest" mark are not read | `highest=<tag>` |
| live below highest, and highest published 30 minutes ago or more | fail |
| live below highest, and highest published less than 30 minutes ago | pass, recorded as in the publication window (FR-013) |
| live not a published release | fail |

### 2. The scripts on each page

The release in use is the live version. Its three assets are downloaded and its attestation verified as the server does ([002 research §15](../../002-commit-to-production/research.md)), and only then unpacked into a temporary folder.

| Rule | Result |
|---|---|
| pages | every `.html` of the release except the root page, which the edge redirects; each `<lang>/404/index.html` is compared with the answer to a nonexistent URL under its prefix |
| URL of a page | `<dir>/index.html` → `/<dir>/`; `<lang>/404/index.html` → a nonexistent path under `/<lang>/`; any other `.html` → its own path |
| a page that does not answer `200` | fail: `page missing` |
| a nonexistent URL that does not answer `404` | fail: `not found page missing` |
| each `<script>` of both versions, parsed with `parse5` | identified by its resolved `src`, or by the SHA-256 of an inline script's text |
| a script on the live page that the release's page does not have | fail, naming the page and the script |
| the live `robots.txt`, byte for byte, against the release's | fail when they differ: the edge's managed `robots.txt` is on ([002 FR-049](../../002-commit-to-production/spec.md#functional-requirements)) |

### 3. The external links

| Rule | Result |
|---|---|
| links | every `a[href]` of the release's pages with an `http` or `https` address on another host, once each |
| request | `HEAD`, then `GET` when the site answers `405` or `501`; redirects followed up to 5; 20-second timeout; a plain user agent naming the check |
| `404` or `410` | broken |
| a name that does not resolve, a refused or reset connection, a TLS failure, a timeout | retried once 30 seconds later; broken if it fails again |
| any other answer — `401`, `403`, `429`, `5xx`, a status of the site's own | not checked, listed apart, without failing (FR-014) |
| `2xx` at the end of the redirects | ok |

### 4. The pinned programs

| Program | Pin, read from | Newer versions from |
|---|---|---|
| web server | the `Image=` line of `caddy.container` in `ansible/roles/web_server/`, `docker.io/library/caddy:<tag>@sha256:<digest>` | Docker Hub's tags of `library/caddy` |
| tunnel | the `Image=` line of `cloudflared.container` in `ansible/roles/tunnel/`, `docker.io/cloudflare/cloudflared:<tag>@sha256:<digest>` | Docker Hub's tags of `cloudflare/cloudflared` |
| GitHub's command line | the version in the URL of `gh`'s `ADD` in `ansible/roles/release_pull/files/Containerfile` | GitHub's releases of `cli/cli` |

| Rule | Result |
|---|---|
| image candidates | tags of the same form as the pinned one — `X.Y.Z-alpine` for Caddy, `YYYY.M.N` for cloudflared —, with `tag_last_pushed` 7 days ago or more ([002 research §1](../../002-commit-to-production/research.md)); other tags ignored |
| `gh` candidates | published releases, not drafts nor pre-releases, published 7 days ago or more |
| the newest candidate above the pin, by version number | fail, naming the program, the pin and the newer version with its date |
| the pinned tag on a digest other than the pinned one, pushed 7 days ago or more | fail, naming the image, the tag, both digests and the date: the image was rebuilt |
| a newer version or digest younger than 7 days | pass (FR-012) |
| a pin the file does not hold | fail: the check cannot run |

The jobs' base image is left out: Dependabot proposes its new digests ([002 research §9](../../002-commit-to-production/research.md)).

### 5. The scheduled checks' own health

GitHub disables a public repository's scheduled workflows after 60 days without activity, and its documentation defines neither the activity nor a warning (research §11).

| Rule | Result |
|---|---|
| the main branch's last commit 45 days old or more | fail, naming the date: a commit keeps both checks on |
| `availability.yml`'s `state`, read from the API, other than `active` | fail, naming the state |

### 6. The edge's settings

The settings of [002 contracts/platform-settings.md](../../002-commit-to-production/contracts/platform-settings.md) that the live site and public DNS show, read from outside with no token (research §7). The DNS answers come from Google Public DNS's JSON API (`https://dns.google/resolve`), a validating resolver outside Cloudflare ([ADR-0019](../../../docs/adr/0019-validate-the-domains-dnssec-through-google-public-dns.md)); a resolver or a connection that does not answer, or an answer of HTTP 429 or 502, is retried once 30 seconds later, or after the `Retry-After` of a 429 when it is longer, and then fails the part as `cannot read`.

| Setting | Read | Expected |
|---|---|---|
| root redirect | `GET https://sisbodeveloper.com.br/`, redirects not followed | `301`, `Location: https://sisbodeveloper.com.br/pt-br/` ([002 FR-045](../../002-commit-to-production/spec.md#functional-requirements)) |
| HTTPS only | `GET http://sisbodeveloper.com.br/pt-br/`, redirects not followed | a `3xx` whose `Location` is the same URL over `https` ([002 FR-046](../../002-commit-to-production/spec.md#functional-requirements)) |
| TLS 1.1 refused | a TLS connection to port 443 that offers only TLS 1.1, at OpenSSL security level 0 so that the client can offer it | the edge's `protocol version` alert; a completed handshake fails; any other error is `cannot read` ([002 FR-046](../../002-commit-to-production/spec.md#functional-requirements)) |
| HSTS | `Strict-Transport-Security` on `GET https://sisbodeveloper.com.br/pt-br/` | `max-age` of 6 months, read as 180 to 184 days, since Cloudflare gives the option in months; no `includeSubDomains`; no `preload` ([002 FR-046](../../002-commit-to-production/spec.md#functional-requirements)) |
| No-Sniff | `X-Content-Type-Options` on the same answer | `nosniff` ([002 FR-046](../../002-commit-to-production/spec.md#functional-requirements)) |
| DNSSEC | the domain's `A` query | `Status` 0 and `AD` true; any other `Status`, `AD` true included, fails ([002 FR-047](../../002-commit-to-production/spec.md#functional-requirements)) |
| CAA | the domain's `CAA` query | at least one `issue` record, and every `issue` and `issuewild` naming one of the authorities Cloudflare lists: `letsencrypt.org`, `pki.goog`, `ssl.com`, `sectigo.com` ([002 FR-047](../../002-commit-to-production/spec.md#functional-requirements)) |
| MX | the domain's `MX` query | one record of type 15, the only `MX` counted, preference 0, exchange `.` — the null MX of RFC 7505 ([002 FR-047](../../002-commit-to-production/spec.md#functional-requirements)) |
| SPF | the domain's `TXT` query | exactly one record that starts with `v=spf1`, and it is `v=spf1 -all` ([002 FR-047](../../002-commit-to-production/spec.md#functional-requirements)) |
| DMARC | `_dmarc`'s `TXT` query | a record that starts with `v=DMARC1` and holds `p=reject` ([002 FR-047](../../002-commit-to-production/spec.md#functional-requirements)) |

### Lines

```text
version  live=v12  highest=v13  published=<time UTC>  <pass|fail|in the publication window>
scripts  /pt-br/  <src or inline:sha256>  not in the release
links  /en/  <url>  broken: <status or error>
links  /en/  <url>  not checked: <status>
pins  cloudflared  pinned=<version>  newer=<version>  published=<date>
pins  caddy  tag=<tag>  pinned=<digest>  current=<digest>  pushed=<date>
health  last commit on main=<date>  <pass|fail: 45 days or more>
health  availability.yml  state=<state>  <pass|fail>
edge  <setting>  expected=<value>  found=<value|cannot read>  <pass|fail>
```

## Tests

`tools/monitor/*.test.mjs`, run by the gate's `monitor-tests` check: a local HTTP server on the loopback address plays the live site, GitHub's API, the external sites and the DNS resolver, the TLS probe is replaced by a stub that returns each outcome, and every case of the tables above, with its expected result, is built at run time. Neither suite touches the network.
