# Sprint Change Proposal: Close Implementation Readiness Gaps

**Date:** 2026-07-12  
**Project:** codex-invoke-claude-plugin  
**Review mode:** Batch  
**Recommended path:** Direct Adjustment  
**Change scope:** Minor planning correction  
**Status:** Approved and applied

## 1. Issue Summary

Implementation Readiness found three specification gaps in otherwise complete planning artifacts:

1. Story 2.1 promises read-only consultation but does not name the exact native tool allowlist.
2. Stories 2.2 and 2.3 define review target construction but not behavior when the exact target is empty.
3. Stories 1.3 and 1.5 require partial-output labeling without defining the observable truncation signal or responsible layer.

These are incomplete specifications of existing FR17, FR15–FR16, FR20, and NFR1–NFR3/NFR6. They are not new requirements, a product pivot, or an MVP expansion.

## 2. Impact Analysis

### Epic Impact

- **Epic 1:** Remains viable. Stories 1.3 and 1.5 need only a deterministic presentation contract for explicitly signaled truncation.
- **Epic 2:** Remains viable. Stories 2.1–2.3 need tighter read-only and exact-target acceptance criteria.
- No epic is added, removed, redefined, reprioritized, or reordered.

### Story Impact

- Modified: Stories 1.3, 1.5, 2.1, 2.2, and 2.3.
- Unchanged: Stories 1.1, 1.2, 1.4, 1.6, 2.4, and 2.5.
- No story is added, removed, renumbered, or moved.

### Artifact Conflicts

- **Architecture Spine:** AD-5 and AD-9 need deterministic responsibility and boundary wording. AD-10 needs the corresponding static recipe assertions added to its existing one-file verification rule.
- **Lifecycle contracts:** Result fidelity and delegation-mode rules need the same exact contracts.
- **Epics and Stories:** Five existing stories need acceptance-criteria edits.
- **PRD, addendum, and SPEC:** No edit is required to close readiness. They already state the higher-level outcomes; duplicating mechanics would increase drift.
- **UX:** Not applicable; no custom UI exists or is implied.

### Technical Impact

- No new adapter command, option, state, response envelope, result store, dependency, file, service, or runtime behavior.
- Consultation uses no shell tool or Git-command allowlist.
- Empty Review Targets stop in the skill recipe before the adapter or Claude starts.
- The adapter continues returning native bytes unchanged and never guesses truncation from output length.
- Existing `node:test` coverage gains static recipe-contract assertions and fake-boundary fixtures in the same test file.

## 3. Recommended Approach

### Selected Path: Direct Adjustment

Apply the minimum edits to Architecture AD-5/AD-9/AD-10, `lifecycle-contracts.md`, and five existing stories, then rerun Implementation Readiness.

- **Effort:** Low
- **Risk:** Low
- **Timeline impact:** One planning correction pass plus readiness rerun
- **MVP impact:** None

### Alternatives Considered

- **Rollback:** Not viable or useful; implementation has not started and no completed behavior must be reverted.
- **MVP review or scope reduction:** Not needed; the original thin-wrapper goal remains achievable.
- **New command or runtime enforcement layer:** Rejected; it would violate the stateless, native-CLI architecture.

## 4. Detailed Change Proposals

### A. Architecture Spine — AD-5 Truncation Responsibility

**OLD:**

> Host or native-log truncation is reported as partial while retaining the native attach or resume reference.

**NEW:**

> The adapter preserves native stdout, stderr, and structured fields unchanged and never infers truncation from output length. Only explicit truncation metadata or a marker supplied by Claude, the shell, or the Codex host surface triggers partial presentation. The skill instructs the Calling Codex Agent to add a separate `PARTIAL OUTPUT` label outside the unchanged native payload and retain the exact attach or resume reference. Without an explicit signal, the Plugin makes no truncation claim and creates no result envelope or store.

**Rationale:** Makes FR20/NFR6 deterministic without weakening native result fidelity or adding state.

### B. Architecture Spine — AD-9 Consultation and Empty Review Targets

**OLD:**

> Review recipes require native `--permission-mode plan`, deny `Edit`, `Write`, and `NotebookEdit`, and allow only `Read`, `Grep`, `Glob`, plus the specific read-only Git commands needed to establish the target. ... Working-tree scope is staged, unstaged, and untracked non-ignored files only; base-branch scope is `merge-base(base, HEAD)..HEAD` committed changes only and fails if the base cannot be resolved.

**NEW:**

> Consultation uses native `--permission-mode plan` and an exact allowlist of `Read`, `Grep`, and `Glob`; `Bash`, `Edit`, `Write`, `NotebookEdit`, caller tool-list or permission-mode overrides, and permission bypass are rejected before spawn. Review recipes use the same plan/no-write boundary and additionally permit only the specific read-only Git commands needed to establish the selected target. A clean Working Tree Review Target or an empty `merge-base(base, HEAD)..HEAD` range returns `No reviewable changes found for <target>. Claude was not invoked.` before `run`; the recipe never substitutes another target or inspects unrelated content. Adversarial Review inherits every Normal Review target rule.

**Rationale:** Closes both Major readiness gaps at the canonical architectural boundary.

### C. Architecture Spine — AD-10 Verification

**OLD:**

> One `node:test` file injects a fake `claude` through `PATH` and covers the complete adapter grammar ...

**NEW:**

> The same `node:test` file also asserts the skill recipe's exact consultation allowlist, empty-target no-spawn diagnostic, and explicit-signal-only `PARTIAL OUTPUT` presentation contract. Fake-boundary fixtures cover both an explicit truncation signal and absence of a signal; authenticated smoke verifies native behavior without signing in automatically.

**Rationale:** Keeps verification in the existing single test file and makes the corrected contracts regression-detectable.

### D. Lifecycle Contracts — Result Fidelity

**OLD:**

> Host or native-log truncation is labeled partial and retains an attach or resume reference.

**NEW:**

> The adapter never detects truncation heuristically and never wraps native output. When a native or host boundary supplies explicit truncation metadata or a marker, the skill/Calling Codex presentation adds a separate `PARTIAL OUTPUT` label and retains the exact attach or resume reference. Without an explicit signal, no truncation claim is made. No replacement result store is created.

**Rationale:** Identifies the signal and responsible layer while preserving native bytes.

### E. Lifecycle Contracts — Delegation Modes

**OLD:**

> Consultation, brainstorming, and discussion are read-only and reject caller attempts to add write or permission-bypass controls.

**NEW:**

> Consultation, brainstorming, and discussion use `--permission-mode plan` with exactly `Read`, `Grep`, and `Glob`; they reject `Bash`, `Edit`, `Write`, `NotebookEdit`, caller tool-list or permission-mode overrides, and permission bypass before spawn.

Add:

> A clean Working Tree Review Target or empty Base Branch Review range returns `No reviewable changes found for <target>. Claude was not invoked.` before Claude starts. No alternate target or unrelated repository content is substituted. Adversarial Review inherits this rule.

**Rationale:** Makes the canonical delegation companion self-contained and testable.

### F. Story 1.3 — Foreground Truncation

**OLD:**

> Given native output or a host boundary truncates a foreground result ... the output is explicitly marked partial ... and the exact Session Identifier or continuation reference is retained.

**NEW:**

> **Given** Claude, the shell, or the Codex host surface supplies explicit truncation metadata or a marker for a foreground result  
> **When** the result is presented to Codex  
> **Then** the native payload remains unchanged and the presentation adds a separate `PARTIAL OUTPUT` label  
> **And** the exact Session Identifier or resume reference is retained; without an explicit signal, no truncation is inferred.

Extend the existing fake-CLI criterion to cover explicit-signal and no-signal fixtures.

### G. Story 1.5 — Background Truncation

**OLD:**

> Given native logs or the host boundary truncate output ... truncation is explicitly marked partial ... and the exact attach or resume reference is retained.

**NEW:**

> **Given** native logs or the Codex host surface supplies explicit truncation metadata or a marker  
> **When** background output is presented  
> **Then** the native logs remain unchanged and the presentation adds a separate `PARTIAL OUTPUT` label  
> **And** the exact attach or resume reference is retained; without an explicit signal, no truncation is inferred.

Extend the existing fake-CLI criterion to cover explicit-signal and no-signal fixtures.

### H. Story 2.1 — Exact Consultation Authority

**OLD:**

> It uses `--permission-mode plan` and denies `Edit`, `Write`, and `NotebookEdit`; only the approved read-only tools and context are available.

**NEW:**

> **Then** it uses `--permission-mode plan` with exactly `Read`, `Grep`, and `Glob`  
> **And** rejects `Bash`, `Edit`, `Write`, `NotebookEdit`, caller tool-list or permission-mode overrides, and permission bypass before Claude starts.

Extend verification to assert the exact native tool arguments, rejection behavior, and no-spawn result.

### I. Story 2.2 — Empty Normal Review Targets

Add:

> **Given** a clean Working Tree Review Target or an empty `merge-base(base, HEAD)..HEAD` committed range  
> **When** target preflight completes  
> **Then** the recipe returns `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`  
> **And** it does not substitute another target, inspect unrelated repository content, or fabricate review findings.

Extend verification to cover both empty target types and prove Claude was not spawned.

### J. Story 2.3 — Inherit Exact Empty-Target Behavior

**OLD:**

> It uses the same target-construction and unresolved-base rules as Normal Review.

**NEW:**

> It uses the same target-construction, unresolved-base, and empty-target no-spawn rules as Normal Review.

Also replace “approved read-only inspection tools” with the explicit review allowlist already defined by Story 2.2. Extend verification with the inherited empty-target cases.

## 5. Implementation Handoff

### Scope Classification

**Minor:** Direct planning-artifact adjustment. No backlog reorganization or fundamental replan is required despite the Major severity of two readiness findings.

### Owner and Responsibilities

- **Current Codex agent:** Apply the approved edits to Architecture Spine, lifecycle contracts, and `epics.md`; preserve all unrelated approved content.
- **Verification:** Run Markdown/diff checks and rerun `bmad-check-implementation-readiness` in a fresh task.
- **Sprint Planning:** Start only after readiness returns `READY`.

### Success Criteria

- Consultation exposes exactly `Read`, `Grep`, and `Glob`, with no shell or caller override path.
- Both empty review-target forms return the exact no-change diagnostic before Claude starts.
- Partial labeling occurs only on explicit native/host signals, outside unchanged native output, with exact continuation identity.
- No new runtime abstraction, state, command, envelope, dependency, epic, or story is introduced.
- Implementation Readiness rerun reports no Major issue for these contracts.

## Checklist Status

### 1. Understand Trigger and Context

- `[x]` 1.1 Triggering stories identified.
- `[x]` 1.2 Core problem classified as incomplete specification of existing requirements.
- `[x]` 1.3 Readiness report and exact story text provide evidence.

### 2. Epic Impact Assessment

- `[x]` 2.1 Both epics remain completable.
- `[x]` 2.2 Existing story acceptance criteria are modified; epic scope is unchanged.
- `[x]` 2.3 All planned epics reviewed.
- `[x]` 2.4 No new or obsolete epic.
- `[x]` 2.5 No order or priority change.

### 3. Artifact Conflict and Impact Analysis

- `[x]` 3.1 PRD remains valid; no required PRD edit.
- `[!]` 3.2 Architecture AD-5/AD-9/AD-10 require clarification.
- `[N/A]` 3.3 No UI/UX artifact or impact.
- `[!]` 3.4 Lifecycle contract, story criteria, and existing tests require updates.

### 4. Path Forward Evaluation

- `[x]` 4.1 Direct Adjustment is viable — low effort, low risk.
- `[N/A]` 4.2 Rollback provides no benefit.
- `[N/A]` 4.3 MVP review or scope reduction is unnecessary.
- `[x]` 4.4 Direct Adjustment selected.

### 5. Sprint Change Proposal Components

- `[x]` 5.1 Issue summary complete.
- `[x]` 5.2 Epic and artifact impacts documented.
- `[x]` 5.3 Recommended path and alternatives documented.
- `[x]` 5.4 MVP unchanged; action sequence defined.
- `[x]` 5.5 Direct handoff and success criteria defined.

### 6. Final Review and Handoff

- `[x]` 6.1 Applicable checklist sections completed.
- `[x]` 6.2 Proposal checked for consistency and actionability.
- `[x]` 6.3 User approved the complete proposal on 2026-07-12.
- `[N/A]` 6.4 Sprint status update not needed because no epic/story IDs change.
- `[x]` 6.5 Direct handoff completed; corrected artifacts are ready for a fresh Implementation Readiness rerun.

## Approval and Handoff Record

- **Issue addressed:** Undefined consultation authority, empty Review Target behavior, and truncation annotation responsibility.
- **Approved by:** Maneesh on 2026-07-12.
- **Scope classification:** Minor direct planning adjustment.
- **Artifacts modified:** Architecture Spine, lifecycle contracts, and `epics.md`.
- **Artifacts intentionally unchanged:** PRD, addendum, SPEC, and sprint status.
- **Routed to:** Current Codex agent for direct artifact correction; fresh Implementation Readiness workflow for verification.
- **Verification:** Markdown diff checks and an independent cross-artifact consistency review passed with no remaining issue.
