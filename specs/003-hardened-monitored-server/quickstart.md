# Quickstart: Monitored live site

Phase 1 of [plan.md](plan.md). How to bring the feature up and prove each story. The steps marked **owner** are the owner's alone: the agent applies no setting on GitHub or Cloudflare. A step that waits for the owner blocks only what depends on it (Principle VIII). Every proof is recorded in [verification.md](verification.md) (FR-029).

## Prerequisites

- Feature 002 implemented: the release, its deploy to the site's Worker, the edge, the check after each publication, and the repository public.
- **Owner**: the Web Analytics site in manual setup, and its token as the `COUNTER_TOKEN` variable, before the counter reaches `main` ([contracts/platform-settings.md](contracts/platform-settings.md)).

## Setup

```bash
npm ci
npm run verify          # the gate, with the monitors' suites and the counter's test
```

## Validation, story by story

### Story 2 — the owner learns when the site goes down

`npm run verify` runs every case of [contracts/monitors.md](contracts/monitors.md), *`availability.yml`*, against a local stand-in: the failing cases are the suite's to prove, since taking the live site down to test it would reach visitors. On the live site:

```bash
curl -si https://sisbodeveloper.com.br/version.json    # 200, {"version":"v<N>"}
gh workflow run availability.yml                       # passes; then the runs at minute 17 pass
```

### Story 3 — the weekly check

`npm run verify` runs every case of [contracts/monitors.md](contracts/monitors.md) against the local stand-ins. On the live site:

```bash
gh workflow run weekly.yml    # passes with everything in order
```

The failing cases on the live site are the suites' to prove; a live run with a defect planted is recorded only when one happens.

### Story 4 — the edge (owner)

1. Set the rate limiting rule and turn on Client-Side Security.
2. From the owner's machine, a burst above the limit gets `429`; a burst at the projection gets none. The record shows the statuses, not the rate.
3. Over several browser visits, a script added in the browser shows in Client-Side Security's dashboard.

### Story 5 — the visit count (owner)

1. After the first publication with the counter: in a browser, read where the beacon sends its data, and set `COUNTER_REPORT_ORIGIN` to it ([research.md](research.md) §10).
2. Visit from an ordinary browser; open the site with `?skip-count` in another and see the parameter leave the address bar; visit again from it; open a private window.
3. Open a test post's link from LinkedIn's app and from its website, and read the referring host Web Analytics shows. If LinkedIn does not show, the decision goes to the owner (research §10).

### The runbooks (owner)

From `tools/runbooks/template.md`, write in the private repository one runbook for each notice and each incident FR-031 lists, with its first review date.
