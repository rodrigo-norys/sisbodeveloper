# Quickstart: Hardened and monitored server

Phase 1 of [plan.md](plan.md). How to bring the feature up and prove each story. The steps marked **owner** are the owner's alone: the agent never reaches the server ([001 FR-022](../001-repository-foundation/spec.md#functional-requirements)) and applies no setting on GitHub or Cloudflare. A step that waits for the owner blocks only what depends on it (Principle VIII). Every proof is recorded where FR-029 sets: [verification.md](verification.md), or the private inventory repository.

## Prerequisites

- Feature 002 implemented: the roles, the release pull, the tunnel, the edge, the check after each publication, and the repository public.
- The private inventory holds `firewall_dns_servers` and, when the server needs them, `firewall_private_destinations`, `firewall_admin_inbound` and `firewall_dhcp` ([contracts/server.md](contracts/server.md)).
- **Owner**: the Web Analytics site in manual setup, and its token as the `COUNTER_TOKEN` variable, before the counter reaches `main` ([contracts/platform-settings.md](contracts/platform-settings.md)).

## Setup

```bash
npm ci
npm run verify          # the gate, with the monitors' suites and the counter's test
```

## Validation, story by story

### Story 1 — the server answers only through the tunnel (owner)

```bash
ansible-playbook site.yml --check --diff    # from the private inventory repository: the new ruleset shows here first
ansible-playbook site.yml                   # the smoke runs after the firewall: a failed check fails the run
ansible-playbook site.yml                   # the second pass reports no change
```

Then the proofs of [contracts/server.md](contracts/server.md), *Proofs on the server*: the probes from another machine and from an external network, the test machine with and without the rules, the outgoing connections refused and allowed, from the server and from inside a container, the ruleset compared before and after the containers start, each container's writes and limits, the security updates listed and `podman inspect` for each container. Every record goes into the private inventory repository.

### Story 2 — the owner learns when the site goes down (owner)

1. Turn on the Tunnel Health Alert and the `/_health` bypass rule ([contracts/platform-settings.md](contracts/platform-settings.md)).
2. From outside:

   ```bash
   curl -sI https://sisbodeveloper.com.br/_health    # 200, cf-cache-status: DYNAMIC
   gh workflow run availability.yml                  # passes
   ```

3. Stop the tunnel on the server: the alert's e-mail arrives; start it again: the next change arrives.
4. Stop the web server with the tunnel up: the next hourly run fails with `502`, and GitHub notifies the owner; with the pages in the edge cache, the same.
5. Record the outside lines in [verification.md](verification.md); the server's in the private repository.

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

### Story 6 — the drill and the restore (owner)

1. Create the drill's tunnel, test hostname, purge token, connector check read token and two Healthchecks.io checks; on a temporary machine, install the system and apply the playbook from the drill host of the private inventory, giving the drill's secrets when it asks for them; read `https://<test hostname>/version.json`; apply the playbook again.
2. Remove the test machine, the tunnel and the hostname, revoke the drill's purge and read tokens, and delete its Healthchecks.io checks.
3. Stop the server and clean up its connections on the site's tunnel; restore it from its backup in its own place; read the live `version.json`, then wait for the next pull; see no e-mail from the connector check.
4. Fill `tools/inventory-repo/drill-record.md` in the private repository, with both workflows' state and each total against the 24-hour recovery time objective; if the recreation does not fit within it, take a copy of the backup away from the server to the owner; confirm the private repository is kept in two places, one of them away from the server.
5. Repeat the restore every 3 months and when the backup's setup changes; the recreation before a new major release of the system or a rewritten role reaches the server, and after a new major version of Podman reaches it.

### Story 7 — the tunnel's connectors (owner)

1. Create the connector check's read token and the Healthchecks.io account, its two checks and the e-mail integration of [contracts/platform-settings.md](contracts/platform-settings.md); give the token and the two ping URLs when the playbook asks for them, and write the account and tunnel identifiers in the private inventory; apply the playbook.
2. See both checks on Healthchecks.io turn up, one success ping each every 5 minutes, and no e-mail.
3. On the drill's test tunnel, never the site's, with the check pointed at it: join a second connector and receive the foreign connector check's e-mail within 15 minutes; with the API made unreadable for a while, join it again and still receive that e-mail; restart the tunnel service and receive none; make the API unreadable to the check and receive the sources check's e-mail; restore it.
4. Note whether the `Generated Connector ID` line shows in the log directory's file at the tunnel's default log level, and how long a stopped connector stays listed; record both in the private repository.
