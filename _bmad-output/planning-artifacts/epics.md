---
stepsCompleted:
  - step-01-validate-prerequisites
  - step-02-design-epics
  - step-03-create-stories
  - step-04-final-validation
inputDocuments:
  - '_bmad-output/planning-artifacts/prds/prd-codex-invoke-claude-plugin-2026-07-12/prd.md'
  - '_bmad-output/planning-artifacts/prds/prd-codex-invoke-claude-plugin-2026-07-12/addendum.md'
  - '_bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md'
  - '_bmad-output/specs/spec-codex-invoke-claude-plugin/SPEC.md'
  - '_bmad-output/specs/spec-codex-invoke-claude-plugin/lifecycle-contracts.md'
---

# codex-invoke-claude-plugin - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for codex-invoke-claude-plugin, decomposing the requirements from the PRD, canonical SPEC, lifecycle contract, and Architecture Spine into implementable stories.

## Requirements Inventory

### Functional Requirements

FR1: Package the `claude-code` Codex Plugin for installation from a Custom Marketplace.

FR2: Let the Calling Codex Agent verify that the Claude CLI is available in the active environment.

FR3: Let the Calling Codex Agent verify native Claude authentication readiness.

FR4: Stop delegation and return actionable native installation or login guidance when Claude is missing or unauthenticated.

FR5: Start a fresh Claude Session with complete Delegated Work.

FR6: Return a native Session Identifier for every resumable Claude Session.

FR7: Send follow-up instructions to an explicitly identified Claude Session while preserving its prior context.

FR8: Resume an explicitly identified earlier Claude Session without implicit latest-session selection.

FR9: Support foreground execution that returns a final result and background execution that returns a native job reference while work continues.

FR10: Inspect an explicitly identified Background Job through native machine-readable status without remapping native state.

FR11: Retrieve state-specific Background Job output, marking progress and partial output non-final and inventing no result for `not-found`.

FR12: Stop active Background Jobs through native cancellation and report terminal-state no-ops or native failures clearly.

FR13: Require an explicit Session Identifier or native background `id` for resume, follow-up, status, output, cancellation, and handoff.

FR14: Expose the Session Identifier and directly usable native Claude resume command for resumable results.

FR15: Run a read-only Normal Review against exactly a Working Tree Review Target or Base Branch Review Target.

FR16: Run a read-only Adversarial Review against the same exact target while preserving caller focus and challenging assumptions, tradeoffs, alternatives, and failure modes.

FR17: Support read-only investigation, brainstorming, consultation, and discussion.

FR18: Support explicitly authorized write-capable coding work in the current repository.

FR19: Preserve supported native model, effort, and budget controls without redefining their semantics.

FR20: Return native Claude result content with findings, evidence, file and line references, uncertainties, next steps, and explicit partial signaling when truncated.

FR21: Expose actionable readiness, malformed-invocation, permission, upstream, and native invocation failures when Claude provides the distinction.

FR22: Preserve useful native metadata, including Session Identifier and usage information.

FR23: Operate multiple independent Claude Sessions concurrently.

FR24: Preserve each session's prompt, identifier, context, status, follow-up, and result association without crossover.

FR25: Deliver complete task, scope, focus, and multi-agent coordination instructions to the intended Claude Session.

FR26: Preserve delegated instructions without Plugin-specific file ownership, locking, worktree, or concurrency policy.

FR27: Expose relevant native Claude CLI capabilities without replacing them with a narrower orchestration abstraction.

FR28: Let the Calling Codex Agent select supported native tool and permission controls without implicit dangerous bypass.

FR29: Support explicit user invocation and capability-based implicit Codex selection driven by external instructions, without preference policy in metadata.

FR30: Pass through additional non-conflicting native Claude CLI options and reject invariant conflicts before invocation with the exact conflict identified.

### NonFunctional Requirements

NFR1: The Plugin must not silently bypass Claude permission controls or the host Codex sandbox.

NFR2: Native safety bypass requires an explicit caller decision and is never the default.

NFR3: The Plugin must not request filesystem or network authority beyond the Calling Codex Agent's host boundary.

NFR4: Continuation and resume flows must use exact Session Identifiers.

NFR5: Concurrent operations must preserve session-to-prompt, session-to-status, and session-to-result association.

NFR6: Delegated Work and Claude results must retain evidence boundaries, file and line references, uncertainties, permission failures, native errors, and continuation information without semantic rewriting or silent truncation.

NFR7: Failure in one Claude Session must not corrupt another session's identity or native lifecycle state.

NFR8: V1 must support macOS with Codex CLI `0.144.1` and Claude Code `2.1.207` as minimum floors and exact release-test baselines; newer versions require capability probes.

NFR9: Resolve and use the Claude CLI from the active environment rather than bundling a runtime.

NFR10: Readiness diagnostics must not install, upgrade, authenticate, configure, or otherwise mutate Claude Code.

NFR11: Do not require an independent always-running service beyond native Codex and Claude processes.

NFR12: Discovery metadata must describe capabilities without policy about when Claude is preferable to Codex.

NFR13: Common workflows must remain concise and auditable enough for Codex to understand the underlying native operation.

NFR14: Define only Plugin Invariants and common workflows, not an exhaustive duplicate Claude CLI schema.

NFR15: Surface native CLI drift through readiness or invocation diagnostics rather than allowing silent behavior changes.

### Additional Requirements

- Use the Adapter paradigm: `invoke-claude` skill recipes call one stateless Node.js ESM helper, which invokes the active native Claude CLI.
- Use the repository marketplace topology `.agents/plugins/marketplace.json` plus Plugin package `plugins/claude-code/`, with catalog source path `./plugins/claude-code`.
- The Plugin package contains only `.codex-plugin/plugin.json`, `skills/invoke-claude/SKILL.md`, `scripts/claude-adapter.mjs`, and `tests/claude-adapter.test.mjs`; the marketplace repository also contains `README.md`.
- Use Node.js `24.11.0` LTS or newer supported runtime features, Node built-ins only, and no package-manager manifest, build step, runtime dependencies, MCP server, app, hook, daemon, or Plugin state directory.
- Implement exactly four top-level adapter commands: `check`, `run`, `status`, and `agents`, using the complete grammar fixed by AD-2.
- `run` reads the complete task from helper stdin and passes it to Claude as one positional argv value with `shell: false`; task text is never evaluated or truncated.
- Enforce the closed reserved-option conflict set and invalid option combinations in AD-4 before Claude starts; pass all other native options unchanged after `--`.
- Foreground `run` uses native print mode with text input and JSON output, waits for exit, and treats only native exit `0` as final success.
- Background `run` uses native `--bg` without print/output-format flags, returns native launch information and short background `id`, and never reports launch as task completion.
- Preserve native stdout, stderr, structured fields, and post-spawn exit status; reserve Plugin exit `1` for valid negative diagnostics and exit `2` for malformed or conflicting adapter input.
- `check` emits exactly `status`, `stage`, `claudeVersion`, `authenticated`, `missingCapabilities`, `nativeError`, and `nextSteps`, using the first-failure precedence fixed by AD-6.
- Capability probes cover print/text/JSON modes, exact resume/session identity, background launch, permissions/tools, agents JSON status, auth JSON, logs, attach, and stop.
- `status` filters `claude agents --json --all --cwd <cwd>` by exact `entry.id`, never by name, Session Identifier, prefix, or recency, and returns only the defined `not-found` record when absent.
- `agents logs`, `agents attach`, and `agents stop` route to native `claude logs`, `claude attach`, and `claude stop`; terminal jobs are not stopped again and active stops are followed by status verification.
- Consultation enforces `--permission-mode plan` with exactly `Read`, `Grep`, and `Glob`; review recipes add only the precise read-only Git commands needed for target collection. Both reject write tools and permission bypass, and empty review targets return the defined no-change diagnostic before Claude starts.
- The adapter never infers truncation. Only explicit native or host truncation metadata or a marker causes the skill/Calling Codex presentation to add a separate `PARTIAL OUTPUT` label while retaining exact continuation identity.
- The Plugin inherits the active `PATH`, environment, repository cwd, Claude configuration, provider configuration, authentication, and native persistence without adding secrets or provider settings.
- Default tests use one `node:test` file and a fake `claude` injected through `PATH`; they cover grammar, readiness schema and precedence, transport, conflicts, result semantics, exact identifiers, lifecycle routing, output/exit fidelity, `not-found`, and concurrent isolation.
- Release acceptance installs from the Custom Marketplace, verifies `invoke-claude` in a new Codex task, and runs explicit authenticated live smoke tests for fresh, resume, foreground/background, status, logs, attach, stop, review, write, and concurrency workflows.
- No starter template or scaffolding framework is required beyond the fixed marketplace and Plugin structural seed.

### UX Design Requirements

None. V1 exposes only Codex Plugin and skill surfaces and has no custom UI.

### FR Coverage Map

FR1: Epic 1 - Custom Marketplace packaging and Plugin installation.
FR2: Epic 1 - Active-environment Claude CLI availability.
FR3: Epic 1 - Native authentication readiness.
FR4: Epic 1 - Non-mutating diagnostic guidance.
FR5: Epic 1 - Fresh Claude Session start.
FR6: Epic 1 - Native Session Identifier capture.
FR7: Epic 1 - Exact-session follow-up.
FR8: Epic 1 - Exact-session resume.
FR9: Epic 1 - Foreground and background execution.
FR10: Epic 1 - Exact background status.
FR11: Epic 1 - State-specific background output.
FR12: Epic 1 - Native background stop and no-op handling.
FR13: Epic 1 - Explicit lifecycle addressing.
FR14: Epic 1 - Native resume handoff.
FR15: Epic 2 - Normal Review workflow.
FR16: Epic 2 - Adversarial Review workflow.
FR17: Epic 2 - Read-only consultation workflow.
FR18: Epic 2 - Explicit write-capable delegation.
FR19: Epic 1 - Native model, effort, and budget controls.
FR20: Epic 1 - Native result delivery and partial signaling.
FR21: Epic 1 - Actionable native failures.
FR22: Epic 1 - Native execution metadata.
FR23: Epic 2 - Concurrent Claude Sessions.
FR24: Epic 2 - Session association and isolation.
FR25: Epic 2 - Complete coordination instructions.
FR26: Epic 2 - No Plugin coordination policy.
FR27: Epic 1 - Native capability access without replacement abstraction.
FR28: Epic 1 - Native tool and permission controls.
FR29: Epic 1 - Explicit and capability-driven implicit invocation.
FR30: Epic 1 - Additional native option pass-through.

## Epic List

### Epic 1: Install and Operate the Claude Bridge

A developer can install the Plugin, verify readiness, and let Codex start, resume, manage, and receive reliable results from exact Claude sessions.

**FRs covered:** FR1–FR14, FR19–FR22, FR27–FR30

### Epic 2: Delegate and Orchestrate Claude Work

Codex can use the bridge for consultation, Normal Review, Adversarial Review, coding work, and multiple independent Claude sessions alongside Codex subagents.

**FRs covered:** FR15–FR18, FR23–FR26

## Epic 1: Install and Operate the Claude Bridge

A developer can install the Plugin, verify readiness, and let Codex start, resume, manage, and receive reliable results from exact Claude sessions.

### Story 1.1: Package and Discover the Plugin

As a developer,
I want to install the `claude-code` Plugin from a Custom Marketplace,
So that Codex can discover and explicitly invoke `invoke-claude`.

**FRs implemented:** FR1, FR29

**Acceptance Criteria:**

**Given** the marketplace repository
**When** its package structure is inspected
**Then** `.agents/plugins/marketplace.json` points to `./plugins/claude-code`
**And** the Plugin manifest exists at `plugins/claude-code/.codex-plugin/plugin.json`.

**Given** the Plugin manifest
**When** Codex validates it
**Then** its stable name is `claude-code`
**And** it exposes the skill directory containing `invoke-claude`.

**Given** Codex CLI `0.144.1` with the Custom Marketplace configured
**When** the Plugin is installed
**Then** installation succeeds without marketplace-path or manifest errors
**And** a newly started Codex task can explicitly invoke `invoke-claude`.

**Given** Codex examines the skill metadata
**When** deciding whether the capability applies
**Then** the metadata describes available Claude invocation capabilities
**And** it contains no policy claiming Claude is preferable to Codex for any class of work.

**Given** the Plugin package and repository
**When** their contents are inspected
**Then** they contain the approved manifest, skill, adapter, test, marketplace, and README locations
**And** they introduce no package-manager manifest, MCP server, app, hook, daemon, state directory, or runtime dependency.

### Story 1.2: Diagnose Claude Readiness

As a Calling Codex Agent,
I want to verify the active Claude setup before delegation,
So that I start work only when the native CLI is compatible and authenticated.

**FRs implemented:** FR2–FR4

**Acceptance Criteria:**

**Given** Node.js `24.11.0` or newer supported runtime, Claude Code `2.1.207` or newer, all required capabilities, and usable native authentication
**When** `check` runs
**Then** it exits `0` with status `ready`
**And** no Claude task is started.

**Given** any readiness outcome
**When** `check` returns its machine-readable record
**Then** it contains exactly `status`, `stage`, `claudeVersion`, `authenticated`, `missingCapabilities`, `nativeError`, and `nextSteps`
**And** unavailable scalar values are `null` while collection values are arrays.

**Given** multiple readiness failures
**When** `check` evaluates them
**Then** the first failure wins in this order: Node runtime, Claude binary, Claude version, required capabilities, authentication command, authentication state
**And** the returned stage identifies that failure.

**Given** no Claude executable resolves from the active `PATH`
**When** readiness runs
**Then** it exits `1` with status `missing`
**And** returns native installation guidance without executing it.

**Given** Claude is below the version floor or lacks a required capability
**When** readiness runs
**Then** it exits `1` with status `unsupported`
**And** reports the detected version or every missing capability.

**Given** native authentication reports no usable login
**When** readiness runs
**Then** it exits `1` with status `unauthenticated`
**And** returns the native login command without invoking it.

**Given** a version, capability, or authentication command returns malformed or otherwise unusable output
**When** readiness runs
**Then** it exits `1` with status `unusable`
**And** preserves the failing stage and native error.

**Given** any non-ready outcome
**When** `invoke-claude` handles it
**Then** no delegated Claude process starts
**And** no installation, upgrade, authentication, configuration, provider setting, or native Claude state is modified.

**Given** the offline test suite
**When** readiness fixtures exercise every outcome and precedence combination
**Then** all records, exits, guidance, and no-mutation behavior are verified without a real login or model call.

### Story 1.3: Run Foreground Claude Sessions

As a Calling Codex Agent,
I want to run a fresh Claude task in the foreground with native controls,
So that I receive a complete machine-readable result without losing Claude semantics.

**FRs implemented:** FR5, FR6, FR9, FR19–FR22, FR27, FR28, FR30

**Acceptance Criteria:**

**Given** a ready Claude setup, an absolute repository cwd, and a non-empty delegated task on helper stdin
**When** `run` starts a fresh foreground invocation
**Then** it spawns the active `claude` executable with an argv array and `shell: false`
**And** passes the complete task as one positional argument without evaluation, rewriting, or truncation.

**Given** a foreground invocation
**When** the adapter constructs native arguments
**Then** it enforces `--print`, text input, and JSON output
**And** runs in the exact supplied repository cwd while inheriting the active environment and Claude configuration.

**Given** Claude exits `0`
**When** foreground work completes
**Then** native stdout is returned unchanged as the final result
**And** native Session Identifier, usage metadata, findings, evidence, file and line references, uncertainties, and next steps remain available.

**Given** Claude exits nonzero after spawning
**When** the adapter returns control
**Then** native stdout, stderr, and exit status are preserved
**And** no substitute result or implicit Codex implementation is produced.

**Given** Claude, the shell, or the Codex host surface supplies explicit truncation metadata or a marker for a foreground result
**When** the result is presented to Codex
**Then** the native payload remains unchanged and the presentation adds a separate `PARTIAL OUTPUT` label
**And** the exact Session Identifier or resume reference is retained; without an explicit signal, no truncation is inferred.

**Given** an empty task or malformed adapter invocation
**When** `run` validates input
**Then** it exits `2` before spawning Claude
**And** identifies the invalid input on stderr.

**Given** native options after `--` that do not conflict with Plugin Invariants
**When** the adapter invokes Claude
**Then** model, effort, budget, tool, permission, schema, settings, and other supported native options pass through unchanged
**And** native validation retains its original meaning.

**Given** a caller explicitly selects native permission bypass
**When** the option reaches the adapter
**Then** it is passed only as the caller supplied it
**And** it remains subject to the host Codex boundary and Claude's native acceptance controls.

**Given** a reserved lifecycle/output option or an invalid combination from AD-4
**When** `run` validates pass-through arguments
**Then** it exits `2` before spawning Claude
**And** reports the exact conflicting option or combination.

**Given** a fresh foreground invocation with `--ephemeral`
**When** the adapter constructs the native command
**Then** native session persistence is disabled explicitly
**And** `--ephemeral` is rejected when combined with background or resume behavior.

**Given** the fake-CLI suite
**When** it exercises transport, cwd, native pass-through, conflict aliases, `--flag=value` forms, successful JSON, native failures, explicit truncation signals, and absence of a truncation signal
**Then** argv, stdin consumption, outputs, exits, and no-spawn validation are deterministic and require no real model call.

### Story 1.4: Continue and Hand Off Exact Sessions

As a Calling Codex Agent,
I want to continue or resume an exact Claude Session,
So that follow-up work uses the intended conversation context and can be handed to native Claude Code.

**FRs implemented:** FR6–FR8, FR13, FR14

**Acceptance Criteria:**

**Given** a successful resumable foreground result
**When** the Plugin presents it
**Then** it exposes the exact native Session Identifier
**And** provides the directly usable `claude --resume <session-id>` command.

**Given** an exact Session Identifier and follow-up task
**When** `run --resume <session-id>` executes
**Then** it invokes native Claude resume for only that identifier
**And** the returned result reflects the selected session's prior context.

**Given** two existing Claude Sessions with different identifiers
**When** the caller resumes one and sends a follow-up
**Then** only the selected session changes
**And** the other session's context, identity, and result remain unchanged.

**Given** a lifecycle request without its required Session Identifier
**When** the adapter validates the request
**Then** it exits `2` before invoking Claude
**And** it never falls back to `--continue`, a display name, a prefix, recency, or implicit latest-session lookup.

**Given** a nonexistent or unusable Session Identifier
**When** native resume starts
**Then** Claude's native error and exit status are preserved
**And** no new session or replacement result is invented.

**Given** a resume request
**When** pass-through options include `--resume`, `--continue`, `--session-id`, `--fork-session`, `--from-pr`, or disabled persistence
**Then** the adapter rejects the identity or persistence conflict before spawn
**And** reports the exact conflicting option.

**Given** a caller wants a fresh session with a chosen valid UUID
**When** `run --session-id <uuid>` executes without resume
**Then** Claude receives that exact native Session Identifier
**And** `--session-id` cannot be combined with `--resume`.

**Given** the fake-CLI suite
**When** it exercises fresh IDs, exact resume, two-session isolation, missing IDs, invalid IDs, conflicts, and handoff rendering
**Then** every invocation and result remains associated with the correct native Session Identifier.

### Story 1.5: Launch and Observe Background Sessions

As a Calling Codex Agent,
I want to launch and inspect exact background Claude sessions,
So that work can continue asynchronously without losing identity or result state.

**FRs implemented:** FR9–FR11, FR13, FR14, FR20–FR22, FR27

**Acceptance Criteria:**

**Given** a ready Claude setup, absolute cwd, and non-empty delegated task
**When** `run --background` executes
**Then** it invokes native `claude --bg` with the task as a positional argument
**And** it does not add print, input-format, output-format, or ephemeral-session flags.

**Given** native background launch succeeds
**When** the adapter returns control
**Then** it preserves the native launch output and short background `id`
**And** it never describes launch success as task completion.

**Given** an explicit background `id` and cwd
**When** `status --cwd <cwd> <id>` executes
**Then** it reads `claude agents --json --all --cwd <cwd>`
**And** returns only the object whose `entry.id` exactly equals the supplied `id`.

**Given** agent-list entries with matching names, Session Identifiers, prefixes, or newer timestamps
**When** none has the exact supplied `entry.id`
**Then** status exits `1` with only `{"status":"not-found","ref":"<id>"}`
**And** it invents no lifecycle state or result.

**Given** a matching native status object
**When** the Plugin returns it
**Then** native `state`, process `status`, and `waitingFor` fields remain unchanged
**And** no Plugin-specific state mapping is introduced.

**Given** a `working` background session
**When** `agents logs <id>` retrieves output
**Then** native recent logs are preserved and marked non-final
**And** the exact background `id` remains available for continuation.

**Given** a `blocked` background session
**When** status and logs are retrieved
**Then** native `waitingFor` information and recent output are preserved
**And** the output is marked non-final.

**Given** a `done` background session
**When** output is retrieved
**Then** the exposed native final output is returned
**And** attach or resume information is included.

**Given** a `failed` or `stopped` background session
**When** output is retrieved
**Then** native failure evidence and available partial logs are preserved and marked non-final
**And** attach or resume information remains available.

**Given** native logs or the Codex host surface supplies explicit truncation metadata or a marker
**When** background output is presented
**Then** the native logs remain unchanged and the presentation adds a separate `PARTIAL OUTPUT` label
**And** the exact attach or resume reference is retained; without an explicit signal, no truncation is inferred.

**Given** the fake-CLI suite
**When** it exercises launch, exact matching, every native state, `waitingFor`, `not-found`, logs, explicit and absent truncation signals, and two simultaneous background IDs
**Then** no state, output, or identity crosses between sessions.

### Story 1.6: Attach to and Stop Background Sessions

As a Calling Codex Agent,
I want to attach to or stop an exact background Claude session,
So that I can intervene in asynchronous work without affecting another session.

**FRs implemented:** FR12, FR13, FR21, FR27

**Acceptance Criteria:**

**Given** an explicit background `id`
**When** `agents attach <id>` executes
**Then** it invokes native `claude attach <id>` with inherited terminal I/O
**And** preserves the native exit status and terminal behavior.

**Given** no lifecycle action but a valid terminal
**When** bare `agents --cwd <cwd>` executes
**Then** it opens the native Claude agent view scoped to that cwd
**And** the Plugin does not scrape, reinterpret, or automate undocumented UI behavior.

**Given** an attach or stop request without an exact background `id`
**When** the adapter validates the request
**Then** it exits `2` before invoking Claude
**And** it never selects by name, Session Identifier, prefix, recency, or current row.

**Given** a `working` or `blocked` background session
**When** `agents stop <id>` executes
**Then** the skill confirms the exact native state and invokes `claude stop <id>`
**And** reruns exact status afterward to report the resulting native state.

**Given** a `done`, `failed`, or `stopped` background session
**When** stop is requested
**Then** native stop is not invoked again
**And** the unchanged terminal state is returned as a clear no-op.

**Given** an absent background `id`
**When** attach or stop is requested
**Then** the Plugin returns `not-found` without invoking an operation against another session
**And** no state or result is invented.

**Given** native attach or stop fails after invocation
**When** control returns
**Then** native stdout, stderr, and exit status remain available
**And** no success state is synthesized.

**Given** two active background sessions
**When** one is attached to or stopped
**Then** only the exact supplied `id` is affected
**And** the other session's process, state, logs, and identity remain unchanged.

**Given** the fake-CLI suite
**When** it exercises view, attach, active stop, terminal no-op, missing ID, native failure, post-stop verification, and two-session isolation
**Then** lifecycle routing and state reporting are deterministic without a real background service.

**Given** the Plugin is marketplace-installed on the authenticated release baseline
**When** the explicit live lifecycle smoke test runs
**Then** it exercises real fresh spawn, exact resume, background launch, status, logs, attach, and stop flows
**And** identifiers, native outcomes, and continuation information remain correctly associated without the test installing or signing in to Claude.

## Epic 2: Delegate and Orchestrate Claude Work

Codex can use the bridge for consultation, Normal Review, Adversarial Review, coding work, and multiple independent Claude sessions alongside Codex subagents.

### Story 2.1: Run Read-Only Consultation

As a Calling Codex Agent,
I want to ask Claude for investigation, brainstorming, or discussion under read-only controls,
So that I can obtain an independent perspective without modifying the repository.

**FRs implemented:** FR17, FR25

**Acceptance Criteria:**

**Given** a consultation task, repository cwd, scope, and focus instructions
**When** the consultation recipe invokes `run`
**Then** the complete caller-authored instructions reach the selected Claude Session without semantic rewriting
**And** the Plugin adds no opinion about whether Claude should have been selected.

**Given** a consultation invocation
**When** native authority is constructed
**Then** it uses `--permission-mode plan` with exactly `Read`, `Grep`, and `Glob`
**And** rejects `Bash`, `Edit`, `Write`, `NotebookEdit`, caller tool-list or permission-mode overrides, and permission bypass before Claude starts.

**Given** caller-supplied permission mode, tool-list, allowed/disallowed-tool, or permission-bypass options
**When** the consultation recipe validates them
**Then** it rejects the conflicting override before Claude starts
**And** identifies the exact rejected option.

**Given** Claude inspects the allowed repository context
**When** consultation completes
**Then** no tracked, staged, unstaged, untracked, ignored, configuration, or Plugin files are modified
**And** no write-capable follow-up is started implicitly.

**Given** a successful consultation result
**When** Codex receives it
**Then** findings, alternatives, uncertainty, evidence, native metadata, and continuation identifiers remain intact
**And** Codex remains responsible for comparison, synthesis, and any later action.

**Given** consultation fails or Claude requests unavailable authority
**When** the result returns
**Then** the native denial, error, stdout, stderr, and exit status remain actionable
**And** the Plugin does not retry with broader permissions or substitute a Codex-authored answer.

**Given** the fake-CLI suite and authenticated smoke test
**When** they exercise the exact native tool arguments, consultation, override rejection, no-spawn validation, result fidelity, and repository-state comparison
**Then** read-only behavior and no-mutation guarantees are verified.

### Story 2.2: Run Exact-Scope Normal Reviews

As a Calling Codex Agent,
I want Claude to perform a defect-focused review of an exact repository change target,
So that I receive an independent correctness assessment without scope drift or repository mutation.

**FRs implemented:** FR15, FR25

**Acceptance Criteria:**

**Given** a Working Tree Review request
**When** the Normal Review recipe establishes its target
**Then** the target contains staged, unstaged, and untracked non-ignored files at invocation time
**And** committed-only and ignored changes are excluded.

**Given** a resolvable base branch
**When** a Base Branch Review is requested
**Then** the target contains only committed changes in `merge-base(base, HEAD)..HEAD`
**And** staged, unstaged, untracked, and ignored changes are excluded.

**Given** a base branch that cannot be resolved or has no usable merge base
**When** target construction runs
**Then** the review fails before Claude starts
**And** reports the target-resolution failure without silently selecting another base or the working tree.

**Given** a clean Working Tree Review Target or an empty `merge-base(base, HEAD)..HEAD` committed range
**When** target preflight completes
**Then** the recipe returns `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`
**And** it does not substitute another target, inspect unrelated repository content, or fabricate review findings.

**Given** a valid Normal Review target and caller-authored review instructions
**When** the recipe invokes Claude
**Then** it uses `--permission-mode plan`, denies `Edit`, `Write`, and `NotebookEdit`, and permits only `Read`, `Grep`, `Glob`, and the specific read-only Git commands needed to establish the target
**And** the exact target and complete instructions reach Claude without Plugin-authored rewriting.

**Given** caller-supplied permission mode, tool-list, allowed/disallowed-tool, permission-bypass, or target-changing options
**When** the Normal Review recipe validates them
**Then** it rejects the conflicting override before Claude starts
**And** identifies the exact rejected option.

**Given** Claude completes a Normal Review
**When** Codex receives the result
**Then** correctness findings, evidence, file paths, line references, uncertainty, residual risk, metadata, and continuation identifiers remain intact
**And** no finding or successful review is fabricated when Claude fails or returns no result.

**Given** the fake-CLI suite and authenticated smoke test
**When** they exercise both target types, both empty-target forms, unresolved bases, override rejection, exact instruction transport, no-spawn validation, and repository-state comparison
**Then** scope precision, result fidelity, and no-mutation guarantees are verified.

### Story 2.3: Run Focused Adversarial Reviews

As a Calling Codex Agent,
I want Claude to adversarially review an exact change target using my complete focus instructions,
So that assumptions, tradeoffs, alternatives, and failure modes receive an independent challenge.

**FRs implemented:** FR16, FR25

**Acceptance Criteria:**

**Given** a Working Tree Review Target or Base Branch Review Target
**When** an Adversarial Review is requested
**Then** it uses the same target-construction, unresolved-base, and empty-target no-spawn rules as Normal Review
**And** no additional repository content is included implicitly.

**Given** caller-authored focus text, scope, constraints, and requested challenge areas
**When** the recipe invokes Claude
**Then** the complete instructions reach the selected Claude Session without semantic rewriting or truncation
**And** the Plugin adds no opinion about the approach being reviewed or whether Claude should have been selected.

**Given** a valid Adversarial Review invocation
**When** native authority is constructed
**Then** it uses `--permission-mode plan`, denies `Edit`, `Write`, and `NotebookEdit`, and allows only `Read`, `Grep`, `Glob`, and the target-establishing read-only Git commands
**And** conflicting permission, tool, bypass, or target-changing overrides fail before Claude starts with the exact option identified.

**Given** Claude completes the review
**When** the result is returned
**Then** it addresses the supplied focus while challenging assumptions, tradeoffs, alternatives, and failure modes
**And** findings, counterarguments, evidence, file and line references, uncertainty, residual risk, metadata, and continuation identifiers remain intact.

**Given** the Adversarial Review fails or cannot inspect the exact target
**When** control returns
**Then** native denials, errors, stdout, stderr, and exit status remain actionable
**And** the Plugin neither broadens authority nor substitutes a Normal Review or Codex-authored critique.

**Given** the fake-CLI suite and authenticated smoke test
**When** they exercise both target types, inherited empty-target behavior, complete focus transport, override rejection, no-spawn validation, adversarial result fidelity, and repository-state comparison
**Then** the adversarial behavior, exact scope, and no-mutation guarantees are verified.

### Story 2.4: Delegate Explicit Write-Capable Work

As a Calling Codex Agent,
I want to explicitly authorize Claude to edit within the current repository using my full task and coordination instructions,
So that Claude can implement delegated coding work without the Plugin inventing authority or coordination policy.

**FRs implemented:** FR18, FR25, FR26

**Acceptance Criteria:**

**Given** a write-capable task, absolute repository cwd, scope, constraints, and multi-agent coordination instructions
**When** the write delegation recipe invokes `run`
**Then** the complete caller-authored instructions reach the selected Claude Session without semantic rewriting or truncation
**And** Claude runs in the exact supplied repository cwd.

**Given** write-capable delegation
**When** native authority is constructed
**Then** write tools and permission controls are present only when explicitly selected by the caller
**And** every selection remains subject to the host Codex authority boundary and Claude's native validation.

**Given** the caller does not explicitly choose native permission bypass
**When** write delegation starts
**Then** bypass is not added
**And** a denial is returned without retrying at broader authority.

**Given** caller instructions mention other agents, file scopes, worktrees, locks, or concurrency constraints
**When** the Plugin transports the task
**Then** those instructions reach Claude unchanged
**And** the Plugin does not enforce, reject, rewrite, or supplement them with its own coordination policy.

**Given** Claude completes write-capable work
**When** Codex receives the result
**Then** Claude reports the files it touched and preserves findings, evidence, uncertainty, native metadata, and continuation identifiers
**And** Codex remains responsible for inspecting changes, coordinating other agents, testing, synthesis, and follow-up.

**Given** Claude fails, is denied, or partially completes the task
**When** control returns
**Then** native stdout, stderr, exit status, permission evidence, partial result, and continuation information remain available
**And** the Plugin neither rolls back repository changes nor silently finishes the work with Codex.

**Given** the fake-CLI suite and explicit authenticated smoke test
**When** they exercise instruction transport, explicit write authority, absent and explicit bypass, touched-file reporting, native failure, and repository-state comparison
**Then** only explicitly authorized write behavior is demonstrated without Plugin-owned coordination or recovery state.

### Story 2.5: Orchestrate Concurrent Independent Sessions

As a Calling Codex Agent,
I want to operate multiple independent Claude Sessions alongside Codex subagents,
So that I can collect and synthesize separate perspectives without session crossover.

**FRs implemented:** FR23–FR26

**Acceptance Criteria:**

**Given** at least two delegated tasks with distinct instructions
**When** Codex launches their Claude Sessions concurrently
**Then** each invocation uses an independent native process and returns its own Session Identifier or background `id`
**And** the Plugin creates no scheduler, session database, memory layer, or shadow association.

**Given** multiple active Claude Sessions
**When** Codex retains their caller-owned task-to-identifier mapping
**Then** status, logs, follow-ups, results, and failures remain associated with the originating identifier
**And** no prompt, context, state, or result crosses between sessions.

**Given** Codex sends a follow-up or lifecycle operation to one exact identifier
**When** the Plugin invokes Claude
**Then** only that Claude Session or Background Job is addressed
**And** all other concurrent sessions remain unchanged.

**Given** complete task, scope, and multi-agent coordination instructions for each session
**When** concurrent work is launched
**Then** each session receives only its own caller-authored instructions without rewriting or truncation
**And** the Plugin imposes no file ownership, locking, worktree, scheduling, synthesis, or recursion policy.

**Given** one Codex subagent and one Claude Session independently review the same PRD or product capability
**When** both results return
**Then** each result retains its own evidence, uncertainty, identity, and continuation boundary
**And** the main Codex Agent can compare and synthesize them without the Plugin creating a peer-to-peer discussion channel.

**Given** one concurrent Claude Session fails, blocks, or returns partial output
**When** another session completes
**Then** each native outcome and continuation reference remains independently actionable
**And** one session's outcome is never substituted for or attributed to another.

**Given** the fake-CLI suite and explicit authenticated smoke test
**When** they run at least two concurrent sessions with distinct prompts, identifiers, states, follow-ups, and results
**Then** they demonstrate zero crossover and preserve exact lifecycle addressing while using no Plugin-owned runtime state.
