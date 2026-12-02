# sisbodeveloper Constitution

## Core Principles

### I. Every published number carries its provenance

Every number the site publishes MUST state where it came from: the source, the method and the
sample size. A number typed by hand without them MUST NOT be published.

**Rationale:** the site presents projects to people who assess technical profiles; when a project
shows a number, the reader needs to know where it came from to trust it, and a number without
provenance casts doubt on the rest of the page.

### II. Nothing simulated is published silently

Example or test data MUST NOT become site content, nor be presented as a measurement.
Hypothetical data, when published, MUST be labeled as hypothetical.

**Rationale:** whoever assesses a project takes what they see as real; example data shown as a
measurement misleads the reader and undermines the credibility of the projects.

### III. Content and navigation live in the HTML; script adds motion

All content and all navigation MUST exist in the delivered HTML and work without script. Script
adds motion and interaction (animation, canvas fields, text effects), and without it the page MUST
show the same content, still. Content or navigation that exists only with script, such as a
client-side router or text that appears only through animation, and an effect that leaves content
hidden when the script fails, MUST NOT ship.

**Rationale:** the content must reach every reader, screen readers and agents included; motion is
the site's signature, not its content.

### IV. The build fails rather than publish something wrong

Whatever must not reach the visitor MUST fail the build. It MUST NOT be downgraded to a warning,
as with a number without provenance, an image without alternative text or placeholder text.

**Rationale:** the build is the one point everything passes through before reaching the visitor.

### V. A dependency enters only with a recorded reason

Every library MUST enter through an ADR that states the reason, the weight it adds and what the
platform would do in its place. A library without an ADR MUST NOT be added.

**Rationale:** each dependency is one more piece to maintain, update and load, and the site
measures its own weight.

### VI. No information depends on color, hover or motion alone

All information MUST reach the visitor through more than one channel: text, shape or position
besides color; keyboard focus besides hover; a final state besides the animation. A state shown
only by color, content that appears only on hover and an animation without a reduced-motion
alternative MUST NOT ship.

**Rationale:** every visitor must reach the same information, whatever their vision, device or
motion preference.

### VII. The owner decides the visuals, after seeing and testing

Every decision on the page's visuals and structure (palette, typography, sections, animations and
routes) MUST be made by the owner after seeing and testing the alternatives in the development
environment, and changes only by a new decision of the owner. The executor MUST NOT decide or
change the visuals on its own, nor propose a visual change in text only, without something the
owner can see and test in the development environment.

**Rationale:** the site's identity is built by exploring and experimenting on the real page;
changing it must be a choice, not a side effect of a feature.

### VIII. Execution runs from start to finish, unless the owner says otherwise

Execution MUST NOT pause to ask for a choice that the specs, the plans, the ADRs or this
constitution already make. When the choice is not in them and the executor cannot make it alone,
it defers: it marks the task as blocked, records the question and moves on through the tasks that
do not depend on it. It stops and asks the owner only when nothing else can move without the
answer.

**Rationale:** the plan settles the variables; stopping to ask what is already decided wastes the
planning.

## Governance

### Authority

These principles bind every spec, plan and task. When one conflicts with what is wanted, the work
stops and goes to the owner, never to a silent workaround.

### Amendment procedure

A principle changes only by an explicit, recorded decision, never for implementation convenience.

1. The need arises in a concrete task, not in the abstract.
2. An ADR records the change, what it allows and what is lost.
3. The principle is rewritten here, with the date and the ADR cited, and the version goes up.
4. In the same pass, the specs and plans that relied on the old principle are re-read. An
   amendment that does not propagate leaves two versions of what is inviolable in circulation.

### Versioning policy

The constitution follows semantic versioning:

- **MAJOR:** a principle removed or redefined in a backward-incompatible way.
- **MINOR:** a principle or section added, or guidance materially expanded.
- **PATCH:** wording and clarifications.

### Stable identifiers

- A removed principle stays in this file, struck through, with the ADR that removed it. Principles
  are never renumbered, and a removed principle's numeral is never reused.
- A functional requirement (`FR-NNN`) is never renumbered. A new requirement takes the next
  number, and a removed one keeps its number, marked as removed: its line stays in the spec,
  struck through from the identifier on, followed by the date and the reason, such as
  `- ~~**FR-NNN**: <old text>~~ Removed on YYYY-MM-DD: <reason>.`
- Every identifier cited in a versioned file (principle, requirement, ADR, constraint, risk)
  resolves to a versioned file in this repository. A citation of something that cannot be
  consulted in the repository is not allowed.

### Architecture decisions

Architecture decisions live outside Spec Kit, and they bind every feature:

- `docs/architecture.md`, the records it points to in `docs/` (`constraints.md`, `decisions.md`
  and `risks.md`) and the ADRs in `docs/adr/` are the binding context of every `plan.md`, which
  cites by number the ADRs it relies on.
- `research.md` never decides again what an accepted ADR has decided; it cites the ADR.
- An ADR is short — one page as the target, two as the limit, in the form of
  `docs/adr/0000-template.md` —: it records the decision, the forces, each rejected alternative
  with the reason that rejected it, the consequences and the reassessment trigger, and links to the
  `research.md` or the contract where the investigation lives instead of repeating it.
- A decision too small for an ADR that binds a single feature lives in that feature's
  `research.md`, as a *Decision* with its *Rationale*. One that binds more than one feature, or
  describes a property of the whole system — its security, its operation, its accounts and external
  services —, is one line in `docs/decisions.md`, under its topic: the decision and the requirement,
  ADR, research or contract it rests on. A reason or a detail kept in the document goes below the
  line, as *Why:* or *Detail:*; what a feature adds there brings only the decision and its pointers,
  and the investigation, its sources and its measurements live in the feature's `research.md` or
  contract. A decision that needs more than that to stand becomes an ADR.
- `docs/architecture.md` is read from start to end — the context, the quality priorities, the
  non-goals, the overview, the components and the main flows — and stays under 3,000 words. The
  records are consulted, not read; a record over 4,000 words splits by topic into a folder of the
  same name (`docs/decisions/<topic>.md`), and each entry keeps its name.
- A new decision that costs more than a task to undo, and every new dependency, becomes a new ADR
  before the plan relies on it, and `research.md` points to that ADR.
- A plan that contradicts an accepted ADR stops: the ADR changes first, and the plan follows it.

### Persistence of specifications

The project follows the flow-back model of Spec Kit's
[Persisting specifications](https://github.com/github/spec-kit/blob/v1.4.2/docs/how-to/persisting-specs.md):

- After a feature is delivered, its `spec.md`, `plan.md`, `tasks.md`, `research.md` and contracts
  stay in the repository and remain the record of what it delivers and of the investigation the ADRs
  link to; the repository's history keeps every earlier version.
- A change to delivered behavior is made in the feature that delivered it, on a branch bound to that
  feature: the change may start in any of its artifacts, and the spec, the plan and the tasks are
  reconciled, with `/speckit-analyze` free of CRITICAL findings, before it merges. A requirement it
  removes follows the stable-identifier rule above.
- A new capability is a new feature, with its own directory.

### Compliance review

Every `plan.md` passes the Constitution Check, and `/speckit-analyze` runs with no CRITICAL finding
before a feature merges into `main`.

**Version**: 1.4.0 | **Ratified**: 2026-10-19 | **Last Amended**: 2026-11-30
