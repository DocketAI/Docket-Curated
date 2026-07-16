---
title: 'Story 2.4: Delegate Explicit Write-Capable Work'
type: 'feature'
created: '2026-07-16'
status: 'done'
baseline_revision: 'bdd4b710a90f6ee82b8da65d8379fa7627fd2d4c'
final_revision: 'd8d829c912883f43669a8857147789e3579af8ba'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-2-context.md'
  - '{project-root}/plugins/claude-code/skills/invoke-claude/SKILL.md'
  - '{project-root}/plugins/claude-code/scripts/claude-adapter.mjs'
  - '{project-root}/plugins/claude-code/tests/claude-adapter.test.mjs'
  - '{project-root}/README.md'
warnings: [oversized]
---

<intent-contract>

## Intent

**Problem:** Codex has no documented, policy-neutral recipe for authorizing Claude to *edit* the current repository. Every shipped recipe (consultation, Normal Review, Adversarial Review) forces a fixed read-only authority and rejects write tools and permission modes. `SKILL.md` and `README.md` both list write delegation as later-story.

**Approach:** Add a **Write Delegation** recipe to `SKILL.md` (mirrored in `README.md`) that composes the existing `run` command with write authority the *caller* selects — write tools plus a write-capable permission mode after the adapter `--` delimiter (e.g. `--permission-mode acceptEdits --allowed-tools Read Grep Glob Edit Write`). Unlike the read-only recipes, the recipe adds no default authority, selects no tools of its own, and never rejects the caller's explicit permission-mode/tool/`--add-dir`/bypass selections — those are the intended write authority. The complete caller task, scope, constraints, and multi-agent coordination instructions reach Claude verbatim on stdin; the Plugin adds no bypass, no coordination policy, no rollback, and no result envelope. No adapter code changes — `run` already passes these native options through and the existing pass-through test confirms it.

## Boundaries & Constraints

**Always:**
- The recipe composes `run --cwd <abs> -- <caller-selected write authority>`; Claude runs in the exact supplied absolute repository cwd. Write tools and a write-capable permission mode are present **only** when the caller explicitly includes them after `--`; the Plugin selects none on its own.
- No implicit permission bypass: the Plugin never adds `--dangerously-skip-permissions`. If the caller does not explicitly select bypass, none is present. A denial (Claude or the host Codex boundary refusing authority) is returned as-is; the recipe never retries at broader authority.
- Every caller-selected authority remains subject to the host Codex authority boundary and Claude's native validation; the recipe asserts no authority the caller did not request.
- The complete caller-authored task, scope, constraints, and any instructions mentioning other agents, file scopes, worktrees, locks, or concurrency reach Claude verbatim as one positional argv value via the host stdin channel; no semantic rewriting and no truncation. The Plugin does not enforce, reject, rewrite, or supplement those coordination instructions with its own policy.
- On completion, Claude reports the files it touched and preserves findings, evidence, uncertainty, native metadata, and continuation identifiers; native stdout, stderr, and exit status pass through with no Plugin result envelope. When exit is `0` and native JSON carries `session_id`, present that exact identifier and the `claude --resume <session_id>` command for handoff. Codex remains responsible for inspecting changes, coordinating other agents, testing, synthesis, and follow-up.
- On failure, denial, or partial completion, native stdout, stderr, exit status, permission evidence, partial result, and continuation information remain available unchanged; the Plugin neither rolls back repository changes nor silently finishes the work itself.
- `PARTIAL OUTPUT` presentation applies only on an explicit native/host truncation signal (inherited contract); no truncation is inferred otherwise.
- Verification stays offline via the fake-CLI `node:test` suite (AD-10); tests never authenticate or spawn real Claude.

**Block If:**
- The pinned Claude baseline (2.1.207) or the adapter no longer passes caller-selected `--permission-mode`, write tools, and `--dangerously-skip-permissions` through `run`. This is already confirmed present by the shipped `foreground pass-through and ephemeral mapping preserve exact native argv` test (which passes `--permission-mode bypassPermissions`, `--tools`, and `--dangerously-skip-permissions` verbatim). Do not re-litigate offline; only HALT if implementation evidence newly contradicts it.

**Never:**
- Do not add a new adapter command or modify `claude-adapter.mjs` grammar or its `RESERVED_NATIVE_OPTIONS` set (AD-2/AD-9: adapter closed at `check`, `run`, `status`, `agents`; write authority already passes through).
- Do not add any default write tool, default permission mode, or permission bypass; do not reject the caller's explicit write authority, permission-mode, `--add-dir`, or bypass selections (this recipe is the deliberate inverse of the read-only recipes' rejection contract — do not copy their rejection family).
- Do not add a Plugin-owned coordination policy, worktree/lock enforcement, change rollback, result envelope, or silent completion/synthesis. Concurrent orchestration of multiple sessions is Story 2.5.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Caller-selected write authority | Task on stdin; `-- --permission-mode acceptEdits --allowed-tools Read Grep Glob Edit Write` | `run` spawns Claude with that exact authority after `--`; native JSON passes through on exit 0; touched-file report preserved | No error expected |
| No bypass selected | Task on stdin; write authority without `--dangerously-skip-permissions` | Adapter argv contains no `--dangerously-skip-permissions`; nothing added by the Plugin | No error expected |
| Explicit bypass selected | Task on stdin; caller includes `--dangerously-skip-permissions` | Bypass passes through verbatim, subject to host/Claude boundaries; still no retry on denial | No error expected |
| Coordination instructions present | Task text names worktrees, locks, other agents | Instructions reach Claude verbatim; Plugin neither enforces nor rewrites them | No error expected |
| Denial / native failure / partial | Claude denies authority, exits nonzero, or partially completes | Native stdout, stderr, exit status, permission evidence, partial result, continuation info preserved; no rollback, no retry, no silent completion | Preserve native evidence |

</intent-contract>

## Code Map

- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- recipe surface; add a `## Write Delegation (explicit write authority)` section after Adversarial Review, and replace the trailing later-stories line (concurrency only remains).
- `plugins/claude-code/scripts/claude-adapter.mjs` -- the `run` command the recipe composes; **no change** — caller-selected write authority already passes through verbatim.
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- fake-CLI suite (AD-10); update the exact-match SKILL.md string in `discovery content remains approved and policy-neutral`; update the README availability assertions in `package and discovery contract is exact`; add a Write Delegation static-contract test and a write-authority argv-transport test.
- `README.md` -- user-facing capability doc; add a Write Delegation section, update the line-5 capability summary, and update the consultation-section trailing availability line (concurrency only remains later-story).

## Tasks & Acceptance

**Execution:**
- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- add `## Write Delegation (explicit write authority)` documenting: composes `run --cwd <abs> -- <caller-selected write authority>` with an illustrative caller-composed argv (e.g. `--permission-mode acceptEdits --allowed-tools Read Grep Glob Edit Write`) that is explicitly a caller example, not a fixed Plugin authority; write tools/permission mode present only when the caller selects them; no implicit bypass and never adds `--dangerously-skip-permissions`; denial returned without retry at broader authority; every selection remains subject to host Codex and Claude validation; complete task/scope/constraints/coordination instructions reach Claude verbatim via stdin as one positional argv with no rewriting/truncation and no Plugin coordination policy; Claude reports touched files and preserves findings/evidence/uncertainty/metadata/continuation identifiers; Codex owns inspection/coordination/testing/synthesis/follow-up; on failure/denial/partial completion native output/exit/permission evidence/partial result/continuation info are preserved with no rollback and no silent completion; `session_id` handoff on exit 0; `PARTIAL OUTPUT` only on explicit signal. Replace the trailing line `Write delegation and concurrency recipes are added by later Plugin stories.` with `Concurrency recipes are added by a later Plugin story.`
- `README.md` -- add a `## Delegate explicit write-capable work` section mirroring the recipe (caller-selected write authority, no default authority, no implicit bypass, verbatim task/coordination transport, no coordination policy, touched-file report, native passthrough, no rollback/no silent completion). Update the line-5 capability summary to list write delegation as available and leave only concurrency as later-story. Update the consultation-section trailing line `Write delegation and concurrency remain unavailable at this story boundary.` to `Concurrency remains unavailable at this story boundary.`
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- (a) update the exact SKILL.md string in `discovery content remains approved and policy-neutral` to include the new Write Delegation section verbatim and the changed trailing line; (b) in `package and discovery contract is exact`, replace the `/[Ww]rite delegation.*and concurrency remain unavailable/s` README assertion so write delegation is asserted available (e.g. `/[Dd]elegate explicit write-capable work/`) and only concurrency remains unavailable (e.g. `/[Cc]oncurrency remains unavailable/`); (c) add a `write delegation recipe documents explicit caller-selected authority, no implicit bypass, and no coordination policy` test asserting SKILL.md contains the Write Delegation heading, the caller-selected-authority wording, the no-implicit-bypass/never-adds-`--dangerously-skip-permissions` wording, the no-retry-on-denial wording, the verbatim-transport wording, the no-coordination-policy wording (worktrees/locks/other agents), the touched-file reporting wording, and the no-rollback/no-silent-completion wording; (d) add a `write delegation caller-selected authority transports exactly through run` test that runs the adapter with a representative write authority (`--permission-mode acceptEdits --allowed-tools Read Grep Glob Edit Write`) after `--` and a task on stdin, asserting the fake `claude` received `[...ownedForegroundArguments, ...writeAuthority, "--", task]`, native JSON passes through on exit 0, and the argv contains no `--dangerously-skip-permissions` the caller did not supply.

**Acceptance Criteria:**
- Given a write-capable task with an absolute cwd, scope, constraints, and multi-agent coordination instructions, when Codex follows `SKILL.md`, then the documented invocation composes `run` with the caller-selected write authority, Claude runs in the exact supplied cwd, and the complete instructions reach Claude verbatim on stdin.
- Given write delegation, when native authority is constructed, then write tools and permission controls are present only when explicitly selected by the caller, and the recipe adds no default authority.
- Given the caller does not explicitly choose permission bypass, when write delegation starts, then bypass is not added and a denial is returned without retrying at broader authority.
- Given caller instructions mention other agents, file scopes, worktrees, locks, or concurrency, when the Plugin transports the task, then those instructions reach Claude unchanged and the Plugin neither enforces, rejects, rewrites, nor supplements them.
- Given Claude fails, is denied, or partially completes, when control returns, then native stdout, stderr, exit status, permission evidence, partial result, and continuation information remain available, and the Plugin neither rolls back changes nor silently finishes the work.
- Given `SKILL.md` after this change, when the test suite statically reads it, then the caller-selected-authority contract, the no-implicit-bypass guarantee, the verbatim transport, the no-coordination-policy guarantee, the touched-file reporting, and the no-rollback/no-silent-completion guarantee are all asserted present.
- Given the full `node --test` suite, when it runs offline against the fake CLI, then every test passes — including the updated exact SKILL.md and README assertions and the two new Write Delegation tests — with no real Claude spawn or authentication.
- Given `README.md` after this change, when a reader scans it, then write delegation is listed as available and only concurrency is described as later-story.

## Spec Change Log

_No amendments. No bad_spec loopback occurred._

## Review Triage Log

### 2026-07-16 — Review pass
- intent_gap: 0
- bad_spec: 0
- patch: 0
- defer: 0
- reject: 20: (high 0, medium 4, low 16)
- addressed_findings:
  - none

Rejection rationale (four reviewers — blind-hunter, edge-case-hunter, verification-gap, intent-alignment; severity set here, not by reviewers; verification-gap explicitly found no gaps):
- **Real write-capable behavior — repository mutation, repository-state comparison, denial-without-retry end-to-end, touched-file reporting, and both absent- and explicit-bypass in a write-delegation-labeled scenario — is not exercised offline** (dominant theme; edge-case-hunter, intent-alignment 3a–3e, blind-hunter B7/B10). Rejected on intent authority. AD-2/AD-9 make write delegation a *skill recipe* over the closed, policy-neutral `run` grammar; the adapter is intentionally unchanged and runs the byte-identical `runForeground` code path regardless of which native tokens the caller supplies. AD-10 and the epic's own final AC split verification between "the fake-CLI suite **and** explicit authenticated smoke test": the offline suite statically asserts the recipe contract (pinned exact SKILL.md string + the new static test) and functionally asserts write-authority argv transport + no-bypass injection; the deferred authenticated smoke test exercises real mutation, repository-state comparison, denial, and touched-file reporting. Native failure and explicit bypass are already exercised offline by the shipped `foreground preserves native failure...` and `foreground pass-through and ephemeral mapping preserve exact native argv` (passes `--dangerously-skip-permissions` verbatim) tests over the same code path; a write-labeled duplicate would run identical adapter logic (2.3 patched out exactly such a redundant test). (medium ×4: failure-path, repository-state, touched-file, and surface-mismatch coverage rest on the deferred smoke test — the mandated architecture.)
- **README omits the PARTIAL OUTPUT/truncation paragraph and the fuller `echo`/`printf`/heredoc enumeration; README/SKILL divergence** (blind-hunter B1/B3). Intentional and consistent with the shipped convention verified across all three prior recipe sections: README recipe sections carry the summary form and omit operational truncation detail (0 PARTIAL OUTPUT occurrences in README's read-only recipe sections), SKILL carries the full operational contract. Same rejection as Stories 2.2/2.3.
- **README omits "no retry at broader authority" (B2); README heading style inconsistent (B12); touched-file stated as a Plugin guarantee (B5)** — factually false. README line 192 states "A denial is returned without retry at broader authority."; every README recipe heading is a verb-first task phrase ("Ask Claude for…", "Delegate…"); the touched-file sentence's subject is "Claude", matching the AC's own wording ("Claude reports the files it touched"), not a Plugin guarantee.
- **Write Delegation not declared "foreground only" (B4)** — deliberate. Unlike the read-only recipes, write delegation composes the shared `run`, which legitimately supports `--background` (Story 1.5); background observation/lifecycle is already documented in the Background sections. Concurrent orchestration is Story 2.5. Constraining it to foreground would contradict the recipe's own composition.
- **"no truncation" in the transport sentence contradicts the truncation-signal paragraph (B6)** — false: the transport "no truncation" is about the Plugin not truncating the task on the way *in* (AC 1 requires exactly "without semantic rewriting or truncation"); the PARTIAL OUTPUT paragraph is about labeling truncated output on the way *back*. Different directions, no contradiction.
- **Vocabulary "authority" vs "permission" (B9)** — the story's own intent uses "authority" throughout ("native authority is constructed", "host Codex authority boundary", "without retrying at broader authority"); the term is intent-sourced, not drift.
- **Flag-parsing edge cases — empty `--allowed-tools`, conflicting `--permission-mode`, missing `--` separator, "explicit truncation signal" undefined** (edge-case-hunter E2/E3/E5/E6). How native `claude` parses caller-selected tokens is operational detail the intent deliberately does not police (the recipe's whole point is caller-owned authority with no Plugin opinion); the missing-`--` path already fails closed via the shipped run-grammar tests; the truncation signal is the inherited, deliberately native/host-supplied contract. Same rejections as Stories 2.2/2.3.
- **session_id not asserted present (E4); regex ordering loose (B8); pinned exact SKILL.md string fragile (B11)** — test-robustness nits backstopped by existing coverage: the transport test asserts full-stdout passthrough of a payload containing `session_id`, and the handoff contract is pinned by the shipped `exit-0 native JSON with session_id...` test; the loose ordering regex and the whole recipe wording are byte-pinned by the exact SKILL.md string, so no meaning-preserving drift can slip through. The pinned-string pattern is the deliberate, pre-existing policy-neutrality guard.

## Design Notes

Same architecture as Stories 2.1–2.3: a **prose skill recipe over the closed `run` grammar**, not adapter logic. The one product inversion: read-only recipes impose a fixed authority and reject permission/tool/`--add-dir`/bypass overrides; write delegation imposes *no* authority and rejects *nothing* the caller selects — the caller owns the write authority. The single hard invariant the recipe still preserves is "the Plugin never adds authority the caller did not request" (notably never adds bypass), which is exactly what the adapter already does: `runForeground` prepends only owned execution/output flags and appends caller native options verbatim.

The functional core (caller-selected permission-mode + write tools + explicit bypass pass through verbatim; nothing added by default) is already guarded by the shipped `foreground pass-through and ephemeral mapping preserve exact native argv` test (passes `--permission-mode bypassPermissions`, `--tools`, `--dangerously-skip-permissions`) and `fresh foreground transports one exact task` (default argv adds no bypass). The new argv-transport test adds a story-named, write-specific regression guard using a realistic write authority; the static-contract test pins the recipe prose. Real repository mutation, touched-file reporting, denial-without-retry, and coordination-instruction fidelity remain the deferred AD-10 authenticated smoke test's job, consistent with the Story 2.1–2.3 triage rationale.

Example caller-selected authority argv the fake CLI observes (illustrative — the caller composes it, the Plugin does not fix it):
```text
claude -p --input-format text --output-format json --permission-mode acceptEdits --allowed-tools Read Grep Glob Edit Write -- <verbatim task + scope + coordination instructions>
```

## Verification

**Commands:**
- `node --test plugins/claude-code/tests/claude-adapter.test.mjs` -- expected: all tests pass, including the updated exact SKILL.md/README assertions and the two new Write Delegation tests.

**Manual checks (if no CLI):**
- Read the new `SKILL.md` Write Delegation section and confirm the caller-selected-authority framing, the no-implicit-bypass guarantee, the verbatim transport, the no-coordination-policy guarantee, and the no-rollback/no-silent-completion wording read coherently and match the README and tests.

## Auto Run Result

Status: done
Blocking condition: none

**Summary:** Added a policy-neutral **Write Delegation** recipe to the `invoke-claude` skill — documented prose that composes the existing `run` command with write authority the *caller* selects (write tools + a write-capable permission mode after the adapter `--` delimiter, e.g. `--permission-mode acceptEdits --allowed-tools Read Grep Glob Edit Write`). It is the deliberate inverse of the read-only recipes: the Plugin adds no default authority, selects no tools of its own, never adds permission bypass, and does not reject the caller's explicit permission-mode/tool/`--add-dir`/bypass selections. The complete caller task, scope, constraints, and multi-agent coordination instructions reach Claude verbatim on stdin as one positional argv; the Plugin adds no coordination policy, no rollback, and no result envelope, and on failure/denial/partial completion preserves native output/exit/permission evidence/continuation info without retrying at broader authority. No adapter code changed: `run` already passes caller-selected write authority through verbatim (AD-2/AD-9), the same conduit Stories 2.1–2.3 rely on.

**Files changed:**
- `plugins/claude-code/skills/invoke-claude/SKILL.md` — added `## Write Delegation (explicit write authority)` recipe; replaced the trailing later-stories line with `Concurrency recipes are added by a later Plugin story.`
- `README.md` — added the `## Delegate explicit write-capable work` section; updated the capability summary to list write delegation as available and the consultation-section trailing line to `Concurrency remains unavailable at this story boundary.`
- `plugins/claude-code/tests/claude-adapter.test.mjs` — updated the exact-match SKILL.md string and README availability assertions; added a static Write Delegation contract test and a caller-selected write-authority argv-transport test (asserts verbatim transport and that no `--dangerously-skip-permissions` is injected).

**Review findings:** 0 intent gaps, 0 bad-spec, 0 patches, 0 deferred, 20 rejected (medium 4 / low 16). Verification-gap reviewer found no gaps. Rejections rest on intent/architecture authority (AD-2/AD-9/AD-10 split verification, with real write behavior deferred to the authenticated smoke test — mirroring Stories 2.1–2.3), shipped README/SKILL convention, factual reviewer errors, or redundancy with existing offline coverage. No spec amendment or implementation loopback.

**Verification:** `node --test plugins/claude-code/tests/claude-adapter.test.mjs` — 51 tests pass, 0 fail (offline fake CLI; no auth, no real spawn), up from 49. Matrix audit: all five I/O rows covered by tests that ran and passed — the caller-selected-authority and no-bypass rows by the new argv-transport test, explicit-bypass by the shipped `foreground pass-through...` test, verbatim coordination transport by `fresh foreground transports one exact task`, and denial/failure/partial by `foreground preserves native failure...` and `unknown resume id preserves native failure...`.

**Residual risks:**
- Real repository mutation, repository-state comparison, denial-without-retry as an end-to-end flow, and touched-file reporting for write delegation are recipe-prose contracts a Codex caller must honor; by architecture they are not (and cannot be) enforced in the shared, policy-neutral `run` adapter and are verified only by the deferred AD-10 authenticated smoke test.
- The no-bypass-injection invariant is structural (the adapter never constructs bypass strings itself) and offline-pinned; a future adapter edit that added authority would need to defeat both the exact-argv transport tests and the `fresh foreground` no-bypass assertion to go unnoticed.
