# Verification: Monitored live site

The record of each scenario of [spec.md](spec.md) proven by a command, on GitHub or on the live site (FR-029). The gate's own checks are not recorded here: their suites are their record.

An entry dated before 2027-01-02 cites its scenario as the spec numbered it then, with the site on a dedicated server; its checks made inside the server stay in the owner's private repository.

Each entry: the scenario, the date, the command as run — the rate limit's command without the size of its bursts — and the lines of the output that show the result. No entry holds a token, an account identifier or a zone identifier, and the rate limit's entry shows the 429 and not the rate.

## Entries

### Story 2, scenario 4 — the availability check's answer comes from the server and not from the cache (until 2027-01-02)

This entry proves a scenario that ended with the server; the check now reads `version.json` (research §19).

- **Date:** 2026-12-30, at 16:47 UTC, from the owner's machine (T025), with the Cache Rule that bypasses `/_health` deployed by the owner (T023).
- **Command:** `curl -sI https://sisbodeveloper.com.br/_health`, three times in a row, then the same for `/pt-br/` and `/version.json`, twice each, to see that the rule holds for `/_health` alone; then the check itself, `node tools/monitor/availability.mjs`.
- **Result:** the lines of the status, `Cache-Control` and the cache state; `/_health` never enters the cache, and the other two still do:

  ```text
  /_health       200  cache-control: no-store           cf-cache-status: DYNAMIC
  /_health       200  cache-control: no-store           cf-cache-status: DYNAMIC
  /_health       200  cache-control: no-store           cf-cache-status: DYNAMIC
  /pt-br/        200  cache-control: public, max-age=0  cf-cache-status: HIT
  /pt-br/        200  cache-control: public, max-age=0  cf-cache-status: HIT
  /version.json  200  cache-control: public, max-age=0  cf-cache-status: MISS
  /version.json  200  cache-control: public, max-age=0  cf-cache-status: HIT
  ```

  The check passed at its first request, exit 0, and its line records the cache state:

  ```text
  2026-12-30T16:47:30Z  status=200  version=v14  cf-cache-status=DYNAMIC  cf-ray=a72286d75876059c-GIG  pass
  ```

- **What the header does not show:** `/_health` already answered `DYNAMIC` before the rule, and Cloudflare documents that a bypass may show as `DYNAMIC`, so the rule itself is seen only in the dashboard.
