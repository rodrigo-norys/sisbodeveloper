# Verification records: The site's shape, on the computer and on the phone

The scenarios proven outside the gate's own tests, each with the date, the command or the step, and its result (FR-044; [004 FR-033](../004-nothing-ships-broken/spec.md#functional-requirements)). Nothing here names the server or its network, and no address on the local network is written here.

## Test runs of the device profiles (FR-017)

Each run shows what each profile provides — the screen area, the pixel density, touch and the engine — and how the pages behave under it. The owner's decision on the set of profiles closes a run.

| Date | Profiles | Command | What each profile provided | How the pages behaved | Owner's decision |
|---|---|---|---|---|---|
| 2026-11-24 | Desktop Chrome, iPhone 17, iPhone 17e, iPhone 17 Pro Max, Pixel 10 and Galaxy S9+ in Chromium; Desktop Safari, iPhone 17, iPhone 17e and iPhone 17 Pro Max in WebKit | a Playwright 1.65.1 script with axe-core 4.14.1 over the owner's prototype — the home and a project page —, with reduced motion and the dark theme | Desktop 1280 × 720, scale 1, no touch; iPhone 17 402 × 681, 17e 390 × 651, 17 Pro Max 440 × 763 and Pixel 10 360 × 732, scale 3; Galaxy S9+ 320 × 658, scale 4.5; every phone mobile, with touch and a coarse pointer | Chromium: the header passed the screen's edge, and words wider than the screen were cut off; WebKit: the header fit, but its items piled on one another; a grid with text over text, seen only in the captures; axe's `target-size` only at 360 and 320 in Chromium, and on the iPhones in WebKit; the keyboard walk, 20 and 54 stops in every profile; about 7.5 s per profile for two pages in Chromium, 3 s of them fixed waits, and 4.1 to 4.8 s per pair of pages in WebKit against 3.4 s in Chromium | the starting point, not a definition: Desktop Chrome, Galaxy S9+ in Chromium and iPhone 17 in WebKit (spec, *Clarifications*) |

## Owner approvals (FR-020)

A part closes only with both steps on the same line.

| Date | Part | Computer step (development environment) | Phone step (preview on the local network) |
|---|---|---|---|

## Proofs

| Date | Scenario | Command or step | Result |
|---|---|---|---|
