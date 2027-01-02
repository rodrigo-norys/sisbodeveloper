---

description: "Task list for feature 003-hardened-monitored-server"
---

# Tasks: Monitored live site

**Input**: Design documents from `specs/003-hardened-monitored-server/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: requested. SC-003 asks the weekly check to fail on 100% of the planted defects, and SC-002 the hourly one on every outage, and the plan's *Testing* names `node:test` for both monitors and Playwright for the counter. Each story writes its suites first; they fail before the code exists. The scenarios on GitHub and on the live site are proven by a command and recorded in [verification.md](verification.md) (FR-029).

**Organization**: tasks are grouped by user story, so each story can be implemented and tested on its own. Stories 1, 6 and 7 ended on 2027-01-02 (ADR-0022); their numbers and their tasks' numbers are not used again.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task belongs to (US2 to US5; US1, US6 and US7 ended)
- **Owner:** the task is the owner's own step; the agent does not do it, and the tasks that depend on it wait (Principle VIII)

## Rules for every task

- **Fixtures built at run time.** Every stand-in — the live site, GitHub's API, an external site, a release — is built by the test in a temporary folder or served on the loopback address, never versioned, and no suite touches the network.
- **Nothing versioned names an identifier of the accounts.** No file and no record holds a token, an account identifier, a zone identifier or the rate limit's value (FR-029).
- **Every pin is the newest version at least 7 days old when the task pins it** ([research.md](research.md) §1).
- **Check modules.** A new module in `tools/gate/checks/` exports its identifier, its modes and a function that takes the run context and returns findings, like feature 001's.
- **The agent applies no setting on GitHub or Cloudflare**: every task that does is the owner's.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: the starting point and the names the stories rely on.

- [X] T001 [P] Confirm the prerequisites of [quickstart.md](quickstart.md): feature 002 implemented on `main` — `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` pass —, the site live and the repository public. A missing item goes to the owner and blocks only the tasks that need it (Principle VIII)
- [ ] T002 [P] Extend the `test` script of `package.json` to run `node --test` over `tools/monitor/` besides its current folders
- [X] T003 [P] Confirm that the roles of feature 002 hold the pins the weekly check reads. Ended on 2027-01-02 with the roles (ADR-0022)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the gate runs the monitors' suites, which stories 2 and 3 write.

**⚠️ CRITICAL**: stories 2 and 3 do not start before this phase ends.

- [ ] T004 Write `tools/gate/test/monitor-tests.test.mjs`: a failing test in a fixture's `tools/monitor/` suite fails with `monitor-tests <test name>`; passing suites pass ([contracts/monitors.md](contracts/monitors.md), *Tests*)
- [ ] T005 Implement `tools/gate/checks/monitor-tests.mjs`, which runs `node --test` over `tools/monitor/`, in the `full` and `staged` modes, with no network; depends on T004
- [ ] T006 Register `monitor-tests` in `tools/gate/checks/index.mjs` and in `tools/gate/test/registry.test.mjs`, which compares the whole registry and the number of checks, and run the gate green on the project; depends on T005

**Checkpoint**: the gate runs the monitors' suites, and they are empty.

---

## Phase 3: User Story 1 - The server answers only through the tunnel (ended)

> **Ended on 2027-01-02**: no server of the owner's serves the site (ADR-0022). The tasks stay as the record of what was done; they cite the spec, the data model and the contracts as they stood then, and their code never entered `main`.

- [X] T007 [P] [US1] Extend `ansible/roles/release_pull/files/tests/test_site_release.py`: a release whose archive the API lists above the cap is discarded, and the next legitimate one installed; a download that grows past the cap is stopped and its release discarded; a release under the cap is installed ([data-model.md](data-model.md) `Service limits.disk`)
- [X] T008 [P] [US1] Write the `firewall` role in `ansible/roles/firewall/`: `defaults/main.yml` with `firewall_admin_inbound`, `firewall_private_destinations`, `firewall_dns_servers` and `firewall_dhcp` ([data-model.md](data-model.md) `Firewall ruleset.inventory values`); `templates/nftables.conf.j2` with the chains of [contracts/server.md](contracts/server.md) *The firewall* ([data-model.md](data-model.md) `Firewall ruleset.incoming`, `Firewall ruleset.forwarded`, `Firewall ruleset.outgoing`, `Firewall ruleset.reserved ranges` and `Firewall ruleset.refused outgoing`), the reserved ranges written in CIDR notation; `tasks/main.yml` stopping, disabling and masking `firewalld.service`, installing `nftables`, writing `/etc/sysconfig/nftables.conf` with `validate: nft -c -f %s` ([data-model.md](data-model.md) `Firewall ruleset.file`), enabling `nftables.service`, and failing when `firewall_dns_servers` is empty; a handler that reloads the service ([research.md](research.md) §2 and §3)
- [X] T009 [P] [US1] Write the `updates` role in `ansible/roles/updates/`: `/etc/dnf/automatic.conf` with `upgrade_type = security` and `reboot = when-changed`, `dnf-automatic-install.timer` enabled, and its drop-in of [contracts/server.md](contracts/server.md) *The updates* — `OnCalendar=*-*-* 06:30`, `RandomizedDelaySec=0`, `Persistent=false` ([data-model.md](data-model.md) `Security updates.updates`, `Security updates.run` and `Security updates.restart`; [research.md](research.md) §5)
- [X] T010 [P] [US1] Add to the `base` role in `ansible/roles/base/` journald's `50-size.conf` with `SystemMaxUse=500M` and `Storage=persistent` and `/etc/localtime` linked to `Etc/UTC` with `ansible.builtin.file` ([data-model.md](data-model.md) `Service limits.disk`; [contracts/server.md](contracts/server.md) *The rest of the system*)
- [X] T011 [P] [US1] Change the `tunnel` role in `ansible/roles/tunnel/`: `cloudflared.container` of [contracts/server.md](contracts/server.md) *The containers* — the command line with `--metrics 127.0.0.1:20241` and `--log-directory /var/log/cloudflared`, `cloudflared-log.volume` mounted read-write, `LogDriver=journald`, the limits and `Restart=on-failure` ([data-model.md](data-model.md) `Service limits.service`, `Service limits.container`, `Service limits.memory`, `Service limits.processor` and `Service limits.tasks`; [research.md](research.md) §4 and §17)
- [X] T012 [P] [US1] Add to `caddy.container` in `ansible/roles/web_server/` `LogDriver=journald`, the limits and `Restart=on-failure` of [contracts/server.md](contracts/server.md) *The containers* ([data-model.md](data-model.md) `Service limits.memory`, `Service limits.processor` and `Service limits.tasks`)
- [X] T013 [US1] Add to `site-release@.container` in `ansible/roles/release_pull/` `LogDriver=journald` and the limits of [contracts/server.md](contracts/server.md) *The containers*, and to `files/site_release.py` the archive size cap of *`site-release`, the change*, with `release_pull_max_archive_bytes` in the role's defaults ([data-model.md](data-model.md) `Service limits.memory`, `Service limits.processor`, `Service limits.tasks` and `Service limits.disk`); depends on T007
- [X] T014 [US1] Set the order of `ansible/site.yml` to `base`, `updates`, `release_pull`, `tunnel`, `web_server`, `firewall` — the order of [contracts/server.md](contracts/server.md) *Roles*, the firewall last, then the smoke's play ([research.md](research.md) §2) —, add `nftables.service` to the `smoke` role's active units ([contracts/server.md](contracts/server.md) *The smoke, added*), and run the gate green — `ansible-lint` and `server-scripts`; depends on T008 to T013
- [X] T015 [US1] **Owner:** write in the private inventory `firewall_dns_servers` and, when the server needs them, `firewall_private_destinations`, `firewall_admin_inbound` and `firewall_dhcp` ([data-model.md](data-model.md) `Firewall ruleset.inventory values`)
- [X] T016 [US1] **Owner:** from the private inventory repository, run the playbook with `--check --diff` and read the new ruleset before it is applied; apply it; apply it again and see no change, with the smoke passing after the firewall (scenarios 9 and 12); depends on T014 and T015
- [X] T075 [US1] Make the `smoke` role require the firewall's rules loaded, besides `nftables.service` active, as [contracts/server.md](contracts/server.md) *The smoke, added* sets, and run the gate green ([research.md](research.md) §2); depends on T014

T017 and T018, the owner's proofs on the server, were not done and ended with it.

---

## Phase 4: User Story 2 - The owner learns when the site goes down (Priority: P1) 🎯 MVP

**Goal**: an hourly check that fails, and so notifies the owner, when the live site's `version.json` does not answer with a release's version in three requests.

**Independent Test**: against a local stand-in, see each failing answer fail after three requests; on the live site, see a manual run and the runs at minute 17 pass.

**Depends on**: Foundational.

### Tests for User Story 2

- [ ] T019 [P] [US2] Write `tools/monitor/availability.test.mjs` against a local server on the loopback address: the request is for `/version.json`; 200 with `{"version":"v7"}` passes with `cf-cache-status` `HIT`, `MISS` and absent; `404`, `502`, `530`, a redirect, `{"version":"v0"}`, another body and no answer fail; a failure followed by a pass passes, two failures followed by a pass pass, and three failures fail, with no fourth request; each attempt prints one line with the time, the status, the version, the cache state and `cf-ray` (FR-009)

### Implementation for User Story 2

- [ ] T020 [US2] Write `tools/monitor/availability.mjs`, with the request, the pass and fail rules, the retry and the line of [contracts/monitors.md](contracts/monitors.md) *`availability.yml`* ([data-model.md](data-model.md) `Availability check run.time`, `Availability check run.status`, `Availability check run.version`, `Availability check run.cache state`, `Availability check run.datacenter` and `Availability check run.attempts`), with the clock and the line writer exported by `tools/release/check-live.mjs`; depends on T019
- [ ] T022 [US2] Write `.github/workflows/availability.yml` with the common shape of [contracts/monitors.md](contracts/monitors.md) — `schedule` at `17 * * * *` and `workflow_dispatch`, `contents: read` only, checkout without persisted credentials, Node from `.node-version` with `package-manager-cache: false`, a 5-minute timeout —, running `node tools/monitor/availability.mjs`, so that zizmor passes (FR-009, FR-015); depends on T020
- [X] T023 [US2] **Owner:** set GitHub's Actions notifications to "Email", "Only notify for failed workflows" ([contracts/platform-settings.md](contracts/platform-settings.md); [research.md](research.md) §11). The tunnel alert and the cache rule this task also applied ended on 2027-01-02 (ADR-0022)
- [ ] T026 [US2] **Owner:** once T022 is on `main`, run `availability.yml` by hand and see it pass; the agent records that run, and the next ones at minute 17, in [verification.md](verification.md) (scenarios 1, 5 and 6; scenarios 2 to 4 are T019's); depends on T022

T021, T024, T025 and T074 — the server's `/_health` route, its smoke request, its application and its proof — were done on 2026-12-30 and ended with the server on 2027-01-02 (ADR-0022).

**Checkpoint**: an outage reaches the owner at the first hourly check after it (SC-002).

---

## Phase 5: User Story 3 - The live site is checked every week (Priority: P2)

**Goal**: a weekly run that fails on a broken external link, a script the build did not produce, a live site behind the highest-numbered release, an edge setting that changed, and a scheduled check about to stop.

**Independent Test**: plant each defect in the local stand-ins and see the run fail, naming it; with everything in order, see it pass; on the live site, run it once and see it pass.

**Depends on**: Foundational; T031 and T037 read the state of T022's workflow.

### Tests for User Story 3

- [ ] T027 [P] [US3] Write `tools/monitor/weekly-version.test.mjs`: live below highest, published 30 minutes ago or more, fails; published less than 30 minutes ago, passes as in the publication window; the "latest" mark on an old release is ignored; drafts are ignored; a live version that is no published release fails (FR-011, FR-013)
- [ ] T028 [P] [US3] Write `tools/monitor/weekly-scripts.test.mjs`, with a release built at run time and `gh` replaced by a stub: a live page with a script its release page lacks fails, naming the page and the script, by `src` and by inline digest; a page that does not answer 200 fails; the root page is skipped; `404.html` is compared through a nonexistent URL under `/pt-br/` and `en/404.html` through one under `/en/`, each failing when it does not answer 404; a live `robots.txt` that differs from the release's fails; a release that `tools/release/unpack.mjs` refuses fails the part before any comparison (FR-011, FR-012)
- [ ] T029 [P] [US3] Write `tools/monitor/weekly-links.test.mjs`: `404` and `410` are broken; a name that does not resolve, a refused connection and a timeout are retried once and then broken; `401`, `403`, `429`, `5xx` and a status of the site's own are listed as not checked without failing; `405` to `HEAD` falls back to `GET`; redirects are followed up to 5 (FR-014)
- [ ] T031 [P] [US3] Write `tools/monitor/weekly-health.test.mjs`: a last commit on `main` 45 days old or more fails, naming the date; the hourly workflow in any `state` other than `active` fails, naming it (FR-016)
- [ ] T070 [P] [US3] Write `tools/monitor/weekly-edge.test.mjs`, with the DNS resolver played by the local server and the TLS probe replaced by a stub: each setting of part 5 passes with its expected answer and fails, naming the setting and what it found, with a wrong one — the root redirect elsewhere, HTTP not sent to HTTPS, a TLS 1.1 handshake completed, HSTS missing, shorter, with `includeSubDomains` or with `preload`, no `nosniff`, `AD` false, `Status` 3 with `AD` true, a CAA naming another authority, an MX other than the null MX, a second SPF record or one other than `v=spf1 -all`, DMARC without `p=reject` —; an error raised on the client, a resolver that does not answer twice, and an HTTP 429 or 502 answered twice — the second after the `Retry-After` of a 429 — are `cannot read` and fail; an `MX` answer holding DNSSEC records beside the null MX passes, since only type 15 is counted (FR-011, FR-012)
- [ ] T032 [P] [US3] Write `tools/monitor/weekly.test.mjs`: one failing part fails the run, and the other parts still run and print their lines

### Implementation for User Story 3

- [ ] T033 [P] [US3] Write `tools/monitor/weekly/version.mjs` ([data-model.md](data-model.md) `Weekly check run.version`; [contracts/monitors.md](contracts/monitors.md), part 1); depends on T027
- [ ] T034 [P] [US3] Write `tools/monitor/weekly/scripts.mjs`: download the release in use with `gh release download`, verify and unpack it with `tools/release/unpack.mjs`, and only then compare the scripts with `parse5` and `robots.txt` byte for byte ([data-model.md](data-model.md) `Weekly check run.scripts`; [contracts/monitors.md](contracts/monitors.md), part 2); depends on T028
- [ ] T035 [P] [US3] Write `tools/monitor/weekly/links.mjs` ([data-model.md](data-model.md) `Weekly check run.links`; part 3); depends on T029
- [ ] T037 [P] [US3] Write `tools/monitor/weekly/health.mjs` ([data-model.md](data-model.md) `Weekly check run.health`; part 4); depends on T031
- [ ] T071 [P] [US3] Write `tools/monitor/weekly/edge.mjs`, with Node's `tls` at OpenSSL security level 0 for the TLS 1.1 probe and Google Public DNS's JSON API for the DNS ([data-model.md](data-model.md) `Weekly check run.edge`; [contracts/monitors.md](contracts/monitors.md), part 5); depends on T070
- [ ] T038 [US3] Write `tools/monitor/weekly.mjs`, which runs the five parts, prints their lines and exits 1 when any fails; depends on T032 to T035, T037 and T071
- [ ] T039 [US3] Write `.github/workflows/weekly.yml` with the common shape of [contracts/monitors.md](contracts/monitors.md) — `schedule` at `41 9 * * 1` and `workflow_dispatch`, `contents: read` and `actions: read` only, the run's token in `GH_TOKEN` for the steps that read GitHub, `npm ci`, a 15-minute timeout —, running `node tools/monitor/weekly.mjs`, so that zizmor passes (FR-011, FR-015, FR-016); depends on T038
- [ ] T040 [US3] **Owner:** run `weekly.yml` by hand on the live site and see it pass (scenario 6); the agent records the run's lines in [verification.md](verification.md); depends on T039

T030 and T036, the part on the server's pinned programs, were not started and ended with the server on 2027-01-02 (ADR-0022).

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

- [ ] T045 [P] [US5] Create `src/analytics/counter.ts` with the exports of [contracts/counter.md](contracts/counter.md) *The one place*; `COUNTER_REPORT_ORIGIN` holds the FAQ's value for manual embedding, `https://cloudflareinsights.com`, until T050 sets the one T049 measures (FR-021; [research.md](research.md) §10)
- [ ] T046 [US5] Create `src/components/Counter.astro` with the four steps of [contracts/counter.md](contracts/counter.md) *The component* ([data-model.md](data-model.md) `Owner's browser mark.set by`, `Owner's browser mark.stored`, `Owner's browser mark.effect` and `Owner's browser mark.lost`), reading `COUNTER_TOKEN` at build time as *The token* says — nothing rendered without it, and the publication build failing without it, as it does without `SITE_VERSION` ([002 research §2](../002-commit-to-production/research.md)) —; put it in the `head` of `src/components/Document.astro`, the layout of both home pages and both "not found" pages (FR-019, FR-020); depends on T044 and T045
- [ ] T047 [US5] Pass `COUNTER_TOKEN` from `vars.COUNTER_TOKEN` to the build step of `.github/workflows/publish.yml`, so that zizmor passes, and run the gate green, the check of [002 FR-008](../002-commit-to-production/spec.md#functional-requirements) included (FR-022); depends on T046
- [ ] T048 [US5] **Owner:** create the Web Analytics site for `sisbodeveloper.com.br` with **Enable with JS Snippet installation**, and its token as the Actions variable `COUNTER_TOKEN`, before T047 reaches `main` ([contracts/platform-settings.md](contracts/platform-settings.md); FR-019)
- [ ] T049 [US5] **Owner:** after the first publication with the counter, read in a browser's developer tools where the beacon sends its data and that its request is accepted, and tell the agent the origin ([research.md](research.md) §10); depends on T047 and T048
- [ ] T050 [US5] Set `COUNTER_REPORT_ORIGIN` to the origin of T049, run the gate green, and record the measure in [verification.md](verification.md); depends on T049
- [ ] T051 [US5] **Owner:** prove scenarios 1 to 5 of story 5 on the live site — an ordinary visit counted with its page, referring host and day; `?skip-count` leaving the address bar and the browser's later visits uncounted; a private window counted; a browser without script uncounted —, and open a test post's link from LinkedIn's app and from its website to read the referring host the count shows ([data-model.md](data-model.md) `Visit count.page`, `Visit count.source`, `Visit count.day`, `Visit count.reading` and `Visit count.retention`); if LinkedIn does not show, record it and take FR-023 to the owner's decision; the agent records the results in [verification.md](verification.md); depends on T050

**Checkpoint**: no visit from a marked browser enters the count, and the owner reads a post's LinkedIn visits (SC-005).

---

## Phase 8: User Story 6 - The server is recreated from scratch and comes back from its backup (ended)

> **Ended on 2027-01-02**: there is no server to recreate or restore (ADR-0022).

T052 to T058 were not started and ended with the server.

---

## Phase 8b: User Story 7 - The owner learns when another connector joins the tunnel (ended)

> **Ended on 2027-01-02**: there is no tunnel (ADR-0022).

T064 to T069 were not started and ended with the tunnel.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: the registry, the documents, the incident runbooks and the whole feature validated.

**Depends on**: stories 2 to 5.

- [ ] T059 Confirm that `tools/gate/test/registry.test.mjs` holds the checks of features 001 and 002 and `monitor-tests`, added by T006, and no other
- [ ] T060 Bring the facts of [research.md](research.md) into `docs/decisions.md` and `docs/risks.md`, each line pointing to its detail and not repeating it: `docs/decisions.md`, *Cloudflare, script monitor* — a sample of the HTML responses and no alert on the Free plan (§9) —, and R-16's mitigation in `docs/risks.md` — the two layers of §11, now that the documentation was read
- [ ] T061 Run the steps of [quickstart.md](quickstart.md) not yet covered by a suite or an earlier task, and confirm each gives its expected result
- [ ] T062 Confirm that [verification.md](verification.md) holds no token, account identifier, zone identifier or rate limit's value, and that the gate passes over it (SC-007)
- [ ] T072 [P] Write `tools/runbooks/template.md`, the runbook's template with no value ([data-model.md](data-model.md) `Runbook.trigger`, `Runbook.impact`, `Runbook.steps`, `Runbook.done when`, `Runbook.record` and `Runbook.last review`; FR-031)
- [ ] T073 **Owner:** write, in the private repository, from T072's template, a runbook for each notice and each incident FR-031 lists, with its first review date, and put the yearly review in the owner's calendar beside the threat model's (SC-010); depends on T072
- [ ] T063 Run `npm run verify`, `npm test` and `tools/branch-guard/guard.sh verify` on the finished feature; all three pass, with no check downgraded and no finding silenced (Principle IV)

---

## Phase 10: The documents after the move to Cloudflare Workers (2027-01-02)

**Purpose**: this feature ready to implement without the server.

- [X] T076 Rewrite the spec, the plan, the research, the data model, the contracts, the quickstart, the checklist and these tasks for the site on Cloudflare Workers, with the 16 requirements that described the server and its tunnel struck through (ADR-0022, ADR-0023)
- [X] T077 Move the seven superseded ADRs to `docs/adr/superseded/` and bring every link to them, and every citation of the struck requirements in `docs/` and `README.md`, to the new state
- [X] T078 Run `npm run verify`, `npm test` and `/speckit-analyze`, with no CRITICAL finding; depends on T076 and T077

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T002 starts at once.
- **Foundational (Phase 2)**: after Setup; blocks US2 and US3, whose suites the gate runs.
- **User stories (Phases 4 to 7)**: US2 and US3 after Foundational, US3's live run after US2's workflow is on `main`; US4 at any time; US5 after Setup.
- **Polish (Phase 9)**: after every story in force.

### User Story Dependencies

- **US2 (P1)**: after Foundational. T026 is the owner's.
- **US3 (P2)**: after Foundational. T040 is the owner's and waits for T022 on `main`, since the health part fails while the hourly workflow is not active.
- **US4 (P2)**: no code; T041 to T043 are the owner's.
- **US5 (P2)**: after Setup; T048 must reach the repository's settings before T047 reaches `main`. T048, T049 and T051 are the owner's.

### Within Each User Story

- The suites first, failing; then the code; then the gate green; then the owner's settings; then the proof.
- `.github/workflows/publish.yml` is changed only by T047, and `tools/release/check-live.mjs` only by T020.

### Parallel Opportunities

- US3: T027 to T029, T031, T032 and T070; then T033 to T035, T037 and T071.
- US5: T044 and T045.
- US3 and US5 can be implemented side by side; US4 needs only the owner.

---

## Parallel Example: User Story 3

```text
# The suites, together:
Task: "Write tools/monitor/weekly-version.test.mjs"
Task: "Write tools/monitor/weekly-scripts.test.mjs"
Task: "Write tools/monitor/weekly-links.test.mjs"
Task: "Write tools/monitor/weekly-health.test.mjs"
Task: "Write tools/monitor/weekly-edge.test.mjs"

# The parts, together, each after its suite:
Task: "Write tools/monitor/weekly/version.mjs"
Task: "Write tools/monitor/weekly/scripts.mjs"
Task: "Write tools/monitor/weekly/links.mjs"
Task: "Write tools/monitor/weekly/health.mjs"
Task: "Write tools/monitor/weekly/edge.mjs"
```

---

## Implementation Strategy

### MVP First (User Story 2 Only)

1. Phases 1 and 2: the gate runs the monitors' suites.
2. Phase 4: the hourly check.
3. **Stop and validate**: a manual run passes on the live site, and the suite fails on each failing answer (SC-002).

### Incremental Delivery

1. US2: the owner learns when the site goes down.
2. US3: the live site checked every week.
3. US5: the visit count, before any post.
4. US4: the edge's rate limit and script monitor, whenever the owner applies them.
5. Polish: the registry, the documents, the incident runbooks and the whole feature validated.

---

## Notes

- [P] tasks touch different files and depend on no unfinished task.
- An **Owner** task is never done by the agent; the agent records what waits for it and moves on (Principle VIII).
- Every check that fails names what failed; none is downgraded to a warning (Principle IV).
