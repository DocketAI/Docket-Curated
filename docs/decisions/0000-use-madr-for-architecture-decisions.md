---
status: accepted
date: 2026-07-12
decision-makers: Maneesh
---

# Use MADR for architecture decisions

## Context and Problem Statement

The plugin's significant design decisions live inside long BMAD planning artifacts (PRD, SPEC, architecture spine) under `_bmad-output/`. Those artifacts are large, generated, and not where a contributor looks first. We need a durable, lightweight, discoverable record of *why* the plugin is shaped the way it is, close to the code.

## Decision Drivers

* Decisions must survive the planning artifacts and be readable without them.
* Contributors need to find the rationale for a constraint before changing it.
* The format should be plain Markdown with minimal ceremony — this repo has no build step.

## Considered Options

* [MADR](https://adr.github.io/madr/) records in `docs/decisions/`
* A single running `DECISIONS.md` log
* Leave decisions only in the BMAD architecture spine

## Decision Outcome

Chosen option: "MADR records in `docs/decisions/`", because it is one-decision-per-file, plain Markdown, widely understood, and supports superseding without rewriting history.

### Consequences

* Good, because each decision is independently linkable, reviewable, and supersedable.
* Good, because the format needs no tooling — it fits a repo with zero runtime dependencies (see [ADR-0007](0007-repo-is-the-marketplace-package-no-dependencies.md)).
* Bad, because decisions now live in two places (ADRs and the source spine) and can drift; ADRs are the durable summary and link back to the spine.

### Confirmation

New significant decisions are added as ADRs in code review; the index in [`README.md`](README.md) lists them.

## Pros and Cons of the Options

### MADR records in `docs/decisions/`

* Good, because standard, granular, and supersedable.
* Neutral, because it introduces a numbering convention to maintain.

### A single running `DECISIONS.md`

* Good, because one file is simple.
* Bad, because it grows unbounded and makes per-decision status/superseding awkward.

### Leave decisions in the architecture spine

* Bad, because the spine is a generated planning artifact, not discoverable from the code, and mixes altitude levels.

## More Information

Site-specific Jekyll frontmatter keys from the upstream MADR template (`parent`, `nav_order`) are omitted; this repo is not a Just-the-Docs site.
