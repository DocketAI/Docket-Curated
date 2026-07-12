# Requirement Verifiability Review — Codex Invoke Claude Plugin

## Readiness-state oracle is underspecified

- **Affected IDs/location:** FR-2, FR-3, FR-26, SM-1; §4.1 and §7.
- **Existing evidence:** The suite distinguishes available/authenticated, missing, unauthenticated, and unusable states.
- **Missing proof:** A deterministic definition of each state and the expected observable output and exit behavior.
- **Demonstration:** A wrapper could classify a broken executable as merely unauthenticated and still claim that it returned guidance.
- **Minimal closure:** Define the readiness state matrix and required result fields for each state.

## Background result completeness has no stable oracle

- **Affected IDs/location:** FR-8 through FR-11, FR-17 through FR-19; §4.2 and §4.4.
- **Existing evidence:** Background work returns a job reference, status, output, and cancellation state.
- **Missing proof:** The boundary between progress logs, available output, and a complete final result, including blocked or failed jobs.
- **Demonstration:** Returning the latest log fragment could satisfy “retrieve available output” while omitting the final Claude result needed by Codex.
- **Minimal closure:** Define lifecycle states and the required result shape for working, blocked, done, failed, stopped, and unknown jobs.

## Concurrent same-session turns are not covered

- **Affected IDs/location:** FR-6, FR-20, FR-21, NFR-4 through NFR-7, SM-2 and SM-3.
- **Existing evidence:** Two independent Claude Sessions must show zero identity or result crossover.
- **Missing proof:** Behavior when two follow-ups target the same Session Identifier concurrently.
- **Demonstration:** Both calls can remain associated with the correct session while turn ordering, one result, or session context is lost.
- **Minimal closure:** Specify reject, serialize, or delegate-native behavior for concurrent same-session turns and add one acceptance case.

## Native option pass-through can invalidate guarantees

- **Affected IDs/location:** FR-16, FR-25, FR-28, NFR-1 through NFR-3 and NFR-14.
- **Existing evidence:** Additional native options pass through and dangerous bypass is not added implicitly.
- **Missing proof:** Which caller-supplied flags may override session identity, output format, working directory, tools, permissions, or persistence required by other FRs.
- **Demonstration:** A caller can pass a conflicting output or no-persistence option, after which the Plugin cannot capture metadata or resume as promised.
- **Minimal closure:** Reserve the small set of Plugin-owned invariants and define conflict handling; pass through everything else.

## Calling Codex Task isolation cannot yet be observed

- **Affected IDs/location:** FR-29, NFR-5, SM-2; §4.7 and §8.2.
- **Existing evidence:** Implicit lookup must not select work from another Calling Codex Task.
- **Missing proof:** The observable ownership marker connecting a Claude Session or Background Job to the Calling Codex Task.
- **Demonstration:** Filtering only by repository can pass ordinary tests while two Codex tasks in the same repository still see each other’s jobs.
- **Minimal closure:** Require a task-owned correlation value in the lookup contract and test two Codex tasks in one repository.

## Supported-version questions make the suite non-repeatable

- **Affected IDs/location:** Open Questions 1–2, NFR-15, SM-1 through SM-7; §11.
- **Existing evidence:** Native CLI drift should fail visibly.
- **Missing proof:** Minimum tested Codex and Claude Code versions or a declared moving-version policy.
- **Demonstration:** The same acceptance suite can pass or fail solely because the local CLI surface changed, with no release criterion identifying a supported environment.
- **Minimal closure:** Record tested version floors before release and make unsupported versions a defined readiness outcome.
