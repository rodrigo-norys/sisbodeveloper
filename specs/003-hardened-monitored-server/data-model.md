# Data Model: Hardened and monitored server

Phase 1 of [plan.md](plan.md). The entities of [spec.md](spec.md), with their fields, rules and states. Nothing is stored in a database: each entity is a file on the server, a setting, a workflow run or a line of a record.

## Firewall ruleset

The server's own rules ([contracts/server.md](contracts/server.md); research §2, §3).

| Field | Rule |
|---|---|
| file | `/etc/sysconfig/nftables.conf`, written by the `firewall` role from its template, checked with `nft -c -f` before it replaces the old one; firewalld stopped, disabled and masked |
| incoming | policy drop; accepts only the loopback, the replies to the server's own connections, the ICMPv6 messages IPv6 needs, the ICMPv4 errors and the sources of `firewall_admin_inbound` (FR-001) |
| forwarded | policy drop |
| outgoing | policy drop; accepts the loopback, the replies, the ICMPv6 messages and ICMPv4 errors, the private destinations, resolvers and DHCP the inventory names, and the ports and protocols of research §3 to any address outside the reserved ranges; everything else ends in a logged reject (FR-003, FR-006) |
| reserved ranges | the seven of [001 FR-005](../001-repository-foundation/spec.md#functional-requirements), refused unless the inventory names the destination |
| inventory values | `firewall_admin_inbound` (empty when the administration path arrives through the tunnel; the source of the first access while a machine is being created), `firewall_private_destinations` (address, protocol, port), `firewall_dns_servers` and `firewall_dhcp`; never in this repository (FR-002) |
| refused outgoing | logged with a rate limit, so a missing destination shows in the journal |

**States**: `absent` → `applied` (the check passed, the service reloaded) | `kept` (the check failed: the old rules stay, and the playbook fails).

## Service limits

One row per container of the site ([contracts/server.md](contracts/server.md); research §4).

| Field | Rule |
|---|---|
| service | `caddy`, `cloudflared`, `site-release`, `connector-check` |
| container | ADR-0021's options — read-only image, no capability, no new privileges, no root inside, image by digest, or built from a base by digest —, `LogDriver=journald`, under SELinux in enforcing mode; write access only where the service needs it (FR-004) |
| memory | `Memory=` from the role's defaults, overridable by the inventory |
| processor | `PodmanArgs=--cpus=` from the role's defaults |
| tasks | `PidsLimit=` from the role's defaults |
| disk | bounded by design: journald's size cap, two releases kept, `site-release` refusing an archive above its size cap, and the tunnel's log rotating at 1 MB with 5 old files (FR-006) |
| exposure | `podman inspect` of the container, recorded in the private inventory repository |

## Security updates

| Field | Rule |
|---|---|
| updates | the security updates only, from AlmaLinux's signed repositories (`upgrade_type = security`; research §5) |
| run | `dnf-automatic-install.timer`, daily at 06:30 UTC, with no random delay and no catch-up at boot |
| restart | after every run that installed an update (`reboot = when-changed`), 5 minutes after it, between the hourly check's minute 17 of 06:00 and of 07:00 (FR-005) |

## Availability check run

One run of `availability.yml` ([contracts/monitors.md](contracts/monitors.md)).

| Field | Rule |
|---|---|
| time | UTC, minute 17 of the hour |
| status | the HTTP status, or `none` |
| version | the `version` of the body, or `-` |
| cache state | `cf-cache-status`, or `-` |
| datacenter | `cf-ray`, or `-` |
| attempts | one to three: a second when the first failed, a third to confirm |

**Result**: `passed` on status 200, a body of exactly `{"version":"v<N>"}` with `N` ≥ 1, and a cache state of `DYNAMIC` or `BYPASS`; otherwise `failed`, and GitHub notifies the owner (FR-009, FR-010).

## Weekly check run

One run of `weekly.yml` ([contracts/monitors.md](contracts/monitors.md)), with six parts.

| Part | Fields | Fails when |
|---|---|---|
| version | live, highest, highest's publication time | live below highest, 30 minutes or more after highest was published; live not a published release (FR-011 to FR-013) |
| scripts | page, script (resolved `src` or `inline:<sha256>`), or `robots.txt` | a live page holds a script its release page does not; a page does not answer 200; `robots.txt` differs from the release's |
| links | page, URL, outcome: `ok`, `broken`, `not checked` | any link is `broken` (FR-014) |
| pins | program, pinned tag or version, newer tag or version or the pinned tag's new digest, its date | an image tag above the pin, or the pinned tag on another digest, pushed 7 days ago or more; a `gh` release above the pin, published 7 days ago or more (FR-012) |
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

## Drill record

Kept only in the owner's private inventory repository, from the template `tools/inventory-repo/drill-record.md` (FR-028, FR-029).

| Field | Rule |
|---|---|
| kind | `recreation` or `restore` |
| date | YYYY-MM-DD |
| trigger | first drill; 3 months since the last restore; a change of the backup's setup; a new major release of the system; a new major version of Podman, after it reaches the server; a rewritten role |
| stages | each with its start, its end and its duration |
| recovery time | the total, from the server's stop, for a restore, or from the first stage's start, for a recreation, to the site answering, and whether it is within the 24-hour recovery time objective (FR-028); a restore that is not stops for the owner, and a recreation that is not takes a copy of the backup away from the server to the owner (research §13) |
| manual steps | each step done by hand, and the role it became |
| result | the site's answer and the version it showed; for a restore, the first release the pull installed after it |
| workflows | for a restore, the state of both scheduled workflows (FR-016) |

## Runbook

Kept only in the owner's private repository, from the template `tools/inventory-repo/runbook.md` (FR-031).

| Field | Rule |
|---|---|
| trigger | the notice that starts it — Cloudflare's tunnel alert, the hourly check, a part of the weekly check (version, scripts, links, pins, health, edge), the check after each publication, either Healthchecks.io check, Dependabot's high or critical vulnerability alert or its malware alert — or, for an incident with no notice, the sign that starts it: a leaked purge token, an account taken over |
| impact | what the visitor or the owner loses while it lasts |
| steps | in order, each with where it is done; names and addresses only here, never in this repository |
| done when | how to confirm it is over |
| record | what to write afterwards, and where |
| last review | YYYY-MM-DD; once a year, with the threat model's review, and after each use |

## Connector check run

One run of `connector-check.service` ([contracts/server.md](contracts/server.md)).

| Field | Rule |
|---|---|
| time | UTC, every 5 minutes |
| own IDs | the current connector ID from `/ready`, and the earlier ones from the `Generated Connector ID` lines of the tunnel's log files |
| listed IDs | every `client_id` the API lists for the tunnel |
| foreign IDs | the listed IDs that are not own IDs |
| failed source | `/ready`, the log or the API, when one cannot be read; otherwise `-` |
| ping | to the sources check, `success` or `fail`; to the foreign connector check, when the API was read, `success` or `fail` |

**Result**: the sources check `fail` when there is a failed source, and the foreign connector check `fail` when there is a foreign ID; Healthchecks.io e-mails the owner when either check goes down, at once on a `fail`; no ping to the sources check within its period and grace, 10 minutes, e-mails the owner too (FR-030, ADR-0018). The run names connector IDs only, never an address.

## Verification record

As in feature 002 ([002 data-model](../002-commit-to-production/data-model.md)), with the place FR-029 sets: [verification.md](verification.md) for a check made from outside that names neither the server nor its network; the private inventory repository for every other one. The rate limit's record shows the 429 and not the rate.
