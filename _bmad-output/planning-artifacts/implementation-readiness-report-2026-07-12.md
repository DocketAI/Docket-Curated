---
stepsCompleted:
  - step-01-document-discovery
  - step-02-prd-analysis
  - step-03-epic-coverage-validation
  - step-04-ux-alignment
  - step-05-epic-quality-review
  - step-06-final-assessment
inputDocuments:
  - '_bmad-output/planning-artifacts/prds/prd-codex-invoke-claude-plugin-2026-07-12/prd.md'
  - '_bmad-output/planning-artifacts/prds/prd-codex-invoke-claude-plugin-2026-07-12/addendum.md'
  - '_bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md'
  - '_bmad-output/planning-artifacts/epics.md'
  - '_bmad-output/specs/spec-codex-invoke-claude-plugin/SPEC.md'
  - '_bmad-output/specs/spec-codex-invoke-claude-plugin/lifecycle-contracts.md'
---

# Implementation Readiness Assessment Report

**Date:** 2026-07-12
**Project:** codex-invoke-claude-plugin

## Document Inventory

### PRD

- `_bmad-output/planning-artifacts/prds/prd-codex-invoke-claude-plugin-2026-07-12/prd.md` — canonical whole PRD, 28,249 bytes, modified 2026-07-12 11:55:16 +0530
- `_bmad-output/planning-artifacts/prds/prd-codex-invoke-claude-plugin-2026-07-12/addendum.md` — approved PRD companion, 3,612 bytes, modified 2026-07-12 11:54:11 +0530

### Architecture

- `_bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md` — canonical whole architecture, 15,375 bytes, modified 2026-07-12 13:26:01 +0530

### Epics and Stories

- `_bmad-output/planning-artifacts/epics.md` — canonical whole epic and story breakdown, 39,165 bytes, modified 2026-07-12 15:22:07 +0530

### UX Design

- No UX document found. This is a warning to verify against the selected sources; no substitute UX artifact is assumed.

### Supplemental Contracts

- `_bmad-output/specs/spec-codex-invoke-claude-plugin/SPEC.md` — canonical capability contract, 6,188 bytes, modified 2026-07-12 13:32:32 +0530
- `_bmad-output/specs/spec-codex-invoke-claude-plugin/lifecycle-contracts.md` — canonical lifecycle and delegation companion, 3,585 bytes, modified 2026-07-12 13:32:32 +0530

### Discovery Resolution

- No whole-versus-sharded duplicates were found.
- Editorial drafts, review reports, and memlogs are derivative evidence and are excluded from the core assessment set.
- The user confirmed the selected assessment sources on 2026-07-12.

## PRD Analysis

### Functional Requirements

FR1: The Plugin shall be packaged as a Codex Plugin installable from a Custom Marketplace.

FR2: The Plugin shall enable the Calling Codex Agent to verify that the Claude CLI is available.

FR3: The Plugin shall enable the Calling Codex Agent to verify Claude authentication readiness.

FR4: When the Claude CLI is missing or unauthenticated, the Plugin shall stop delegation and return actionable native installation or login guidance.

FR5: The Plugin shall enable the Calling Codex Agent to start a fresh Claude Session with Delegated Work.

FR6: The Plugin shall return a Session Identifier for every resumable Claude Session it starts.

FR7: The Plugin shall enable the Calling Codex Agent to send follow-up instructions to a specific Claude Session.

FR8: The Plugin shall enable the Calling Codex Agent to resume a specific earlier Claude Session without relying on implicit latest-session selection.

FR9: The Plugin shall support foreground and Background Job execution.

FR10: The Plugin shall enable the Calling Codex Agent to inspect Background Job status.

FR11: The Plugin shall enable the Calling Codex Agent to retrieve available output from a Background Job.

FR12: The Plugin shall enable the Calling Codex Agent to cancel active Background Jobs.

FR13: The Plugin shall require an explicit Session Identifier or native job reference for resume, follow-up, status, output, cancellation, and handoff operations.

FR14: The Plugin shall expose the Session Identifier and native Claude resume command needed to continue a resumable result directly in Claude Code.

FR15: The Plugin shall enable the Calling Codex Agent to request a Normal Review of a Working Tree Review Target or Base Branch Review Target.

FR16: The Plugin shall enable the Calling Codex Agent to request an Adversarial Review with complete focus instructions for a Working Tree Review Target or Base Branch Review Target.

FR17: The Plugin shall enable investigation, brainstorming, and discussion that do not modify the repository.

FR18: The Plugin shall enable the Calling Codex Agent to explicitly delegate write-capable coding work in the current repository.

FR19: The Plugin shall preserve Native Controls for supported model, effort, and budget selection without redefining their semantics.

FR20: The Plugin shall return Claude result content to the Calling Codex Agent.

FR21: The Plugin shall expose invocation failures and permission denials in a form the Calling Codex Agent can act on.

FR22: The Plugin shall expose useful native execution metadata when Claude provides it, including Session Identifier and usage information.

FR23: The Plugin shall enable the Calling Codex Agent to operate multiple independent Claude Sessions concurrently.

FR24: The Plugin shall keep Delegated Work, Session Identifiers, status, follow-ups, and results associated with their originating Claude Session.

FR25: The Plugin shall enable the Calling Codex Agent to provide complete task, scope, and multi-agent coordination instructions to a Claude Session.

FR26: The Plugin shall preserve delegated instructions without imposing Plugin-specific file ownership, locking, worktree, or concurrency policy.

FR27: The Plugin shall make relevant native Claude CLI capabilities available without replacing them with a narrower orchestration abstraction.

FR28: The Plugin shall enable the Calling Codex Agent to select supported native Claude tool and permission controls.

FR29: The Plugin shall support explicit user invocation and implicit selection by Codex when external instructions call for Claude delegation.

FR30: The Plugin shall permit the Calling Codex Agent to pass through additional native Claude CLI options beyond documented common workflows.

**Total FRs:** 30

### Non-Functional Requirements

NFR1: The Plugin shall not silently bypass Claude Code permission controls or the host Codex sandbox.

NFR2: Any mode that bypasses native safety checks shall require an explicit caller decision and shall never be the Plugin default.

NFR3: The Plugin shall not request or enable filesystem or network authority beyond the Calling Codex Agent's host boundary; native authority requested explicitly by the caller remains subject to Codex and Claude controls.

NFR4: The Plugin shall use exact Session Identifiers for continuation and resume flows.

NFR5: Concurrent Plugin operations shall preserve session-to-prompt, session-to-status, and session-to-result association.

NFR6: The Plugin shall preserve Delegated Work and Claude results, including evidence boundaries, file and line references, uncertainties, permission failures, and native errors, without Plugin-authored semantic rewriting or condensation; any truncation shall be explicit and shall preserve a native continuation reference.

NFR7: A failure in one Claude Session shall not corrupt the identity or native lifecycle state of another Claude Session.

NFR8: The v1 minimum version floors shall be Codex CLI `0.144.1` and Claude Code `2.1.207` on macOS. Release acceptance shall test those exact baseline versions; newer versions are usable only when required native capability probes pass.

NFR9: The Plugin shall resolve and use the Claude CLI from the active environment rather than bundle a Claude runtime.

NFR10: Readiness diagnostics shall not install, upgrade, authenticate, or otherwise mutate Claude Code setup.

NFR11: The Plugin shall not require an independent always-running service beyond native Codex and Claude Code processes.

NFR12: Plugin discovery metadata shall describe available capabilities without embedding a policy for when Claude is preferable to Codex.

NFR13: Common workflows shall remain concise and auditable enough for a Calling Codex Agent to understand the underlying Claude CLI operation.

NFR14: The Plugin shall define only Plugin Invariants and common workflows, not a duplicate exhaustive schema of Claude CLI flags.

NFR15: The Plugin shall surface native CLI drift through readiness or invocation diagnostics rather than allow it to change Plugin behavior silently.

**Total NFRs:** 15

### Additional Requirements

- Product identifiers are fixed: Custom Marketplace and Plugin name `claude-code`; primary user-facing skill `invoke-claude`.
- V1 is macOS-only and requires exact release acceptance on Codex CLI `0.144.1` and Claude Code `2.1.207`; newer Claude versions require successful capability probes.
- Claude Code must already be installed, resolvable, configured, and authenticated. The Plugin may diagnose readiness and provide native guidance but may not install, upgrade, authenticate, configure, or bundle Claude.
- The Plugin reuses the active Claude CLI, environment, authentication, configuration, provider configuration, session persistence, background supervision, usage reporting, and model availability.
- Every continuation and lifecycle operation requires an exact native Session Identifier or background job reference. The Plugin provides no implicit latest selection and keeps no task-to-session association state.
- Native `claude agents --json --all` data is the background status source of truth. Native state and `waitingFor` are preserved; an absent exact reference produces the separate `not-found` diagnostic.
- Foreground final machine-readable output and native background lifecycle/log interfaces are result sources of truth. Truncation is marked partial and retains a continuation reference rather than creating replacement storage.
- Working-tree review covers staged, unstaged, and untracked non-ignored files while excluding committed changes. Base-branch review covers committed `merge-base(base, HEAD)..HEAD` changes while excluding working-tree state.
- Review and consultation remain read-only. Write-capable delegation and native safety bypass require explicit caller authority and remain inside the host Codex boundary.
- Pass-through may not change the chosen execution mode, exact identity, required persistence, foreground machine-readable output, or repository/worktree as an incidental side effect. Conflicts fail before Claude invocation; other options pass through.
- The native capability assumptions include structured non-interactive output, exact resume, foreground/background agents, status/logs/attach/stop, native model/effort/budget/tool/permission controls, and local project context and persistence.
- The Plugin must not become a runtime, scheduler, daemon, session database, memory layer, direct peer channel, file-locking or worktree-policy layer, concurrent-writer arbiter, recursion-prevention system, custom UI, or exhaustive duplicate Claude CLI schema.
- Release evidence must cover readiness states, exact foreground/background lifecycle, resume and handoff, review and write modes, concurrent-session isolation, mixed Codex-plus-Claude review, communication fidelity, and actionable failure reporting.
- All five readiness outcomes are normative. In particular, `unsupported` and `unusable` must stop delegation even though the numbered FR4 sentence names only missing and unauthenticated states.
- Native attachment to a running Background Job is an addendum requirement even though it has no dedicated numbered FR.
- Values supported by model, effort, budget, tool, and permission controls remain intentionally capability-probed and pass-through-driven rather than fixed in a Plugin-owned schema.

### PRD Completeness Assessment

The PRD and approved addendum are sufficiently complete for readiness assessment: 30 FRs and 15 NFRs are numbered, supported by acceptance evidence, bounded by fixed terminology and non-goals, and tied to measurable acceptance workflows. The source declares no open questions or unresolved assumptions. Three traceability seams require downstream verification: native attach is unnumbered, SM-1 omits the mandatory `unsupported` readiness outcome, and FR4's sentence is narrower than the normative readiness table. The absence of a UX specification is consistent with the explicit MVP exclusion of a custom UI, but alignment with the architecture and stories remains to be validated in subsequent steps.

## Epic Coverage Validation

### Coverage Matrix

| FR | PRD Requirement | Epic and Story Coverage | Status |
| --- | --- | --- | --- |
| FR1 | Package the Plugin for Custom Marketplace installation. | Epic 1, Story 1.1 | Covered |
| FR2 | Verify Claude CLI availability. | Epic 1, Story 1.2 | Covered |
| FR3 | Verify Claude authentication readiness. | Epic 1, Story 1.2 | Covered |
| FR4 | Stop delegation and return native setup guidance when missing or unauthenticated. | Epic 1, Story 1.2 | Covered |
| FR5 | Start a fresh Claude Session with Delegated Work. | Epic 1, Story 1.3 | Covered |
| FR6 | Return a Session Identifier for every resumable session. | Epic 1, Stories 1.3 and 1.4 | Covered |
| FR7 | Send follow-up instructions to a specific Claude Session. | Epic 1, Story 1.4 | Covered |
| FR8 | Resume an exact earlier session without implicit latest selection. | Epic 1, Story 1.4 | Covered |
| FR9 | Support foreground and Background Job execution. | Epic 1, Stories 1.3 and 1.5 | Covered |
| FR10 | Inspect Background Job status. | Epic 1, Story 1.5 | Covered |
| FR11 | Retrieve available Background Job output. | Epic 1, Story 1.5 | Covered |
| FR12 | Cancel active Background Jobs. | Epic 1, Story 1.6 | Covered |
| FR13 | Require an explicit native identifier for every lifecycle operation. | Epic 1, Stories 1.4, 1.5, and 1.6 | Covered |
| FR14 | Expose the Session Identifier and native Claude resume command. | Epic 1, Stories 1.4 and 1.5 | Covered |
| FR15 | Request a Normal Review of an exact working-tree or base-branch target. | Epic 2, Story 2.2 | Covered |
| FR16 | Request a focused Adversarial Review of the same exact targets. | Epic 2, Story 2.3 | Covered |
| FR17 | Support read-only investigation, brainstorming, and discussion. | Epic 2, Story 2.1 | Covered |
| FR18 | Explicitly delegate write-capable coding work. | Epic 2, Story 2.4 | Covered |
| FR19 | Preserve supported native model, effort, and budget controls. | Epic 1, Story 1.3 | Covered |
| FR20 | Return Claude result content. | Epic 1, Stories 1.3 and 1.5 | Covered |
| FR21 | Expose actionable invocation failures and permission denials. | Epic 1, Stories 1.3, 1.5, and 1.6 | Covered |
| FR22 | Expose native execution metadata including identity and usage. | Epic 1, Stories 1.3 and 1.5 | Covered |
| FR23 | Operate multiple independent Claude Sessions concurrently. | Epic 2, Story 2.5 | Covered |
| FR24 | Preserve each session's work, identity, state, follow-up, and result association. | Epic 2, Story 2.5 | Covered |
| FR25 | Deliver complete task, scope, focus, and coordination instructions. | Epic 2, Stories 2.1–2.5 | Covered |
| FR26 | Preserve instructions without Plugin-owned coordination policy. | Epic 2, Stories 2.4 and 2.5 | Covered |
| FR27 | Expose native Claude capabilities without a narrower orchestration abstraction. | Epic 1, Stories 1.3, 1.5, and 1.6 | Covered |
| FR28 | Allow supported native tool and permission controls without implicit bypass. | Epic 1, Story 1.3 | Covered |
| FR29 | Support explicit invocation and capability-driven implicit selection. | Epic 1, Story 1.1 | Covered |
| FR30 | Pass through non-conflicting native options and reject invariant conflicts. | Epic 1, Story 1.3 | Covered |

### Missing Requirements

No PRD FR is missing from the epic-level coverage map or the story-level `FRs implemented` references. No epic FR exists outside the PRD's FR1–FR30 range.

### Coverage Statistics

- Total PRD FRs: 30
- FRs covered at epic level: 30
- FRs covered at story level: 30
- Missing FRs: 0
- Extra FRs: 0
- Coverage: 100%

## UX Alignment Assessment

### UX Document Status

No UX document exists in the planning artifacts.

### UX/UI Implication Assessment

The selected PRD, architecture, and epics do not imply a web, mobile, desktop, or Plugin-owned custom interface. V1 is explicitly limited to Codex Plugin and skill surfaces, and the PRD excludes a custom UI. The only interactive terminal behavior is the native Claude agent view opened by `claude agents`; the Plugin delegates that behavior to Claude and explicitly avoids scraping or reinterpreting it.

### Alignment Issues

None. Architecture and stories consistently use command, structured-output, Plugin discovery, and skill-instruction surfaces defined by the PRD.

### Warnings

None. Missing UX documentation is non-blocking because custom UX is explicitly out of scope and no separate user interface is implied.

## Epic Quality Review

### Epic Structure

#### Epic 1: Install and Operate the Claude Bridge

- **User value:** Pass. A developer can install and discover the Plugin, while Codex can diagnose readiness and operate exact foreground and background Claude sessions.
- **Standalone value:** Pass. Epic 1 delivers a usable lifecycle bridge without depending on Epic 2.
- **Story sequence:** Pass. Packaging precedes readiness; readiness precedes execution; foreground identity precedes continuation; background launch/status precedes attach/stop.
- **Technical-milestone check:** Pass. Although implementation uses a small adapter, the epic is framed and accepted through installability and agent-operable outcomes rather than internal component construction.

#### Epic 2: Delegate and Orchestrate Claude Work

- **User value:** Pass. Codex gains consultation, review, explicit write delegation, and independent multi-session workflows.
- **Independence:** Pass. Epic 2 uses only the completed bridge from Epic 1 and depends on no future epic.
- **Story sequence:** Pass. Consultation is independent; exact Normal Review target rules precede Adversarial Review reuse; explicit work modes precede the combined concurrent-session workflow.
- **Technical-milestone check:** Pass. Stories are expressed as delegated work outcomes, not internal framework layers.

### Story Quality Assessment

| Story | User Value and Size | Dependency Check | Acceptance Criteria |
| --- | --- | --- | --- |
| 1.1 Package and Discover | Meaningful install/discovery slice; single-agent size | No future dependency | Five testable BDD scenarios including structure and metadata policy |
| 1.2 Diagnose Readiness | Complete diagnostic slice; single-agent size | Uses only 1.1 package | Nine BDD scenarios cover ready, all failure classes, precedence, and no mutation |
| 1.3 Foreground Sessions | Cohesive foreground and pass-through slice in one adapter/test pair | Uses 1.1–1.2 only | Eleven BDD scenarios cover success, failure, truncation, malformed input, conflicts, permissions, and persistence |
| 1.4 Continue and Hand Off | Exact-session continuation slice; single-agent size | Uses prior foreground identity | Eight BDD scenarios cover exact resume, isolation, missing/invalid identity, conflicts, chosen UUID, and handoff |
| 1.5 Background Sessions | Cohesive launch/status/output slice; single-agent size | Uses prior adapter and identity rules | Eleven BDD scenarios cover every native state, exact matching, truncation, logs, and concurrency |
| 1.6 Attach and Stop | Exact intervention and release-smoke slice; single-agent size | Uses prior background launch/status | Ten BDD scenarios cover attach, view, stop/no-op, missing ID, failure, isolation, and authenticated lifecycle smoke |
| 2.1 Read-Only Consultation | Meaningful independent-opinion slice; single-agent size | Uses Epic 1 only | Seven BDD scenarios cover authority, override rejection, no mutation, fidelity, and failure; the tool allowlist remains undefined |
| 2.2 Normal Review | Exact-scope correctness-review slice; single-agent size | Uses Epic 1 only | Seven BDD scenarios cover both targets, unresolved base, authority, overrides, findings, and no mutation; empty-target behavior is missing |
| 2.3 Adversarial Review | Focused challenge slice; single-agent size | Correctly reuses prior Story 2.2 target contract | Six BDD scenarios cover focus fidelity, identical read-only scope, challenge dimensions, failure, and no mutation; it inherits the empty-target gap |
| 2.4 Write Delegation | Explicit-authority implementation slice; single-agent size | Uses Epic 1 only | Seven BDD scenarios cover task transport, authority, bypass, external coordination, touched files, failure, and smoke evidence |
| 2.5 Concurrent Sessions | Multi-agent orchestration demonstration; single-agent size | Uses prior work modes only | Seven BDD scenarios cover simultaneous identity, exact follow-up, isolation, external policy, mixed-agent review, partial failure, and smoke evidence |

### Dependency and Setup Checks

- No story references or requires a future story.
- No circular epic or story dependency exists.
- No database, table, entity, migration, or persistence schema is required or created.
- Architecture specifies no starter template. Story 1.1 supplies only the fixed marketplace and Plugin structural seed required for first use.
- The greenfield project needs no package-manager installation, build pipeline, runtime service, or generated framework setup. Offline `node:test` coverage and explicit release smoke testing are assigned in the stories; absence of CI/CD scope is not a planning defect because no source requirement or architecture decision calls for it.
- All 11 stories explicitly reference their implemented FRs.
- Native attach, although unnumbered in the PRD, is implemented by Story 1.6 and bound by the architecture.
- The mandatory `unsupported` readiness outcome omitted from PRD metric SM-1 is explicitly covered by Story 1.2.

### Findings by Severity

#### Critical Violations

None.

#### Major Issues

1. **Story 2.1 leaves the consultation authority boundary undefined.** It denies `Edit`, `Write`, and `NotebookEdit` but only permits “approved read-only tools and context” without naming the allowlist or its source. This is not independently implementable or deterministic to test, and it could leave other mutation-capable tools such as unrestricted shell execution available.
   - **Recommendation:** Define the exact consultation allowlist and any permitted read-only command patterns. At minimum, make the relationship to `Read`, `Grep`, `Glob`, and narrowly scoped read-only Git commands explicit; continue rejecting caller permission, tool-list, and bypass overrides before spawn.

2. **Stories 2.2 and 2.3 do not define empty Review Target behavior.** The stories define working-tree and base-branch construction and unresolved-base failure, but not a clean working tree or a resolved zero-commit range. Starting Claude against an empty target risks silently broadening review scope.
   - **Recommendation:** Add an acceptance case that returns a deterministic no-change diagnostic before Claude starts when the exact target is empty. It must not substitute another target or inspect unrelated repository content. Story 2.3 should inherit this rule with the rest of Story 2.2's target contract.

#### Minor Concerns

1. **Foreground and background truncation criteria lack a detection contract.** Stories 1.3 and 1.5 require truncated output to be marked partial and retain continuation identity, but they do not identify the observable native or host signal, marker format, or responsible annotation layer.
   - **Recommendation:** Define the detectable signals used in fake-CLI tests and identify whether the adapter, skill recipe, or Calling Codex Agent marks a result partial. Do not add a replacement result store.

### Best-Practices Verdict

The epic breakdown complies with user-value, independence, sequencing, sizing, setup-timing, and FR-traceability standards, but it is not yet implementation-ready. Two major acceptance gaps must be corrected before story creation: an exact consultation tool boundary and deterministic empty-review-target behavior. The truncation detection contract should also be clarified without adding state or storage.

## Summary and Recommendations

### Overall Readiness Status

**NEEDS WORK**

The product intent, architecture, requirement inventory, epic structure, and FR traceability are strong. Implementation should not begin until the two major acceptance gaps are corrected because both can allow delegated work to exceed its intended read-only scope.

### Critical Issues Requiring Immediate Action

No Critical-severity violation was found. The following Major issues are blocking implementation readiness:

1. Story 2.1 does not define an exact consultation tool and command allowlist.
2. Stories 2.2 and 2.3 do not define deterministic behavior for an empty exact Review Target.

### Recommended Next Steps

1. Update Story 2.1 to name the exact read-only tools and permitted command patterns, rejecting any mutation-capable or bypass authority not explicitly allowed by the recipe.
2. Update Stories 2.2 and 2.3 so an empty working-tree target or zero-commit base range returns a deterministic no-change diagnostic before Claude starts, without target substitution or scope broadening.
3. Define the truncation detection and annotation contract for foreground results and background logs, including the observable signal, responsible layer, partial marker, and retained continuation identity.
4. As non-blocking PRD cleanup, give native attach explicit traceability and align FR4 and SM-1 with all five readiness outcomes, especially `unsupported` and `unusable`.
5. Rerun Implementation Readiness after the planning artifacts are corrected. Proceed to Sprint Planning only when the two Major issues are closed.

### Final Note

This assessment identified three implementation-readiness issues across authority/scope safety and result-fidelity testability: two Major and one Minor. It also documented three non-blocking PRD traceability seams that are already covered downstream. Correct the Major issues before implementation; the Minor issue and PRD cleanup should be resolved in the same planning pass to avoid carrying ambiguity into story files.

**Assessment date:** 2026-07-12  
**Assessor:** OpenAI Codex — BMad Implementation Readiness workflow
