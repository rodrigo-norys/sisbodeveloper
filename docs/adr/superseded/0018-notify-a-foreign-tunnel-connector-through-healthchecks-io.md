# ADR-0018 — A foreign tunnel connector is detected on the server and notified through Healthchecks.io

- **Status:** superseded by [ADR-0022](../0022-host-the-site-on-cloudflare-workers.md)
- **Date:** 2026-11-28
- **Supersedes:** none
- **Affected requirements:** [003 FR-030](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-003](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-004](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-025](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)

## Context

The site reaches visitors only through the Cloudflare Tunnel, whose credential is stored only on the server (`ADR-0003`; `decisions.md`, *Server*). Anyone holding that credential can run a connector, and Cloudflare forwards each request to the closest one; a copy of the credential outside the server would serve its own pages under the site's name to the visitors near it. Cloudflare's tunnel notifications cover the tunnel's creation, deletion and health, not a new connector. The owner must learn of a connector that is not the server's within 15 minutes, and of a check that cannot tell ([003 FR-030](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)). A connector's ID is drawn anew each time `cloudflared` starts, and only the server knows it; an old connection stays tracked for an undocumented "several minutes" after it ends. No secret may live in the repository or in CI (§3); the server stores no GitHub credential and sends no e-mail, and the domain neither sends nor receives e-mail (`decisions.md`, *Cloudflare, DNS*). The facts and their sources are in [003 research §17](../../../specs/003-hardened-monitored-server/research.md#17-the-tunnels-connectors).

## Decision

The connector check runs on the server, every 5 minutes, comparing the connectors the Cloudflare API lists for the tunnel with the IDs the server's own `cloudflared` reports, and the owner is notified through [Healthchecks.io](https://healthchecks.io/), which e-mails a check's change of state, with two checks: a dead man's switch that each run pings a success when it read `/ready`, the tunnel's log files and the API, and a failure when it could not; and a foreign connector check that each run that read the API pings a failure when a connector is not the server's, and a success when none is. A read-only API token and the two ping URLs are stored only on the server.

**Weight it adds:** nothing to the page and no library: a script in Python's standard library, a container in the tunnel's pod and its timer (`ADR-0021`), three more secrets on the server, one more outgoing destination, and an external service with an account in the owner's name, on its free plan.

**What the platform would do instead:** Cloudflare's own notifications have no event for a new connector, and Health Checks, which could watch an origin, are not on the Free plan; the server has no channel of its own to reach the owner.

## Rejected alternatives

### A scheduled Cloudflare Worker

**Why it was considered:** it runs outside the server, so whoever takes the server cannot silence it, and no new secret lives on the server; the read token and the ping URL would be Worker secrets.
**Why it was rejected:** it cannot read the server's own connector ID, so it could tell connectors apart only by count, with a tolerance for the undocumented minutes an old connection stays tracked, or by the public address the API lists for each, which does not tell apart a connector behind the server's own address; it could notify through the same Healthchecks.io check, which would also be its dead man's switch, while Cloudflare's own e-mail would need a sending domain, against `decisions.md`, *Cloudflare, DNS*.

### The owner's machine, or a workflow on GitHub

**Why it was considered:** no secret on the server, and GitHub already notifies the owner of a failed workflow.
**Why it was rejected:** the owner's machine is not always on, so it cannot meet 15 minutes; a workflow would hold the token in CI, against §3, and GitHub's schedule can be delayed or dropped.

### A push service such as ntfy or Pushover

**Why it was considered:** a single HTTP request reaches the owner's phone.
**Why it was rejected:** ntfy notices a check that stops ([003 research §17](../../../specs/003-hardened-monitored-server/research.md#17-the-tunnels-connectors)), but a run every 5 minutes publishes 288 messages a day, above the 250 of ntfy.sh's free tier; Pushover notices no check that stops, and is paid.

## Consequences

**Becomes possible:** an exact check — the server recognizes its own connectors by ID, not by count — and a second check that reports a broken check or a stopped server: by the schedule, a foreign connector reaches Healthchecks.io within 5 minutes, and a check or a server that stops turns its check down within about 10, plus the e-mail's delivery, which SC-009 measures for a foreign connector against the 15 minutes ([003 research §17](../../../specs/003-hardened-monitored-server/research.md#17-the-tunnels-connectors)).

**Becomes hard or impossible:** keeping the server's secrets to the tunnel credential and the purge token: the read token reads every tunnel of the account, since a token's policy cannot name one tunnel ([003 research §17](../../../specs/003-hardened-monitored-server/research.md#17-the-tunnels-connectors)); whoever holds a ping URL could send success pings and hide a check or a server that stops, though not a failure the server reports; Healthchecks.io keeps the address of the last pings, the server's public address; the check depends on a one-person company's free plan; Healthchecks.io closes an account with no log-in for more than a year, 30 days after a notice e-mail, so the owner logs in at least once a year; whoever takes the server holds the ping URLs too, and can keep sending success pings, so this path does not reveal a taken server; one that only stops the pings reaches the owner as a stopped server, not as a foreign connector.

**What must change with it:** [003 FR-003](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements) and [003 FR-004](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements) name the check; the recreation drill gets a read token and ping URLs of its own, so a test machine never pings for the server ([003 FR-025](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)); a new server role holds it ([003 contracts/server.md](../../../specs/003-hardened-monitored-server/contracts/server.md)); the private inventory holds the account and tunnel identifiers; the owner sets the token and the Healthchecks.io account, and the owner's routine logs in to Healthchecks.io at least once a year ([003 contracts/platform-settings.md](../../../specs/003-hardened-monitored-server/contracts/platform-settings.md)); research §3 lists the connector check among what leaves the server; the procedures for recreating and restoring the server clean up the old server's connections before it starts; the `tunnel` role writes the tunnel's log to a named volume on the server's disk (`--log-directory`), which the check mounts read-only, so the earlier connector IDs survive a restart ([003 contracts/server.md](../../../specs/003-hardened-monitored-server/contracts/server.md)); `constraints.md`, `architecture.md` §6, `decisions.md`, *Connector check* and *Server*, and `threat-model.md`, its assets and THR-03, THR-08 and THR-09.

## Reassessment trigger

Healthchecks.io changing its free plan or ceasing; a second server, whose connectors the check must also recognize; or Cloudflare adding a notification for a new connector.
