---
status: accepted
date: 2026-07-12
decision-makers: Maneesh
---

# Bridge the native Claude Code CLI and keep no Plugin lifecycle state

## Context and Problem Statement

Codex users who also have Claude Code installed want Codex to delegate work to Claude — running sessions, reviews, and edits — using their existing, authenticated Claude setup. The question is whether the plugin should embed its own Claude runtime, or invoke the Claude Code CLI the user already has.

## Decision Drivers

* The user's Claude authentication, configuration, sessions, memory, and usage already exist and must not be duplicated or diverged from.
* Two sources of truth for session/lifecycle state cause drift, stale reads, and misattribution.
* The plugin must not become a runtime dependency of, or a shadow of, Claude Code.

## Considered Options

* Adapter that invokes the active native Claude CLI and holds no lifecycle state
* Bundle/vendor a Claude runtime inside the plugin
* Long-lived daemon that tracks sessions and proxies Claude

## Decision Outcome

Chosen option: "Adapter that invokes the active native Claude CLI", because Claude Code already owns sessions, background jobs, authentication, configuration, persistence, memory, and usage — the plugin only needs to translate Codex intent into safe native invocations. Dependencies flow one way: Codex → skill → adapter → native Claude. Nothing under the plugin becomes a runtime dependency of Claude or persists a shadow of Claude state.

### Consequences

* Good, because there is exactly one source of truth for all lifecycle state.
* Good, because the plugin cannot silently drift from the user's real Claude install.
* Bad, because the plugin's capabilities are bounded by what the native CLI exposes (see the deferred items and [ADR-0003](0003-address-sessions-by-exact-native-identifier.md)).

### Confirmation

The adapter holds no persistence and no global mutable state; the fake-CLI test suite ([ADR-0009](0009-verify-with-a-fake-cli-by-default.md)) asserts every operation routes to a native invocation.

## Pros and Cons of the Options

### Adapter invoking the native CLI

* Good, because single source of truth, inherits real auth/config.
* Neutral, because it requires a readiness gate ([ADR-0006](0006-diagnostic-capability-gated-readiness.md)) since the native CLI may be missing or incompatible.

### Bundle a Claude runtime

* Bad, because it duplicates auth/config/state and diverges from the user's install; heavy to distribute and maintain.

### Long-lived daemon

* Bad, because it introduces a second scheduler and session database — the exact shadow state this decision forbids.

## More Information

Source: architecture spine design paradigm and AD-1 ("Native Claude owns execution and lifecycle state"). Binds FR-5–FR-14, FR-23–FR-27, NFR-4–NFR-11.
