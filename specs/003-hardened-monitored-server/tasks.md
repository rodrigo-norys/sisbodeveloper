---

description: "Task list for feature 003-hardened-monitored-server"
---

# Tasks: Hardened and monitored server

**Input**: Design documents from `specs/003-hardened-monitored-server/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: requested. SC-003 asks the weekly check to fail on 100% of the planted defects, and the plan's *Testing* names `node:test` for both monitors, Playwright for the counter and Python's `unittest` for `site-release`. Each story writes its suites first; they fail before the code exists. The scenarios on the server, on GitHub and on the live site are proven by a command and recorded where FR-029 sets.

**Organization**: tasks are grouped by user story, so each story can be implemented and tested on its own.

**Order with the rest of the project**: this feature is implemented after feature 002, whose roles, workflows, edge and publication check it extends, with the repository already public.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to (US1 to US7)
- **Owner:** the task is the owner's own step; the agent does not do it, and the tasks that depend on it wait (Principle VIII)

## Rules for every task

- **Fixtures built at run time.** Every stand-in — the live site, GitHub's API, an external site, a release, a role — is built by the test in a temporary folder or served on the loopback address, never versioned, and no suite touches the network.
- **Nothing versioned reveals the infrastructure.** No file names the server, its address, its network or an identifier; the inventory's values, the records of checks made inside the server or on the test machine, and the probes of the server's ports live only in the private inventory repository (FR-029). No record holds the rate limit's value.
- **Everything stays inside the server.** No role changes anything outside the server it provisions (FR-006).
- **Every pin is the newest version at least 7 days old when the task pins it** ([research.md](research.md) §1).
- **Check modules.** A new module in `tools/gate/checks/` exports its identifier, its modes and a function that takes the run context and returns findings, like feature 001's.
- **The agent never reaches the server** ([001 FR-022](../001-repository-foundation/spec.md#functional-requirements)), nor applies a setting on GitHub or Cloudflare: every task that does is the owner's.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: the starting point and the names the stories rely on.

- [X] T001 [P] Confirm the prerequisites of [quickstart.md](quickstart.md): feature 002 implemented on `main` — `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` pass —, its server live through the tunnel and the repository public. A missing item goes to the owner and blocks only the tasks that need it (Principle VIII)
- [X] T002 [P] Extend the `test` script of `package.json` to run `node --test` over `tools/monitor/` besides its current folders
- [X] T003 [P] Confirm that the roles of feature 002 hold the pins where [contracts/monitors.md](contracts/monitors.md), part 4, reads them — the `Image=` lines, `tag@sha256:digest`, of `caddy.container` in `ansible/roles/web_server/` and of `cloudflared.container` in `ansible/roles/tunnel/`, and the `ADD` of `gh` in `ansible/roles/release_pull/files/Containerfile` —, and move them there when feature 002 placed them elsewhere

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the gate runs the monitors' suites, which stories 2 and 3 write.

**⚠️ CRITICAL**: stories 2 and 3 do not start before this phase ends.

- [X] T004 Write `tools/gate/test/monitor-tests.test.mjs`: a failing test in a fixture's `tools/monitor/` suite fails with `monitor-tests <test name>`; passing suites pass ([contracts/monitors.md](contracts/monitors.md), *Tests*)
- [X] T005 Implement `tools/gate/checks/monitor-tests.mjs`, which runs `node --test` over `tools/monitor/`, in the `full` and `staged` modes, with no network; depends on T004
- [X] T006 Register `monitor-tests` in `tools/gate/checks/index.mjs` and in `tools/gate/test/registry.test.mjs`, which compares the whole registry and the number of checks, and run the gate green on the project; depends on T005

**Checkpoint**: the gate runs the monitors' suites, and they are empty.

---

## Phase 3: User Story 1 - The server answers only through the tunnel (Priority: P1) 🎯 MVP

**Goal**: the server refuses every incoming connection beyond the administration path the inventory names, lets out only the ports and protocols its services use, runs each service in a rootless container within limits, and installs its security updates, restarting in a fixed window.

**Independent Test**: probe every port from another machine and from an external network and see no answer; on a test machine, see a service answer only with the rules removed; see the outgoing connections off the list refused and the needed ones work; make each service write outside its place and pass its limits, and see both held.

**Depends on**: Setup.

### Tests for User Story 1

- [X] T007 [P] [US1] Extend `ansible/roles/release_pull/files/tests/test_site_release.py`: a release whose archive the API lists above the cap is discarded, and the next legitimate one installed; a download that grows past the cap is stopped and its release discarded; a release under the cap is installed ([data-model.md](data-model.md) `Service limits.disk`; FR-006)

### Implementation for User Story 1

- [X] T008 [P] [US1] Write the `firewall` role in `ansible/roles/firewall/`: `defaults/main.yml` with `firewall_admin_inbound`, `firewall_private_destinations`, `firewall_dns_servers` and `firewall_dhcp` ([data-model.md](data-model.md) `Firewall ruleset.inventory values`); `templates/nftables.conf.j2` with the chains of [contracts/server.md](contracts/server.md) *The firewall* ([data-model.md](data-model.md) `Firewall ruleset.incoming`, `Firewall ruleset.forwarded`, `Firewall ruleset.outgoing`, `Firewall ruleset.reserved ranges` and `Firewall ruleset.refused outgoing`), the reserved ranges written in CIDR notation; `tasks/main.yml` stopping, disabling and masking `firewalld.service`, installing `nftables`, writing `/etc/sysconfig/nftables.conf` with `validate: nft -c -f %s` ([data-model.md](data-model.md) `Firewall ruleset.file`), enabling `nftables.service`, and failing when `firewall_dns_servers` is empty; a handler that reloads the service (FR-001 to FR-003, FR-006; [research.md](research.md) §2 and §3)
- [X] T009 [P] [US1] Write the `updates` role in `ansible/roles/updates/`: `/etc/dnf/automatic.conf` with `upgrade_type = security` and `reboot = when-changed`, `dnf-automatic-install.timer` enabled, and its drop-in of [contracts/server.md](contracts/server.md) *The updates* — `OnCalendar=*-*-* 06:30`, `RandomizedDelaySec=0`, `Persistent=false` ([data-model.md](data-model.md) `Security updates.updates`, `Security updates.run` and `Security updates.restart`; FR-005; [research.md](research.md) §5)
- [X] T010 [P] [US1] Add to the `base` role in `ansible/roles/base/` journald's `50-size.conf` with `SystemMaxUse=500M` and `Storage=persistent` and `/etc/localtime` linked to `Etc/UTC` with `ansible.builtin.file` ([data-model.md](data-model.md) `Service limits.disk`; [contracts/server.md](contracts/server.md) *The rest of the system*)
- [X] T011 [P] [US1] Change the `tunnel` role in `ansible/roles/tunnel/`: `cloudflared.container` of [contracts/server.md](contracts/server.md) *The containers* — the command line with `--metrics 127.0.0.1:20241` and `--log-directory /var/log/cloudflared`, `cloudflared-log.volume` mounted read-write, `LogDriver=journald`, the limits and `Restart=on-failure` ([data-model.md](data-model.md) `Service limits.service`, `Service limits.container`, `Service limits.memory`, `Service limits.processor` and `Service limits.tasks`; FR-004, FR-006; [research.md](research.md) §4 and §17)
- [X] T012 [P] [US1] Add to `caddy.container` in `ansible/roles/web_server/` `LogDriver=journald`, the limits and `Restart=on-failure` of [contracts/server.md](contracts/server.md) *The containers* ([data-model.md](data-model.md) `Service limits.memory`, `Service limits.processor` and `Service limits.tasks`; FR-006)
- [X] T013 [US1] Add to `site-release@.container` in `ansible/roles/release_pull/` `LogDriver=journald` and the limits of [contracts/server.md](contracts/server.md) *The containers*, and to `files/site_release.py` the archive size cap of *`site-release`, the change*, with `release_pull_max_archive_bytes` in the role's defaults ([data-model.md](data-model.md) `Service limits.memory`, `Service limits.processor`, `Service limits.tasks` and `Service limits.disk`; FR-006); depends on T007
- [X] T014 [US1] Set the order of `ansible/site.yml` to `base`, `updates`, `release_pull`, `tunnel`, `web_server`, `firewall` — the order of [contracts/server.md](contracts/server.md) *Roles*, the firewall last, then the smoke's play ([research.md](research.md) §2) —, add `nftables.service` to the `smoke` role's active units ([contracts/server.md](contracts/server.md) *The smoke, added*), and run the gate green — `ansible-lint` and `server-scripts`; depends on T008 to T013
- [X] T015 [US1] **Owner:** write in the private inventory `firewall_dns_servers` and, when the server needs them, `firewall_private_destinations`, `firewall_admin_inbound` and `firewall_dhcp` ([data-model.md](data-model.md) `Firewall ruleset.inventory values`; FR-002)
- [X] T016 [US1] **Owner:** from the private inventory repository, run the playbook with `--check --diff` and read the new ruleset before it is applied; apply it; apply it again and see no change, with the smoke passing after the firewall (scenarios 9 and 12; FR-007, FR-053); depends on T014 and T015
- [X] T075 [US1] Make the `smoke` role require the firewall's rules loaded, besides `nftables.service` active, as [contracts/server.md](contracts/server.md) *The smoke, added* sets, and run the gate green (FR-053; [research.md](research.md) §2); depends on T014
- [ ] T017 [US1] **Owner:** prove scenarios 1 to 8, 10 and 11 of story 1 with [contracts/server.md](contracts/server.md) *Proofs on the server*, the connector check left to T068 — scenario 3 on a test machine provisioned by the same roles; scenario 6 also from inside a container, with `nft list ruleset` compared before and after the containers start, and if either shows a rule the role did not write or a destination the ruleset should refuse, the task stops and ADR-0021 goes back to the owner —, run `podman inspect` for each container ([data-model.md](data-model.md) `Service limits.exposure`), and record each result only in the private inventory repository (FR-029); depends on T016
- [ ] T018 [US1] **Owner:** after the first week, read each container's `memory.peak` and `pids.peak` and its `cpu.stat` throttling counters on the server, counted since the container's last start, confirm or correct its limits through the inventory, and record the reading in the private inventory repository ([research.md](research.md) §4); depends on T016

**Checkpoint**: every port gives no answer from outside, while the site answers through the tunnel (SC-001), and every refused destination and limit holds (SC-008).

---

## Phase 4: User Story 2 - The owner learns when the site goes down (Priority: P1)

**Goal**: the tunnel alert by e-mail, and an hourly check that fails whenever the server does not answer `/_health` with a valid `version.json`, even with the pages in the cache.

**Independent Test**: stop the tunnel and receive the e-mail; stop the web server, or leave it without the site, and see the next hourly run fail and notify the owner.

**Depends on**: Foundational; the live proof also on US1 (T016).

### Tests for User Story 2

- [X] T019 [P] [US2] Write `tools/monitor/availability.test.mjs` against a local server on the loopback address: 200 with `{"version":"v7"}` and `DYNAMIC` passes, and with `BYPASS`; `HIT`, `STALE`, `MISS`, `EXPIRED` and no `cf-cache-status` fail; `502`, `530`, a redirect, `{"version":"v0"}`, another body and no answer fail; a failure followed by a pass passes, two failures followed by a pass pass, and three failures fail, with no fourth request; each attempt prints one line with the time, the status, the version, the cache state and `cf-ray` (FR-009, FR-010)

### Implementation for User Story 2

- [X] T020 [US2] Write `tools/monitor/availability.mjs`, with the request, the pass and fail rules, the retry and the line of [contracts/monitors.md](contracts/monitors.md) *`availability.yml`* ([data-model.md](data-model.md) `Availability check run.time`, `Availability check run.status`, `Availability check run.version`, `Availability check run.cache state`, `Availability check run.datacenter` and `Availability check run.attempts`); depends on T019
- [X] T021 [P] [US2] Add to the `web_server` role's Caddyfile the `/_health` route of [contracts/server.md](contracts/server.md) *How the web server answers, added*, answering the release's `version.json` with `Cache-Control: no-store`, and run the gate green
- [X] T074 [US2] Add to the `smoke` role the request of `/_health` through the domain, from the owner's machine, of [contracts/server.md](contracts/server.md) *The smoke, added* ([research.md](research.md) §2), and run the gate green (FR-053); depends on T014 and T021
- [X] T022 [US2] Write `.github/workflows/availability.yml` with the common shape of [contracts/monitors.md](contracts/monitors.md) — `schedule` at `17 * * * *` and `workflow_dispatch`, `contents: read` only, checkout without persisted credentials, Node from `.node-version` with `package-manager-cache: false`, a 5-minute timeout —, running `node tools/monitor/availability.mjs`, so that zizmor passes (FR-009, FR-015); depends on T020
- [ ] T023 [US2] **Owner:** apply the rows of [contracts/platform-settings.md](contracts/platform-settings.md) for this story — the Tunnel Health Alert by e-mail, confirming the account's Zero Trust organization; the Cache Rule that bypasses `/_health`; and the notification setting "Email", "Only notify for failed workflows" (FR-008; [research.md](research.md) §11 and §12)
- [X] T024 [US2] **Owner:** apply the playbook with the `/_health` route and see the smoke's request to it pass; depends on T021, T016 and T074
- [ ] T025 [US2] Prove scenario 4 of story 2 from outside — `curl -sI https://sisbodeveloper.com.br/_health` answers 200 with `cf-cache-status: DYNAMIC` or `BYPASS` — and record it in [verification.md](verification.md); depends on T023 and T024
- [ ] T026 [US2] **Owner:** prove scenarios 1, 2, 3, 5, 6 and 7 of story 2: a manual run of `availability.yml` that passes; the tunnel stopped and started again, with both e-mails; the web server stopped with the tunnel up, and again with the pages in the cache, each failing the next hourly run with a notification; the site link pointed, for the test only, at an empty folder, failing the run; the runs at minute 17. The outside records — the runs, the e-mails' subjects — go into [verification.md](verification.md), with no address; the server's, into the private inventory repository (FR-029); depends on T022 and T025

**Checkpoint**: every stop reaches the owner, the web server's at the first hourly check after it (SC-002).

---

## Phase 5: User Story 3 - The live site is checked every week (Priority: P2)

**Goal**: a weekly run that fails on a broken external link, a script the build did not produce, a live site behind the highest-numbered release, a pinned program behind its upstream, and a scheduled check about to stop.

**Independent Test**: plant each defect in the local stand-ins and see the run fail, naming it; with everything in order, see it pass; on the live site, run it once and see it pass.

**Depends on**: Foundational and T003.

### Tests for User Story 3

- [ ] T027 [P] [US3] Write `tools/monitor/weekly-version.test.mjs`: live below highest, published 30 minutes ago or more, fails; published less than 30 minutes ago, passes as in the publication window; the "latest" mark on an old release is ignored; drafts are ignored; a live version that is no published release fails (FR-011, FR-013)
- [ ] T028 [P] [US3] Write `tools/monitor/weekly-scripts.test.mjs`, with a release built at run time and `gh` replaced by a stub: a live page with a script its release page lacks fails, naming the page and the script, by `src` and by inline digest; a page that does not answer 200 fails; the root page is skipped; each "not found" page is compared through a nonexistent URL under its prefix, which fails when it does not answer 404; a live `robots.txt` that differs from the release's fails; an attestation the stub refuses stops the part before unpacking (FR-011, FR-012)
- [ ] T029 [P] [US3] Write `tools/monitor/weekly-links.test.mjs`: `404` and `410` are broken; a name that does not resolve, a refused connection and a timeout are retried once and then broken; `401`, `403`, `429`, `5xx` and a status of the site's own are listed as not checked without failing; `405` to `HEAD` falls back to `GET`; redirects are followed up to 5 (FR-014)
- [ ] T030 [P] [US3] Write `tools/monitor/weekly-pins.test.mjs`, with Docker Hub's and GitHub's APIs played by a local server: an image tag of the same form above the pin, pushed 7 days ago or more, fails, naming the image, both tags and the date; the pinned tag on another digest, pushed 7 days ago or more, fails, naming both digests; either younger than 7 days passes; a tag of another form is ignored; a `gh` release above the pin, published 7 days ago or more, fails; one younger, a draft and a pre-release are ignored; a Quadlet file or `Containerfile` without the pin fails (FR-012)
- [ ] T031 [P] [US3] Write `tools/monitor/weekly-health.test.mjs`: a last commit on `main` 45 days old or more fails, naming the date; the hourly workflow in any `state` other than `active` fails, naming it (FR-016)
- [ ] T070 [P] [US3] Write `tools/monitor/weekly-edge.test.mjs`, with the DNS resolver played by the local server and the TLS probe replaced by a stub: each setting of part 6 passes with its expected answer and fails, naming the setting and what it found, with a wrong one — the root redirect elsewhere, HTTP not sent to HTTPS, a TLS 1.1 handshake completed, HSTS missing, shorter, with `includeSubDomains` or with `preload`, no `nosniff`, `AD` false, `Status` 3 with `AD` true, a CAA naming another authority, an MX other than the null MX, a second SPF record or one other than `v=spf1 -all`, DMARC without `p=reject` —; an error raised on the client, a resolver that does not answer twice, and an HTTP 429 or 502 answered twice — the second after the `Retry-After` of a 429 — are `cannot read` and fail; an `MX` answer holding DNSSEC records beside the null MX passes, since only type 15 is counted (FR-011, FR-012)
- [ ] T032 [P] [US3] Write `tools/monitor/weekly.test.mjs`: one failing part fails the run, and the other parts still run and print their lines

### Implementation for User Story 3

- [ ] T033 [P] [US3] Write `tools/monitor/weekly/version.mjs` ([data-model.md](data-model.md) `Weekly check run.version`; [contracts/monitors.md](contracts/monitors.md), part 1); depends on T027
- [ ] T034 [P] [US3] Write `tools/monitor/weekly/scripts.mjs`: download the release in use, verify its attestation with `gh attestation verify --bundle` as the server does, only then unpack it with the system's `tar`, and compare the scripts with `parse5` and `robots.txt` byte for byte ([data-model.md](data-model.md) `Weekly check run.scripts`; part 2); depends on T028
- [ ] T035 [P] [US3] Write `tools/monitor/weekly/links.mjs` ([data-model.md](data-model.md) `Weekly check run.links`; part 3); depends on T029
- [ ] T036 [P] [US3] Write `tools/monitor/weekly/pins.mjs`, reading the pins of T003 ([data-model.md](data-model.md) `Weekly check run.pins`; part 4); depends on T030 and T003
- [ ] T037 [P] [US3] Write `tools/monitor/weekly/health.mjs` ([data-model.md](data-model.md) `Weekly check run.health`; part 5); depends on T031
- [ ] T071 [P] [US3] Write `tools/monitor/weekly/edge.mjs`, with Node's `tls` at OpenSSL security level 0 for the TLS 1.1 probe and Google Public DNS's JSON API for the DNS ([data-model.md](data-model.md) `Weekly check run.edge`; [contracts/monitors.md](contracts/monitors.md), part 6); depends on T070
- [ ] T038 [US3] Write `tools/monitor/weekly.mjs`, which runs the six parts, prints their lines and exits 1 when any fails; depends on T032 to T037 and T071
- [ ] T039 [US3] Write `.github/workflows/weekly.yml` with the common shape of [contracts/monitors.md](contracts/monitors.md) — `schedule` at `41 9 * * 1` and `workflow_dispatch`, `contents: read` and `actions: read` only, the run's token in `GH_TOKEN`, `npm ci`, a 15-minute timeout —, running `node tools/monitor/weekly.mjs`, so that zizmor passes (FR-011, FR-015, FR-016); depends on T038
- [ ] T040 [US3] **Owner:** run `weekly.yml` by hand on the live site and see it pass (scenario 6); the agent records the run's lines in [verification.md](verification.md); depends on T039

**Checkpoint**: the suites fail on 100% of the planted defects, naming each, and the live run passes (SC-003).

---

## Phase 6: User Story 4 - The edge limits each visitor's rate and watches the scripts (Priority: P2)

**Goal**: the rate limit answers 429, and the script monitor watches the scripts in a sample of visits.

**Independent Test**: a burst above the limit gets 429, a burst at the projection gets none, and a script added in a browser shows in the monitor.

**Depends on**: nothing in this feature: the settings are the owner's.

- [ ] T041 [US4] **Owner:** apply the rate limiting rule and Client-Side Security's continuous script monitoring of [contracts/platform-settings.md](contracts/platform-settings.md), with the projection of [research.md](research.md) §8, which counts every request of a page view, the cached files included (FR-017, FR-018)
- [ ] T042 [US4] **Owner:** prove scenarios 1 and 2 of story 4 — a burst above the limit gets 429 with error 1015, a burst at the projection gets none —; the agent records the statuses in [verification.md](verification.md), with the command stripped of the size of its bursts, never the rate (FR-029); depends on T041
- [ ] T043 [US4] **Owner:** prove scenarios 3 and 4 of story 4 in a browser, over several visits: a script added in the browser shows in the monitor's dashboard, and the report-only header shows in a sample of the responses; the agent records the result in [verification.md](verification.md) ([research.md](research.md) §9); depends on T041

**Checkpoint**: every burst above the limit gets 429, and none at the projection does (SC-004).

---

## Phase 7: User Story 5 - Visits are counted, without the owner's (Priority: P2)

**Goal**: the counter in every page of the publication build, never loaded in the owner's marked browser, with its domains in one place.

**Independent Test**: build with a placeholder token and see the counter's script requested once in a new browser, never after `?skip-count`, and again in a new context; build without the token and see no counter.

**Depends on**: Setup; the live proof on a publication after T047.

### Tests for User Story 5

- [ ] T044 [P] [US5] Write `tests/site/counter.test.mjs` with the cases of [contracts/counter.md](contracts/counter.md) *Tests*, over a build made in a temporary folder with a placeholder `COUNTER_TOKEN`, every request to the counter's origin answered by the test — including the same text and links with script on and off over that build, and the publication build failing without `COUNTER_TOKEN` (FR-019 to FR-022)

### Implementation for User Story 5

- [ ] T045 [P] [US5] Create `src/analytics/counter.ts` with the exports of [contracts/counter.md](contracts/counter.md) *The one place*; `COUNTER_REPORT_ORIGIN` holds the FAQ's value for manual embedding, `https://cloudflareinsights.com`, until T051 measures it (FR-021; [research.md](research.md) §10)
- [ ] T046 [US5] Create `src/components/Counter.astro` with the four steps of [contracts/counter.md](contracts/counter.md) *The component* ([data-model.md](data-model.md) `Owner's browser mark.set by`, `Owner's browser mark.stored`, `Owner's browser mark.effect` and `Owner's browser mark.lost`), reading `COUNTER_TOKEN` at build time as *The token* says — nothing rendered without it, and the publication build failing without it, as it does without `SITE_VERSION` ([002 research §2](../002-commit-to-production/research.md)) —; put it in the `head` of `src/components/Document.astro`, the layout of both home pages and both "not found" pages (FR-019, FR-020); depends on T044 and T045
- [ ] T047 [US5] Pass `COUNTER_TOKEN` from `vars.COUNTER_TOKEN` to the build step of `.github/workflows/publish.yml`, so that zizmor passes, and run the gate green, the check of [002 FR-008](../002-commit-to-production/spec.md#functional-requirements) included (FR-022); depends on T046
- [ ] T048 [US5] **Owner:** create the Web Analytics site for `sisbodeveloper.com.br` with **Enable with JS Snippet installation**, and its token as the Actions variable `COUNTER_TOKEN`, before T047 reaches `main` ([contracts/platform-settings.md](contracts/platform-settings.md); FR-019)
- [ ] T049 [US5] **Owner:** after the first publication with the counter, read in a browser's developer tools where the beacon sends its data and that its request is accepted, and tell the agent the origin ([research.md](research.md) §10); depends on T047 and T048
- [ ] T050 [US5] Set `COUNTER_REPORT_ORIGIN` to the origin of T049, run the gate green, and record the measure in [verification.md](verification.md); depends on T049
- [ ] T051 [US5] **Owner:** prove scenarios 1 to 5 of story 5 on the live site — an ordinary visit counted with its page, referring host and day; `?skip-count` leaving the address bar and the browser's later visits uncounted; a private window counted; a browser without script uncounted —, and open a test post's link from LinkedIn's app and from its website to read the referring host the count shows ([data-model.md](data-model.md) `Visit count.page`, `Visit count.source`, `Visit count.day`, `Visit count.reading` and `Visit count.retention`); if LinkedIn does not show, record it and take FR-023 to the owner's decision; the agent records the results in [verification.md](verification.md); depends on T050

**Checkpoint**: no visit from a marked browser enters the count, and the owner reads a post's LinkedIn visits (SC-005).

---

## Phase 8: User Story 6 - The server is recreated from scratch and comes back from its backup (Priority: P3)

**Goal**: the server rebuilt on a temporary machine with no step done by hand, the backup restored in its own place, and both rehearsals on their cadence.

**Independent Test**: rebuild on a temporary machine with its own tunnel and see the test hostname serve the latest release; remove it; restore the server in place and see the site answer and the pull resume.

**Depends on**: US1, US2 and US5, whose roles and route the drill rebuilds.

- [ ] T052 [P] [US6] Write `tools/inventory-repo/drill-record.md`, the drill record's template with no value ([data-model.md](data-model.md) `Drill record.kind`, `Drill record.date`, `Drill record.trigger`, `Drill record.stages`, `Drill record.recovery time`, `Drill record.manual steps`, `Drill record.result` and `Drill record.workflows`; FR-028)
- [ ] T053 [US6] **Owner:** create the drill host in the private inventory, with the source of the machine's first access in `firewall_admin_inbound` ([research.md](research.md) §2); the drill's tunnel and test hostname in the dashboard, with their own token; the drill's purge token, with the zone's "Cache Purge" permission only; and the drill's connector check read token and two Healthchecks.io checks, of [contracts/platform-settings.md](contracts/platform-settings.md) (FR-025; [research.md](research.md) §13)
- [ ] T054 [US6] **Owner:** on a temporary machine, install the system and apply the playbook from the drill host, giving the drill's secrets when it asks for them; read the test hostname's `version.json`; apply the playbook again and see no change (scenarios 1 and 2; FR-024, FR-025); depends on T014, T021, T053
- [ ] T055 [US6] For each step the drill had to do by hand, write it as a task of its role and run the gate green; the owner then runs T054 again (scenario 5; FR-026); depends on T054
- [ ] T056 [US6] **Owner:** remove the temporary machine, the drill's tunnel and the test hostname, revoke the drill's purge token and read token, and delete the drill's Healthchecks.io checks (scenario 3); depends on T054 and T055
- [ ] T057 [US6] **Owner:** stop the server, clean up its connections on the site's tunnel as [contracts/platform-settings.md](contracts/platform-settings.md)'s routine says, and restore it from its backup in its own place; see no e-mail from the connector check (story 7, scenario 3); read the live `version.json`, wait for the next pull, and read both scheduled workflows' state (scenario 4; FR-016, FR-027)
- [ ] T058 [US6] **Owner:** fill `tools/inventory-repo/drill-record.md` in the private inventory repository for the recreation and for the restore, with each stage's times and each total against the 24-hour recovery time objective (scenario 6; FR-028); if the restore does not fit within it, stop and take it to the owner; if the recreation does not fit within it, stop and take to the owner a copy of the backup away from the server (research §13); confirm the private repository is kept in two places, one of them away from the server (research §13); and put the restore's 3-month reminder in the owner's calendar (scenario 7); depends on T052, T056 and T057

**Checkpoint**: the server rebuilt with no step by hand, nothing left behind, the site back from the backup within the recovery time objective and every stage timed (SC-006).

---

## Phase 8b: User Story 7 - The owner learns when another connector joins the tunnel (Priority: P2)

**Goal**: a connector other than the server's, or a check that cannot tell, reaches the owner within 15 minutes, through Healthchecks.io ([ADR-0018](../../docs/adr/0018-notify-a-foreign-tunnel-connector-through-healthchecks-io.md)).

**Independent Test**: on the drill's test tunnel, never the site's, join a second connector and receive the e-mail within 15 minutes; restart the tunnel service and receive none.

**Depends on**: US1, whose tunnel role fixes the metrics address and whose firewall lets out TCP 443; US6's drill tunnel for the proof.

- [ ] T064 [P] [US7] Write `ansible/roles/connector_check/files/tests/test_connector_check.py` with `unittest`, with `/ready`, the API and Healthchecks.io played by a local HTTP server on the loopback address and fixtures built at run time — log files with `Generated Connector ID` lines, rotated ones included —: only own IDs, success to both checks; an earlier own ID still listed, success to both; a foreign ID, `fail` to the foreign connector check naming it and success to the sources check; `/ready` or the log unreadable, `fail` to the sources check naming the source, with the foreign connector check still pinged from the API; the API unreadable, `fail` to the sources check and no ping to the foreign connector check; no address in any output (scenarios 1 to 4; [data-model.md](data-model.md) `Connector check run.own IDs`, `Connector check run.listed IDs`, `Connector check run.foreign IDs`, `Connector check run.failed source` and `Connector check run.ping`); the suite fails before the script exists
- [ ] T065 [US7] Write the `connector_check` role of [contracts/server.md](contracts/server.md): the script, in Python's standard library, filling [data-model.md](data-model.md) `Connector check run.time`, `Connector check run.own IDs`, `Connector check run.listed IDs`, `Connector check run.foreign IDs`, `Connector check run.failed source` and `Connector check run.ping`; `connector-check.container` in the `site-web` pod, with `StartWithPod=false`, and its jobs' image built by `site-web` from the same `Containerfile`, with the tunnel's log volume read-only and [data-model.md](data-model.md) `Service limits.container`, `Service limits.memory`, `Service limits.processor` and `Service limits.tasks`, and the user timer `connector-check.timer`; the secrets, asked at application time when missing; the role failing when the account or tunnel identifier is empty (FR-004, FR-030); depends on T064
- [ ] T066 [US7] Extend `verify.yml`'s job `server-python`, which runs the suites on the server's Python 3.12 ([002 research §15](../002-commit-to-production/research.md)), to run the connector check's suite beside `site-release`'s; add to the test of `tools/gate/checks/server-scripts.mjs`, which already runs the suite of every role, a case with two roles' suites; and run the gate green — `ansible-lint` and `server-scripts`; depends on T065
- [ ] T067 [US7] Add `connector_check` to `ansible/site.yml`, before `firewall`, and `connector-check.timer` to the `smoke` role's active units ([contracts/server.md](contracts/server.md)); depends on T014 and T065
- [ ] T068 [US7] **Owner:** create the read token and the Healthchecks.io account, its two checks and the e-mail integration of [contracts/platform-settings.md](contracts/platform-settings.md); give the token and the two ping URLs when the playbook asks for them, and write the identifiers in the private inventory; apply the playbook; see one success ping to each check every 5 minutes and no e-mail (scenario 1); prove the connector check's part of scenarios 7 and 8 of story 1 with [contracts/server.md](contracts/server.md) *Proofs on the server*, and record it only in the private inventory repository (FR-029); add the yearly Healthchecks.io log-in to the owner's calendar; depends on T016 and T067
- [ ] T069 [US7] **Owner:** in the next recreation drill (T054), with the drill's tunnel, read token and Healthchecks.io checks (T053), prove scenarios 2 to 4 — a second connector reaches the owner within 15 minutes, also while the sources check is down, a restart of the tunnel service does not, an unreadable API does —; confirm that the `Generated Connector ID` line shows in the log directory's file at the tunnel's default log level — if it does not, the task stops and the question goes to the owner (Principle VIII) —, and measure how long a stopped connector stays listed; then rehearse the cleanup of [contracts/platform-settings.md](contracts/platform-settings.md)'s routine: stop the test machine's connector, start a new one in its place as a recreation would, clean up the old connections in the dashboard, and see no e-mail (scenario 3); the agent records in [verification.md](verification.md) only what names neither the server nor its network (FR-029, SC-009); depends on T053, T054 and T067

**Checkpoint**: every connector joined to the test tunnel reaches the owner within 15 minutes, and none of the server's own reconnections does (SC-009).

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: the registry, the documents, the incident runbooks and the whole feature validated.

- [ ] T059 Confirm that `tools/gate/test/registry.test.mjs` holds the checks of features 001 and 002 and `monitor-tests`, added by T006, and no other
- [ ] T060 Bring the facts of [research.md](research.md) into `docs/decisions.md` and `docs/risks.md`, each line pointing to its detail and not repeating it: `docs/decisions.md`, *Cloudflare, script monitor* — a sample of the HTML responses and no alert on the Free plan (§9); `docs/decisions.md`, *Availability check* — the `/_health` route and the cache states that pass (§6); and R-16's mitigation in `docs/risks.md` — the three layers of §11, now that the documentation was read
- [ ] T061 Run the steps of [quickstart.md](quickstart.md) not yet covered by a suite or an earlier task, and confirm each gives its expected result
- [ ] T062 Confirm that [verification.md](verification.md) holds no record that names the server, its network or the rate limit's value, and that the gate passes over it (SC-007)
- [ ] T072 [P] Write `tools/inventory-repo/runbook.md`, the runbook's template with no value ([data-model.md](data-model.md) `Runbook.trigger`, `Runbook.impact`, `Runbook.steps`, `Runbook.done when`, `Runbook.record` and `Runbook.last review`; FR-031)
- [ ] T073 **Owner:** write, in the private repository, from T072's template, a runbook for each notice and each incident FR-031 lists, with its first review date, and put the yearly review in the owner's calendar beside the threat model's (SC-010); depends on T072
- [ ] T063 Run `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` on the finished feature; all three pass, with no check downgraded and no finding silenced (Principle IV)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 to T003 start at once.
- **Foundational (Phase 2)**: after Setup; blocks US2 and US3, whose suites the gate runs.
- **User stories (Phases 3 to 8b)**: US1, US4 and US5 can start after Setup; US2 and US3 after Foundational; US6 after US1, US2 and US5; US7 after US1, with its proof in US6's drill.
- **Polish (Phase 9)**: after every story.

### User Story Dependencies

- **US1 (P1)**: after Setup. T015 to T018 are the owner's.
- **US2 (P1)**: after Foundational; T024 waits for T016. T023, T024 and T026 are the owner's.
- **US3 (P2)**: after Foundational and T003. T040 is the owner's.
- **US4 (P2)**: no code; T041 to T043 are the owner's.
- **US5 (P2)**: after Setup; T048 must reach the repository's settings before T047 reaches `main`. T048, T049 and T051 are the owner's.
- **US6 (P3)**: after US1, US2 and US5. T053, T054, T056, T057 and T058 are the owner's.
- **US7 (P2)**: after US1; T069 runs within US6's drill. T068 and T069 are the owner's.

### Within Each User Story

- The suites first, failing; then the code; then the gate green; then the owner's settings and application; then the proof.
- `ansible/site.yml` is one file, changed only by T014 and then T067.
- The `smoke` role is changed by T014, T074 and T067, one at a time.
- The `web_server` role is changed by T012 and T021: they never run in parallel.
- `.github/workflows/publish.yml` is changed only by T047.

### Parallel Opportunities

- Setup: T001, T002 and T003.
- US1: T007; T008 to T012 together; then T013.
- US2: T019 and T021.
- US3: T027 to T032 and T070; then T033 to T037 and T071.
- US5: T044 and T045.
- US7: T064 beside any other story's tasks; then T065, T066 and T067 in order.
- US1, US3 and US5 can be implemented side by side; US4 needs only the owner.

---

## Parallel Example: User Story 1

```text
Task: "Write the firewall role in ansible/roles/firewall/"
Task: "Write the updates role in ansible/roles/updates/"
Task: "Add journald's cap and the UTC clock to ansible/roles/base/"
Task: "Change cloudflared.container in ansible/roles/tunnel/"
Task: "Add the limits to caddy.container in ansible/roles/web_server/"
```

## Parallel Example: User Story 3

```text
# The suites, together:
Task: "Write tools/monitor/weekly-version.test.mjs"
Task: "Write tools/monitor/weekly-scripts.test.mjs"
Task: "Write tools/monitor/weekly-links.test.mjs"
Task: "Write tools/monitor/weekly-pins.test.mjs"
Task: "Write tools/monitor/weekly-health.test.mjs"
Task: "Write tools/monitor/weekly-edge.test.mjs"

# The parts, together, each after its suite:
Task: "Write tools/monitor/weekly/version.mjs"
Task: "Write tools/monitor/weekly/scripts.mjs"
Task: "Write tools/monitor/weekly/links.mjs"
Task: "Write tools/monitor/weekly/pins.mjs"
Task: "Write tools/monitor/weekly/health.mjs"
Task: "Write tools/monitor/weekly/edge.mjs"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup.
2. Phase 3: User Story 1 — the server closed, its services in containers within limits, and updating itself.
3. **Stop and validate**: every probe gives no answer, and every refused destination and limit holds (SC-001, SC-008).

### Incremental Delivery

1. US1: the server closed.
2. US2: the owner learns when the site goes down.
3. US3: the live site checked every week.
4. US4: the edge's rate limit and script monitor.
5. US5: the visit count, before any post.
6. US6: the server proven to come back.
7. US7: the owner learns when another connector joins the tunnel, proven in US6's drill.
8. Polish: the registry, the documents, the incident runbooks and the whole feature validated.

---

## Notes

- [P] tasks touch different files and depend on no unfinished task.
- An **Owner** task is never done by the agent; the agent records what waits for it and moves on (Principle VIII).
- Every check that fails names what failed; none is downgraded to a warning (Principle IV).
