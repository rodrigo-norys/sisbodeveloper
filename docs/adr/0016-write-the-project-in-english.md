# ADR-0016 — The project is written in English

- **Status:** accepted
- **Date:** 2026-11-25
- **Supersedes:** none
- **Affected requirements:** [004 FR-030](../../specs/004-nothing-ships-broken/spec.md#functional-requirements), [001 FR-011](../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-012](../../specs/001-repository-foundation/spec.md#functional-requirements), [005 FR-001](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [006 FR-004](../../specs/006-real-content-and-translation/spec.md#functional-requirements)

## Context

The repository becomes public once its guards are in place (`C-06`), and it is part of what the portfolio shows: the portfolio's own project page links each decision to the versioned document that records it ([006 FR-020](../../specs/006-real-content-and-translation/spec.md#functional-requirements), [006 FR-021](../../specs/006-real-content-and-translation/spec.md#functional-requirements)). Everything the project creates has a language: the names in the code, the folders and files, the configuration, the plan documents — the constitution, the specs, the plans, the tasks, the ADRs, `docs/architecture.md` and the records beside it in `docs/` —, the skills and subagents, the commits and PRs, and the text of the pages. Two of them are already fixed: the code names its identifiers in English ([004 FR-030](../../specs/004-nothing-ships-broken/spec.md#functional-requirements)), and the Spec Kit commands and the templates they fill, under `.specify/templates/`, come in English (`ADR-0006`). The site exists in Portuguese and in English, and a visitor who opens its root lands on the Portuguese version ([005 FR-001](../../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [002 FR-004](../../specs/002-commit-to-production/spec.md#functional-requirements)). One person writes and maintains everything (`C-02`).

## Decision

Everything the project creates is written in English: folders, files, configuration, the plan documents, skills, subagents, commits and PRs, as the code already is. The text of the pages is written in English first and translated into Portuguese in the working session ([006 FR-004](../../specs/006-real-content-and-translation/spec.md#functional-requirements)); code, technical terms, names and quotes stay in English in both versions. The owner decided the names, the commits and the PRs on 2026-10-29, and the documents and the pages on 2026-11-18: "Do the whole project mostly in English, and then translate it into pt-br" (translated from Portuguese). The owner's reason, given on 2026-11-25: English is the main language in the world, and a project wholly in English can be read by people anywhere.

## Rejected alternatives

### Everything in Portuguese

**Why it was considered:** Portuguese is the owner's language and the language a visitor lands on.
**Why it was rejected:** it limits the project to readers of Portuguese, against the owner's reason above; and the repository would mix two languages anyway, in the same files: the code would call APIs named in English, and Spec Kit's commands and templates are in English — a preset could replace them, but a replacing layer ignores Spec Kit's own, so each release's changes would be the project's to carry into the translation.

### The plan documents in Portuguese, the names and the code in English

**Why it was considered:** it was the project's rule until 2026-11-18, when the documents followed the language of the method the project used before Spec Kit.
**Why it was rejected:** on adopting Spec Kit (`ADR-0006`), whose commands and templates are in English, the owner moved the documents to English too.

### The plan documents in both languages

**Why it was considered:** each reader would pick a language.
**Why it was rejected:** every decision would exist in two versions that must stay identical, the drift the language pair guards stop on the site ([006 FR-002](../../specs/006-real-content-and-translation/spec.md#functional-requirements)), with no such guard for the documents and one maintainer to keep both.

## Consequences

**Becomes possible:** one language across the code, the documents and the history; the Spec Kit templates are filled with no translation; the portfolio's links lead to documents in the language of the page that was written first.

**Becomes hard or impossible:** a reader of the Portuguese page who reads no English meets the documents in English, since the Portuguese page links to them as they are ([006 FR-003](../../specs/006-real-content-and-translation/spec.md#functional-requirements)); moving the project to another language later means renaming folders, files and skills and rewriting every document.

**What must change with it:** nothing; `docs/decisions.md`, *Project language*, points to this ADR.

## Reassessment trigger

A second person maintaining the project (`C-02`), or the owner deciding that the plan documents must reach a reader who reads no English.
