# ADR-0019 — The weekly check validates the domain's DNSSEC through Google Public DNS

- **Status:** accepted
- **Date:** 2026-11-29
- **Supersedes:** none
- **Affected requirements:** [003 FR-011](../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-012](../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [002 FR-047](../../specs/002-commit-to-production/spec.md#functional-requirements)

## Context

The weekly check reads, from outside and with no token, what the edge's settings produce on the live site and in public DNS ([003 FR-011](../../specs/003-hardened-monitored-server/spec.md#functional-requirements)). One of them is DNSSEC ([002 FR-047](../../specs/002-commit-to-production/spec.md#functional-requirements)): a DS at Registro.br that stops matching the key on Cloudflare takes the domain down for whoever validates signatures (`R-14`), and today only the activation and a change of DNS provider check the chain. Whether a signed answer's chain holds does not show in the records; a validation of the chain tells, and a validating resolver reports it in the `AD` flag of its reply. Node's `dns` module returns the records and not the flag, which is an open feature request; a raw query through Node's own `dgram` reads the flag, but the flag is worth only what the resolver validates, and the runner's own resolver may not validate: GitHub runs Linux jobs on AWS or Azure, and Azure's default resolver performs no DNSSEC validation. The facts, their sources and the measurements of 2026-11-29 are in [003 research §7](../../specs/003-hardened-monitored-server/research.md#7-the-weekly-check-fr-011-to-fr-014).

## Decision

The weekly check asks Google Public DNS's JSON API, over HTTPS, for the domain's `A` record, and passes only on `Status` 0 with `AD` true; the same API answers the CAA, MX, SPF and DMARC queries, so one resolver serves the whole DNS part ([003 contracts/monitors.md](../../specs/003-hardened-monitored-server/contracts/monitors.md), part 6). It takes no token and no account.

**Weight it adds:** nothing on the page, the server or the build, and no library: one external service, read over HTTPS by the weekly workflow on GitHub's runners, with a few requests a week.

**What the platform would do instead:** Node's `dns` module, through the runner's resolver, returns the records without the `AD` flag, and the runner's resolver may not validate at all.

## Rejected alternatives

### Cloudflare's resolver, 1.1.1.1

**Why it was considered:** it also has a JSON API that returns the `AD` flag.
**Why it was rejected:** it belongs to the company that hosts and signs the zone; the check exists to notice a change on the Cloudflare side, and a validator outside Cloudflare does not share its faults.

### A raw query over UDP to a validating resolver

**Why it was considered:** Node's own `dgram` reads the flag, with no HTTP layer.
**Why it was rejected:** a plain UDP answer can be forged by anyone on the path, and the resolver is still an external service.

### Validating the chain in the check's own code

**Why it was considered:** no external validator.
**Why it was rejected:** Node's `crypto` checks the signatures, but the validation around them — the chain from the root's key, the canonical form of each signed set, the proofs that a name does not exist — would be the check's own code, or a library's: more to maintain than one service, for one flag.

### Leaving DNSSEC out of the weekly check

**Why it was considered:** no new service; the check would read the CAA, MX, SPF and DMARC through the runner's resolver.
**Why it was rejected:** a DS that stops matching would show only at a change of DNS provider or when someone reports a failure (`R-14`).

## Consequences

**Becomes possible:** a broken DNSSEC chain reaches the owner at the next weekly run — within a week, unless GitHub delays or drops that scheduled run —, through the run GitHub already reports, and the whole DNS part reads through one validating resolver outside Cloudflare.

**Becomes hard or impossible:** the DNS part depends on Google's free service: when it does not answer twice, the part fails as `cannot read`, a failure that is not the site's, and the CAA, MX, SPF and DMARC go unread with it; Google receives the check's queries for the domain, which is public.

**What must change with it:** [003 FR-011](../../specs/003-hardened-monitored-server/spec.md#functional-requirements) reads DNS through a validating resolver outside Cloudflare, [003 FR-012](../../specs/003-hardened-monitored-server/spec.md#functional-requirements) fails on an edge setting that differs, and the contract's part 6 names the resolver; the plan lists the service; `constraints.md` gains its dependency row, `architecture.md` §6 the weekly check's row, `decisions.md` this ADR's row and *Weekly check*, and `R-14`, with `THR-14` in the threat model, gains the weekly check as a mitigation.

## Reassessment trigger

Google Public DNS ending its JSON API, or failing the weekly check as `cannot read` in two runs in a row; Node's `dns` module exposing the `AD` flag together with a runner resolver that validates; or the domain's DNS leaving Cloudflare.
