---
status: accepted
date: 2026-07-12
decision-makers: Maneesh
---

# Target macOS only for v1

## Context and Problem Statement

The plugin spawns and observes a local Claude process and inherits the local environment. Supporting multiple operating systems multiplies the behavior surface to test (PATH resolution, PTY/attach behavior, process signaling). What platforms does v1 support?

## Decision Drivers

* Every supported OS must be covered by the verification strategy ([ADR-0009](0009-verify-with-a-fake-cli-by-default.md)), including the authenticated smoke test.
* The initial user base is on macOS.
* Cross-platform quirks (PTY attach, signaling, path handling) are real work with no v1 demand.

## Considered Options

* macOS only for v1, with cross-platform explicitly deferred
* Support macOS, Linux, and Windows from v1
* Claim cross-platform without per-OS verification

## Decision Outcome

Chosen option: "macOS only for v1". The supported platform is macOS; a minimum macOS release is intentionally left unpinned. Linux/Windows support and a macOS version floor are deferred, to be revisited when product scope expands beyond macOS v1 or when baseline testing proves an OS floor is necessary.

### Consequences

* Good, because the tested surface matches the shipped surface — no unverified OS claims.
* Good, because it keeps v1 scope and the smoke-test matrix small.
* Bad, because non-macOS users are unsupported until the deferred decision is revisited.

### Confirmation

Release acceptance runs on the pinned Codex/Claude baselines on macOS; the README states macOS as the supported platform.

## Pros and Cons of the Options

### macOS only for v1

* Good, because verifiable and matches the user base.
* Neutral, because it defers, not forecloses, other platforms.

### macOS + Linux + Windows from v1

* Bad, because it triples the per-OS verification burden for demand that does not yet exist.

### Claim cross-platform without per-OS verification

* Bad, because it ships untested behavior as if supported.

## More Information

Source: architecture spine Stack table (macOS v1) and the Deferred item "Linux or Windows support and a minimum macOS release". Revisit when scope expands beyond macOS v1 or baseline testing proves an OS floor is necessary.
