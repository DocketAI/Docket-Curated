---
status: accepted
date: 2026-07-12
decision-makers: Maneesh
---

# Make readiness diagnostic and capability-gated

## Context and Problem Statement

The plugin depends on a Claude CLI it does not install ([ADR-0001](0001-bridge-the-native-claude-cli.md)). Before delegating, it must know Claude is present, compatible, authenticated, and exposes the exact capabilities the adapter relies on — and it must never silently "fix" a broken install by installing, upgrading, configuring, or logging in.

## Decision Drivers

* Delegating through a missing, unauthenticated, incompatible, or drifted Claude produces confusing downstream failures.
* `check` is the only plugin-owned machine response consumed by recipes — its schema and failure precedence must be deterministic (divergence review, MEDIUM).
* The plugin must not mutate the user's environment or credentials.

## Considered Options

* A read-only `check` that probes capabilities and emits a fixed JSON schema, never mutating
* Auto-remediation: install/upgrade/authenticate Claude when checks fail
* Presence-only check (binary on PATH, version) without capability probing

## Decision Outcome

Chosen option: "read-only `check` with a fixed schema". `check` resolves `claude` from the active `PATH`, checks the version floor, runs native authentication status, and verifies the required capabilities (`--print`, text input, JSON output, `--resume`, `--session-id`, `--bg`, permission mode, allowed/disallowed tools, `agents --json --all --cwd`, `auth status --json`, `logs`, `attach`, `stop`). It emits one JSON record with exactly `status`, `stage`, `claudeVersion`, `authenticated`, `missingCapabilities`, `nativeError`, and `nextSteps` (unavailable values `null`, collections arrays). Evaluation order is fixed — Node runtime, binary, version, capabilities, auth command, auth state, then ready — and the first failing stage wins. `status` is one of `ready`, `missing`, `unsupported`, `unauthenticated`, `unusable`. It exits nonzero unless ready and gives actionable but non-executing remediation.

### Consequences

* Good, because delegation is gated on a real, capability-level compatibility check.
* Good, because the fixed schema/precedence lets the skill consume the result deterministically.
* Bad, because the required-capability list must be maintained as the Claude baseline evolves.

### Confirmation

The fake-CLI suite verifies the readiness schema, the ordered stages, and first-failure precedence; recipes gate on `status === "ready"`.

## Pros and Cons of the Options

### Read-only `check` with fixed schema

* Good, because safe, deterministic, forward-compatible via explicit capability probes.
* Neutral, because it enumerates capabilities that must track the supported baseline.

### Auto-remediation

* Bad, because it mutates the user's environment/credentials — outside the plugin's authority and surprising.

### Presence-only check

* Bad, because a present-but-incompatible Claude passes, then fails opaquely at delegation time.

## More Information

Source: architecture spine AD-6, refined by the adversarial-divergence review ("`check` JSON schema/precedence", "required capabilities probe contract"). Binds FR-2–FR-4, NFR-8–NFR-10, NFR-15.
