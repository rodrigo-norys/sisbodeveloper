# Contract: the weight command

Measures each page's weight when the owner runs it or asks the agent to (FR-028, FR-029). It is not a gate check: no mode of the gate, no hook and no workflow runs it.

## Invocation

| Command | What it does |
|---|---|
| `npm run weight` | runs `node tools/weight/measure.mjs`: builds the site into a temporary folder with `NODE_ENV=production`, measures every page, prints the table, removes the folder |

Exit code 0 when every page was measured, 2 when the build or the browser could not run. No weight fails anything.

## Method

Chromium from `.tools/playwright/`; a viewport of 390 × 844 CSS pixels, a device scale factor of 3, `isMobile`; the site served under its own address, as in the gate (research §10); each page opened until the network settles. Each file counts at the size the build wrote it, under the `request.resourceType()` the browser gives it. A file loaded by two pages counts in each.

## Output

```text
weight  Chromium <version>  viewport 390x844  scale 3  sizes as built, uncompressed
page                document  stylesheet  script  font  image  other  total
/pt-br/             <bytes>   <bytes>     <bytes> <b>   <b>    <b>    <bytes>
/en/                …
other origins: /pt-br/ https://static.cloudflareinsights.com/beacon.min.js
```

The last line appears only when a page loads a file from another origin; the counter's script loads only in a build with `COUNTER_TOKEN` set ([003 contract](../../003-hardened-monitored-server/contracts/counter.md)).

The numbers stay with the owner: showing one on the site is a separate order of the owner (spec, *Clarifications*).
