---
status: accepted
date: 2026-07-12
decision-makers: Maneesh
---

# Address every session by its exact native identifier

## Context and Problem Statement

Codex may drive many concurrent Claude sessions. Every resume, status, log, attach, and stop operation must reach the one session the caller intends — never a sibling. How does the plugin identify the target of a lifecycle operation?

## Decision Drivers

* Exact attribution under concurrency is the central reliability invariant — the wrong match applies output or cancellation to the wrong job.
* The plugin holds no state ([ADR-0001](0001-bridge-the-native-claude-cli.md)), so it cannot maintain its own name→session map.
* The divergence review rated ambiguous matching (prefixes, recency, searching multiple fields) a HIGH risk.

## Considered Options

* Exact equality on the native identifier only, fail closed on no/ambiguous match
* Convenience matching: prefixes, case-normalization, "latest session", name lookup
* A plugin-maintained association map from friendly names to native ids

## Decision Outcome

Chosen option: "Exact equality on the native identifier only". Foreground resume/follow-up requires the exact native Session Identifier returned in the foreground JSON result. Background lifecycle operations require the exact short `id` printed by `claude --bg` or present as `entry.id` in `claude agents --json --all`. `status` matches exactly one `entry.id` by byte-for-byte equality and otherwise returns `{"status":"not-found","ref":"<id>"}`; it never matches `name`, `sessionId`, prefixes, or recency. The caller retains the identifier; the plugin stores nothing.

### Consequences

* Good, because concurrent sessions can never be confused for one another.
* Good, because it needs no plugin state, consistent with the bridge decision.
* Bad, because callers must carry identifiers themselves — there is no "the last session" convenience.
* Bad, because exact-reference output/cancellation is only guaranteed where the native surface accepts that id; the interactive `agents` view is a user-confirmed handoff, not a plugin-enforced match.

### Confirmation

The fake-CLI suite tests exact `entry.id` matching, not-found behavior, and concurrent isolation; the divergence review's identifier-matching finding is closed by this binding.

## Pros and Cons of the Options

### Exact equality, fail closed

* Good, because unambiguous and stateless.
* Neutral, because it pushes identifier bookkeeping to the caller.

### Convenience matching (prefix/recency/name)

* Bad, because it can select a different session from the same input — defeating attribution under concurrency.

### Plugin-maintained association map

* Bad, because it reintroduces the shadow lifecycle state forbidden by [ADR-0001](0001-bridge-the-native-claude-cli.md).

## More Information

Source: architecture spine AD-3 and AD-7, refined by the adversarial-divergence review ("native-reference matching is undefined", "exact-reference output/cancellation"). Binds FR-6–FR-14, FR-23–FR-24, FR-20, NFR-4–NFR-7, NFR-15.
