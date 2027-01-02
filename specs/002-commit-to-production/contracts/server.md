# Contract: the server

> **Ended on 2027-01-02**: no server of the owner's serves the site (ADR-0022), and its roles left the repository. Nothing here is in force; the file stays while features 003 to 005 link to it. What answers a request now is in [release.md](release.md), *The Worker's answers*.

What the roles leave on the server and how it answers (ADR-0003, ADR-0004, ADR-0008, ADR-0020, ADR-0021; `docs/decisions.md`, *Web server*, *Server*). Names only; no value of the infrastructure.

## `site-release`

One Python program, run in the jobs' image by AlmaLinux 10's default Python, 3.12 (research §15, §23). Each command is an instance of the `site-release@.container` template, started as the `site-release` user: `systemctl --user start site-release@<command>.service`.

| Command | Who runs it | Does |
|---|---|---|
| `site-release pull` | the timer, every 5 minutes | lists the releases, checks and installs the highest one that passes (research §15); with nothing to install, exits 0 and changes nothing |
| `site-release rollback` | the owner, on the server | switches to the previous release, records the one it left as withdrawn and removes its folder, purges the cache; with no previous release kept, exits 1, saying so in the user's journal, and changes nothing: no switch, no release withdrawn, no purge (FR-041) |
| `site-release purge` | the switch, the rollback and the web server role's handler | purges the zone's cache |
| `site-release status` | the owner | writes the release in use, the previous one and the withdrawn ones to the user's journal |

Exit codes: 0 when the command did what it says or had nothing to do; 1 when a step failed, with the reason in the user's journal. A discarded release is not a failure of `pull`: it is logged, and the next candidate is tried. A `rollback` with no previous release kept is a failure, not nothing to do.

## Files

| Path | Owner | Mode | Content |
|---|---|---|---|
| `/srv/site/releases/<tag>/` | `site-release` | read for all | the files of one release |
| `/srv/site/current` | `site-release` | link | the release in use |
| `/var/lib/site-release/state.json` | `site-release` | private | in use, previous, withdrawn |
| `/var/lib/site-release/cache/` | `site-release` | private | `gh`'s Sigstore trusted root, kept for a day |
| Podman secret `purge-token` | `site-release` | `0600`, the file driver's | the purge token, at `/run/secrets/purge-token` in the job |
| Podman secret `tunnel-token` | `site-web` | `0600`, the file driver's | the tunnel token, at `/run/secrets/tunnel-token`, read through `--token-file` |

## Units

Quadlet files in each user's `~/.config/containers/systemd/`; linger starts each user's manager at boot, and `cloudflared.container` and `caddy.container` carry `[Install]` with `WantedBy=default.target`, which Quadlet applies when it generates their units, so both start with the server. Every container has `ReadOnly=true`, `DropCapability=all`, `NoNewPrivileges=true`, no root inside and its image pinned by tag and digest, or, for the jobs, built from a base pinned by tag and digest (ADR-0021).

| User | Unit | Runs |
|---|---|---|
| `site-release` | `site-jobs.build` | builds the jobs' image from `ansible/roles/release_pull/files/Containerfile` (research §23) |
| `site-release` | `site-release@.container` | `site-release %i` in the jobs' image, `Type=oneshot`, `UserNS=keep-id`, `Environment=XDG_CACHE_HOME=/var/lib/site-release/cache`, `/srv/site` and `/var/lib/site-release` read-write (research §15) |
| `site-release` | `site-release-pull.timer` | `OnCalendar=*:0/5`, `RandomizedDelaySec=30`, starting `site-release@pull.service` |
| `site-web` | `site-web.pod` | the pod of the tunnel and the web server, with no port published |
| `site-web` | `cloudflared.container` | `tunnel --no-autoupdate run --token-file /run/secrets/tunnel-token`; `Restart=on-failure` (research §14) |
| `site-web` | `caddy.container` | Caddy with the project's Caddyfile, `/srv/site` read-only, `User=` a numeric UID, `ReloadSignal=SIGUSR1` (research §16) |

## The smoke

The `smoke` role, in a second play of `ansible/site.yml`, after every role and its handlers; skipped in a check run, and reporting no change (FR-053, research §13). A failed check fails the run, naming the unit or the request.

| User | Check | Passes when |
|---|---|---|
| `site-release` | `site-release-pull.timer` | `ActiveState=active` |
| `site-release` | `systemctl --user start site-release@pull.service` | the start returns and the unit's `Result=success` |
| `site-web` | `caddy.service`, `cloudflared.service` | `ActiveState=active`, within 60 seconds |
| `site-web` | `podman exec systemd-caddy wget -q -O /dev/null http://127.0.0.1:8080/version.json`, only with `/srv/site/current` present | exit 0 |

## How the web server answers

| Request | Status | Body |
|---|---|---|
| a file of the release in use | 200 | the file |
| a nonexistent path under `/en/` | 404 | `/en/404/index.html` |
| a nonexistent path under `/pt-br/`, or with no prefix | 404 | `/pt-br/404/index.html` |
| `/pt-br/404/` or `/en/404/` asked directly | 404 | that language's "not found" page |

Every answer carries `Referrer-Policy: strict-origin-when-cross-origin` and `Permissions-Policy: camera=(), microphone=(), geolocation=()`. `Cache-Control`: `public, max-age=0` for HTML, `version.json`, `/theme.js`, `/icon.svg` and every `preview.png`; `public, max-age=31536000, immutable` under `/_astro/`. Never `must-revalidate`, `proxy-revalidate` or `s-maxage`. The web server listens only on `127.0.0.1:8080`, with no admin API and no automatic HTTPS.
