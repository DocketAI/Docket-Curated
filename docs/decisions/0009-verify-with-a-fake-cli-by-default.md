---
status: accepted
date: 2026-07-12
decision-makers: Maneesh
---

# Verify with a fake CLI by default

## Context and Problem Statement

The adapter's correctness is mostly about the transport boundary — argv, stdin, conflict rejection, identifier matching, output/exit preservation. Exercising that against the real Claude CLI on every test run would be billable, require authentication, be flaky, and leave stateful sessions behind.

## Decision Drivers

* Default tests must be offline, free, deterministic, and stateless.
* The transport boundary (the plugin's actual logic) must be fully covered.
* Real end-to-end behavior still needs proving before release.

## Considered Options

* A fake `claude` injected via `PATH` for the default suite, plus a gated authenticated smoke test at release
* Only real-CLI integration tests
* Only unit tests with the spawn boundary mocked in-process

## Decision Outcome

Chosen option: "fake CLI by default + gated release smoke test". One `node:test` file injects a fake `claude` through `PATH` and covers the complete adapter grammar, readiness schema and failure precedence, task/argv transport, the closed conflict set, foreground/background result semantics, exact `entry.id` matching, native logs/attach/stop routing, output/exit preservation, not-found, and concurrent isolation. The same file statically asserts the consultation allowlist, the empty-target no-spawn diagnostic, and the explicit-signal-only `PARTIAL OUTPUT` contract (with fixtures for both signal present and absent). Release acceptance additionally installs the plugin from its marketplace, verifies `invoke-claude` is discoverable in a new Codex task, and runs one authenticated smoke test across spawn, resume, background, status, logs, attach, and stop. Tests and diagnostics never sign in.

### Consequences

* Good, because the everyday suite is fast, free, and hermetic — using the real `PATH` resolution the adapter uses in production.
* Good, because the transport contract is exhaustively pinned, so skill and adapter cannot silently diverge.
* Bad, because the fake CLI must stay faithful to real native behavior; the gated smoke test is the backstop that catches drift.

### Confirmation

`node --test plugins/claude-code/tests/claude-adapter.test.mjs` runs the fake-CLI suite; the authenticated smoke test is part of release acceptance on the pinned Codex/Claude baselines.

## Pros and Cons of the Options

### Fake CLI + gated smoke test

* Good, because fast/free/deterministic default with a real-world backstop.
* Neutral, because it requires maintaining a faithful fake.

### Only real-CLI integration

* Bad, because billable, auth-dependent, flaky, and stateful on every run.

### Only in-process mocks

* Bad, because it bypasses real `PATH` resolution and process spawning — the exact transport seam most likely to break.

## More Information

Source: architecture spine AD-10 and the operational-envelope release-acceptance row. Binds FR-1–FR-4, FR-8–FR-18, FR-20–FR-26, FR-28, FR-30, NFR-1–NFR-10, NFR-15.
