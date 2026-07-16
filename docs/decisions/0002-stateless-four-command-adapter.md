---
status: accepted
date: 2026-07-12
decision-makers: Maneesh
---

# Expose a stateless four-command adapter grammar

## Context and Problem Statement

The skill needs a stable, machine-invokable surface to reach Claude. Left open, helper commands tend to proliferate — one per workflow — until the adapter becomes a second, divergent copy of the Claude API. What is the minimal command surface that expresses every accepted workflow?

## Decision Drivers

* The skill recipe and the adapter parser are built independently and must interoperate exactly (the divergence review flagged an unspecified grammar as a HIGH risk).
* Fewer commands means fewer seams to keep compatible and test.
* Workflows like review, consultation, and editing are *policy* over invocation, not new transport.

## Considered Options

* A fixed four-command grammar: `check`, `run`, `status`, `agents`
* One command per workflow (`review`, `consult`, `resume`, `background`, …)
* A single `run` command with a free-form mode string

## Decision Outcome

Chosen option: "A fixed four-command grammar", because fresh, resume, follow-up, foreground, and background work all reduce to `run`; observation reduces to `status` and `agents`; and readiness is `check`. Review, brainstorming, consultation, and editing are expressed as skill recipes *over* `run`, not as adapter commands. Adapter-owned options precede `--`; native Claude options follow it.

The complete grammar:

- `check [--cwd <absolute-path>]`
- `run --cwd <absolute-path> [--background] [--resume <session-id> | --session-id <uuid>] [--ephemeral] [-- <native-options...>]`
- `status --cwd <absolute-path> <background-id>`
- `agents [--cwd <absolute-path> | <logs|attach|stop> <background-id>]`

### Consequences

* Good, because the invocation surface is small, closed, and fully testable.
* Good, because new workflows are added as skill recipes with no adapter change.
* Bad, because a workflow that genuinely cannot be expressed through these four commands requires a new ADR (a deferred, gated extension).

### Confirmation

The fake-CLI suite covers the complete grammar, option ordering, value forms, and forbidden combinations; the divergence review's "canonical grammar" finding is closed by this binding.

## Pros and Cons of the Options

### Fixed four-command grammar

* Good, because minimal contract, stable seam between skill and adapter.
* Neutral, because it pushes workflow variety into skill recipes.

### One command per workflow

* Bad, because it grows without bound and duplicates the Claude API inside the adapter.

### Single `run` with a free-form mode string

* Bad, because an unconstrained mode string is exactly the ambiguous seam the divergence review warned would let skill and adapter diverge.

## More Information

Source: architecture spine AD-2, refined by the adversarial-divergence review ("`run` has no canonical command grammar"). Binds FR-2–FR-14, FR-19–FR-22, FR-27, NFR-11, NFR-13–NFR-14.
