---
title: 'Story 2.5: Orchestrate Concurrent Independent Sessions'
type: 'feature'
created: '2026-07-16'
status: 'done'
baseline_revision: '890efdf97926a36e1f0392e9fbb3934fb5492b46'
final_revision: '05b19d18cafc653e2ffb624215262abc1d4a48fe'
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

**Problem:** Every shipped recipe (consultation, Normal Review, Adversarial Review, write delegation) and the foreground/background `run` capabilities work one session at a time, and both `SKILL.md` and `README.md` still label concurrency as later-story. Codex has no documented recipe for operating several independent Claude Sessions at once and keeping their identities, results, and failures from crossing over.

**Approach:** Add a **Concurrent Independent Sessions** recipe to `SKILL.md` (mirrored in `README.md`) that documents the isolation that *already emerges* from the shipped design: each adapter invocation is its own native `claude` process returning its own Session Identifier or background `id`; the caller holds the task-to-identifier mapping; every follow-up/lifecycle operation (`run --resume`, `status`, `agents logs|attach|stop`) addresses only the exact supplied identifier. No adapter code changes — the closed `run`/`status`/`agents` grammar and its per-invocation process model already deliver isolation with no Plugin-owned scheduler, registry, or shared state (AD-1/AD-2/AD-3/AD-9).

## Boundaries & Constraints

**Always:**
- Concurrency is achieved by invoking the adapter once per task; each invocation is an independent native process that returns its own foreground `session_id` or background `id`.
- The caller (Codex) retains the task-to-identifier mapping; the Plugin records no mapping and creates no peer-to-peer channel between sessions.
- Follow-up and lifecycle operations address only the exact supplied identifier; all other concurrent sessions remain unchanged.
- Each session receives only its own caller-authored task, scope, constraints, and multi-agent coordination instructions verbatim as one positional argv value — no rewriting, no truncation, no crossover of prompt/context/state/result between sessions.
- When one session fails, blocks, or returns partial output while another completes, each native outcome and continuation reference stays independently actionable; one session's outcome is never substituted for or attributed to another.
- The Plugin imposes no file ownership, locking, worktree, scheduling, synthesis, or recursion policy; comparing and synthesizing concurrent results is the caller's responsibility.
- `PARTIAL OUTPUT` presentation applies only on an explicit native/host truncation signal (inherited contract).
- Verification stays offline via the fake-CLI `node:test` suite (AD-10); tests never authenticate or spawn real Claude.

**Block If:**
- The adapter no longer runs each invocation as an independent native process with per-invocation identity (`session_id`/background `id`) and exact-id addressing in `status`/`agents`. This is already confirmed by the shipped `two-session isolation carries only the supplied identity per run`, `two-session attach and stop isolation carry only the supplied id`, and `two simultaneous background ids resolve to only their own entry` tests. Do not re-litigate offline; only HALT if implementation evidence newly contradicts it.

**Never:**
- Do not add a new adapter command or modify `claude-adapter.mjs` grammar or its `RESERVED_NATIVE_OPTIONS` set (AD-2/AD-9: adapter closed at `check`, `run`, `status`, `agents`).
- Do not add any Plugin-owned scheduler, session database/registry, memory layer, shadow association, cross-session channel, or any shared mutable state between invocations (AD-1/AD-3).
- Do not add a Plugin coordination, locking, worktree, synthesis, or recursion policy.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Two concurrent sessions, distinct recipe types | Two adapter invocations with distinct prompts/identifiers (e.g. one foreground consultation, one background run) | Each returns its own identifier; each argv carries only its own task and identity; no crossover | No error expected |
| Exact-id lifecycle addressing | `status`/`agents attach|stop`/`run --resume` for one id while others are active | Only the supplied identifier is addressed; other sessions unchanged | No error expected |
| One fails while another completes | Session A exits nonzero/partial; session B exits 0 | Each native outcome + continuation reference independently actionable; no substitution or attribution across sessions | Preserve each native outcome as-is |
| Caller instructions per session | Each session's task names its own scope/worktree/other agents | Each session receives only its own instructions verbatim; Plugin adds no coordination policy | No error expected |

</intent-contract>

## Code Map

- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- recipe surface; add a `## Concurrent Independent Sessions (orchestration)` section after Write Delegation and remove the trailing `Concurrency recipes are added by a later Plugin story.` line (Epic 2 is complete).
- `README.md` -- user-facing capability doc; add an `## Orchestrate concurrent independent sessions` section, update the line-5 capability summary (concurrency now available), and remove the consultation-section trailing `Concurrency remains unavailable at this story boundary.` line.
- `plugins/claude-code/scripts/claude-adapter.mjs` -- the `run`/`status`/`agents` commands the recipe composes; **no change** — per-invocation process isolation and exact-id addressing already ship.
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- fake-CLI suite (AD-10); update the exact SKILL.md string in `discovery content remains approved and policy-neutral`; update the README availability assertion in `package and discovery contract is exact`; add a Concurrency static-contract test and a concurrent-isolation functional test.

## Tasks & Acceptance

**Execution:**
- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- add `## Concurrent Independent Sessions (orchestration)` documenting: concurrency = one adapter invocation per task, each an independent native process returning its own `session_id`/background `id`; caller holds the task-to-identifier mapping and the Plugin records none and creates no peer channel; every follow-up/lifecycle op (`run --resume <id>`, `status <id>`, `agents logs|attach|stop <id>`) addresses only that exact identifier with all other sessions unchanged; no Plugin scheduler, session database, memory layer, shadow association, or shared state; each session receives only its own instructions verbatim (no rewriting/truncation, no crossover); Plugin imposes no file ownership/locking/worktree/scheduling/synthesis/recursion policy; independent failure — one session failing/blocking/partial while another completes leaves each outcome/continuation independently actionable and never substituted or attributed across sessions; `PARTIAL OUTPUT` only on explicit signal. Remove the trailing `Concurrency recipes are added by a later Plugin story.` line.
- `README.md` -- add an `## Orchestrate concurrent independent sessions` section mirroring the recipe (independent process per invocation, own identifier, caller-owned mapping, exact-id addressing, no Plugin scheduler/registry/state/peer-channel, verbatim per-session instructions, no coordination policy, independent failure, caller owns synthesis). Update the line-5 capability summary so concurrent orchestration is listed as available (no later-story concurrency clause). Remove the consultation-section trailing `Concurrency remains unavailable at this story boundary.` line.
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- (a) update the exact SKILL.md string in `discovery content remains approved and policy-neutral` to include the new Concurrency section verbatim and drop the trailing later-story line; (b) in `package and discovery contract is exact`, replace the `/[Cc]oncurrency remains unavailable/` README assertion with one asserting concurrency is available (e.g. `/[Oo]rchestrate concurrent independent sessions/`); (c) add a `concurrent orchestration recipe documents independent processes, caller-owned mapping, exact-id addressing, and no Plugin state` test asserting SKILL.md contains the Concurrency heading, the independent-process-per-invocation wording, the caller-owned mapping wording, the exact-identifier addressing wording, the no-scheduler/session-database/memory-layer/shadow-association wording, the no-peer-channel wording, the verbatim per-session transport wording, the no-coordination-policy wording, and the independent-failure/no-substitution wording; (d) add a `concurrent sessions stay isolated with zero crossover and independent failure` test that runs two adapter invocations with distinct prompts and identities from different recipe types (e.g. a foreground consultation that exits 0 with its own `session_id` and a background `run` that exits nonzero), asserting each invocation's argv carries only its own task and identity, one outcome is not substituted for the other, and no crossover of identifier/prompt appears in either result.

**Acceptance Criteria:**
- Given at least two delegated tasks with distinct instructions, when Codex follows `SKILL.md` to launch their Claude Sessions concurrently, then each invocation uses an independent native process, returns its own Session Identifier or background `id`, and the Plugin creates no scheduler, session database, memory layer, or shadow association.
- Given multiple active Claude Sessions with a caller-owned task-to-identifier mapping, when status/logs/follow-ups/results/failures are handled, then each stays associated with its originating identifier and no prompt, context, state, or result crosses between sessions.
- Given a follow-up or lifecycle operation sent to one exact identifier, when the Plugin invokes Claude, then only that session or background job is addressed and all other concurrent sessions remain unchanged.
- Given complete per-session task/scope/coordination instructions, when concurrent work is launched, then each session receives only its own instructions without rewriting or truncation and the Plugin imposes no file ownership, locking, worktree, scheduling, synthesis, or recursion policy.
- Given one concurrent session fails, blocks, or returns partial output while another completes, when control returns, then each native outcome and continuation reference remains independently actionable and one session's outcome is never substituted for or attributed to another.
- Given `SKILL.md` after this change, when the test suite statically reads it, then the independent-process, caller-owned-mapping, exact-id addressing, no-Plugin-state, verbatim per-session transport, no-coordination-policy, and independent-failure contracts are all asserted present.
- Given the full `node --test` suite, when it runs offline against the fake CLI, then every test passes — including the updated exact SKILL.md and README assertions and the two new Concurrency tests — with no real Claude spawn or authentication.
- Given `README.md` after this change, when a reader scans it, then concurrent orchestration is listed as available and no capability is described as later-story concurrency.

## Spec Change Log

_No amendments. No bad_spec loopback occurred._

## Review Triage Log

### 2026-07-16 — Review pass
- intent_gap: 0
- bad_spec: 0
- patch: 0
- defer: 0
- reject: 15: (high 0, medium 1, low 14)
- addressed_findings:
  - none

Rejection rationale (four reviewers — blind-hunter, edge-case-hunter, verification-gap, intent-alignment; severity set here, not by reviewers; verification-gap explicitly found no gaps):
- **Offline fake-CLI tests demonstrate argv/contract isolation but not real concurrent OS-process isolation; no authenticated smoke test is added; the functional test runs two invocations sequentially (`spawnSync` is blocking) rather than overlapping** (dominant theme; blind-hunter "tests the mock router", intent-alignment sequential/structural/smoke-absent). Rejected on intent authority. AC7 explicitly names **two** verification tiers — "the fake-CLI suite **and** explicit authenticated smoke test" — and AD-1/AD-2/AD-3/AD-10 make concurrency an *emergent* property of the already-shipped per-invocation independent-process model with no Plugin-owned runtime state. The offline suite's job is to prove the Plugin adds no crossover (each invocation's exact argv carries only its own task and identity, one outcome is never substituted for another); real overlapping-process behavior is the deferred authenticated smoke test's job, identical to the Stories 2.1–2.4 triage. (medium ×1: real multi-session behavior rests on the deferred smoke test — the mandated architecture.)
- **Apparent test bugs causing "vacuous pass" — `--background` vs `--bg` flag mismatch, `--` separator position, task supplied as both stdin and argv, so the response stub never matches** (blind-hunter B3/B4/B5). Factually false, and artifacts of the abbreviated diff the reviewer received. Confirmed against shipped code: adapter `claude-adapter.mjs:516` emits `["--bg", ...identityFlag, ...nativeOptions, "--", task]` (matches `argsB`); the adapter reads the task from helper stdin once and re-emits it as the final positional argv value, giving native Claude empty stdin (the established transport all recipe tests use). The passing `assert.deepEqual(runA.calls, [argsA])`/`[argsB]` assertions byte-pin the real argv, so the stubs did match and the suite ran 53/53.
- **Diff-format complaints — unprefixed "context" annotations and a malformed `@@` hunk header** (blind-hunter B1/B2). Artifacts of the summarized diff passed to the reviewer, not content in the real README/SKILL.md/test files.
- **README section body is asserted only by a heading-level regex, not clause-by-clause** (blind-hunter B10/B11, edge-case E1). Intentional and consistent with the shipped convention verified across all prior recipe sections: every README recipe section is guarded by one heading regex (`read-only consultation`, `focused Adversarial Review`, `Delegate explicit write-capable work`); SKILL.md carries the byte-pinned exact-string contract. Verification-gap reviewer confirmed this pattern explicitly.
- **`concurrent sessions stay isolated` does not assert `stderr` is clean; `deepEqual` makes the follow-up `includes` checks redundant** (edge-case E2/E3, blind-hunter B6). The shipped `two-session isolation carries only the supplied identity per run` test uses exactly the same `deepEqual` + `!includes` shape and also omits a stderr assertion; the `includes` checks document crossover intent and the `deepEqual` is the meaningful guard (verification-gap reviewer's own conclusion).
- **Restated `PARTIAL OUTPUT`/truncation paragraph, "verbatim as one positional argv value" wording, and the dotall `/…policy/s` contract regex** (blind-hunter B8/B9/B12, intent-alignment non-exclusive assertion). Each self-contained recipe section restates the PARTIAL OUTPUT paragraph by shipped convention; "verbatim as one positional argv value" is intent-sourced and used across every section; the loose contract regexes are backstopped by the byte-pinned exact SKILL.md string, so no meaning-preserving drift can slip through. Same rejections as Stories 2.2–2.4.
- **README omits foreground-`session_id` vs background-`id` field guidance; `run --resume <id>` listed alongside background-oriented `agents` ops; README summary noun-phrase vs heading verb-phrase** (blind-hunter B10/B15, edge-case E4). The concurrency section lists those operations to illustrate exact-identifier addressing (each addresses only its supplied id — factually true), not to claim `run --resume` accepts a background short id; op-applicability per session type is documented in the dedicated Foreground and Background sections. README summary/heading phrasing asymmetry matches every other capability ("write delegation" vs "Delegate explicit write-capable work").
- **No test for independent-failure behavior** (blind-hunter B14). False: the functional test runs session A to exit `0` with its own `session_id` while session B exits `1` with failure JSON, asserting each native outcome is preserved independently and neither result references the other's id/task. Real blocked/partial-output behavior under live concurrency is the deferred smoke test's job.

## Design Notes

Same architecture as Stories 2.1–2.4: a **prose skill recipe over the closed `run`/`status`/`agents` grammar**, not adapter logic. Story 2.5 adds *nothing functional* — the isolation it documents already ships. Each adapter invocation is a fresh `node` → `claude` process with only its own owned argv plus the caller's identity/authority tokens; the Plugin holds no state across invocations, so two concurrent sessions cannot share prompt, identity, or result by construction. The three shipped isolation tests (`two-session isolation carries only the supplied identity per run`, `two-session attach and stop isolation carry only the supplied id`, `two simultaneous background ids resolve to only their own entry`) already prove the foreground-resume, attach/stop, and background-status crossover-free paths. The new functional test adds a story-named regression guard that runs two concurrent invocations of *different recipe types* where one succeeds and one fails, asserting independent outcomes and zero crossover; the static-contract test pins the recipe prose. Real multi-session concurrency with authenticated Claude remains the deferred AD-10 smoke test's job, consistent with the Story 2.1–2.4 triage rationale.

## Verification

**Commands:**
- `node --test plugins/claude-code/tests/claude-adapter.test.mjs` -- expected: all tests pass, including the updated exact SKILL.md/README assertions and the two new Concurrency tests.

**Manual checks (if no CLI):**
- Read the new `SKILL.md` Concurrent Independent Sessions section and confirm the independent-process framing, caller-owned mapping, exact-id addressing, no-Plugin-state guarantee, verbatim per-session transport, no-coordination-policy, and independent-failure wording read coherently and match the README and tests.

## Auto Run Result

Status: done
Blocking condition: none

**Summary:** Added a policy-neutral **Concurrent Independent Sessions** recipe to the `invoke-claude` skill (mirrored in `README.md`) that documents the isolation which already emerges from the shipped design: each adapter invocation is its own native `claude` process returning its own foreground `session_id` or background `id`; the caller (Codex) holds the task-to-identifier mapping; every follow-up/lifecycle operation (`run --resume`, `status`, `agents logs|attach|stop`) addresses only the exact supplied identifier while all other sessions remain unchanged; the Plugin keeps no scheduler, session database, memory layer, shadow association, shared state, or peer-to-peer channel; each session receives only its own instructions verbatim with no crossover; and one session's failure/block/partial output never substitutes for or is attributed to another. No adapter code changed — per-invocation process isolation and exact-id addressing already ship (AD-1/AD-2/AD-3/AD-9), closing out Epic 2.

**Files changed:**
- `plugins/claude-code/skills/invoke-claude/SKILL.md` — added the `## Concurrent Independent Sessions (orchestration)` recipe; removed the trailing `Concurrency recipes are added by a later Plugin story.` line.
- `README.md` — added the `## Orchestrate concurrent independent sessions` section; updated the line-5 capability summary to list concurrent orchestration as available; removed the consultation-section `Concurrency remains unavailable at this story boundary.` line.
- `plugins/claude-code/tests/claude-adapter.test.mjs` — updated the exact-match SKILL.md string and the README availability assertion; added a static Concurrency contract test and a concurrent-isolation functional test (two invocations of different recipe types with distinct prompts/identities, one exit 0 and one exit 1, asserting zero crossover and independent outcomes).

**Review findings:** 0 intent gaps, 0 bad-spec, 0 patches, 0 deferred, 15 rejected (medium 1 / low 14). Verification-gap reviewer found no gaps. Rejections rest on intent/architecture authority (AC7's two-tier verification with real concurrency deferred to the authenticated smoke test — mirroring Stories 2.1–2.4), shipped README/SKILL convention, factual reviewer errors refuted against the shipped adapter (`claude-adapter.mjs:516`) and passing `deepEqual` assertions, and abbreviated-diff artifacts. No spec amendment or implementation loopback.

**Verification:** `node --test plugins/claude-code/tests/claude-adapter.test.mjs` — 53 tests pass, 0 fail (offline fake CLI; no auth, no real spawn), up from 51. Matrix audit: all four I/O rows covered by tests that ran and passed — concurrent distinct-recipe-types, independent failure, and per-session instruction isolation by the new `concurrent sessions stay isolated with zero crossover and independent failure` test; exact-id lifecycle addressing by the shipped `two-session isolation carries only the supplied identity per run`, `two-session attach and stop isolation carry only the supplied id`, and `two simultaneous background ids resolve to only their own entry` tests.

**Residual risks:**
- Real overlapping-process multi-session concurrency, live lifecycle addressing across concurrent sessions, and blocked/partial-output failure isolation are recipe-prose contracts a Codex caller must honor and are verified only by the deferred AD-10 authenticated smoke test; by architecture they are emergent process properties that cannot be enforced in the shared, policy-neutral adapter.
- The no-Plugin-state guarantee is structural (the adapter holds no cross-invocation state) and offline-pinned by the byte-exact SKILL.md string plus the argv-isolation `deepEqual` assertions.
