# Architecture Reviewer Gate — Rubric Walker

**Artifact:** `ARCHITECTURE-SPINE.md`  
**Verdict:** **CHANGES REQUIRED** — the spine is lean, covers the full PRD and operational envelope, and has a coherent Adapter boundary, but two adopted rules are not presently enforceable by the command surface they bind.

## Findings

### HIGH — Review read-only behavior is asserted, not enforced

**Evidence:** AD-9 says review recipes are read-only and that Claude remains within defined review targets, but binds no native tool or permission configuration that prevents edits (`ARCHITECTURE-SPINE.md:85-89`). AD-4 explicitly passes all non-conflicting native options through (`:55-59`), and the permissions convention only prohibits adding bypass flags (`:105`).

**Why this fails the gate:** FR-15 and FR-16 require Claude to remain unable to edit. A prompt saying “read-only” is not an authority boundary, and independently built recipes could choose prompt-only guidance, a partial tool deny-list, or a real native restriction. Those choices are materially incompatible and can violate the safety requirement.

**Disposition:** **Autofix.** Bind one enforceable review authority profile in AD-9: the exact native tool/permission restriction that makes repository mutation unavailable, with failure-before-start if that profile cannot be established. Keep the task prompt as guidance, not enforcement.

### HIGH — Explicit job addressing cannot be guaranteed through the global native agent view

**Evidence:** AD-3 requires a caller-supplied reference for output and cancellation (`ARCHITECTURE-SPINE.md:49-53`). AD-7 delegates both operations to `claude agents`, whose documented command surface launches a global interactive view and accepts no job-reference argument; the Plugin also refuses to automate or inspect that UI (`:73-77`).

**Why this fails the gate:** The adapter can validate a reference for `status`, but its four-command surface cannot bind the supplied reference to the subsequent attach/cancel action. With concurrent jobs, the user or Codex can select a different row, defeating FR-12, FR-13, FR-24 and the stated prevention of cross-session attribution. “The skill addresses the exact reference” is not enforceable when the native operation cannot accept it.

**Disposition:** **Discuss or amend the requirement.** Either define a verified native exact-reference path for output/cancel, or explicitly model these as a user-confirmed native-UI handoff whose selection correctness is outside Plugin guarantees. Do not claim exact addressing for operations the adapter cannot enforce.

### MEDIUM — Required capability probes are an undefined compatibility contract

**Evidence:** AD-6 makes newer-version safety depend on “required capabilities” but never enumerates them (`ARCHITECTURE-SPINE.md:67-71`). AD-10 tests readiness generally (`:91-95`), and the Stack pins baselines (`:108-116`), but neither fixes the probe set that must pass.

**Why this fails the gate:** Two implementations can probe different flags or commands and both claim `ready`, allowing drift in structured output, exact resume, background launch, or agent JSON to pass silently. That undermines NFR-8 and NFR-15, whose whole purpose is capability-gated forward compatibility.

**Disposition:** **Autofix.** Name the minimum observable capability set required by `run`, `status`, and `agents`; implementation details may remain code-owned, but readiness must test the same contract.

## Checklist Result

| Criterion | Result | Note |
| --- | --- | --- |
| Real divergence points fixed | Partial | Core boundaries are strong; review authority and UI lifecycle addressing remain divergent. |
| AD rules enforceable and preventive | Fail | AD-9 read-only and AD-3/AD-7 exact addressing overclaim enforceability. |
| Deferred items safe | Pass | Each item has a concrete revisit condition; none silently creates a second runtime or state store. |
| Named technology verified-current | Pass | Local versions match the pinned Stack: Codex `0.144.1`, Claude Code `2.1.207`, Node `25.6.1`; Node `18.18` is the stated runtime floor. |
| Brownfield conventions ratified | N/A | Greenfield package. |
| PRD capability coverage | Partial | FR/NFR mapping is complete, but FR-12/13/15/16/24 lack enforceable realization as noted above. |
| Inherited parent spine preserved | N/A | No parent spine. |
| Operational/environmental envelope | Pass | Deployment, runtime, configuration, persistence, concurrency, observability, failure boundary, and release acceptance are explicit. |
| Lean scope | Pass | Four commands, one dependency-free adapter, one test file, no service or shadow state. |

## Gate Summary

- Critical: 0
- High: 2
- Medium: 1
- Low: 0

Resolve the two high findings before finalizing the spine. The medium capability-probe finding is a small binding clarification and can be fixed in the same pass.

## Final Fix Validation

**Verdict:** **PASS** — all prior high and medium findings are closed, and no new high or critical gap remains.

| Prior finding | Status | Validation |
| --- | --- | --- |
| Review read-only behavior not enforced | **Closed** | AD-9 binds plan mode, a read-only tool profile, and review-recipe rejection of every caller-supplied permission, tool-list, allow/deny-tool, or bypass override. |
| Exact job addressing through global agent view | **Closed** | AD-2, AD-3, and AD-7 bind exact `entry.id` matching and verified native `claude logs <id>`, `claude attach <id>`, and `claude stop <id>` paths. |
| Capability probes undefined | **Closed** | AD-6 enumerates the minimum capability set consumed by the adapter, and AD-10 verifies readiness schema and precedence. |
| Runtime and transport contradicted adopted decisions | **Closed** | Memlog entries 74–75 record explicit user approval of Node `24.11` LTS and helper-stdin-to-positional-Claude transport, matching AD-4 and the Stack. |

### Validation summary

- Critical remaining: 0
- High remaining: 0

PRD capability coverage, enforceability, Deferred safety, current technology bindings, operational envelope, and lean scope pass the good-spine rubric.
