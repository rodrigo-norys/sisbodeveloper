# Contract: the settings the owner applies

The Cloudflare and GitHub settings this feature adds to [feature 002's](../../002-commit-to-production/contracts/platform-settings.md). They live outside the repository, and the owner applies them (spec, *User Scenarios & Testing*). The decisions are `docs/decisions.md`'s and the spec's *Clarifications*; this contract names the setting that carries each one.

## Cloudflare

| Area | Setting | Value | Requirement |
|---|---|---|---|
| Notifications | Tunnel Health Alert | on, by e-mail, for the site's tunnel; needs the account's Zero Trust organization, free plan included (research §12) | FR-008 |
| Cache Rules | `/_health` | URI path equals `/_health`: **Bypass cache**; no other rule matches that path (research §6) | FR-009, FR-010 |
| Security, WAF | rate limiting rule | one rule over every request; characteristic IP; period 10 seconds; requests per period: the owner's projection, in the dashboard only; action Block; duration 10 seconds; default response, 429 (research §8) | FR-017 |
| Security | Client-Side Security | **Continuous script monitoring** on (research §9) | FR-018 |
| Web Analytics | site | `sisbodeveloper.com.br`, with **Enable with JS Snippet installation**, so Cloudflare injects nothing (research §10) | FR-019 |
| Web Analytics | site token | read by the owner and set as the GitHub variable below | FR-019 |
| Tunnels | the drill's tunnel and test hostname | created for each recreation drill and deleted when it ends (research §13) | FR-025 |
| API token | the drill's purge token | permission "Cache Purge" on the zone only; created for each recreation drill and revoked when it ends, so the site's purge token never leaves the server (research §13) | FR-025 |
| API token | the connector check's read token | permission "Cloudflare One Connector: cloudflared Read" on the account, the narrower of those the connections endpoint accepts; stored only on the server (research §17) | FR-030 |
| API token | the drill's connector check read token | the same permission as the site's; created for each recreation drill and revoked when it ends, so the site's read token never leaves the server (research §13) | FR-025 |

## GitHub

| Setting | Value | Requirement |
|---|---|---|
| Actions variable `COUNTER_TOKEN` | the Web Analytics site token, created before the counter reaches `main` ([contracts/counter.md](counter.md)) | FR-019 |
| The owner's notification settings, "System", "Actions" | "Email", with "Only notify for failed workflows" (research §11) | FR-009, FR-012, FR-016 |

## Healthchecks.io

| Setting | Value | Requirement |
|---|---|---|
| Account | in the owner's name, free plan, with a WebAuthn security key as the second factor; the owner confirms there that the plan e-mails alerts (research §17) | FR-030 |
| Check | the sources check: simple schedule, period 5 minutes, grace 5 minutes; its ping URL stored only on the server | FR-030 |
| Check | the foreign connector check: simple schedule, period 5 minutes, grace 1 hour; its ping URL stored only on the server (research §17) | FR-030 |
| Check | the drill's two, for each recreation drill: the same schedules, with their own ping URLs on the test machine; deleted when the drill ends (research §13) | FR-025 |
| Integration | e-mail to the owner, on for every check | FR-030 |

## The owner's routine

| When | What | Requirement |
|---|---|---|
| once in each browser the owner uses; in Safari, through a bookmark of the marking URL, used to open the site | open the site with `?skip-count` | FR-020 |
| every 7 days within a post's 30-day window | read the last 7 days in Web Analytics, with Exclude Bots, by referring host and path | FR-023 |
| every 3 months, and when the backup's setup changes | restore the server in its own place, timing each stage and comparing the total with the 24-hour recovery time objective; read both scheduled workflows' state; record all of it; if the restore does not fit within the objective, take it to the owner | FR-027, FR-028, FR-016 |
| before a new major release of the system or a rewritten role reaches the server, and after a new major version of Podman reaches it | the recreation drill, timing each stage and comparing the total with the 24-hour recovery time objective; record it; if the recreation does not fit within the objective, take a copy of the backup away from the server to the owner (research §13) | FR-025, FR-028 |
| when the server is recreated from scratch, or restored from its backup, on the site's tunnel | with the old server stopped, clean up its connections in the dashboard, by their connector IDs, before the new one starts and its connector check runs (research §17) | FR-030 |
| once a year, with the threat model's review | review every runbook of FR-031 and record the date in each | FR-031 |
| after a runbook is used | update it with what the incident taught, and record the date | FR-031 |
| at least once a year | log in to Healthchecks.io, so the account is not closed as inactive: pings do not count as activity (research §17) | FR-030 |
| when the weekly check fails on a pin | raise the pin through a PR and apply the playbook | FR-012 |
| when the weekly check fails on 45 days without a commit | make one, such as merging a Dependabot PR | FR-016 |
