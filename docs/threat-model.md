# Threat model — sisbodeveloper

The register of the threats to the site, each tied to the control that answers it and to the requirement, ADR or risk where that control is met. It follows the four questions of the [Threat Modeling Manifesto](https://www.threatmodelingmanifesto.org/), as the [OWASP Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html) does, asked here impersonally: what is being built (§1 to §3), what can go wrong (§4), what is done about it (§4) and whether the work is good enough (§5).

This model binds no plan by itself. A mitigation it calls for becomes a requirement in the spec of the feature it belongs to, and that requirement binds; [`decisions.md`](decisions.md), *Threat model*, points here.

> **The site is moving to Cloudflare Workers** (`ADR-0022`, `ADR-0023`). Until the move is done, this model describes the server that runs today. With the move, the workflow deploys the release in place of the server's pull (F4, THR-04 to THR-06) and the purge (F5, THR-07) ends; what exists only after it says so.

## 1. Scope and assumptions

**In scope:** the path of a visit, from the visitor through Cloudflare's edge and the tunnel to the server; the path of a publication, from the owner's machine through GitHub to the release the server pulls; the server's own checks and the scheduled checks on GitHub; and the owner's accounts that hold the domain, the DNS, the code and the notices.

**Out of scope:** the administration path to the server and the server's setup below its services, kept outside this repository ([`ADR-0008`](adr/0008-provision-the-server-with-ansible.md), [003 FR-002](../specs/003-hardened-monitored-server/spec.md#functional-requirements)); the security of the owner's machine itself; and what happens inside Cloudflare, GitHub, Sigstore, Registro.br and Healthchecks.io.

**Assumptions:**

- The external services behave as their documentation says; a compromise inside one of them is outside this model.
- Only the owner holds the accounts and the server (`C-01`, `C-02`).
- The content is public once the repository is (`C-06`): what is protected is its integrity and the site's availability, not its secrecy.
- The visitor sends no data of their own beyond what a browser sends with a request and what the counter sends; the site has no form, login or comment (§4 of `architecture.md`).

## 2. Assets and entry points

**Assets:**

| Asset | Why it matters |
|---|---|
| The pages a visitor receives | the worst damage is something false or not the owner's in front of whoever is assessing (`architecture.md` §1) |
| The domain and its DNS | whoever holds them serves any site under the name |
| The tunnel credential | whoever holds it runs a connector that receives visits (`ADR-0003`) |
| The cache purge token | it empties the edge cache the site leans on when the server is down (`ADR-0004`, `R-09`) |
| The connector check's read token and ping URLs | the read token lists the account's tunnels; a ping URL can send the check's signals (`ADR-0018`) |
| The deploy token, after the move | whoever holds it replaces the site, code included (`ADR-0023`, `R-17`) |
| The release and its provenance | the server installs only what proves it came from the publication workflow on the main branch (`ADR-0004`) |
| The accounts on Cloudflare, GitHub, Registro.br and Healthchecks.io, and each e-mail account their recovery goes through | each one holds part of the above; the e-mail accounts recover the other three (`decisions.md`, *Accounts*) |
| The visitor's data | the request's address and user agent reach Cloudflare; the counter's beacon reaches Web Analytics (`ADR-0005`) |

**Entry points:** the site's address, for visitors and for the bots that read a post's card; the tunnel, which the edge reaches only because the server opened it; the releases, which the server pulls; the Cloudflare API and Healthchecks.io's answers to the server's checks; the repository, through pull requests; the accounts' sign-in pages; and the administration path, out of scope here.

**Visitor data:** what a visit sends, where it goes and for how long — kinds of data, never any visitor's values. The site has no form, login or comment, and sets no cookie.

| What is sent | Sent by | Goes to | Role | Kept | Where it is set |
|---|---|---|---|---|---|
| The request: address, user agent, headers and the URL asked | every visit (F1) | Cloudflare's edge | processor; the owner is the controller, under Cloudflare's customer DPA for self-serve plans | as Cloudflare's terms set | [002 FR-045](../specs/002-commit-to-production/spec.md#functional-requirements) |
| The counter's beacon: the page, the referring host and performance metrics; no query string | the counter's script, except in the owner's marked browser (F2) | Cloudflare Web Analytics, which "does not collect or use your visitors' personal data" | processor | 7 days unsampled, six months sampled | `ADR-0005`; [003 FR-019](../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-020](../specs/003-hardened-monitored-server/spec.md#functional-requirements) |
| The theme choice: dark or light, with no identifier | the theme control | the visitor's own browser | — | until the visitor clears it | [005 FR-014](../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements) |
| Nothing | — | the server: the web server keeps no access log | — | — | `decisions.md`, *Web server* |
| Nothing | — | LinkedIn: a link, with nothing embedded | — | — | [005 FR-004](../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements) |

## 3. Data flow

Each dashed box is a trust boundary, and every numbered flow crosses one. The server opens every flow that touches it; none comes in from the internet (`ADR-0003`, [003 FR-001](../specs/003-hardened-monitored-server/spec.md#functional-requirements)).

**The visit** (F1, F2, F3, F11)

```mermaid
flowchart LR
  visit_visitor["Visitor"]
  visit_registro["Registro.br"]
  subgraph visit_CF["Cloudflare"]
    visit_dns("DNS")
    visit_edge("Edge and cache")
    visit_analytics[("Web Analytics")]
  end
  subgraph visit_SRV["The server"]
    visit_credential[("Tunnel credential")]
    visit_cloudflared("cloudflared")
    visit_caddy("Caddy")
    visit_store[("Release store")]
  end
  visit_registro -- "F11 NS and DS" --> visit_dns
  visit_visitor -- "F1 request" --> visit_edge
  visit_visitor -- "F2 beacon" --> visit_analytics
  visit_edge -- "F3 tunnel" --> visit_cloudflared
  visit_credential --> visit_cloudflared
  visit_cloudflared --> visit_caddy
  visit_caddy -- "reads" --> visit_store
  style visit_CF stroke-dasharray: 6 4
  style visit_SRV stroke-dasharray: 6 4
```

**The publication** (F8, F4, F5)

```mermaid
flowchart LR
  pub_owner["Owner"]
  subgraph pub_OWN["Owner's machine"]
    pub_gate("Gate and agent")
  end
  subgraph pub_GH["GitHub"]
    pub_repo[("Repository")]
    pub_publish("Publication workflow")
    pub_releases[("Releases")]
  end
  subgraph pub_SRV["The server"]
    pub_puller("site-release")
    pub_token[("Purge token")]
    pub_store[("Release store")]
  end
  subgraph pub_CF["Cloudflare"]
    pub_api("API")
  end
  pub_owner --> pub_gate
  pub_gate -- "F8 pull requests" --> pub_repo
  pub_repo --> pub_publish
  pub_publish -- "signed release" --> pub_releases
  pub_releases -- "F4 release" --> pub_puller
  pub_puller -- "writes" --> pub_store
  pub_token --> pub_puller
  pub_puller -- "F5 purge" --> pub_api
  style pub_OWN stroke-dasharray: 6 4
  style pub_GH stroke-dasharray: 6 4
  style pub_SRV stroke-dasharray: 6 4
  style pub_CF stroke-dasharray: 6 4
```

**The checks and the accounts** (F6, F7, F9, F10)

```mermaid
flowchart LR
  check_owner["Owner"]
  check_accounts["Accounts"]
  subgraph check_GH["GitHub"]
    check_scheduled("Scheduled checks")
  end
  subgraph check_SRV["The server"]
    check_secrets[("Read token, ping URLs")]
    check_check("Connector check")
  end
  subgraph check_CF["Cloudflare"]
    check_edge("Edge and cache")
    check_api("API")
  end
  subgraph check_HC["Healthchecks.io"]
    check_pings("Two checks")
  end
  check_owner -- "F10 sign-in" --> check_accounts
  check_secrets --> check_check
  check_check -- "F6 connectors" --> check_api
  check_check -- "F7 pings" --> check_pings
  check_scheduled -- "F9 live site" --> check_edge
  style check_GH stroke-dasharray: 6 4
  style check_SRV stroke-dasharray: 6 4
  style check_CF stroke-dasharray: 6 4
  style check_HC stroke-dasharray: 6 4
```

| Flow | What crosses |
|---|---|
| F1 | the visitor's request, with their address and user agent |
| F2 | the counter's beacon, with the page and the referrer |
| F3 | a request the edge cache missed, over the tunnel the server opened |
| F4 | the release: the site, its digests and its attestation |
| F5 | the cache purge, with the purge token |
| F6 | the listing of the tunnel's connectors, with the read token |
| F7 | the connector check's pings |
| F8 | the owner's commits and pull requests |
| F9 | the scheduled checks' requests to the live site, past the cache |
| F10 | the owner's sign-in to the Cloudflare, GitHub, Registro.br and Healthchecks.io accounts |
| F11 | the delegation of the domain's DNS and its DS record |
| F12 | after the move, and so not drawn above: the release the publication workflow deploys to Cloudflare, with the deploy token |

Each secret on the server appears on the path that uses it; Caddy runs sandboxed, with no write on the site.

## 4. Threats and responses

STRIDE names the kind of threat: **S**poofing, **T**ampering, **R**epudiation, **I**nformation disclosure, **D**enial of service, **E**levation of privilege. Each threat gets one of the four responses the Cheat Sheet names — mitigate, eliminate, transfer or accept —; *open* marks one whose response the owner has not decided yet.

A threat's identifier (`THR-NN`) is never renumbered. A new threat takes the next number; a removed one keeps its line, struck through from the identifier on, followed by the date and the reason, as the constitution sets for a requirement.

| ID | Flow | STRIDE | Threat | Response | Where it is met |
|---|---|---|---|---|---|
| THR-01 | F1 | D | A flood of requests takes the site down | mitigate: Cloudflare's automatic protection and the cache against many addresses; a per-IP rate limit against one | [003 FR-017](../specs/003-hardened-monitored-server/spec.md#functional-requirements); `decisions.md`, *Cloudflare, rate limit* |
| THR-02 | F1 | T | Cloudflare injects into the page a script the build did not produce | mitigate: the features that alter the page stay off; the content security policy blocks the script; the weekly check and the script monitor report it | `decisions.md`, *Cloudflare, what stays off*; `ADR-0017`; [003 FR-011](../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-018](../specs/003-hardened-monitored-server/spec.md#functional-requirements); `R-05` |
| THR-03 | F3 | S | A connector running a copy of the tunnel credential joins as a replica, and Cloudflare sends it the visitors closest to it | mitigate: the credential is stored only on the server, the sensitive-data guard refuses it in the repository, and a connector that is not the server's reaches the owner within 15 minutes | `decisions.md`, *Server*; [001 FR-003](../specs/001-repository-foundation/spec.md#functional-requirements); [003 FR-030](../specs/003-hardened-monitored-server/spec.md#functional-requirements), `ADR-0018` |
| THR-04 | F4 | T | A forged or altered release reaches the server | mitigate: the server installs only an immutable release whose attestation, digests and `version.json` prove it came from the publication workflow on the main branch, and never goes back to an older one | `ADR-0004`; [002 FR-030](../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-031](../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-038](../specs/002-commit-to-production/spec.md#functional-requirements) to [002 FR-041](../specs/002-commit-to-production/spec.md#functional-requirements) |
| THR-05 | F8 | T | A malicious change enters the main branch, and its release comes out with a valid attestation, which does not single it out | mitigate: the gate, the protected main branch and the guarding of the accounts | `ADR-0004`; [002 FR-011](../specs/002-commit-to-production/spec.md#functional-requirements) to [002 FR-017](../specs/002-commit-to-production/spec.md#functional-requirements); `decisions.md`, *Accounts* |
| THR-06 | F8 | T | A compromised dependency runs code in CI or on the owner's machine, and a contaminated build comes out with a valid attestation | mitigate: no install scripts, no version under 7 days old, wheels only for Python, Dependabot's malware alerts, dependency review and publication without cache | `decisions.md`, *Versions*, *GitHub*; `ADR-0010`; `R-15` |
| THR-07 | F5 | I | The cache purge token leaks, and whoever holds it empties the cache as often as the plan allows and reads the zone's details, such as its plan, its name servers and the account's name | mitigate: the token can change nothing but the cache and is stored only on the server; Cloudflare accepts the Cache Purge permission for reading the zone's details ([Zone Details](https://developers.cloudflare.com/api/resources/zones/methods/get/), read on 2026-12-29), so no purge token can be narrower; what else remains is written in `ADR-0004` | `ADR-0004`; `decisions.md`, *Cloudflare, edge cache*; [003 FR-031](../specs/003-hardened-monitored-server/spec.md#functional-requirements) |
| THR-08 | F6 | I | The connector check's read token leaks, and whoever holds it reads every tunnel of the account | accept: no token's policy names a single tunnel, and no read permission fetches the tunnel credential | `ADR-0018`; [003 research §17](../specs/003-hardened-monitored-server/research.md#17-the-tunnels-connectors-fr-030) |
| THR-09 | F7 | S | Whoever holds a ping URL sends success pings and hides a check or a server that stops; whoever takes the server holds them too | accept: a failure the server reports is not hidden, and the tunnel alert and the hourly check still report a stop | `ADR-0018`; [003 FR-008](../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-009](../specs/003-hardened-monitored-server/spec.md#functional-requirements) |
| THR-10 | F3 | E | A fault in, or an attack on, one of the server's services reaches beyond it | mitigate: each service in a rootless container with a read-only image, no capability and no root inside, under SELinux, writing only where it needs, within fixed limits (`ADR-0020`, `ADR-0021`); the firewall refuses every incoming connection and lets out only the services' ports; security updates install on their own | [003 FR-001](../specs/003-hardened-monitored-server/spec.md#functional-requirements) and [003 FR-003](../specs/003-hardened-monitored-server/spec.md#functional-requirements) to [003 FR-006](../specs/003-hardened-monitored-server/spec.md#functional-requirements) |
| THR-11 | F9 | D | GitHub disables the scheduled checks, and the owner stops being warned | mitigate: the weekly check fails when the hourly one is not active and when the main branch has had no commit for 45 days; the tunnel alert does not depend on GitHub | [003 FR-016](../specs/003-hardened-monitored-server/spec.md#functional-requirements); `R-16` |
| THR-12 | F10 | S | Someone takes over the Cloudflare, GitHub or Registro.br account, and with it the DNS, the code or the domain | accept: the owner decided on 2026-12-29 not to add physical security keys to the accounts | `decisions.md`, *Accounts*; [003 FR-031](../specs/003-hardened-monitored-server/spec.md#functional-requirements) |
| THR-13 | F10 | D | The owner loses the second factor and is locked out of an account | accept: the owner decided on 2026-12-29 not to add physical security keys nor a recovery procedure of the project's own; each account's recovery is the provider's ([002 research §22](../specs/002-commit-to-production/research.md#22-the-accounts-recovery)) | `decisions.md`, *Accounts* |
| THR-14 | F11 | D | The DS at Registro.br stops matching the DNSSEC key on Cloudflare, and the domain disappears for validating resolvers | mitigate: the chain is checked by a validator at activation and at each DNS provider change, and every week by the weekly check | `decisions.md`, *Cloudflare, DNS*; `ADR-0019`; [003 FR-011](../specs/003-hardened-monitored-server/spec.md#functional-requirements); `R-14` |
| THR-15 | F2 | I | The visitor's data reaches a third party the project has not recorded | mitigate: every flow of visitor data is listed in §2, *Visitor data*, each to a processor the owner chose, and told to the visitor on the privacy page; the counter is included by the build, and the content security policy lets only its domains through | §2, *Visitor data*; the privacy page, [005 FR-046](../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements); `ADR-0005`; `ADR-0017` |
| THR-16 | F8 | E | The agent on the owner's machine acts beyond what the owner asked: publishes, deletes or reaches the server | mitigate: every permission analyzed against OWASP's excessive agency risk, the agent's commands in Claude Code's sandbox, a token limited to this repository and no remote access to any server | `decisions.md`, *Agent permissions*, *Agent sandbox*, *Agent's GitHub token*; [001 FR-020](../specs/001-repository-foundation/spec.md#functional-requirements) to [001 FR-022](../specs/001-repository-foundation/spec.md#functional-requirements); `ADR-0008` |
| THR-17 | F12 | E | After the move, the deploy token leaks, or code in the deploy job takes it, and whoever holds it publishes anything on the domain, receives the visitors' requests and can bind that code to the account's other resources | mitigate: an account token limited to one Worker, with an expiry date, kept as a secret of an environment only the main branch reaches and given only to the deploy job, which runs no build; the sensitive-data guard refuses it in the repository; what else remains is written in `ADR-0023` | `ADR-0023`; `ADR-0011`; `R-17` |

## 5. Validation and review

**Is the work good enough?** Each mitigated threat points to a requirement with a test or a proof of its own, or to an ADR or a line of `decisions.md` that names one; a row whose control has neither is a finding, and a requirement for it goes to the feature it belongs to. A threat found outside the model — by an alert, a check or an incident — enters as a new row.

**Review trigger:** an ADR or a feature that adds or changes a trust boundary, a flow, a secret or an external service; a row whose response is *open* being decided; and, with no trigger, once a year.
