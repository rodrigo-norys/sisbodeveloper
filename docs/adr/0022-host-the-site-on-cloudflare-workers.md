# ADR-0022 — The site is hosted on Cloudflare Workers, as static files with no code

- **Status:** accepted
- **Date:** 2027-01-02
- **Supersedes:** `ADR-0003`, `ADR-0008`, `ADR-0013`, `ADR-0018`, `ADR-0020`, `ADR-0021`
- **Affected requirements:** [002 FR-011](../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-032](../../specs/002-commit-to-production/spec.md#functional-requirements) to [002 FR-049](../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-053](../../specs/002-commit-to-production/spec.md#functional-requirements); [003 FR-001](../../specs/003-hardened-monitored-server/spec.md#functional-requirements) to [003 FR-012](../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-024](../../specs/003-hardened-monitored-server/spec.md#functional-requirements) to [003 FR-028](../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-030](../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-053](../../specs/003-hardened-monitored-server/spec.md#functional-requirements)

## Context

The site is static (`ADR-0001`), and its DNS, certificate, cache and visit count are already on Cloudflare (`C-01`, `ADR-0003`, `ADR-0005`), and only its registration is elsewhere, at Registro.br. Serving it from a dedicated server makes one person (`C-02`) maintain an operating system, a firewall, containers, a tunnel, their updates and their monitoring, and leaves the site depending on one machine: when it stops, a page with no copy in the cache disappears (`R-09`). The only reason recorded against managed hosting was the owner's choice of a self-administered server (`ADR-0003`; `C-08` as it stood from 2026-10-20 to 2027-01-01), which was negotiable with the owner. On 2027-01-01 the owner reversed it: "we need to change our choice about private server to host my site on cloudflare".

## Decision

The site is served by [Cloudflare Workers static assets](https://developers.cloudflare.com/workers/static-assets/): one Worker that holds the build's files and no code, attached to `sisbodeveloper.com.br` as a [Custom Domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). The response headers the site chooses come from a `_headers` file, which also replaces Workers' default `Cache-Control`, and a nonexistent URL from `not_found_handling`, set to `404-page`, both versioned in this repository; HSTS and No-Sniff stay with the domain's settings. It fits because the site needs nothing that runs on a server, and Cloudflare already stands between the site and every visitor. How each version reaches the Worker is decided in `ADR-0023`.

**What it costs:** nothing on the Free plan: "Requests to static assets are free and unlimited", with no charge for storage ([billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)), up to 20,000 files of 25 MiB each per version ([limits](https://developers.cloudflare.com/workers/platform/limits/#static-assets)).

Cloudflare's documentation cited in this record was read on 2027-01-01 and 2027-01-02.

## Rejected alternatives

### Keeping the dedicated server

**Why it was considered:** it is built and serving the site, and it shows the owner's work in administering a server.
**Why it was rejected:** the owner decided to leave it; static files do not need the maintenance it asks of one person, nor the dependence on one machine.

### Cloudflare Pages

**Why it was considered:** it is Cloudflare's other product for static sites, also with a free plan.
**Why it was rejected:** Cloudflare itself directs new sites away from it: "For new static sites and full-stack applications, start with Cloudflare Workers" ([Pages](https://developers.cloudflare.com/pages/)).

### Netlify or GitHub Pages

**Why it was considered:** both host static sites, and GitHub already holds the repository and the releases.
**Why it was rejected:** the owner chose Cloudflare, where the domain's DNS, protection and visit count already are; another host adds a provider to the path between the site and the visitor.

## Consequences

**Becomes possible:** publishing with no machine to update, protect, monitor or rebuild; no tunnel credential and no cache purge token, since each version carries its own list of files and a request is answered from the version it reaches ([static assets](https://developers.cloudflare.com/workers/static-assets/#caching-behavior)); headers that change together with the release that needs them.

**Becomes hard or impossible:**

- Cloudflare becomes the host as well as the path: a failure or a blocked account there takes the site down, with no server of the owner's behind it. The files stay portable, because there is no Worker code.
- For a few seconds after a publication or a rollback, a page and its files can come from different versions, and a page left open can ask for a file the new version no longer has ([version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)).
- A request for part of a file receives the whole file, with 200 instead of 206, which Safari can need to play video ([range requests](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests)).
- The "not found" pages' own addresses, `/404` and `/en/404`, no longer answer 404: with no code, Workers answers them with 200, so a `_redirects` rule sends each to its language's home ([redirects](https://developers.cloudflare.com/workers/static-assets/redirects/)).
- The repository no longer shows a server provisioned, hardened and monitored by its own code; that work stays in the history.

**What must change with it:**

- `C-08`, and the entries of `architecture.md`, `constraints.md`, `decisions.md`, `risks.md` and `threat-model.md` that describe the server.
- In feature 002, the requirements on the server, its web server and its cache purge, and the `server-python` check that [002 FR-011](../../specs/002-commit-to-production/spec.md#functional-requirements) requires; in feature 003, those on the firewall, the containers, the tunnel and the server's recreation; in feature 004, the contract of the content security policy and `csp-sync`, which read the header from the Ansible role; in feature 005, the browser cache the web server sets. The availability check stops looking for an origin behind the cache.
- The Ansible roles, their gate checks, their Dependabot entry and CI's `server-python` job leave the repository, the job only after it leaves the required checks of the main branch, or every PR waits for it; `ansible-core` and `ansible-lint` leave the Python tools (`ADR-0010`). `README.md` describes the new host.
- The "not found" pages: Workers serves the nearest `404.html` ([custom 404 pages](https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/#custom-404-pages)), so each language needs one where that search finds it.
- The switch itself, as Cloudflare describes [moving a live domain](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/#migrate-a-live-custom-domain). The site is first proven on the Worker's own `workers.dev` address, with the server still serving the domain: that proves the files, the headers and the "not found" pages. What depends on the domain's own settings is then proven through a temporary Worker Route on the domain, which every visitor reaches, and which is removed to go back to the server. Last, the owner attaches the Custom Domain with `wrangler`, which can replace the tunnel's record; the dashboard cannot add it over an existing CNAME record, so there the record leaves first, and the site can be unreachable until the domain is added. The server is shut down, and its credentials revoked, only after the site passes its checks on the domain.
- `ADR-0001` has a reassessment trigger this decision meets, "the build or the serving coming to depend on a Cloudflare service". Its decision stands: the output is still plain files, with no Cloudflare adapter, which another host can serve; only its sentence that the serving uses no Cloudflare service describes the previous host.
- `ADR-0017` stands too: the policy's header moves from the web server to `_headers`. Of its reasons, the difficulty of changing a header at each release no longer applies; whether Speed Brain still prefetches the pages is checked after the switch.

## Reassessment trigger

A requirement that needs code running at each request; Cloudflare charging for static assets or reducing the Free plan's limits below what the site uses; the site coming to need video that Safari must play from its own domain; or Cloudflare directing static sites to another product.
