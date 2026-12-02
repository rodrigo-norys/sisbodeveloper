# Contract: the visit counter and the owner's mark

How the site counts visits without the owner's (ADR-0005; §8, *Marking the owner's browser*). The counter is Cloudflare Web Analytics in its manual setup: the build includes the snippet, and Cloudflare injects nothing (research §10).

## The one place: `src/analytics/counter.ts`

| Export | Value | Read by |
|---|---|---|
| `COUNTER_SCRIPT_URL` | `https://static.cloudflareinsights.com/beacon.min.js` | the component and the content security policy of feature 004-nothing-ships-broken |
| `COUNTER_REPORT_ORIGIN` | the origin the beacon reports to, measured on the live site (research §10) | the same policy |
| `OWNER_MARK_PARAMETER` | `skip-count` | the component |
| `OWNER_MARK_KEY` | `sisbodeveloper:skip-count` | the component |

No other file writes either domain (FR-021); a test fails when one appears elsewhere in `src/`.

## The token

The site token of the Web Analytics site reaches the build through the `COUNTER_TOKEN` environment variable, which the publication workflow sets from a repository variable the owner creates (research §10). The token is in every delivered page by design, so it is not a secret, and it is not versioned either.

| Build | `COUNTER_TOKEN` | Result |
|---|---|---|
| the publication build | set | the component renders the counter's script |
| the publication build | missing | the build fails, as it does without `SITE_VERSION` (Principle IV) |
| any other build — the gate, the owner's preview | missing | the component renders nothing, so no test, preview or local visit is counted |

## The component: `src/components/Counter.astro`

In each page's `head`, a `<script type="application/json">` block holding the token and a processed `<script>`, which the build turns into a file under `/_astro/`, with the values above passed at build time: the content security policy of feature 004-nothing-ships-broken lets no script written inside the page run ([its contract](../../004-nothing-ships-broken/contracts/content-security-policy.md)). The script, in order:

1. When the address holds `skip-count`, store `OWNER_MARK_KEY` in the browser's `localStorage` and remove the parameter from the address bar with `history.replaceState`, so a link copied from it does not mark whoever opens it.
2. When `OWNER_MARK_KEY` is stored, stop: the counter is not loaded.
3. When the browser's storage cannot be read, go on: the visit is counted.
4. Add the counter's script: `type="module"`, `src` = `COUNTER_SCRIPT_URL`, `data-cf-beacon` = `{"token":"<token>"}`, with the token read from the data block.

| Visit | Counter loaded | Counted |
|---|---|---|
| an ordinary browser | yes | yes, with the page, the referring host and the day |
| the marking URL, once | no | no; the mark is stored and the parameter leaves the address bar |
| a marked browser, later | no | no (FR-020) |
| a private window, a new browser, cleared data, Safari after 7 days without interaction with the site | yes | yes (R-07) |
| a browser that does not run script | no | no, as ADR-0005 accepts (FR-022) |

The component adds no element to the page's visible content — the data block is not displayed —, so the check of [002 FR-008](../../002-commit-to-production/spec.md#functional-requirements) still finds the same text and links with script on and off.

## Tests: `tests/site/counter.test.mjs`

Playwright over a build made in a temporary folder with a placeholder `COUNTER_TOKEN`, served on the loopback address; every request to the counter's origin is answered by the test, never sent out.

| Case | Expected |
|---|---|
| a page in a new context | one request for `COUNTER_SCRIPT_URL`; the script has `type="module"` and the token |
| the page with `?skip-count` | no request; the key stored; the address without the parameter |
| the same context, a page without the parameter | no request |
| a new context | one request |
| the build without `COUNTER_TOKEN` | no counter script in any page |
| the placeholder-token build, with script on and off | the same text and links (FR-022) |
| the publication build without `COUNTER_TOKEN` | the build fails |
| the domains in `src/` | only in `src/analytics/counter.ts` |
