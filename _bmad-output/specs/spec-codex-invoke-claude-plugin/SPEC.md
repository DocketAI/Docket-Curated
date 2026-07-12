---
id: SPEC-codex-invoke-claude-plugin
companions:
  - 'lifecycle-contracts.md'
  - '../../planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md'
sources:
  - '../../planning-artifacts/prds/prd-codex-invoke-claude-plugin-2026-07-12/prd.md'
  - '../../planning-artifacts/prds/prd-codex-invoke-claude-plugin-2026-07-12/addendum.md'
---

> **Canonical contract.** This SPEC and the files in `companions:` are the complete, preservation-validated contract for what to build, test, and validate. Source documents are retained for traceability only.

# Codex Invoke Claude Plugin

## Why

Codex needs a reliable way to use Claude Code as an independent consultation, review, and implementation surface inside Codex-led workflows. This Plugin captures that opportunity by reusing the existing Claude CLI and its native lifecycle without adding another orchestration system or deciding when Claude should be selected.

## Capabilities

- **CAP-1 — Install and discover**
  - **intent:** A developer can install the `claude-code` Plugin from a Custom Marketplace so Codex can explicitly invoke `invoke-claude`.
  - **success:** The marketplace and Plugin manifests validate, installation succeeds, and `invoke-claude` is available in a new Codex task through policy-neutral capability metadata.

- **CAP-2 — Diagnose readiness**
  - **intent:** A Calling Codex Agent can determine whether the active local Claude CLI is usable before delegating work.
  - **success:** Readiness accurately distinguishes ready, missing, unsupported, unauthenticated, and unusable setups, returns actionable native guidance, starts no task when unready, and never changes the Claude setup.

- **CAP-3 — Operate exact session lifecycles**
  - **intent:** A Calling Codex Agent can start foreground or background Claude work and continue, resume, inspect, attach to, stop, or hand off an explicitly identified native session.
  - **success:** Every operation uses the supplied native identifier, preserves the correct session context and state, and returns the state-specific result defined in `lifecycle-contracts.md` without implicit latest-session selection.

- **CAP-4 — Delegate supported work modes**
  - **intent:** A Calling Codex Agent can delegate read-only consultation, Normal Review, Adversarial Review, or explicitly authorized write work with complete task and coordination instructions.
  - **success:** Consultation and review cannot modify the repository, reviews inspect exactly the requested target, write work uses explicit native authority, and results report evidence and touched files as applicable.

- **CAP-5 — Preserve native invocation and results**
  - **intent:** A Calling Codex Agent can use supported native Claude controls and receive native results, metadata, evidence, failures, and continuation information without a narrower Plugin abstraction.
  - **success:** Non-conflicting native options and post-spawn output cross unchanged, invariant conflicts fail before spawn, partial output is explicit, and no failed or missing Claude result is replaced by a Codex-authored substitute.

- **CAP-6 — Support Codex-led multi-session orchestration**
  - **intent:** A Calling Codex Agent can run multiple independent Claude sessions alongside Codex subagents while remaining the sole orchestrator.
  - **success:** Concurrent sessions preserve distinct prompts, identifiers, context, states, follow-ups, and results without crossover, and the Plugin adds no scheduling, synthesis, file-ownership, or recursion policy.

## Constraints

- The adopted Architecture Spine is binding for package layout, Adapter grammar, transport, lifecycle sources of truth, stack, dependency direction, and verification.
- V1 is macOS-only with release floors and baselines of Codex CLI `0.144.1`, Claude Code `2.1.207`, and Node.js `24.11.0` LTS; newer Claude versions must pass every required capability probe.
- The Plugin must reuse the Claude CLI, authentication, configuration, persistence, runtime, and provider environment resolved from the active setup; it must not install, upgrade, bundle, configure, or authenticate Claude.
- Claude owns every session and background-job record. Lifecycle operations require exact native identifiers; the Plugin may not keep a shadow association, infer a latest session, inspect private Claude state, or invent lifecycle states.
- The Plugin must not exceed the host Codex authority boundary or silently enable Claude permission bypass; bypass requires an explicit caller choice.
- Delegated instructions and native Claude output must cross the bridge without semantic rewriting or silent truncation; partial output retains native continuation information.
- Skill metadata and workflows must remain capability-based and policy-neutral. Selection, file ownership, worktree strategy, concurrent-writer coordination, synthesis, and recursion prevention remain external decisions.

## Non-goals

- Decide when Claude should be used instead of Codex.
- Install, upgrade, authenticate, configure, or bundle Claude Code.
- Create a Claude runtime, daemon, scheduler, session database, memory layer, or direct Codex-to-Claude peer channel.
- Enforce file ownership, locks, worktree isolation, concurrent-writer arbitration, synthesis policy, or recursive-delegation prevention.
- Replace native Claude model, permission, budget, tool, session, result, or lifecycle semantics with Plugin-specific abstractions.
- Support Linux, Windows, a custom UI, or automatic invocation loops in V1.
- Treat invocation count, wrapper feature count, or automated setup as a success metric.

## Success signal

On the pinned macOS baseline, a marketplace-installed Plugin is discovered in a new Codex task and enables one Codex subagent and one Claude session to independently review the same material for Codex synthesis, with evidence and identity preserved. Fresh, exact-resume, read-only, write-capable, native background-lifecycle, and two-session concurrency demonstrations pass alongside the offline fake-CLI suite and explicit authenticated live smoke test, without Plugin-owned runtime state or setup mutation.
