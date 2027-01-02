# ADR-0000 — ⟨title: the decision, as one affirmative sentence⟩

> Michael Nygard's format (2011), with the affected requirements, the rejected
> alternatives and the reassessment trigger this project adds. Copy this file as
> `NNNN-title-in-kebab-case.md` and fill it in. **Numbers are never reused.**
>
> **Short:** one page as the target (about 500 words), two as the limit (about
> 1,000). The ADR records the decision and why; the investigation — the
> measurements, the configuration, the versions, the passages read — lives in a
> feature's `research.md` or contract, and the ADR links to it instead of
> repeating it. The size follows from what must stay; a record that cannot stay
> under the limit goes to the owner, and no fact leaves to make it fit.
>
> **Superseded:** an ADR is never deleted. When a new ADR is accepted, each one it
> supersedes gets its status changed, here and in `docs/decisions.md`, and moves
> with the same name and number to [`superseded/`](superseded/), whose README strikes
> its name through beside its replacement. Its text stays as written, the
> requirements it cites included, even the ones removed later.

- **Status:** proposed | accepted | superseded by `[ADR-NNNN](NNNN-….md)` | deprecated
- **Date:** ⟨YYYY-MM-DD⟩
- **Supersedes:** ⟨`ADR-NNNN`, or "none" — the other side of the status's
  "superseded by"; without it, the replacement is visible only from the dead ADR⟩
- **Affected requirements:** `[NNN FR-NNN](../../specs/NNN-…/spec.md#functional-requirements)`, …

## Context

⟨The force that demands a decision: the constraint, the conflict between
requirements, the measured fact. **Write it without pointing at the way out** —
whoever reads this a year from now needs to feel the problem before seeing the
answer, or the decision will look obvious and be reversed without knowing what
it cost.⟩

## Decision

⟨The choice, stated impersonally, in the present: "The site is served with ⟨…⟩". One decision per ADR. What was
chosen and why, in a few sentences; the flags, the versions and the setup it
implies link to the research or the contract that holds them.⟩

**Weight it adds:** ⟨for a dependency ([Principle V](../../.specify/memory/constitution.md)):
on the page, on disk, in the build⟩

**What the platform would do instead:** ⟨for a dependency: the platform's own
way, and what it would lack⟩

## Rejected alternatives

> **Without this section the ADR is worthless.** It is the only part that stops
> someone from walking the same path again six months from now — and it is what
> **ISO/IEC/IEEE 42010:2022** requires of the *architecture rationale*: record
> the alternatives not chosen, not only the chosen one.

### ⟨Alternative A⟩

**Why it was considered:** ⟨…⟩
**Why it was rejected:** ⟨the concrete cost, not a matter of taste; one or
two sentences, with the reason that rejected it⟩

### ⟨Alternative B⟩

**Why it was considered:** ⟨…⟩
**Why it was rejected:** ⟨…⟩

## Consequences

**Becomes possible:** ⟨…⟩

**Becomes hard or impossible:** ⟨…⟩ — and this is the half that is usually
missing. An ADR that lists only benefits is an advertisement, not a record.

**What must change with it:** ⟨code, document, configuration, process⟩

## Reassessment trigger

⟨The observable fact that forces this decision to be reopened: a scale, a
number, a feature that appears. Without it, the decision becomes permanent by
inertia instead of by merit.⟩
