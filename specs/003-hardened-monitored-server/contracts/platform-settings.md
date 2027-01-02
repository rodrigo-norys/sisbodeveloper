# Contract: the settings the owner applies

The Cloudflare and GitHub settings this feature adds to [feature 002's](../../002-commit-to-production/contracts/platform-settings.md). They live outside the repository, and the owner applies them (spec, *User Scenarios & Testing*). The decisions are `docs/decisions.md`'s and the spec's *Clarifications*; this contract names the setting that carries each one.

## Cloudflare

| Area | Setting | Value | Requirement |
|---|---|---|---|
| Security, WAF | rate limiting rule | one rule over every request; characteristic IP; period 10 seconds; requests per period: the owner's projection, in the dashboard only; action Block; duration 10 seconds; default response, 429 (research §8) | FR-017 |
| Security | Client-Side Security | **Continuous script monitoring** on (research §9) | FR-018 |
| Web Analytics | site | `sisbodeveloper.com.br`, with **Enable with JS Snippet installation**, so Cloudflare injects nothing (research §10) | FR-019 |
| Web Analytics | site token | read by the owner and set as the GitHub variable below | FR-019 |

## GitHub

| Setting | Value | Requirement |
|---|---|---|
| Actions variable `COUNTER_TOKEN` | the Web Analytics site token, created before the counter reaches `main` ([contracts/counter.md](counter.md)) | FR-019 |
| The owner's notification settings, "System", "Actions" | "Email", with "Only notify for failed workflows" (research §11); applied | FR-009, FR-012, FR-016 |

## The owner's routine

| When | What | Requirement |
|---|---|---|
| once in each browser the owner uses; in Safari, through a bookmark of the marking URL, used to open the site | open the site with `?skip-count` | FR-020 |
| every 7 days within a post's 30-day window | read the last 7 days in Web Analytics, with Exclude Bots, by referring host and path | FR-023 |
| once a year, with the threat model's review | review every runbook of FR-031 and record the date in each | FR-031 |
| after a runbook is used | update it with what the incident taught, and record the date | FR-031 |
| when the weekly check fails on 45 days without a commit | make one, such as merging a Dependabot PR | FR-016 |
