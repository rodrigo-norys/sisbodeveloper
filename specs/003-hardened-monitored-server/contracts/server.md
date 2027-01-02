# Contract: the server, hardened

> **Ended on 2027-01-02**: no server of the owner's serves the site (ADR-0022). Nothing here is in force; the file stays as the record the superseded ADRs link to. The roles written from it, all but the connector check's, were applied to the server and never entered `main`.

What this feature's roles add to the server of [feature 002's contract](../../002-commit-to-production/contracts/server.md) (ADR-0003, ADR-0008, ADR-0013, ADR-0020, ADR-0021; `docs/decisions.md`, *Server*). Names and defaults only; every value that names the machine or its network comes from the private inventory.

## Roles

| Role | New or changed | Adds |
|---|---|---|
| `firewall` | new | firewalld stopped, disabled and masked; the nftables ruleset, checked before it replaces the old one (research §2) |
| `updates` | new | `dnf-automatic`'s configuration and the timer's drop-in (research §5) |
| `base` | changed | journald's size cap and persistent storage; the clock in UTC |
| `web_server` | changed | the limits; the `/_health` route |
| `tunnel` | changed | the fixed metrics address, the log volume, the limits |
| `release_pull` | changed | the limits; the archive size cap of `site-release` |
| `connector_check` | new | the connector check, its secrets, its container in the `site-web` pod and its timer (research §17, ADR-0018) |
| `smoke` | changed | `nftables.service` active with its rules loaded, and the connector check's timer active; `/_health` through the domain (research §2) |

`ansible/site.yml` applies `base`, `updates`, `release_pull`, `tunnel`, `web_server`, `connector_check` and `firewall`, in that order. `release_pull` comes before `web_server`, which mounts the `/srv/site` it creates and starts its purge unit; `tunnel` before `web_server` and `connector_check`, which join the pod it writes; the firewall last, so no role after it opens a new connection (research §2). The smoke's play runs after them, through the new ruleset.

## The firewall

`/etc/sysconfig/nftables.conf`, loaded by `nftables.service`; one `table inet filter`, starting with `flush ruleset`. `firewalld.service` is stopped, disabled and masked before `nftables.service` is enabled.

| Chain | Policy | Accepts, in order | Then |
|---|---|---|---|
| input | drop | loopback; established and related; the ICMPv6 types of research §2 and the ICMPv4 errors; `firewall_admin_inbound` | invalid and everything else dropped |
| forward | drop | nothing | — |
| output | drop | loopback; established and related; the ICMPv6 types and the ICMPv4 errors; `firewall_private_destinations`; UDP and TCP 53 to `firewall_dns_servers`; UDP 67, only with `firewall_dhcp`; then, to any address outside the reserved ranges, TCP 80, 443 and 7844 and UDP 123 and 7844 | the reserved ranges, and everything else, logged at a limited rate and rejected with `icmpx admin-prohibited` |

| Variable | Default | Set by |
|---|---|---|
| `firewall_admin_inbound` | `[]` — the administration path arrives through the tunnel | the inventory, when it does not: a list of `address` (the source), `protocol` and `port` |
| `firewall_private_destinations` | `[]` | the inventory: a list of `address`, `protocol` and `port` |
| `firewall_dns_servers` | `[]` — the role fails when it is empty | the inventory |
| `firewall_dhcp` | `false` | the inventory |

Reserved ranges: the seven of [001 FR-005](../../001-repository-foundation/spec.md#functional-requirements), written in CIDR notation, as the sensitive-data guard allows.

## The containers

Each container keeps the options of [ADR-0021](../../../docs/adr/superseded/0021-run-the-servers-processes-in-rootless-podman-containers.md) — `ReadOnly=true`, `DropCapability=all`, `NoNewPrivileges=true`, no root inside, its image pinned by digest, or built from a base pinned by digest — and adds `LogDriver=journald` and these limits (research §4).

| User | Container | `Memory=` | `PodmanArgs=--cpus=` | `PidsLimit=` | Restart |
|---|---|---|---|---|---|
| `site-web` | `caddy.container` | 256m | 1 | 256 | on failure |
| `site-web` | `cloudflared.container` | 256m | 1 | 256 | on failure |
| `site-release` | `site-release@.container` | 512m | 0.5 | 64 | — (the timer runs it again) |
| `site-web` | `connector-check.container` | 128m | 0.25 | 16 | — (the timer runs it again) |

The values are the roles' defaults, overridable by the inventory; the first week's peaks confirm them (research §4).

Each container that mounts a Podman secret also has `Tmpfs=/run/secrets:rw,noexec,nosuid,nodev,size=1m,mode=0755`, writable by no user of the container: without it, a read-only container with a secret does not start from crun 1.31 on (research §4).

`cloudflared.container` runs `tunnel --no-autoupdate --metrics 127.0.0.1:20241 --log-directory /var/log/cloudflared run --token-file /run/secrets/tunnel-token`, with the named volume `cloudflared-log.volume` mounted read-write at `/var/log/cloudflared`, replacing feature 002's command line.

## The connector check

`connector-check.container` joins the `site-web` pod (`Pod=site-web.pod`), with `StartWithPod=false`, so the pod's start does not run it, and `Type=oneshot`, the jobs' image built by `site-web` from the same `Containerfile` ([002 research §23](../../002-commit-to-production/research.md)), `User=65532`, the tunnel's log volume mounted read-only at `/var/log/cloudflared`, and the read token and the two ping URLs as Podman secrets of `site-web`. The user timer `connector-check.timer` starts it every 5 minutes (`OnUnitActiveSec=5min`, with `OnBootSec=1min`); the script is Python's standard library only.

| Variable | Default | Set by |
|---|---|---|
| `connector_check_account_id`, `connector_check_tunnel_id` | none — the role fails when either is empty | the private inventory |
| `connector_check_metrics_url` | `http://127.0.0.1:20241/ready` | the role, matching the tunnel's `--metrics` |
| `connector_check_log_directory` | `/var/log/cloudflared` | the role, matching the tunnel's `--log-directory` |
| the read token, the two ping URLs | Podman secrets `connector-read-token`, `ping-url-sources`, `ping-url-foreign`, at `/run/secrets/<name>` | the owner, at application time, like the tunnel token; never versioned |

| Step | Rule |
|---|---|
| own IDs | the current one from `/ready` (`connectorId`); the earlier ones from the `Generated Connector ID: <uuid>` lines of every `cloudflared*.log` in the log directory |
| listed IDs | every `client_id` in `GET /accounts/{account_id}/cfd_tunnel/{tunnel_id}/connections` |
| result, sources check | `/ready`, the log and the API read: a success ping; otherwise a ping to its `/fail`, naming what failed |
| result, foreign connector check | only when the API was read: a ping to its `/fail` when any listed ID is not one of the server's own, naming the foreign IDs in the request body; otherwise a success ping |
| on Healthchecks.io | two checks, e-mail to the owner on both: the sources check, period 5 minutes, grace 5 minutes; the foreign connector check, period 5 minutes, grace 1 hour, so a short outage of the API does not turn it down; set by the owner (contracts/platform-settings.md) |

The journal and the ping body name connector IDs, never an address.

## `site-release`, the change

| Item | Rule |
|---|---|
| `release_pull_max_archive_bytes`, in the role's defaults | 50 MiB, given to the script as `SITE_RELEASE_MAX_ARCHIVE_BYTES` |
| before downloading | an asset whose listed size is above the cap discards the release, with the reason in the journal |
| while downloading | a download that grows past the cap is stopped, and the release is discarded |

## The updates

| File | Content |
|---|---|
| `/etc/dnf/automatic.conf` | `upgrade_type = security`, `reboot = when-changed`; `reboot_command` and `random_sleep` as shipped |
| `dnf-automatic-install.timer` | enabled |
| `dnf-automatic-install.timer` drop-in | `OnCalendar=` cleared, then `OnCalendar=*-*-* 06:30`; `RandomizedDelaySec=0`; `Persistent=false` |

## The rest of the system

| Item | Rule |
|---|---|
| journald | `/etc/systemd/journald.conf.d/50-size.conf` with `SystemMaxUse=500M` and `Storage=persistent`, so the services' logs survive a restart |
| clock | `/etc/localtime` linked to `/usr/share/zoneinfo/Etc/UTC` |

## How the web server answers, added

| Request | Status | Body | Headers |
|---|---|---|---|
| `/_health` | 200 | the release's `version.json` | `Cache-Control: no-store`, besides feature 002's |

Every other answer is feature 002's.

## The smoke, added

Feature 002's checks ([contracts/server.md](../../002-commit-to-production/contracts/server.md), *The smoke*) run after the firewall, so the pull's run passes through the ruleset. Added:

| Check | Passes when |
|---|---|
| `nftables.service` | `ActiveState=active` |
| the loaded ruleset, `nft list table inet filter` | the table exists and its three chains have `policy drop` |
| `connector-check.timer`, as `site-web` | `ActiveState=active` |
| `GET https://sisbodeveloper.com.br/_health` from the owner's machine, only with `/srv/site/current` present | status 200, the body equal to `/srv/site/current/version.json`, `cf-cache-status` `DYNAMIC` or `BYPASS`, within 60 seconds |

## Proofs on the server

All of them are the owner's, recorded only in the private inventory repository (FR-029).

| Scenario | Command |
|---|---|
| story 1, 1 and 2 | a probe of every TCP and UDP port from another machine and from an external network |
| story 1, 3 | the same probe on the test machine with `nft flush ruleset`, then with the ruleset back |
| story 1, 6 | from the server, a connection to a port off the list and to a reserved address the inventory does not name; the same from inside a container; `nft list ruleset` before and after the containers start, compared (research §2) |
| story 1, 7 | as each user, `systemctl --user start site-release@pull.service` and `site-release@purge.service`, a run of `connector-check.service`, the tunnel's status, `podman pull` of each image by its digest and a run of `site-jobs-build.service`; `dnf makecache`, `chronyc tracking`, `getent ahosts github.com` |
| story 1, 8 | in each container, a write outside its writable mounts — `podman exec` in the running ones, the job's image run with its unit's options for the others; `ls -Z /srv/site` |
| story 1, 10 | `dnf updateinfo list --security`, and the restart time in the journal after a run that installed an update |
| story 1, 11 | each container's image run with its limits and a process that goes past them |
| all containers | `podman inspect`, for the options and the limits |
