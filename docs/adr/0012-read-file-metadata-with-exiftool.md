# ADR-0012 — The sensitive-data guard reads image and PDF metadata with ExifTool

- **Status:** accepted
- **Date:** 2026-11-20
- **Supersedes:** none
- **Affected requirements:** [001 FR-003](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-008](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-007](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-001](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-002](../../specs/001-repository-foundation/spec.md#functional-requirements), [002 FR-010](../../specs/002-commit-to-production/spec.md#functional-requirements), [001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-020](../../specs/001-repository-foundation/spec.md#functional-requirements)

## Context

The repository is meant to become public, and an image or a PDF can carry, in fields nobody sees, the author's name, the location where a photo was taken or the absolute path of the file it came from ([001 FR-003](../../specs/001-repository-foundation/spec.md#functional-requirements), for images; [001 FR-007](../../specs/001-repository-foundation/spec.md#functional-requirements), for PDFs). Each format keeps those fields in containers of its own: EXIF and XMP in JPEG, WebP, AVIF, HEIC and TIFF, and IPTC as well in JPEG and TIFF; in PNG, EXIF in the `eXIf` chunk and XMP in a text chunk; in a PDF, the document information dictionary, which may sit inside a compressed object stream, and an XMP stream, which may be compressed by its own filter; and each of these formats can also carry a C2PA manifest. The quality gate is the first layer: it runs on the editor's machine, before each commit is accepted ([001 FR-001](../../specs/001-repository-foundation/spec.md#functional-requirements)). One person maintains the repository (`C-02`), and a reader that misses a container lets the metadata pass in silence. Every dependency enters through an ADR, with the reason, the weight it adds and what the platform would do in its place ([Principle V](../../.specify/memory/constitution.md)), at an exact version ([001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements)).

## Decision

The gate reads the metadata of images and PDFs with [ExifTool](https://exiftool.org/), at an exact version ([001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements)), chosen, each time it is pinned or raised, as the newest release at least 7 days old, the same minimum age the project applies to npm and to the Python tools; the first pin is 13.63, of 2026-11-10. ExifTool treats every release other than a production release as a development release, and 13.63 is one; the most recent production release then was 13.55, of 2026-04-07 ([version history](https://exiftool.org/history.html), read on 2026-11-20), and the owner chose the newest release, with the reading fixes 13.55 lacks, such as 13.61's for corrupt metadata that could cause excessive memory use and for a corrupted file that could cause a hang (owner's decision, 2026-11-20). It is installed by a shallow clone of the release tag of its official repository, [`exiftool/exiftool`](https://github.com/exiftool/exiftool), which the ExifTool site links to, and the install checks the cloned commit against the one recorded in the repository; the tag and the commit in use are set in [001 research §15](../../specs/001-repository-foundation/research.md). It runs on the system's Perl and never changes a file; how the gate calls it, and the rules the gate's own code applies over each set of files, are set in [001 research §2 and §15](../../specs/001-repository-foundation/research.md). SVG, which is text, stays with the gate's own reading.

ExifTool is "a platform-independent Perl library plus a command-line application for reading, writing and editing meta information in a wide variety of files", by Phil Harvey; its version 1.00 is of 2003-11-19, and its table of supported files lists, among others, PDF, WebP, AVIF and SVG ([ExifTool](https://exiftool.org/) and its [version history](https://exiftool.org/history.html), read on 2026-11-20). It is distributed under "the same terms as Perl itself (either the Perl Artistic License or GPL)" (README of 13.63, read on 2026-11-20), and it is not versioned in this repository: it lives in a folder git ignores.

**Weight it adds:** nothing to the page; a 46 MB shallow clone of 13.63 (37 MB of files) in a folder git ignores, on the editor's machine and in CI, and Perl on both — on the editor's machine, Ubuntu 26.04 ships Perl 5.40.1 (measured on 2026-11-20).

**What the platform would do instead:** Node has no metadata reader; the gate would read each container itself, as in the first rejected alternative.

## Rejected alternatives

### The gate's own reader

**Why it was considered:** no dependency.
**Why it was rejected:** each format keeps its metadata in a container of its own, a PDF's often compressed, and with one maintainer (`C-02`) a container the reader does not know lets the metadata through in silence.

### ExifTool from the system package

**Why it was considered:** installed by the system, with no install step of the project's own.
**Why it was rejected:** Ubuntu 26.04 offers 13.50 (`apt-cache policy libimage-exiftool-perl`, read on 2026-11-20), and the version is the one the system's archive carries, not one the project sets: Ubuntu 24.04 carries 12.76, so a change of system on the editor's machine or in CI changes the version, against the exact version [001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements) requires of every dependency.

### ExifTool 13.64

**Why it was considered:** the newest release, of 2026-11-16.
**Why it was rejected:** on the day of the decision it was 4 days old, under the 7-day minimum age.

### The release archive, checked by SHA-256

**Why it was considered:** the same install as Betterleaks' (`ADR-0011`).
**Why it was rejected:** the ExifTool site publishes the checksums of the current version only — the file for 13.63 answers 404 —, and SourceForge, where the download links point, lists only an MD5 of each archive (its RSS feed, read on 2026-11-20); MetaCPAN publishes a SHA-256 for the production releases, but not for 13.63, a development release. The commit of the official repository's tag is pinned instead.

## Consequences

**Becomes possible:** reading the author, the location and the paths of images and PDFs across their containers with one maintained reader — the images embedded in a PDF or in a JPEG included, which ExifTool reads only with `-ee` —, with the same version on the machine and in CI, and with the rules in the gate's own code, where they are tested.

**Becomes hard or impossible:** the gate needs Perl on the editor's machine and in CI. The tag's commit is not signed (GitHub's API reports `verified: false`, read on 2026-11-20), so the pin trusts the commit recorded on the day of the decision, and a later change to the tag fails the install instead of passing. The version is raised by hand, following the releases, and the recorded commit changes with it. Dependabot has no ecosystem for Perl or CPAN, so a new release, a security one included, reaches the project only through the owner following ExifTool's version history. A PDF ExifTool edited keeps the old metadata in the file, which ExifTool's reader does not show; the gate also reads each PDF with ExifTool's update reverted, written only to the gate's memory, never to the file ([001 research §15](../../specs/001-repository-foundation/research.md)).

**What must change with it:** the install step, `.gitignore` and the gate's metadata check, as [001 research §15](../../specs/001-repository-foundation/research.md) and the [data model's pinned tool](../../specs/001-repository-foundation/data-model.md#pinned-tool) set them; the agent's settings declare the command ([001 FR-020](../../specs/001-repository-foundation/spec.md#functional-requirements)); the dependency table of `docs/constraints.md`, and this ADR's row and *Sensitive-data guard* in `docs/decisions.md`, cite this ADR.

## Reassessment trigger

Perl leaving the editor's machine or the CI image, ExifTool ceasing to be maintained, a frequent false positive requiring a recurring exception, or a metadata container the reader misses.
