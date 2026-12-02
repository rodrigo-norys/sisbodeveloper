# ADR-0017 — The content security policy names locations, not digests

- **Status:** accepted
- **Date:** 2026-11-25
- **Supersedes:** none
- **Affected requirements:** [004 FR-011](../../specs/004-nothing-ships-broken/spec.md#functional-requirements) to [004 FR-014](../../specs/004-nothing-ships-broken/spec.md#functional-requirements)

## Context

No script the build did not produce may run in the visitor's browser, wherever it is inserted ([004 FR-012](../../specs/004-nothing-ships-broken/spec.md#functional-requirements), `R-05`). Astro writes a content security policy into each page it renders, through `security.csp`, inside `<head>` — the redirect pages it writes carry none —; measured, the element comes after every element the page writes there, and "policies in meta elements are not applied to content which precedes them" ([CSP3 §3.3](https://www.w3.org/TR/CSP3/#meta-element)), so the web server must also send the policy in the header of every response. A policy names what may run by a nonce new in each response, by the digest of each script, or by the locations scripts may come from; a page served from the edge cache cannot carry a new nonce in each response, which leaves two: by the digest of each script, the class the literature recommends — "Use a hash-based CSP for HTML pages served statically" ([web.dev](https://web.dev/articles/strict-csp)); "Strict CSPs are preferred over location-based policies" ([MDN](https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides/CSP)) —, or by the locations scripts may come from. Two facts of this site weigh on the choice:

- **The generator keeps `'self'`, and Cloudflare serves its own scripts from the site's domain.** Astro's policy keeps `'self'` unless the list replaces it ("must be included in this list if you wish to keep it", [`security.csp`](https://docs.astro.build/en/reference/configuration-reference/#securitycsp)), and Cloudflare's injected scripts can point "to the Challenge Platform, with paths that start with `/cdn-cgi/challenge-platform/…`" ([JavaScript Detections](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/javascript-detections/)).
- **A header that changes at each release must be read from the release.** The web server runs with its admin API off and reloads only on a signal, which the release pull, running as its own user in a sandbox, cannot send ([002 research §15 and §16](../../specs/002-commit-to-production/research.md)), so a header fixed in its configuration changes only with a reload inside the switch, and a page served with the previous release's header would block its own scripts and stay in the edge cache until the next purge. The web server can instead read the header's value from a file of the release at each request — Caddy's `{file.*}` placeholder, "Contents from a file" ([placeholders](https://caddyserver.com/docs/conventions#placeholders)) —, with no reload; a release without the file gets an empty policy (measured with Caddy 2.11.9 on 2026-11-25).

The sources without a date here were read on 2026-11-23 ([004 research §9](../../specs/004-nothing-ships-broken/research.md)), and Caddy's placeholders on 2026-11-25.

## Decision

The content security policy names locations. The build writes no script and no style inside a page, and one fixed policy allows scripts only from the site's `/_astro/` folder, the theme script's file and the counter's exact file, styles only from `/_astro/`, and everything else only from the site's own domain, with the counter's two exceptions; `script-src` never allows the whole origin. Astro writes the policy into each page it renders, the web server sends the same directives, without the digests Astro adds in the page, in every response, the redirect pages included, and a gate check keeps the two identical, those digests aside ([004 contract](../../specs/004-nothing-ships-broken/contracts/content-security-policy.md)). The owner chose it on 2026-11-23, after the comparison of [004 research §9](../../specs/004-nothing-ships-broken/research.md): "Go to follow the 'A' option".

## Rejected alternatives

### Digests per release

**Why it was considered:** digests are the class the literature recommends for a static site; in the generator's default form they cover only what is written inside a page and keep `'self'` for the files under `/_astro/`, and the strict form, with `'strict-dynamic'`, is the next alternative.
**Why it was rejected:** in its default form, Astro's digests cover only what it writes inside a page, never a file under `/_astro/` (measured, [004 research §9](../../specs/004-nothing-ships-broken/research.md)); it hashes the files it bundles only under `'strict-dynamic'`, because "browsers ignore 'self' under 'strict-dynamic'" ([`security.csp.scriptDirective.strictDynamic`](https://docs.astro.build/en/reference/configuration-reference/#securitycspscriptdirectivestrictdynamic)); so those files would still pass through `'self'`, which also lets Cloudflare's `/cdn-cgi/` scripts run, or through a listed location; with no script written inside a page ([004 FR-014](../../specs/004-nothing-ships-broken/spec.md#functional-requirements)), the digests would allow no script the locations do not, and the header would have to be read from each release, which sends an empty policy when the file is missing.

### Locations in the header and the generator's strict policy in the page

**Why it was considered:** the page would carry the strict policy and the header would cover what precedes it.
**Why it was rejected:** `'strict-dynamic'` turns Cloudflare's Speed Brain off, which "will not work with restrictive Content Security Policy configurations using `strict-dynamic` or `nonce-{hash}` attributes" ([Speed Brain](https://developers.cloudflare.com/speed/optimization/content/speed-brain/)), and it blocks the site's scripts in browsers without import-map integrity ("Chrome 127, Firefox 138, Safari 18", [`security.csp.scriptDirective.strictDynamic`](https://docs.astro.build/en/reference/configuration-reference/#securitycspscriptdirectivestrictdynamic)).

### `Cache-Control: no-transform`

**Why it was considered:** it stops Cloudflare from changing the page on delivery.
**Why it was rejected:** Cloudflare stops compressing the page — "Compression is disabled when the `no-transform` directive is present" ([Cache-Control](https://developers.cloudflare.com/cache/concepts/cache-control/)) —, so the site would lose Cloudflare's Zstandard, which `docs/decisions.md`, *Cloudflare, performance*, keeps on, and would reach the visitor compressed only if the web server compressed it: "If the original asset fetched from the origin is compressed, it is served compressed to the visitor".

## Consequences

**Becomes possible:** one policy that does not change at a release switch; a script injected on delivery is blocked, even from the site's own domain.

**Becomes hard or impossible:** an allowlist is the weaker class — 94.72% of the distinct policies studied were bypassable, though "very short whitelists are still quite safe" ([Weichselbaum et al., CCS 2016](https://research.google/pubs/pub45542/)) —, so the list stays short; a listed path is ignored after a redirect ([CSP3 §7.6](https://www.w3.org/TR/CSP3/)), so no listed location may redirect; no script or style is ever written inside a page ([004 FR-014](../../specs/004-nothing-ships-broken/spec.md#functional-requirements)), and each new script location changes the policy, the header and the gate check together.

**What must change with it:** the policy in `src/security/csp.ts`, the web server role's header snippet and the gate checks of [the 004 contract](../../specs/004-nothing-ships-broken/contracts/content-security-policy.md); `docs/decisions.md`, *Content security policy (CSP)*, points to this ADR.

## Reassessment trigger

The generator's digests covering the files under `/_astro/` in its default form, without `'strict-dynamic'`; or Cloudflare's Speed Brain working with `'strict-dynamic'`; or the site needing a script or a style inside a page, whose digest would then enter a header the web server reads from each release.
