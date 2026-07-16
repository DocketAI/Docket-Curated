---
status: accepted
date: 2026-07-12
decision-makers: Maneesh
---

# Keep skill recipes capable but policy-neutral

## Context and Problem Statement

The skill offers recipes — consultation, Normal Review, Adversarial Review, write delegation, concurrent orchestration. The risk is that recipes start deciding *when* Claude should be used, imposing coordination policy, or weakening the read-only boundary a review is supposed to guarantee. Where is the line between a capable recipe and one that editorializes?

## Decision Drivers

* The caller's task, scope, permissions, and coordination instructions must reach Claude verbatim.
* Read-only recipes (consultation, review) must not be silently escalated to write authority.
* Write capability and permission bypass are consequential and must be explicit caller choices, never plugin defaults.

## Considered Options

* Recipes preserve caller intent verbatim and enforce fixed read-only boundaries only where safety requires it
* Recipes add coordination policy (locks, worktrees, ownership) and pick tools/permissions for the caller
* Recipes allow callers to override the review permission boundary

## Decision Outcome

Chosen option: "preserve caller intent; fixed read-only boundaries where required". Skill metadata describes capabilities only. Recipes pass caller-authored task/scope/permissions/coordination through unchanged. Consultation uses native `--permission-mode plan` with exactly `Read`, `Grep`, `Glob`; `Bash`/`Edit`/`Write`/`NotebookEdit`, caller tool-list or permission-mode overrides, and permission bypass are rejected before spawn. Review recipes use the same plan/no-write boundary plus only the specific read-only Git commands needed to establish the target, and reject override options rather than honoring them. Target scoping is fixed: working-tree = staged+unstaged+untracked non-ignored; base-branch = `merge-base(base, HEAD)..HEAD` committed only, failing if the base cannot be resolved. A clean working-tree target or empty range returns `No reviewable changes found for <target>. Claude was not invoked.` before `run`. Normal Review seeks correctness findings; Adversarial Review inherits every target rule and additionally challenges assumptions, tradeoffs, alternatives, and failure modes. Write capability and native bypass require explicit caller choices ([ADR-0004](0004-shell-free-stdin-transport-and-closed-conflict-set.md)).

### Consequences

* Good, because a "review" cannot silently gain write access, and the plugin never overrides caller intent.
* Good, because coordination among concurrent sessions stays the caller's decision — no imposed policy.
* Bad, because the plugin offers no built-in orchestration convenience (locking, worktrees); the caller owns synthesis and coordination.

### Confirmation

The test file statically asserts the consultation allowlist, the empty-target no-spawn diagnostic, and the review boundary; recipes reject override options by naming the exact rejected flag.

## Pros and Cons of the Options

### Preserve intent; fixed read-only boundaries

* Good, because safe defaults for reviews, verbatim fidelity for tasks.
* Neutral, because callers must supply their own coordination policy.

### Recipes impose coordination/tool policy

* Bad, because the plugin would decide things (locks, tool choice) that belong to the caller and vary per situation.

### Allow overriding the review boundary

* Bad, because a review that can be escalated to write is no longer a safe read-only operation.

## More Information

Source: architecture spine AD-9. Binds FR-15–FR-18, FR-25–FR-29, NFR-1–NFR-3, NFR-12–NFR-14.
