# Contract: the settings the owner applies

GitHub's repository settings, the Cloudflare configuration and the accounts live outside the repository, and the owner applies them (spec, *User Scenarios & Testing*). This is the list each story checks against. The decisions are `docs/decisions.md`'s (*GitHub*, *Accounts*, *Cloudflare, …*) and the spec's *Clarifications*; this contract names the setting that carries each one.

## GitHub repository

| Setting | Value | Requirement |
|---|---|---|
| Ruleset on `main`: Require a pull request before merging | on | FR-011 |
| Allowed merge methods | squash only | FR-011 |
| Require linear history | on | FR-011 |
| Require status checks to pass | `gate`, `server-python` and `dependency-review`, with "Require branches to be up to date before merging" | FR-011, FR-012 |
| Require code scanning results | CodeQL, security alerts "High or higher" | FR-011 |
| Bypass list | empty | FR-011 |
| Immutable releases | on, before the first release | FR-026 |
| Secret scanning, push protection | on | FR-013 |
| Private vulnerability reporting | on, in the pass that makes the repository public ([research §21](../research.md)) | FR-013 |
| Code scanning | CodeQL default setup, query suite "Extended" | FR-016 |
| Dependabot alerts, malware alerts and security updates | on | FR-016 |
| Actions permissions | GitHub's own actions, plus an explicit list of others, empty today; each entry enters through its own ADR | FR-014 |
| Fork pull request workflows | "Require approval for all external contributors" | FR-014 |
| Environment `production` | deployment branches: `main` only | FR-027 |
| Visibility | public, only in the order of [research §21](../research.md) | FR-017 |

## The owner's push

| Setting | Value | Requirement |
|---|---|---|
| Workflow files | the credential of the owner's own push adds and updates them: the `workflow` scope of an OAuth or classic token, or the Workflows permission at write level of a fine-grained one; the agent's token of [001 FR-025](../../001-repository-foundation/spec.md#functional-requirements) gains nothing | FR-018 |

## Accounts

| Setting | Value | Requirement |
|---|---|---|
| GitHub e-mail | the `noreply` address in commits; "Block command line pushes that expose my email" | FR-019 |
| Second factor | two physical security keys on Cloudflare, GitHub (beside the TOTP app GitHub requires first), Registro.br and each e-mail account their recovery goes through | FR-050 |
| Recovery codes | each account's codes on paper, kept apart from the keys; where they are and each account's recovery steps, only in the private repository | FR-050 |
| Yearly proof | with the review of the threat model, a sign-in to each account with the second key, and the codes confirmed where they are kept | FR-050 |

## Cloudflare

| Area | Setting | Value | Requirement |
|---|---|---|---|
| Tunnel | a remotely-managed tunnel | public hostname `sisbodeveloper.com.br`, service `http://127.0.0.1:8080` | FR-045 |
| Redirect | Single Redirect | `/` → `/pt-br/`, 301 | FR-045 |
| SSL/TLS | mode | Full (strict) | FR-046 |
| SSL/TLS | Always Use HTTPS; minimum TLS | on; 1.2 | FR-046 |
| SSL/TLS | TLS 1.3; 0-RTT | on; on | FR-046 |
| SSL/TLS | HSTS | max-age 6 months, subdomains off, preload off, No-Sniff on | FR-046 |
| DNS | DNSSEC | on, with the DS at Registro.br, chain checked by a validator | FR-047 |
| DNS | CAA; SPF; DMARC; MX | the authorities Cloudflare uses; `v=spf1 -all`; `p=reject`; the null MX | FR-047 |
| Cache Rules | HTML, `version.json`, `/theme.js`, `/icon.svg` and every `preview.png` | eligible for cache, edge TTL ignoring the origin, 1 year (open point: research §17); browser TTL not set, so the zone's Respect Existing Headers applies | FR-048 |
| Cache Rules | files under `/_astro/` | eligible for cache, edge TTL 1 year; browser TTL not set, so the zone's Respect Existing Headers applies | FR-048 |
| Caching | Browser Cache TTL | Respect Existing Headers | FR-048 |
| Transform Rules | URL Rewrite | query string rewritten to empty, proven before the cache (research §17) | FR-048 |
| Caching | Tiered Cache | Smart topology | FR-048 |
| Speed | Speed Brain; HTTP/3; Zstandard | on | FR-048 |
| Off | Rocket Loader, e-mail obfuscation, automatic Web Analytics injection, Zaraz, Bot Fight Mode, Browser Integrity Check, Automatic HTTPS Rewrites, Always Online, managed `robots.txt` | off | FR-049 |
| AI Crawl Control | search bots and agents | allowed | FR-049 |
| API token | purge token | permission "Cache Purge" on the zone only | FR-042 |
