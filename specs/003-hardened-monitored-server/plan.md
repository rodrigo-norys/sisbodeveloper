# Implementation Plan: Hardened and monitored server

**Branch**: `003-hardened-monitored-server` | **Date**: 2026-11-22 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-hardened-monitored-server/spec.md`

## Summary

Close the server, watch the site and prove the server comes back. The server's own firewall (nftables), set up by a new Ansible role, refuses every incoming connection beyond the administration path the private inventory may name, none by default, and lets out only the ports its services use, never into a private network the inventory does not name ([ADR-0003](../../docs/adr/0003-serve-the-site-from-a-dedicated-server-through-cloudflare.md), [ADR-0008](../../docs/adr/0008-provision-the-server-with-ansible.md)); every service of the site runs in a rootless container within fixed limits ([ADR-0021](../../docs/adr/0021-run-the-servers-processes-in-rootless-podman-containers.md)), and the system, AlmaLinux 10 ([ADR-0020](../../docs/adr/0020-run-the-server-on-almalinux-10.md)), installs its security updates and restarts in a fixed window after each one. Two scheduled workflows watch the live site from outside: every hour, a URL the edge never caches must answer from the server with a valid `version.json`; every week, the external links, the scripts on each live page, the live version against the highest-numbered release ([ADR-0004](../../docs/adr/0004-publish-by-pull.md)), the images and versions the roles pin and the scheduled checks' own health are checked. On the server, a check every 5 minutes compares the tunnel's connectors with its own and pings Healthchecks.io, which notifies the owner of a foreign connector, a broken check or a stopped ping ([ADR-0018](../../docs/adr/0018-notify-a-foreign-tunnel-connector-through-healthchecks-io.md)). The edge gets the rate limit and the script monitor; the site gets the visit counter, included by the build and never loaded in the owner's marked browser ([ADR-0005](../../docs/adr/0005-count-visits-with-cloudflare-web-analytics.md)). The owner rehearses the recreation on a temporary machine with its own tunnel, and the restore in place, every 3 months. Each notice the owner receives, and each incident no notice reports, has a runbook in the private repository, from a template versioned here (research §18). Everything the server's configuration does stays inside it. The details and their sources are in [research.md](research.md).

## Technical Context

**Language/Version**: YAML for the Ansible roles and the workflows; an nftables ruleset, Quadlet files and systemd timers and drop-ins, as files and templates of the roles; JavaScript modules on the Node of `.node-version` (26.13.1) for the two monitors, like the gate; an Astro component with a processed script and a data block for the counter, as feature 004-nothing-ships-broken's content security policy requires; Python, standard library only, for the change to `site-release` ([002 research §15](../002-commit-to-production/research.md)) and for the connector check (research §17); the Caddyfile of feature 002, with one more route.

**Primary Dependencies**: no new library. One external service, Healthchecks.io, carries the connector check's notice ([ADR-0018](../../docs/adr/0018-notify-a-foreign-tunnel-connector-through-healthchecks-io.md), research §17). The weekly check reads public DNS through Google Public DNS's JSON API, a validating resolver outside Cloudflare, with no token ([ADR-0019](../../docs/adr/0019-validate-the-domains-dnssec-through-google-public-dns.md), research §7), and parses pages with `parse5` (ADR-0007) and verifies the release it compares with through `gh` (ADR-0004), already on GitHub's runners; the counter test uses Playwright (ADR-0007); the server's firewall is nftables (ADR-0003), and the security updates come from the system's own `dnf-automatic` (research §5). Actions: `actions/checkout` and `actions/setup-node`, at the SHAs feature 002 pins. Every version is the newest one at least 7 days old ([002 research §1](../002-commit-to-production/research.md)).

**Storage**: files only: the roles' templates on the server; the monitors keep no state between runs — each reads GitHub and the live site anew.

**Testing**: `node:test` for both monitors, against a local HTTP server on the loopback address that plays the live site, GitHub's and Docker Hub's APIs, the external links and the DNS resolver, with the TLS probe replaced by a stub, with every fixture built at run time; Playwright for the counter and the owner's mark, with every request to the counter's domain intercepted; Python's `unittest` for `site-release`'s archive size cap and for the connector check, against fake `/ready`, log and API answers built at run time; ansible-lint for the new roles; on the server, the probes, `podman inspect` and the limit proof; on the live site, `curl` and the workflow runs; every scenario recorded as [002 FR-052](../002-commit-to-production/spec.md#functional-requirements) and FR-029 set.

**Target Platform**: the server (AlmaLinux 10, the site's processes in rootless Podman containers started by Quadlet; ADR-0020, ADR-0021); Healthchecks.io's free plan for the connector check's notice; GitHub-hosted Ubuntu runners for the scheduled workflows; Cloudflare's edge on the Free plan; current browsers for the counter.

**Project Type**: the static site's delivery path, extended — server roles, scheduled workflows, the edge's settings and one component of the site.

**Performance Goals**: the hourly check ends within 4 minutes, its three requests included, and the weekly check within 15, each with a timeout on its job; the down server reaches the owner at the first hourly check after it (SC-002); a foreign connector reaches the owner within 15 minutes (SC-009); the time of each drill stage is measured and recorded, and the restore fits within the 24-hour recovery time objective (FR-028).

**Constraints**: nothing versioned names the server, its network or the rate limit's value (FR-029); everything the server's configuration does stays inside it (FR-006); the new workflows have read-only permissions, restore no cache and pass zizmor ([002 FR-014](../002-commit-to-production/spec.md#functional-requirements), [002 FR-015](../002-commit-to-production/spec.md#functional-requirements)); the agent never reaches the server, and every Cloudflare, GitHub, Healthchecks.io and server step is the owner's; the Free plan's limits: one rate limiting rule, counting by IP over 10 seconds; script monitoring with no alert; Web Analytics in manual mode (research §8, §9, §10).

**Scale/Scope**: one server; five pages and `version.json`; one external link today; three pinned programs, two of them images; two scheduled workflows; one timer on the server for the connector check.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Before research | After design |
|---|---|---|
| I. Every published number carries its provenance | Not applicable: the feature publishes no number | Same; the visit count is read by the owner and never published (ADR-0005) |
| II. Nothing simulated is published silently | Pass: no content changes | Pass: the monitors' fixtures exist only in the tests' temporary folders; the counter's token comes from the owner's dashboard (C-03), and the task waits for it |
| III. Content and navigation live in the HTML | Pass: the counter adds no content | Pass: the counter is loaded by script and adds nothing to the page; the check of [002 FR-008](../002-commit-to-production/spec.md#functional-requirements) still runs over it (FR-022) |
| IV. The build fails rather than publish something wrong | Pass | Pass: every new gate check fails, none warns; the monitors fail their runs, which notify the owner |
| V. A dependency enters only with a recorded reason | Pass: no new library | Pass: `parse5` and Playwright (ADR-0007), `gh` (ADR-0004), nftables (ADR-0003); `dnf-automatic` is part of the system the server already runs (ADR-0020, research §5); Healthchecks.io, a service and not a library, enters through ADR-0018, and Google Public DNS through ADR-0019 |
| VI. No information depends on color, hover or motion alone | Not applicable | Same |
| VII. The owner decides the visuals | Pass: nothing visual | Same: the counter renders nothing |
| VIII. Execution runs from start to finish | Pass: the owner's steps are marked and the rest goes on | Same: the dashboard settings, the token, the playbook, the probes, the drill and the restore are the owner's |
| Governance: architecture decisions | Pass: the plan relies on ADR-0003, ADR-0004, ADR-0005, ADR-0007, ADR-0008, ADR-0009, ADR-0013, ADR-0020 and ADR-0021 and on `docs/decisions.md`; research cites them | Same; research adds what they leave open — the ruleset, the limits, the monitors' rules —; the one decision that costs more than a task to undo, the connector check's notice, is ADR-0018, and the weekly check's validating resolver is ADR-0019 |
| Governance: stable identifiers | Pass: FR-001 to FR-031; feature 002's cited as links | Same |

No violation; Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/003-hardened-monitored-server/
├── plan.md              # This file
├── research.md          # Phase 0: decisions, with sources
├── data-model.md        # Phase 1: entities, rules and states
├── quickstart.md        # Phase 1: setup and validation, story by story
├── verification.md      # the records of the checks made from outside (FR-029)
├── contracts/
│   ├── server.md              # the firewall, the containers' limits, the connector check, the updates, the availability route
│   ├── monitors.md            # the hourly and the weekly workflows: inputs, rules, output, results
│   ├── counter.md             # the counter, the owner's mark and the one place of its domains
│   └── platform-settings.md   # the Cloudflare and GitHub settings the owner applies
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
ansible/
├── site.yml                  # + the firewall, updates and connector check roles
└── roles/
    ├── firewall/             # new: the nftables ruleset, validated before it replaces the old one
    ├── updates/              # new: security updates only, and the restart window
    ├── base/                 # + journald's size cap and persistent storage
    ├── web_server/           # + limits; the availability route
    ├── tunnel/               # + limits, the metrics address, the log volume
    ├── connector_check/      # new: the connector check, its container in the pod, its timer and its tests
    ├── release_pull/         # + limits; site-release refuses an archive above its size cap
    └── smoke/                # + nftables, the connector check's timer, /_health through the domain
src/
├── analytics/counter.ts      # the counter's two domains, its token and the marking parameter
└── components/Counter.astro  # a processed script and a data block: the owner's mark, then the counter
tests/site/counter.test.mjs   # Playwright: loaded, marked, private window
tools/
├── monitor/
│   ├── availability.mjs      # the hourly check
│   ├── weekly.mjs            # the weekly check: runs its six parts
│   ├── weekly/               # version, scripts, links, pins, health, edge
│   └── *.test.mjs            # their suites, run by the gate's monitor-tests check
└── inventory-repo/
    ├── drill-record.md       # the drill record's template, with no value
    └── runbook.md            # the incident runbook's template, with no value
.github/workflows/
├── availability.yml          # hourly, off the zero minute
└── weekly.yml                # once a week
```

**Structure Decision**: the new server pieces follow feature 002's layout: one role per concern, each holding what it installs, and the limits written into each service's own Quadlet file, so a role and its service change together. The monitors live beside the gate's tools as plain Node modules, so the gate runs their suites like any other check, and the workflows only call them. The counter is one component and one module, the module being the one place feature 004-nothing-ships-broken reads the counter's domains from (FR-021).

## Complexity Tracking

No violation to justify.
