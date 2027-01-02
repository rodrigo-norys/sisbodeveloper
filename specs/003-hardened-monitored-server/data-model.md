# Data Model: Monitored live site

Phase 1 of [plan.md](plan.md). The entities of [spec.md](spec.md), with their fields, rules and states. Nothing is stored in a database: each entity is a setting, a workflow run, a value in the browser or a file of a record.

## Availability check run

One run of `availability.yml` ([contracts/monitors.md](contracts/monitors.md)).

| Field | Rule |
|---|---|
| time | UTC, minute 17 of the hour |
| status | the HTTP status, or `none` |
| version | the `version` of the body, or `-` |
| cache state | `cf-cache-status`, or `-`; recorded only |
| datacenter | `cf-ray`, or `-` |
| attempts | one to three: a second when the first failed, a third to confirm |

**Result**: `passed` on status 200, a body of exactly `{"version":"v<N>"}` with `N` ≥ 1, in one of at most three requests; otherwise `failed`, and GitHub notifies the owner (FR-009).

## Weekly check run

One run of `weekly.yml` ([contracts/monitors.md](contracts/monitors.md)), with five parts.

| Part | Fields | Fails when |
|---|---|---|
| version | live, highest, highest's publication time | live below highest, 30 minutes or more after highest was published; live not a published release (FR-011 to FR-013) |
| scripts | page, script (resolved `src` or `inline:<sha256>`), or `robots.txt` | a live page holds a script its release page does not; a page does not answer 200; `robots.txt` differs from the release's |
| links | page, URL, outcome: `ok`, `broken`, `not checked` | any link is `broken` (FR-014) |
| health | the main branch's last commit; the hourly workflow's state | 45 days or more without a commit; the hourly workflow not `active` (FR-016) |
| edge | setting, expected, found | a setting differs from what it should show, or cannot be read (FR-011, FR-012) |

## Owner's browser mark

| Field | Rule |
|---|---|
| set by | opening any page with `?skip-count` ([contracts/counter.md](contracts/counter.md)) |
| stored | `localStorage`, key `sisbodeveloper:skip-count` |
| effect | while present, the counter's script is never added (FR-020) |
| lost | in a new browser, a private window, after cleared data, or in Safari after 7 days of use without interaction with the site (R-07) |

## Visit count

Held by Cloudflare Web Analytics, read by the owner, never published (ADR-0005).

| Field | Rule |
|---|---|
| page | the path |
| source | the referring host, the `Referer` dimension (research §10) |
| day | the day of the visit |
| reading | every 7 days, the last 7 days, with Exclude Bots, within a post's 30-day window; a reading can be sampled, and `sampleInterval` shows it (FR-023) |
| retention | unsampled for 7 days, sampled afterwards, kept six months (ADR-0005) |

## Runbook

Kept only in the owner's private repository, from the template `tools/runbooks/template.md` (FR-031).

| Field | Rule |
|---|---|
| trigger | the notice that starts it — the hourly check, a part of the weekly check (version, scripts, links, health, edge), the check after each publication, Dependabot's high or critical vulnerability alert or its malware alert — or, for an incident with no notice, the sign that starts it: a leaked deploy token, an account taken over |
| impact | what the visitor or the owner loses while it lasts |
| steps | in order, each with where it is done; accounts and identifiers only here, never in this repository |
| done when | how to confirm it is over |
| record | what to write afterwards, and where |
| last review | YYYY-MM-DD; once a year, with the threat model's review, and after each use |

## Verification record

As in feature 002 ([002 data-model](../002-commit-to-production/data-model.md)): an entry of [verification.md](verification.md), with no token, account identifier or zone identifier (FR-029). The rate limit's record shows the 429 and not the rate.
