---
title: Codex Invoke Claude Plugin
status: final
created: 2026-07-12
updated: 2026-07-12
---

# PRD: Codex Invoke Claude Plugin

## 0. Document Purpose

This PRD defines an internal, marketplace-installable Codex Plugin that lets a Calling Codex Agent operate the user's existing Claude CLI. Technical mechanism choices that do not define product behavior belong in `addendum.md`.

The Custom Marketplace name is `claude-code`. Its primary user-facing skill is `invoke-claude`.

## 1. Vision

Give Codex a native, low-friction bridge to Claude Code so it can start and continue Claude Sessions for consultation, review, discussion, or Delegated Work—without introducing a second orchestration system or prescribing when Claude should be used.

The Plugin makes Claude Code usable as another agent surface inside a Codex-led workflow. A Calling Codex Agent can combine its own subagents with one or more Claude Sessions, collect independent opinions, continue selected sessions, and synthesize the results in the main Codex task.

The product thesis is that Claude can provide a valuable independent perspective for brainstorming and review while Codex often remains the primary code author and orchestrator.

The Plugin is deliberately policy-neutral. Repository guidance, user instructions, and the Calling Codex Agent decide whether Claude should be used. The Plugin only provides a reliable bridge to the Claude CLI and its native capabilities.

## 2. Target User and Jobs to Be Done

### 2.1 Primary operator

The primary operator is a Calling Codex Agent running on macOS in a repository where the Plugin has been installed. A human developer configures the Custom Marketplace, installs the Plugin, and maintains the local Claude Code installation and authentication.

### 2.2 Jobs to be done

- Verify that the local Claude CLI is usable before delegating work.
- Start a fresh Claude Session with complete task and coordination instructions.
- Resume a known Claude Session and continue its existing context.
- Ask Claude for brainstorming, investigation, or read-only review.
- Explicitly delegate write-capable coding work to Claude.
- Run and distinguish multiple Claude Sessions as part of a Codex-led multi-agent workflow.
- Inspect, retrieve, and cancel background Claude work.
- Use new native Claude CLI options without waiting for a duplicate Plugin API to be updated.

### 2.3 Non-users in the first release

- Users without a local Claude Code installation.
- Linux and Windows Codex environments.
- Systems seeking a standalone Anthropic-agent scheduler or a direct Codex-to-Claude peer messaging service.

## 3. Glossary

- **Calling Codex Agent** — The primary Codex agent that invokes the Plugin and orchestrates Codex subagents and Claude Sessions.
- **Calling Codex Task** — The active Codex task from which the Calling Codex Agent invokes the Plugin.
- **Claude CLI** — The locally installed Claude Code command-line interface resolved from the active macOS environment.
- **Claude Session** — An independent native Claude Code conversation with its own Session Identifier and context.
- **Session Identifier** — The stable native identifier used to address and resume a specific Claude Session.
- **Delegated Work** — A task and its scope, constraints, and execution controls sent by the Calling Codex Agent to a Claude Session.
- **Background Job** — A Claude Session running asynchronously through native Claude Code lifecycle capabilities and addressed by its native job reference.
- **Background Job State** — The native `status` value returned for a job by `claude agents --json`: `working`, `blocked`, `done`, `failed`, or `stopped`. An explicit job reference absent from `claude agents --json --all` is reported separately as `not-found` by the Plugin; no Plugin-specific state mapping is introduced.
- **Native Controls** — Claude CLI options and behaviors, including model, effort, budget, tools, permissions, output, and session controls.
- **Plugin Invariants** — The minimal invocation properties the Plugin must control to deliver a requested workflow: the repository working directory; foreground or background mode; an explicit Session Identifier or job reference; machine-readable foreground output; resumable-session persistence when requested; and a prohibition on implicit permission bypass.
- **Working Tree Review Target** — All staged, unstaged, and untracked non-ignored files in the repository at invocation time; committed changes are excluded.
- **Base Branch Review Target** — Committed changes in the range from `merge-base(base, HEAD)` through `HEAD`; staged, unstaged, untracked, and ignored files are excluded.
- **Normal Review** — A read-only defect-focused review of a Working Tree Review Target or Base Branch Review Target.
- **Adversarial Review** — A read-only, steerable review that challenges design choices, tradeoffs, assumptions, and failure modes for a Working Tree Review Target or Base Branch Review Target.
- **Plugin** — The Codex Invoke Claude Plugin described by this PRD.
- **Invoke Claude Skill** — The Plugin's primary user-facing skill, named `invoke-claude`.
- **Custom Marketplace** — The Codex marketplace source from which the Plugin is installed.

## 4. Features and Functional Requirements

### 4.1 Plugin distribution and readiness

**Description:** The human developer can install the Plugin from a Custom Marketplace. Before Delegated Work starts, the Calling Codex Agent can determine whether the local Claude CLI is present and authenticated. Readiness checks are diagnostic only and never modify the Claude Code setup.

- **FR-1 — Marketplace packaging:** The Plugin shall be packaged as a Codex Plugin installable from a Custom Marketplace.
  - **Acceptance evidence:** The `claude-code` Plugin manifest validates, installation succeeds from the configured Custom Marketplace, and the Plugin becomes available in a new Codex task.
- **FR-2 — CLI availability:** The Plugin shall enable the Calling Codex Agent to verify that the Claude CLI is available.
  - **Acceptance evidence:** The resolved executable and native version are reported when available; a missing executable is reported before delegation begins.
- **FR-3 — Authentication readiness:** The Plugin shall enable the Calling Codex Agent to verify Claude authentication readiness.
  - **Acceptance evidence:** An authenticated setup is distinguished from an unauthenticated or unusable setup using native Claude CLI status.
- **FR-4 — Diagnostic failure guidance:** When the Claude CLI is missing or unauthenticated, the Plugin shall stop delegation and return actionable native installation or login guidance.
  - **Acceptance evidence:** No Claude task starts, and the result names the failing readiness condition and the corresponding native setup action.

**Readiness outcomes:**

| Outcome | Required observation | Delegation behavior |
|---|---|---|
| `ready` | Executable resolves, minimum version floors are met, required native capability probes succeed, and native auth status succeeds | Delegation may start |
| `missing` | No executable resolves from the active environment | Stop and provide native installation guidance |
| `unsupported` | Executable resolves below a minimum version floor or a required native capability probe fails | Stop and report the detected version or missing capability |
| `unauthenticated` | Executable and required commands are available but native auth status reports no usable authentication | Stop and provide native login guidance |
| `unusable` | A version or authentication check fails for a reason not covered by the preceding outcomes | Stop and return the failing command stage and native error |

### 4.2 Claude Session lifecycle

**Description:** The Calling Codex Agent can start, continue, resume, inspect, retrieve, and cancel Claude Sessions while using exact Session Identifiers rather than ambiguous implicit selection.

- **FR-5 — Start session:** The Plugin shall enable the Calling Codex Agent to start a fresh Claude Session with Delegated Work.
  - **Acceptance evidence:** A new native Claude Session starts in the intended repository and receives the supplied Delegated Work.
- **FR-6 — Capture identity:** The Plugin shall return a Session Identifier for every resumable Claude Session it starts.
  - **Acceptance evidence:** The returned identifier can address the same Claude Session in a later invocation.
- **FR-7 — Continue session:** The Plugin shall enable the Calling Codex Agent to send follow-up instructions to a specific Claude Session.
  - **Acceptance evidence:** The follow-up reaches the selected Session Identifier and the result reflects that session's prior context.
- **FR-8 — Resume exact session:** The Plugin shall enable the Calling Codex Agent to resume a specific earlier Claude Session without relying on implicit latest-session selection.
  - **Acceptance evidence:** Given two prior sessions, the requested Session Identifier is resumed and the other session remains unchanged.
- **FR-9 — Foreground and background execution:** The Plugin shall support foreground and Background Job execution.
  - **Acceptance evidence:** A foreground invocation blocks until it returns the final result; a background invocation returns control with a native job reference while work continues.
- **FR-10 — Background status:** The Plugin shall enable the Calling Codex Agent to inspect Background Job status.
  - **Acceptance evidence:** Given an explicit native job reference, the Plugin reads `claude agents --json --all`, returns that job's native `status` unchanged, preserves native `waitingFor` information when present, and returns `not-found` only when the reference is absent.
- **FR-11 — Background output:** The Plugin shall enable the Calling Codex Agent to retrieve available output from a Background Job.
  - **Acceptance evidence:** `working` and `blocked` jobs return progress or logs marked non-final; `done` jobs return the native final output when exposed, together with attach or resume information; `failed` and `stopped` jobs return native errors and partial output marked non-final; `not-found` returns no invented result.
- **FR-12 — Background cancellation:** The Plugin shall enable the Calling Codex Agent to cancel active Background Jobs.
  - **Acceptance evidence:** Given an explicit native reference for a `working` or `blocked` job, native cancellation is requested and the resulting state is reported; cancellation of a job in any other state returns a clear no-op or native failure.

### 4.3 Explicit lifecycle addressing and native handoff

**Description:** Lifecycle operations use explicit native identifiers. This avoids ambiguous latest-session behavior and eliminates the need for Plugin-owned task-to-session memory while preserving deliberate continuation and direct handoff into Claude Code.

- **FR-13 — Explicit lifecycle addressing:** The Plugin shall require an explicit Session Identifier or native job reference for resume, follow-up, status, output, cancellation, and handoff operations.
  - **Acceptance evidence:** A lifecycle operation without the required identifier fails before invocation; with an identifier, it addresses only the specified Claude Session or Background Job.
- **FR-14 — Native Claude handoff:** The Plugin shall expose the Session Identifier and native Claude resume command needed to continue a resumable result directly in Claude Code.
  - **Acceptance evidence:** A human or Calling Codex Agent can use the reported native resume command to reopen the same Claude Session outside the Plugin.

### 4.4 Delegated capabilities

**Description:** Delegated Work can be consultative, review-oriented, or write-capable. The Calling Codex Agent chooses the task, permissions, tools, and coordination instructions; the Plugin does not decide which agent should perform the work.

- **FR-15 — Normal Review:** The Plugin shall enable the Calling Codex Agent to request a Normal Review of a Working Tree Review Target or Base Branch Review Target.
  - **Acceptance evidence:** A Working Tree Review Target contains staged, unstaged, and untracked non-ignored files only; a Base Branch Review Target contains committed changes from `merge-base(base, HEAD)` through `HEAD` only; an unresolved base fails before review. Claude returns defect-focused findings and remains unable to edit.
- **FR-16 — Adversarial Review:** The Plugin shall enable the Calling Codex Agent to request an Adversarial Review with complete focus instructions for a Working Tree Review Target or Base Branch Review Target.
  - **Acceptance evidence:** Claude receives the same precisely defined Review Target as Normal Review, challenges the selected approach, reflects the supplied focus text, and remains unable to edit the repository.
- **FR-17 — Read-only consultation:** The Plugin shall enable investigation, brainstorming, and discussion that do not modify the repository.
  - **Acceptance evidence:** Claude can inspect allowed context and return a result under read-only Native Controls.
- **FR-18 — Write-capable delegation:** The Plugin shall enable the Calling Codex Agent to explicitly delegate write-capable coding work in the current repository.
  - **Acceptance evidence:** Claude can use explicitly selected native write permissions while remaining subject to the host Codex authority boundary.

### 4.5 Invocation and result handling

**Description:** The Plugin preserves native Claude semantics. It returns results and actionable failures to Codex rather than hiding them behind a new response model.

- **FR-19 — Common native controls:** The Plugin shall preserve Native Controls for supported model, effort, and budget selection without redefining their semantics.
  - **Acceptance evidence:** A supported value selected by the caller reaches the Claude CLI unchanged, and native validation errors retain their meaning.
- **FR-20 — Result delivery:** The Plugin shall return Claude result content to the Calling Codex Agent.
  - **Acceptance evidence:** Foreground results use the final native machine-readable result record as the source of truth. Background output uses the state-specific native source defined in FR-11. Findings, evidence, file and line references, uncertainties, and next steps remain unmodified. If any host boundary truncates output, the Plugin marks it partial and preserves the Session Identifier or native job reference for continuation instead of claiming completeness.
- **FR-21 — Actionable failures:** The Plugin shall expose invocation failures and permission denials in a form the Calling Codex Agent can act on.
  - **Acceptance evidence:** A failed invocation distinguishes readiness, permission, upstream, and malformed-invocation failures when the Claude CLI provides that distinction.
- **FR-22 — Native metadata:** The Plugin shall expose useful native execution metadata when Claude provides it, including Session Identifier and usage information.
  - **Acceptance evidence:** Structured Claude output fields needed for continuation and diagnostics remain available to the Calling Codex Agent.

### 4.6 Multi-session orchestration support

**Description:** The Calling Codex Agent can coordinate multiple Claude Sessions alongside Codex subagents. The Plugin provides independent communication channels and results; Codex remains the sole orchestrator.

- **FR-23 — Concurrent sessions:** The Plugin shall enable the Calling Codex Agent to operate multiple independent Claude Sessions concurrently.
  - **Acceptance evidence:** At least two Claude Sessions can be active with distinct Session Identifiers and separately addressable lifecycle state.
- **FR-24 — Session association:** The Plugin shall keep Delegated Work, Session Identifiers, status, follow-ups, and results associated with their originating Claude Session.
  - **Acceptance evidence:** Concurrent acceptance tests produce no cross-session crossover or misattribution of prompts, status, context, or results.
- **FR-25 — Complete instructions:** The Plugin shall enable the Calling Codex Agent to provide complete task, scope, and multi-agent coordination instructions to a Claude Session.
  - **Acceptance evidence:** Coordination constraints supplied by Codex reach the intended Claude Session without Plugin-authored rewriting or truncation.
- **FR-26 — No coordination policy:** The Plugin shall preserve delegated instructions without imposing Plugin-specific file ownership, locking, worktree, or concurrency policy.
  - **Acceptance evidence:** The Plugin neither rejects nor rewrites Delegated Work based on other agents' file scopes; Codex remains responsible for coordination.
- **FR-27 — Native capability access:** The Plugin shall make relevant native Claude CLI capabilities available without replacing them with a narrower orchestration abstraction.
  - **Acceptance evidence:** The common workflows invoke the user's Claude CLI directly and no separate agent scheduler is required.

### 4.7 Permission, discovery, and forward compatibility

**Description:** The Plugin is discoverable by Codex, supports explicit use, and exposes native safety and option controls without duplicating Claude Code's complete CLI schema.

- **FR-28 — Tool and permission controls:** The Plugin shall enable the Calling Codex Agent to select supported native Claude tool and permission controls.
  - **Acceptance evidence:** Explicit native tool and permission selections reach the Claude CLI; dangerous bypass is never added implicitly.
- **FR-29 — Explicit and implicit invocation:** The Plugin shall support explicit user invocation and implicit selection by Codex when external instructions call for Claude delegation.
  - **Acceptance evidence:** A user can explicitly select the `invoke-claude` skill, and Codex can discover it from capability-based metadata without metadata that claims Claude is preferable for a class of work.
- **FR-30 — Native option pass-through:** The Plugin shall permit the Calling Codex Agent to pass through additional native Claude CLI options beyond documented common workflows.
  - **Acceptance evidence:** An option that does not conflict with Plugin Invariants is forwarded without a duplicate Plugin-specific field; a conflicting option is rejected before invocation with the exact conflict identified.

**Pass-through conflict rules:**

- A caller option cannot change foreground versus background mode after the workflow is selected.
- A caller option cannot replace the explicit Session Identifier or native job reference selected for a lifecycle operation.
- A resumable workflow cannot disable native session persistence.
- A foreground workflow cannot replace the machine-readable output required for result and metadata capture.
- A caller may explicitly select a native permission-bypass mode, but the Plugin never adds one implicitly or disguises it as a safer mode.
- An option that changes the working repository or creates a worktree must be an explicit part of Delegated Work, not an incidental pass-through side effect.

## 5. Non-Goals

- Decide when Claude should be used instead of Codex.
- Install, upgrade, authenticate, or bundle Claude Code.
- Implement a second Claude runtime, agent scheduler, session-memory system, or long-running orchestration service.
- Establish a direct peer-to-peer discussion channel between Codex and Claude agents.
- Enforce file ownership, locks, worktree isolation, or concurrent-writer arbitration.
- Prevent recursive delegation between Codex and Claude.
- Replace Native Controls with Plugin-specific model, permission, budget, or session semantics.
- Optimize for a higher number of Claude invocations.

## 6. MVP Scope

### 6.1 In scope

- A Custom Marketplace package and valid Codex Plugin manifest.
- Capability-based Plugin discovery and explicit invocation.
- macOS Claude CLI readiness diagnostics.
- Fresh, follow-up, and exact-resume Claude Session flows.
- Foreground and native background lifecycle flows.
- Read-only review and consultation.
- Explicit write-capable Delegated Work.
- Concurrent independent Claude Sessions with correct identity and result association.
- Native control and additional-option pass-through.
- Actionable results and failures, plus permission and session metadata.
- Explicit native identifiers for every lifecycle operation; no implicit latest-session or latest-job lookup.
- Direct native Claude resume handoff for resumable results.

### 6.2 Out of scope for MVP

- Linux compatibility.
- Windows compatibility.
- Automated Claude installation or authentication.
- A custom UI beyond Codex's Plugin and skill surfaces.
- A Plugin-owned daemon, scheduler, session database, or memory layer.
- Plugin-enforced coordination among concurrent writers.
- A stop-time review gate or automatic Claude invocation loop.

## 7. Success Metrics and Acceptance Workflows

Success is measured through repeatable internal acceptance workflows, not invocation volume. Upstream Claude service failures do not count as Plugin defects when the Plugin reports them accurately and preserves the correct session association.

### Primary metrics

- **SM-1 — Readiness accuracy:** All acceptance cases for available/authenticated, missing, unauthenticated, and unusable Claude CLI states produce the correct readiness outcome and no unintended setup mutation. Validates FR-2, FR-3, FR-4.
- **SM-2 — Session lifecycle correctness:** Fresh, follow-up, exact-resume, status, output, cancellation, explicit-addressing, and native-handoff acceptance workflows address the intended Claude Session or Background Job in every Plugin-controlled test run. Validates FR-5 through FR-12, FR-13, FR-14.
- **SM-3 — Multi-session isolation:** At least two concurrent Claude Sessions complete with zero prompt, Session Identifier, context, status, or result crossover in the acceptance suite. Validates FR-23, FR-24.
- **SM-4 — Mixed-agent review:** In the reference workflow, a Calling Codex Agent delegates the same PRD or product capability to one Codex subagent and one Claude Session, receives both independent results with their evidence boundaries intact, and can synthesize their differing opinions in the main Codex task. Validates FR-15, FR-16, FR-20, FR-23 through FR-27.

### Secondary metrics

- **SM-5 — Native-runtime reuse:** Every acceptance workflow uses the active local Claude CLI, authentication, configuration, native Session Identifier, and native lifecycle behavior; the Plugin provides no replacement runtime or memory store. Validates FR-2 through FR-11, FR-27.
- **SM-6 — Communication fidelity:** Delegated task, focus, scope, and coordination instructions, together with Claude's complete findings, evidence, file and line references, uncertainties, permission failures, and errors, survive Plugin transport without Plugin-authored truncation or semantic rewriting. Validates FR-16, FR-20, FR-21, FR-25.
- **SM-7 — Failure actionability:** Every induced Plugin-controlled failure identifies the failing stage and provides the native error or an actionable explanation. Validates FR-21, FR-4.

### Counter-metrics

- **SM-C1 — Claude invocation count:** More automatic Claude calls are not considered success because invocation policy is external to the Plugin.
- **SM-C2 — Wrapper feature count:** More Plugin-specific flags or abstractions are not considered success when native pass-through covers the need.
- **SM-C3 — Automated setup:** Installing or authenticating Claude Code is not considered successful convenience; it violates the reuse-only boundary.

## 8. Non-Functional Requirements

### 8.1 Security and authority

- **NFR-1:** The Plugin shall not silently bypass Claude Code permission controls or the host Codex sandbox.
- **NFR-2:** Any mode that bypasses native safety checks shall require an explicit caller decision and shall never be the Plugin default.
- **NFR-3:** The Plugin shall not request or enable filesystem or network authority beyond the Calling Codex Agent's host boundary; native authority requested explicitly by the caller remains subject to Codex and Claude controls.

### 8.2 Reliability and communication fidelity

- **NFR-4:** The Plugin shall use exact Session Identifiers for continuation and resume flows.
- **NFR-5:** Concurrent Plugin operations shall preserve session-to-prompt, session-to-status, and session-to-result association.
- **NFR-6:** The Plugin shall preserve Delegated Work and Claude results, including evidence boundaries, file and line references, uncertainties, permission failures, and native errors, without Plugin-authored semantic rewriting or condensation; any truncation shall be explicit and shall preserve a native continuation reference.
- **NFR-7:** A failure in one Claude Session shall not corrupt the identity or native lifecycle state of another Claude Session.

### 8.3 Platform and dependency policy

- **NFR-8:** The v1 minimum version floors shall be Codex CLI `0.144.1` and Claude Code `2.1.207` on macOS. Release acceptance shall test those exact baseline versions; newer versions are usable only when required native capability probes pass.
- **NFR-9:** The Plugin shall resolve and use the Claude CLI from the active environment rather than bundle a Claude runtime.
- **NFR-10:** Readiness diagnostics shall not install, upgrade, authenticate, or otherwise mutate Claude Code setup.
- **NFR-11:** The Plugin shall not require an independent always-running service beyond native Codex and Claude Code processes.

### 8.4 Discoverability and maintainability

- **NFR-12:** Plugin discovery metadata shall describe available capabilities without embedding a policy for when Claude is preferable to Codex.
- **NFR-13:** Common workflows shall remain concise and auditable enough for a Calling Codex Agent to understand the underlying Claude CLI operation.
- **NFR-14:** The Plugin shall define only Plugin Invariants and common workflows, not a duplicate exhaustive schema of Claude CLI flags.
- **NFR-15:** The Plugin shall surface native CLI drift through readiness or invocation diagnostics rather than allow it to change Plugin behavior silently.

## 9. Dependencies and Constraints

- The Codex environment must support installation from the configured Custom Marketplace.
- Minimum version floors are Codex CLI `0.144.1` and Claude Code `2.1.207` on macOS; release acceptance must pass on those exact baselines, and newer versions must pass required native capability probes.
- Plugin changes follow Codex's native activation lifecycle, including starting a new task when required.
- A supported Claude CLI must already be installed, resolvable, and authenticated; the user manages authentication and provider configuration.
- Claude Session persistence, background supervision, usage reporting, and model availability depend on the installed Claude CLI.
- Filesystem and network authority follow NFR-1 through NFR-3.

## 10. Risks and Mitigations

- **Claude CLI drift:** Native options or output may change. Controlled by FR-2 through FR-4 and NFR-15.
- **Session crossover:** Concurrent sessions could be confused by implicit selection. Controlled by FR-13, FR-23, FR-24, and NFR-4 through NFR-7.
- **Hidden permission escalation:** Delegation could appear to bypass the Calling Codex Agent's authority. Controlled by FR-18, FR-28, and NFR-1 through NFR-3.
- **Wrapper overgrowth:** Reimplementing native Claude behavior would undermine the product thesis. Controlled by FR-27, FR-30, NFR-11, NFR-14, and the Non-Goals.
- **Upstream failure ambiguity:** Authentication, provider, or service failures could be misdiagnosed as Plugin failures. Controlled by FR-3, FR-4, and FR-21.
- **Recursive delegation:** Claude may itself have access to tools that invoke Codex, creating an expensive or confusing loop. Prevention remains the responsibility of external repository, user, or agent instructions and is outside the Plugin.

## 11. Decision Status

- **Open questions:** None. Architecture may refine mechanisms without changing the requirements or non-goals in this PRD.
- **Unresolved assumptions:** None.
