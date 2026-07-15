---
title: 'Story 1.4: Continue and Hand Off Exact Sessions'
type: 'feature'
created: '2026-07-15'
baseline_revision: 'd834f67d2a6ca122cc22a15f8b39ee0016c39f51'
final_revision: '4649ae18bb1d5a44c6a36372076b1e4f3be49209'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/implementation-artifacts/1-3-run-foreground-claude-sessions.md'
  - '{project-root}/_bmad-output/specs/spec-codex-invoke-claude-plugin/lifecycle-contracts.md'
warnings: [oversized]
---

<intent-contract>

## Intent

**Problem:** The foreground `run` path (Story 1.3) can only start fresh sessions. It parses `--resume`/`--session-id` but rejects them with a "not available until Story 1.4" error, so a Calling Codex Agent cannot continue an exact prior Claude session or receive a directly usable native handoff command.

**Approach:** Enable `--resume <id>` and `--session-id <uuid>` on foreground `run` by mapping each to its exact native flag in the Plugin-owned argv prefix, keeping every existing invariant intact. Teach the skill to render the exact Session Identifier and a `claude --resume <session-id>` handoff from the returned native JSON. Session identity flows only through the exact caller-supplied identifier — never `--continue`, recency, prefix, display name, or implicit latest-session lookup.

## Boundaries & Constraints

**Always:**
- Emit at most one native session-identity flag per invocation: `--resume <id>` for resume, `--session-id <uuid>` for a fresh chosen id. Place it in the Plugin-owned prefix, after `--output-format json` and before any `--no-session-persistence`, native pass-through options, the native `--` terminator, and the single task argument.
- Pass the caller's identifier value through byte-for-byte as one argv element; never rewrite, normalize, or validate its format (Claude owns id validity).
- Preserve every Story 1.3 invariant unchanged: fresh `run` with no identity flag emits no session-identity flag; `--ephemeral` still maps to exactly one `--no-session-persistence`; the AD-4 closed conflict set (which already includes `--resume`, `-r`, `--session-id`, `--continue`, `--fork-session`, `--from-pr`, `--no-session-persistence`) still rejects those tokens when they appear as native pass-through after `--`, naming the exact token; native stdout/stderr/exit are preserved byte-for-byte with `shell: false`.
- The skill presents a resumable exit-`0` result by surfacing the exact `session_id` from the native JSON and the directly usable `claude --resume <session_id>` command, without wrapping or rewriting the native payload.

**Block If:**
- The intent requires the adapter to select, rank, or infer a session (recency/prefix/name) when the caller gives no exact id — it must not; if a requirement to do so surfaces, HALT.

**Never:**
- Never fall back to `--continue`, a display name, a prefix, recency, or an implicit latest-session lookup for a missing or unknown identifier.
- Never enable `--background` (Story 1.5) or `agents` lifecycle (Story 1.6). Leave the `--background` "not available until Story 1.5" guard in place.
- Never parse, wrap, reserialize, or invent Claude JSON in the adapter; handoff rendering is a skill-presentation concern reading the native `session_id`, not adapter logic.
- Never add a Plugin session store, state file, dependency, helper module, or second test file.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Exact resume | `run --cwd <abs> --resume S1`, task on stdin | native argv `-p --input-format text --output-format json --resume S1 -- <task>`; native stdout/exit preserved | No error expected |
| Fresh chosen id | `run --cwd <abs> --session-id U1` | native argv `... --output-format json --session-id U1 -- <task>` | No error expected |
| Two-session isolation | two separate `run --resume` calls, ids S1 then S2 | each invocation's argv carries only its own id; no shared/carried state between runs | No error expected |
| Fresh (no identity) | `run --cwd <abs>` | argv carries no `--resume`/`--session-id` (Story 1.3 behavior unchanged) | No error expected |
| Missing id value | `run --cwd <abs> --resume` (no value) or `--session-id` (no value) | exit `2`, stderr diagnostic, Claude not spawned | Pre-spawn input error |
| Identity conflict | `--resume S1 --session-id U1` | exit `2` before spawn, both options named; no `--continue` fallback | Pre-spawn input error |
| Reserved as pass-through | `run --cwd <abs> -- --resume S1` | exit `2`, names `--resume`; identity flags are never valid native pass-through | Pre-spawn input error |
| Unknown/unusable id | `--resume BAD`, native `claude` exits nonzero | native stdout/stderr and exact nonzero exit preserved; no substitute result, no new session | Native error preserved |

</intent-contract>

## Code Map

- `plugins/claude-code/scripts/claude-adapter.mjs` -- `parseRunArguments` already parses `--resume`/`--session-id` and enforces conflicts; it currently rejects them with a Story-1.4-unavailability error (lines ~152-155). `runForeground` builds the native argv. These are the only two edits.
- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- foreground recipe; add resume/session-id usage and the handoff-rendering rule; remove "resume/handoff ... added by later stories" for this boundary.
- `README.md` -- fresh-foreground section; document resume/session-id and handoff; update the "remains unavailable" line to leave only background/lifecycle/review/write/concurrency.
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- one-file fake-CLI suite; convert the resume/session-id "future option" assertions into enabled-behavior tests and add resume/fresh-id/isolation/unknown-id/handoff-payload coverage.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` -- flip `1-4-continue-and-hand-off-exact-sessions` from `backlog` to its worked status.

## Tasks & Acceptance

**Execution:**
- `plugins/claude-code/scripts/claude-adapter.mjs` -- in `parseRunArguments`, remove the block that rejects `--resume`/`--session-id` as unavailable; return `resume` and `sessionId` in the parsed options (keep the `--background` Story 1.5 guard, the duplicate/missing-value checks, and all three invalid-combination checks). In `runForeground`, insert exactly one `--resume <id>` or `--session-id <uuid>` into `nativeArguments` immediately after `--output-format json` and before the optional `--no-session-persistence`. -- enables exact resume/fresh-id without touching any other invariant.
- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- document `--resume <id>` (continue an exact session) and `--session-id <uuid>` (fresh session with a chosen id), the mutual exclusion, and the rule that a resumable exit-`0` result is presented with the exact native `session_id` and a directly usable `claude --resume <session_id>` handoff; narrow the "later stories" line to background/lifecycle/review/write/concurrency. -- makes handoff and follow-up context usable by Codex.
- `README.md` -- mirror the resume/session-id/handoff documentation in the foreground section and narrow the "unavailable at this boundary" line. -- keeps user docs truthful.
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- update the "future adapter options" test to assert only `--background` is still gated; update/extend "invalid future-option combinations" to keep asserting `--resume`+`--session-id`, `--ephemeral`+`--background`, `--ephemeral`+`--resume` all exit `2`; add tests asserting exact resume argv, fresh `--session-id` argv, two-session isolation across independent runs, unknown-id native failure preservation, and that a resumable exit-`0` native JSON carrying `session_id` passes through unchanged for handoff rendering. Keep the reserved-conflict and missing-value coverage green. -- deterministic, offline, fake-CLI proof of every AC. -- include the I/O matrix edge cases as unit tests.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` -- update the story key's status. -- tracking fidelity.

**Acceptance Criteria:** (system-level; per-scenario transport/exit behavior is covered by the I/O matrix above and its unit tests)
- Given a fresh `run --cwd <abs>` with no identity flag, when the adapter spawns `claude`, then the argv carries no `--resume`, `--session-id`, or `--continue` — Story 1.3 behavior is unregressed.
- Given a resumable exit-`0` native JSON result containing `session_id`, when the skill presents it, then it surfaces that exact identifier and the directly usable `claude --resume <session_id>` command without altering the native payload.
- Given the offline fake-CLI suite, when it runs on the active runtime and on exact Node 24.11.0, then all prior tests plus the new resume/fresh-id/isolation/unknown-id/handoff tests pass deterministically with no real login or model call.

## Spec Change Log

## Review Triage Log

### 2026-07-15 — Review pass
- intent_gap: 0
- bad_spec: 0
- patch: 3: (high 0, medium 1, low 2)
- defer: 0
- reject: 9
- addressed_findings:
  - `[low]` `[patch]` Adapter `run` usage synopsis omitted the now-live `--resume`/`--session-id`; updated the `failInput` string to include them.
  - `[low]` `[patch]` SKILL.md section heading stayed "Fresh foreground run" while README was updated; renamed to "Fresh or resumed foreground run" and updated the locked discovery test.
  - `[medium]` `[patch]` No test pinned the spec's identity-flag-before-native-options ordering (empty native options made both orders equal); added `--resume`/`--session-id` combined with `-- --model opus` full-argv order assertions.

## Design Notes

Frozen resume/fresh-id native argv shape (extends the Story 1.3 contract):

```text
claude -p --input-format text --output-format json \
  [--resume <id> | --session-id <uuid>] [--no-session-persistence] \
  <native-options...> -- <task-as-one-argv-element>
```

- Only one identity flag is ever emitted; `parseRunArguments` already guarantees `--resume` and `--session-id` are mutually exclusive. `--ephemeral`+`--resume` is rejected, so `--resume` never coexists with `--no-session-persistence`; `--session-id`+`--ephemeral` is permitted and Claude decides its meaning.
- Identity value is opaque: the adapter never validates UUID/id shape. Unknown/unusable ids surface as Claude's own native error and exit — the adapter's byte-for-byte pass-through already covers this, so no new adapter branch is needed.
- Handoff is presentation-only: the adapter keeps streaming native stdout via `stdio: inherit` and never parses JSON. The skill reads `session_id` from the exit-`0` result for the `claude --resume <session_id>` handoff.

## Verification

**Commands:**
- `node --test plugins/claude-code/tests/claude-adapter.test.mjs` -- expected: all tests pass on the active runtime.
- `~/.local/share/mise/installs/node/24.11.0/bin/node --test plugins/claude-code/tests/claude-adapter.test.mjs` (or the exact-24.11.0 node available on this machine) -- expected: all tests pass on the release floor.
- `node --check plugins/claude-code/scripts/claude-adapter.mjs` -- expected: exit 0.
- `python3 "${CODEX_HOME:-$HOME/.codex}/skills/.system/plugin-creator/scripts/validate_plugin.py" plugins/claude-code` -- expected: exit 0.
- `git diff --check` -- expected: no whitespace errors.

**Manual checks (if no CLI):**
- Live authenticated resume smoke test (fresh → capture `session_id` → `run --resume <id>` continues that context) is deferred to explicit release acceptance; do not run a real model call while native auth is logged out.

## Auto Run Result

Status: done

**Summary:** Enabled exact-session continuation on the foreground `run` path. `--resume <id>` and `--session-id <uuid>` are now live (their Story-1.3 "not available until Story 1.4" guard removed) and map to exactly one native identity flag placed after `--output-format json` and before `--no-session-persistence`/native pass-through/`--`/task. All Story 1.3 invariants are preserved. Handoff is presentation-only: the adapter still streams native JSON unchanged, and the skill/README now instruct Codex to surface the exact `session_id` and a directly usable `claude --resume <session_id>` command on exit `0`.

**Files changed:**
- `plugins/claude-code/scripts/claude-adapter.mjs` — removed the resume/session-id unavailability guard; return `resume`/`sessionId` from `parseRunArguments`; insert one identity flag in `runForeground`; updated the `run` usage synopsis.
- `plugins/claude-code/skills/invoke-claude/SKILL.md` — documented `--resume`/`--session-id`, mutual exclusion, `--ephemeral`+`--resume` conflict, and the `session_id` handoff rule; renamed the section heading and narrowed the "later stories" line.
- `README.md` — mirrored the resume/session-id/handoff documentation and narrowed the "unavailable at this boundary" line.
- `plugins/claude-code/tests/claude-adapter.test.mjs` — enabled-behavior tests for resume/fresh-id transport, identity-before-native ordering, two-session isolation, unknown-id native-failure preservation, and exit-0 `session_id` handoff passthrough; only `--background` remains gated.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — story flipped to `done`.
- `_bmad-output/implementation-artifacts/epic-1-context.md` — compiled epic-1 planning context (new).

**Review findings:** 3 patches applied (1 medium: added the identity-ordering test; 2 low: stale usage synopsis, SKILL heading consistency). 0 intent gaps, 0 bad-spec loopbacks, 0 deferred, 9 rejected as noise/by-design/already-covered.

**Verification:**
- `node --check claude-adapter.mjs` → exit 0.
- `node --test` suite on active v25.6.1 → 27/27 pass.
- exact Node 24.11.0 (installed via mise for the release floor) `node --test` → 27/27 pass.
- `validate_plugin.py plugins/claude-code` → passed.
- `git diff --check` → no whitespace errors.

**Residual risks:**
- Live authenticated resume smoke test (fresh → capture `session_id` → `run --resume <id>` continues that context) is deferred to explicit release acceptance; native auth is logged out, so no real model call was made. Offline coverage proves the exact `--resume <id>` argv reaches Claude and native errors/exits are preserved, but not live context reflection.
- `followup_review_recommended: false` — fixes were localized doc/test patches with no runtime-behavior change.
