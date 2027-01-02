# Implementation Plan: Monitored live site

**Branch**: `003-hardened-monitored-server`; `003-monitor-the-site` for the change of 2027-01-02 | **Date**: 2026-11-22 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-hardened-monitored-server/spec.md`

## Summary

Watch the live site, limit and observe its visits at the edge, and count them without the owner's. Two scheduled workflows watch the site from outside: every hour, `version.json` must answer with a release's version; every week, the external links, the scripts on each live page, the live version against the highest-numbered release ([ADR-0023](../../docs/adr/0023-publish-from-github-actions-with-a-token-for-one-worker.md)), the scheduled checks' own health and the edge's settings are checked. The edge gets the rate limit and the script monitor; the site gets the visit counter, included by the build and never loaded in the owner's marked browser ([ADR-0005](../../docs/adr/0005-count-visits-with-cloudflare-web-analytics.md)). Each notice the owner receives, and each incident no notice reports, has a runbook in the private repository, from a template versioned here (research §18). The details and their sources are in [research.md](research.md).

Until 2027-01-02 this plan also closed, updated, watched and recreated a dedicated server. That part ended with [ADR-0022](../../docs/adr/0022-host-the-site-on-cloudflare-workers.md); its tasks stay in [tasks.md](tasks.md) as the record, and its investigation in research.md.

**State**: no code of this feature is on `main`; the implementation starts by the owner's order.

## Technical Context

**Language/Version**: YAML for the workflows; JavaScript modules on the Node of `.node-version` for the two monitors, like the gate; an Astro component with a processed script and a data block for the counter, as feature 004-nothing-ships-broken's content security policy requires.

**Primary Dependencies**: no new library. The weekly check reads public DNS through Google Public DNS's JSON API, a validating resolver outside Cloudflare, with no token ([ADR-0019](../../docs/adr/0019-validate-the-domains-dnssec-through-google-public-dns.md), research §7), parses pages with `parse5` (ADR-0007) and verifies the release it compares with through `tools/release/unpack.mjs` and `gh`, already on GitHub's runners (ADR-0023); the counter test uses Playwright (ADR-0007). Actions: `actions/checkout` and `actions/setup-node`, at the SHAs the other workflows pin. Every version is the newest one at least 7 days old ([002 research §1](../002-commit-to-production/research.md)).

**Storage**: none: the monitors keep no state between runs — each reads GitHub and the live site anew.

**Testing**: `node:test` for both monitors, against a local HTTP server on the loopback address that plays the live site, GitHub's API, the external links and the DNS resolver, with the TLS probe replaced by a stub, with every fixture built at run time; Playwright for the counter and the owner's mark, with every request to the counter's domain intercepted; on the live site, `curl` and the workflow runs; every scenario recorded as [002 FR-052](../002-commit-to-production/spec.md#functional-requirements) and FR-029 set.

**Target Platform**: GitHub-hosted Ubuntu runners for the scheduled workflows; Cloudflare Workers and Cloudflare's edge, on the Free plan; current browsers for the counter.

**Project Type**: scheduled workflows, the edge's settings and one component of the static site.

**Performance Goals**: the hourly check ends within 4 minutes, its three requests included, and the weekly check within 15, each with a timeout on its job; the site down reaches the owner at the first hourly check after it (SC-002).

**Constraints**: nothing versioned names an account or zone identifier or the rate limit's value (FR-029); the new workflows have read-only permissions, restore no cache and pass zizmor ([002 FR-014](../002-commit-to-production/spec.md#functional-requirements), [002 FR-015](../002-commit-to-production/spec.md#functional-requirements)); every Cloudflare and GitHub setting is the owner's; the Free plan's limits: one rate limiting rule, counting by IP over 10 seconds; script monitoring with no alert; Web Analytics in manual mode (research §8, §9, §10).

**Scale/Scope**: five pages and `version.json`; one external link today; two scheduled workflows.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design |
|---|---|---|
| I. Every published number carries its provenance | Not applicable: the feature publishes no number | Same; the visit count is read by the owner and never published (ADR-0005) |
| II. Nothing simulated is published silently | Pass: no content changes | Pass: the monitors' fixtures exist only in the tests' temporary folders; the counter's token comes from the owner's dashboard (C-03), and the task waits for it |
| III. Content and navigation live in the HTML | Pass: the counter adds no content | Pass: the counter is loaded by script and adds nothing to the page; the check of [002 FR-008](../002-commit-to-production/spec.md#functional-requirements) still runs over it (FR-022) |
| IV. The build fails rather than publish something wrong | Pass | Pass: every new gate check fails, none warns; the monitors fail their runs, which notify the owner |
| V. A dependency enters only with a recorded reason | Pass: no new library | Pass: `parse5` and Playwright (ADR-0007), `gh` already on the runners (ADR-0023); Google Public DNS, a service and not a library, enters through ADR-0019 |
| VI. No information depends on color, hover or motion alone | Not applicable | Same |
| VII. The owner decides the visuals | Pass: nothing visual | Same: the counter renders nothing |
| VIII. Execution runs from start to finish | Pass: the owner's steps are marked and the rest goes on | Same: the dashboard settings, the counter's token and the proofs on the live site that need a browser or a burst are the owner's |
| Governance: architecture decisions | Pass: the plan relies on ADR-0005, ADR-0007, ADR-0009, ADR-0019, ADR-0022 and ADR-0023 and on `docs/decisions.md`; research cites them | Same; research adds what they leave open — the monitors' rules, the counter's mark —; the weekly check's validating resolver is ADR-0019 |
| Governance: stable identifiers | Pass: no requirement renumbered; the 16 removed on 2027-01-02 stay in the spec, struck through; feature 002's cited as links | Same |

No violation; Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/003-hardened-monitored-server/
├── plan.md              # This file
├── research.md          # Phase 0: decisions, with sources
├── data-model.md        # Phase 1: entities, rules and states
├── quickstart.md        # Phase 1: setup and validation, story by story
├── verification.md      # the records of the checks (FR-029)
├── contracts/
│   ├── server.md              # ended on 2027-01-02; kept as the record a superseded ADR links to
│   ├── monitors.md            # the hourly and the weekly workflows: inputs, rules, output, results
│   ├── counter.md             # the counter, the owner's mark and the one place of its domains
│   └── platform-settings.md   # the Cloudflare and GitHub settings the owner applies
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
├── analytics/counter.ts      # the counter's two domains, its token and the marking parameter
└── components/
    ├── Counter.astro         # a processed script and a data block: the owner's mark, then the counter
    └── Document.astro        # + the counter in the head
tests/site/counter.test.mjs   # Playwright: loaded, marked, private window
tools/
├── gate/checks/monitor-tests.mjs   # the gate's check that runs the monitors' suites
├── monitor/
│   ├── availability.mjs      # the hourly check
│   ├── weekly.mjs            # the weekly check: runs its five parts
│   ├── weekly/               # version, scripts, links, health, edge
│   └── *.test.mjs            # their suites, run by the gate's monitor-tests check
├── release/check-live.mjs    # + its clock and its line writer exported, for the monitors
└── runbooks/template.md      # the incident runbook's template, with no value
.github/workflows/
├── availability.yml          # hourly, off the zero minute
├── weekly.yml                # once a week
└── publish.yml               # + COUNTER_TOKEN in the build step
```

**Structure Decision**: the monitors live beside the gate's tools as plain Node modules, so the gate runs their suites like any other check, and the workflows only call them. The counter is one component and one module, the module being the one place feature 004-nothing-ships-broken reads the counter's domains from (FR-021).

## Complexity Tracking

No violation to justify.
