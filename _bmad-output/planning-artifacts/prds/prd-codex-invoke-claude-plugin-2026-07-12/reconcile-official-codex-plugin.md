# Input Reconciliation: Official OpenAI Codex Plugin for Claude Code

## Scope

Compared the official plugin's `README.md`, command and agent instructions, result-handling skill, and task/session routing source against `prd.md` and `addendum.md`. The confirmed exclusions remain authoritative: this reconciliation does not propose plugin-owned selection policy, writer coordination, recursion prevention, a replacement runtime, or automatic installation/authentication.

## Gaps

### 1. Calling-task isolation is not specified

The PRD requires exact Claude Session identity and repository-level multi-session isolation, but it does not require implicit operations such as "latest," status without an ID, result without an ID, or resume-candidate lookup to remain scoped to the Calling Codex task. The reference associates jobs with the current parent Claude session and filters resume candidates accordingly (`scripts/codex-companion.mjs:291-352`), in addition to repository scoping. Without the inverse requirement, two Codex tasks in the same checkout could select each other's Claude work despite every Claude Session Identifier being individually correct.

**Preservation needed:** Define default lookup behavior as Calling Codex task + repository scoped, while keeping explicit Session Identifier or job-reference operations exact. Add an acceptance case with two Codex tasks using the same repository and verify that implicit status/result/resume selection never crosses the task boundary. This is an identity boundary, not a plugin-owned session-memory system.

### 2. Native handoff back into Claude Code is absent

The reference deliberately returns a Codex session ID that can be resumed directly with `codex resume`, allowing delegated work to move out of the wrapper and into the native product (`README.md:182-185,273-277`). The PRD only proves that the Session Identifier can be used in a later Plugin invocation; it does not require the returned identifier and guidance to support direct `claude --resume <session-id>` continuation.

**Preservation needed:** Require every resumable result/status response to expose the native Claude Session Identifier in a directly usable form and document the native resume handoff. Acceptance should start through the Plugin and then continue the exact session through the Claude CLI without Plugin state or translation.

### 3. Review target and adversarial-review contracts are underspecified

The reference distinguishes a normal read-only review of current uncommitted work or a branch against a base from a steerable adversarial review that challenges design choices, assumptions, tradeoffs, alternatives, and real-world failure modes (`README.md:77-124`). The PRD has generic read-only and focused review requirements, but no explicit working-tree/branch target contract and no requirement that an adversarial review question the chosen direction rather than merely find more defects.

**Preservation needed:** Specify both review intents and their testable targets: current work and branch-vs-base, plus an adversarial mode whose output evaluates assumptions, tradeoffs, alternatives, and failure modes. Both remain read-only, and focus text must survive unchanged.

### 4. Result fidelity omits important completion evidence

The PRD requires result content, failures, and useful metadata, but its acceptance criteria do not require the Codex-facing presentation to preserve severity order, exact file/line evidence, uncertainty versus observation, touched files, or incomplete-run status. The reference makes each explicit and prohibits turning a failed delegation into an invented substitute answer (`skills/codex-result-handling/SKILL.md:9-20`). These distinctions matter when Codex compares a Claude review with a Codex subagent or accepts delegated edits.

**Preservation needed:** Add a result contract requiring structural and evidence fidelity when Claude provides those fields, explicit touched-file reporting for write-capable work, and a clear failed/incomplete outcome rather than synthesized completion. This does not require a duplicate response schema; it only preserves native information.

## Already preserved

The artifacts already preserve the reference's core thin-wrapper thesis: local CLI/runtime/config reuse, readiness diagnostics without replacement setup, foreground/background lifecycle, exact native session continuation, read/write authority controls, multi-session operation, result pass-through, and marketplace packaging. No change is needed for the confirmed exclusions.
