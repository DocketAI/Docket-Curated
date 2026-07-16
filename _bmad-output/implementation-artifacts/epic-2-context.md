# Epic 2 Context: Delegate and Orchestrate Claude Work

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Extend the installed bridge so Codex can invoke Claude for read-only consultation, Normal Review, Adversarial Review, and explicit write-capable coding work, and do so with multiple independent Claude Sessions running alongside Codex subagents — each with full isolation and exact identity addressing. This epic delivers the delegated-capability layer that makes Claude useful as a policy-neutral second perspective within a Codex-led workflow.

## Stories

- Story 2.1: Run Read-Only Consultation
- Story 2.2: Run Exact-Scope Normal Reviews
- Story 2.3: Run Focused Adversarial Reviews
- Story 2.4: Delegate Explicit Write-Capable Work
- Story 2.5: Orchestrate Concurrent Independent Sessions

## Requirements & Constraints

**Read-only consultation (Story 2.1)**
- Must enforce `--permission-mode plan` with exactly `Read`, `Grep`, and `Glob`.
- Must reject `Bash`, `Edit`, `Write`, `NotebookEdit`, caller-supplied tool-list, permission-mode overrides, and permission bypass before Claude starts, identifying the exact rejected option.
- Must not modify any tracked, staged, unstaged, untracked, ignored, configuration, or Plugin files.
- Caller-authored instructions must reach Claude unchanged; the Plugin adds no opinion on whether Claude should have been selected.

**Review recipes (Stories 2.2 and 2.3)**
- Both review types use the same plan/no-write boundary as consultation, plus only the specific read-only Git commands required to establish the review target.
- Reject caller-supplied permission mode, tool-list, allowed/disallowed-tool, and permission-bypass options before Claude starts.
- Working Tree Review Target: staged, unstaged, and untracked non-ignored files at invocation time; committed changes excluded.
- Base Branch Review Target: committed changes in `merge-base(base, HEAD)..HEAD` only; staged, unstaged, untracked, and ignored files excluded.
- Unresolvable base branch fails before Claude starts; no silent fallback to working tree or another base.
- Empty Working Tree target or empty committed range returns `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`; no substitute target and no fabricated findings.
- Normal Review: defect-focused correctness findings.
- Adversarial Review: inherits all Normal Review target rules; additionally challenges assumptions, tradeoffs, alternatives, and failure modes using the caller's complete focus instructions.

**Write-capable delegation (Story 2.4)**
- Write tools and permission controls are present only when the caller explicitly selects them.
- No implicit permission bypass; deny returns without retrying at broader authority.
- Plugin neither enforces nor rewrites caller coordination instructions about file scopes, worktrees, locks, or other agents.
- Caller remains responsible for inspecting changes, coordinating agents, testing, and follow-up.
- Partial completion: native stdout, stderr, exit status, permission evidence, and continuation information remain available; Plugin does not roll back changes or silently complete work.

**Concurrent sessions (Story 2.5)**
- Each invocation is an independent native process with its own Session Identifier or background `id`; no Plugin-owned scheduler, session database, memory layer, or shadow association.
- The caller retains task-to-identifier mapping; the Plugin creates no peer-to-peer channel.
- Follow-up and lifecycle operations address only the explicitly supplied identifier; all other sessions remain unchanged.
- Failure in one session must not corrupt another's identity, state, or result.

**Result fidelity across Epic 2**
- Findings, counterarguments, evidence, file and line references, uncertainty, residual risk, native metadata, and continuation identifiers must remain intact across all recipe types.
- Truncation: only explicit native or host truncation metadata triggers a `PARTIAL OUTPUT` label outside the unchanged native payload; the exact Session Identifier or resume reference is retained. Without an explicit signal, no truncation is inferred.

## Technical Decisions

**All Epic 2 capabilities are skill recipes over `run` (AD-9, AD-2)**
Consultation, both review types, write delegation, and concurrent orchestration are implemented as `SKILL.md` recipes that call the existing `run` command — not new adapter commands. The adapter grammar is closed at `check`, `run`, `status`, and `agents`; no Epic 2 story adds a command.

**Permission enforcement is pre-spawn, not post-hoc (AD-4, AD-9)**
Recipes reject conflicting permission, tool, or bypass options before `claude` is ever spawned; exit `2` with the exact conflicting option on stderr. This applies to consultation, both review types, and write delegation.

**Review target collection uses read-only Git commands only (AD-9)**
Recipes may add only the specific native Git commands needed to establish Working Tree or Base Branch targets to the set of allowed tools. No additional read access is granted.

**No Plugin state for concurrent sessions (AD-1, AD-3)**
Sessions are isolated by independent processes and caller-held native identifiers. The Plugin keeps no association map, no session registry, and no shared mutable state between invocations. Isolation guarantees emerge from process independence, not Plugin coordination.

**Instruction transport is verbatim (AD-4, AD-5)**
All caller-authored task text, scope, constraints, and multi-agent coordination instructions reach Claude as a single positional argv value via `shell: false`. The skill recipe must not rewrite or truncate them.

**Write authority is explicit and bounded (AD-4, AD-9)**
Write tools are passed only when the caller includes them. The host Codex boundary and Claude's native validation remain in effect. The Plugin never adds bypass flags; a denial is preserved as-is.

**Fake CLI covers all recipe contracts; smoke tests cover live behavior (AD-10)**
The same `node:test` suite statically asserts the consultation allowlist, empty-target no-spawn diagnostic, and `PARTIAL OUTPUT` contract. Authenticated smoke tests must exercise real consultation, Normal Review, Adversarial Review, write-capable delegation, and at least two concurrent sessions.

## UX & Interaction Patterns

No custom UI. All interaction is via the `invoke-claude` skill surface in Codex. Codex is responsible for presenting results, comparing concurrent outputs, and deciding next actions. The Plugin surfaces native Claude findings, evidence, and metadata unchanged.

## Cross-Story Dependencies

- Stories 2.1–2.4 all depend on Epic 1 being complete: the Plugin must be installed (Story 1.1), readiness confirmed (Story 1.2), and `run` working (Story 1.3).
- Stories 2.2 and 2.3 share identical target-construction, unresolved-base, and empty-target rules; implement that logic once and reuse across both recipes.
- Story 2.5 depends on Stories 2.1–2.4 providing working recipe types that can be launched concurrently; its acceptance test exercises two simultaneous sessions from any of those recipe types.
- The concurrent isolation guarantee in Story 2.5 (NFR-5, NFR-7) is tested across all session types introduced in this epic.
