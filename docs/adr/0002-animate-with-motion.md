# ADR-0002 — Animations use Motion

- **Status:** accepted
- **Date:** 2026-10-20
- **Supersedes:** none
- **Affected requirements:** [005 FR-027](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-028](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-032](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-035](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [004 FR-021](../../specs/004-nothing-ships-broken/spec.md#functional-requirements), [004 FR-028](../../specs/004-nothing-ships-broken/spec.md#functional-requirements), [004 FR-029](../../specs/004-nothing-ships-broken/spec.md#functional-requirements), [001 FR-019](../../specs/001-repository-foundation/spec.md#functional-requirements)

## Context

Motion is the site's signature ([Principle III](../../.specify/memory/constitution.md)): entrance animation, effects on text, canvas drawing, the drawn explanation that advances step by step, and reactions to the cursor and to scrolling. The owner decides the visuals by seeing and testing them ([Principle VII](../../.specify/memory/constitution.md)), and on 2026-10-15 and 2026-10-16 saw and tested, in the prototype, animations with spring, scroll and hover, and chose them. Every animation has an alternative for the reduced-motion preference ([Principle VI](../../.specify/memory/constitution.md), [004 FR-021](../../specs/004-nothing-ships-broken/spec.md#functional-requirements)). Every library enters through an ADR, with the reason, the weight it adds and what the platform would do in its place ([Principle V](../../.specify/memory/constitution.md)).

## Decision

The site animates with Motion (package `motion`, MIT license), installed through npm and bundled at build time, never loaded from a CDN; the page imports only the functions it uses, such as `animate`, `scroll`, `inView`, `stagger`, `hover` and `spring`.

**Weight it adds:** in the worst case, about 57 KB per visitor. That is everything the package's main entry exports: the browser downloads 56,867 bytes, already compressed by the server with [brotli](https://www.rfc-editor.org/rfc/rfc7932), and decompresses them into 150,189 bytes of JavaScript to parse and run. The measurement was taken in the prototype, which loads Motion 13.4.4 from a CDN — a third-party server that distributes libraries —, at `https://cdn.jsdelivr.net/npm/motion@13.4.4/+esm`, as on a first visit, with nothing stored in the browser. Source: Chrome's network responses; method: sum of the 4 Motion files in a load without cache; sample size: 1 load, on 2026-10-20. Repeated with curl on 2026-10-23: the same 4 files and the same 150,189 decompressed bytes; compressed, 54,767 bytes, without the response headers. On the site, the weight is smaller: the Motion packages declare `sideEffects: false`, so the build leaves out the modules the page's imports do not reach, which [005 FR-035](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements) proves once, with the first page with animation; each page's real weight is measured by a command outside the gate, which counts each file at the size the build writes it — comparable with the 150,189 bytes, not with the compressed figure —, only when the owner orders it ([004 FR-028](../../specs/004-nothing-ships-broken/spec.md#functional-requirements) and [004 FR-029](../../specs/004-nothing-ships-broken/spec.md#functional-requirements)).

**What the platform would do instead:** the browser already animates on its own much of what the site uses: CSS [transitions](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Transitions) and [animations](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Animations); the [Web Animations API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Animations_API), which drives those same animations from script; [scroll-driven animation](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations), in CSS itself — in Chrome since 115, in Safari and iOS since 26 and in Firefox from 159 —; and [`IntersectionObserver`](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API), which reports when an element enters the screen. What it lacks is the [spring](https://motion.dev/docs/spring): a physics-based animation in which the element settles on its target, with or without a bounce, and, set by stiffness, damping and mass, if interrupted midway — the mouse leaves the button before the hover ends, for example —, continues from there with the velocity it already had, instead of stopping dead and starting over; a spring set by duration starts from rest. CSS imitates the spring's shape with the [`linear()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/easing-function/linear) curve, but with a fixed duration and without inheriting velocity. Without Motion, the spring would have to be written and maintained in the site's own code, along with the chaining of animations in sequence — one after another, or with a delay between the items of a list.

## Rejected alternatives

### The platform alone

**Why it was considered:** no dependency, and nothing to load beyond the site's own code.
**Why it was rejected:** the spring, the orchestration and the interruptions become in-house code to maintain, and the animations the owner already saw and chose, written with Motion in the prototype, would be rewritten instead of carried over, before the owner approves them again ([Principle VII](../../.specify/memory/constitution.md)).

### GSAP

**Why it was considered:** a mature animation library, with a timeline and scroll-driven animation.
**Why it was rejected:** its own license, owned by Webflow: free, commercial use included, but it forbids uses that compete with Webflow's animation builder, and Webflow may change it for later versions; and the same rewriting of the animations already chosen.

### anime.js

**Why it was considered:** a light library, MIT-licensed.
**Why it was rejected:** the same rewriting of the animations already chosen; its spring starts from the velocity it is given, zero by default, not from the one of the animation it interrupts; and no requirement gains from its smaller weight.

## Consequences

**Becomes possible:** spring, scroll, hover and sequence with a single API.

**Becomes hard or impossible:** switching libraries without rewriting the animations. Following Motion's major versions is recurring work (`R-02` in `risks.md`).

**What must change with it:** the motion layer checks the reduced-motion preference before animating, and the browser test checks it (`ADR-0007`).

## Reassessment trigger

A major Motion version that changes the API in use; the measured weight weighing on the owner's decision; or the platform gaining a physics-based spring of its own.
