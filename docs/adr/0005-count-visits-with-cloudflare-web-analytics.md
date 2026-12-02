# ADR-0005 — Visits are counted with Cloudflare Web Analytics, without the owner's

- **Status:** accepted
- **Date:** 2026-10-20
- **Supersedes:** none
- **Affected requirements:** [002 FR-049](../../specs/002-commit-to-production/spec.md#functional-requirements), [004 FR-011](../../specs/004-nothing-ships-broken/spec.md#functional-requirements), [004 FR-012](../../specs/004-nothing-ships-broken/spec.md#functional-requirements), [003 FR-019](../../specs/003-hardened-monitored-server/spec.md#functional-requirements) to [003 FR-023](../../specs/003-hardened-monitored-server/spec.md#functional-requirements)

## Context

The visit count is a diagnostic, outside the success criterion: it separates "nobody arrived" from "they arrived and did not look". The owner checks visits by page, by referring host and by day ([003 FR-019](../../specs/003-hardened-monitored-server/spec.md#functional-requirements)) — Web Analytics logs no query string, so the source of a visit is the host its browser reports —, without counting the owner's own, which would inflate the number ([003 FR-020](../../specs/003-hardened-monitored-server/spec.md#functional-requirements); `R-07`). The site has no program on the server that generates pages (`architecture.md` §4), reaches the visitor through Cloudflare (`ADR-0003`), and only what the build wrote goes live: the page is delivered as built, and a script added on delivery does not run ([002 FR-049](../../specs/002-commit-to-production/spec.md#functional-requirements) and [004 FR-012](../../specs/004-nothing-ships-broken/spec.md#functional-requirements)). The same Cloudflare account holds other domains.

## Decision

Visits are counted with Cloudflare Web Analytics, registered as its own site for `sisbodeveloper.com.br` only, in its manual setup (**Enable with JS Snippet installation**), with the counting script included by the build — not injected by Cloudflare, whose automatic setup the Free plan turns on by default. The site does not load that script in a browser marked as the owner's: the mark is set in each browser by opening the site's URL with the marking parameter, and lasts until the browser's data is cleared — in Safari, after 7 days of use without interaction with the site. The number is read as a floor of the visitors who ran the counter, by page, by referring host and by day, with the filter that excludes bots (Exclude Bots), which brings it closer to real visitors without promising to remove every bot, and within the 7 days in which Cloudflare stores the data without sampling — a reading can still be sampled by its filters and volume, and the GraphQL API's `sampleInterval` field shows the level applied —: without the filter, bots that run script enter the count, and data older than 7 days is an estimate.

**Weight it adds:** about 10 KB on a visit's first page, the counter's script with gzip (31.9 KB uncompressed, measured on 2026-11-27), loaded from Cloudflare and kept by the browser for a day, and its reports; nothing on disk or in the build ([003 research §10](../../specs/003-hardened-monitored-server/research.md#10-the-visit-counter-fr-019-to-fr-023)).

**What the platform would do instead:** Cloudflare's edge traffic analytics, with no script and filters by path, referring host and query string, but from the Pro plan up; on the Free plan, the server's access log, which needs no script but misses what Cloudflare delivers from its cache and mixes people with bots.

## Rejected alternatives

### A third-party counting service (Plausible, GoatCounter and the like)

**Why it was considered:** counts by page and by source — the referring host and the link's campaign parameters, which Web Analytics does not log —, with a ready-made dashboard; GoatCounter also serves its script by version, with `integrity`, and an image that counts without script.
**Why it was rejected:** one more service and one more account to maintain, on top of Cloudflare, which already delivers the site.

### An in-house counter, in a function with storage

**Why it was considered:** a function in front of Cloudflare's cache would see every visit, without script, including those who do not run script — and, like the access log, the bots.
**Why it was rejected:** code and storage to maintain, for a number that only serves as a diagnostic.

### The server's access log

**Why it was considered:** it counts every request that reaches the server, without script.
**Why it was rejected:** it mixes people with bots, search engines and the bot that builds the LinkedIn post card, and requires separating them by the user agent each request declares; what Cloudflare delivers from the cache never even reaches the server.

## Consequences

**Becomes possible:** checking visits by page, by referring host and by day, with no counting server and at no cost; leaving the owner's visits out, browser by browser.

**Becomes hard or impossible:** counting those who do not run script or block the counter — and a visitor with a common ad blocker is not counted, since those blockers block the beacon —; having the exact number after 7 days, because Cloudflare keeps the data without sampling for 7 days, then aggregates it by sampling, and keeps it for six months (Web Analytics documentation, FAQ, updated on 2026-07-14). The script comes from a Cloudflare domain and changes when Cloudflare updates it — its changelog records each update afterwards —, because Cloudflare does not pin its version, and, included by the build, does not accept `integrity`: the page runs a version the build did not check. Automatic injection would bring `integrity`, but would alter the HTML on delivery ([002 FR-049](../../specs/002-commit-to-production/spec.md#functional-requirements)) and would also load the script in the owner's browser.

**What must change with it:** Web Analytics is set, for this domain only, to the manual setup (**Enable with JS Snippet installation**), with the script included by the build: the Free plan turns the automatic setup on by default, and this setting turns the counter's injection off ([002 platform settings](../../specs/002-commit-to-production/contracts/platform-settings.md); `decisions.md`, *Cloudflare, what stays off*); the site stores the mark of the owner's browser and checks it before loading the script; the content security policy allows the counter's script by its exact address and the counter's reporting origin, the only two addresses outside the site's own (`decisions.md`, *Content security policy (CSP)*, and `R-12`).

## Reassessment trigger

Cloudflare changing what Web Analytics collects or how long it keeps it, or an owner's decision coming to depend on an exact number; or LinkedIn not showing as a referring host in the owner's test of [003 research §10](../../specs/003-hardened-monitored-server/research.md).
