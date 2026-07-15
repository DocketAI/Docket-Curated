---
title: 'Story 1.5: Launch and Observe Background Sessions'
type: 'feature'
created: '2026-07-15'
baseline_revision: '0bfaf23b86fa71ff17212e2ca275bccf5757852c'
final_revision: '71b38b51395b1400241551f2dcaaab9574dee1e4'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-1-4-continue-and-hand-off-exact-sessions.md'
  - '{project-root}/_bmad-output/specs/spec-codex-invoke-claude-plugin/lifecycle-contracts.md'
warnings: [oversized]
---

<intent-contract>

## Intent

**Problem:** The adapter can only run foreground sessions. `--background` is parsed but rejected with a "not available until Story 1.5" error, and there is no way to launch async work or inspect a running background job by its native short `id`. A Calling Codex Agent therefore cannot delegate long-running work without blocking, and cannot observe a background session's state or recent output.

**Approach:** Enable `run --background` to launch native `claude --bg` (task on stdin, passed as one positional argv element, no print/input-format/output-format/ephemeral flags). Add a `status --cwd <cwd> <id>` command that reads `claude agents --json --all --cwd <cwd>` and returns only the entry whose `id` exactly equals the supplied id, or a `not-found` diagnostic. Add an `agents logs <id>` sub-command that routes to native `claude logs <id>`, streaming its output unchanged. Every state/output/truncation presentation rule stays a skill-presentation concern; the adapter never parses, maps, or invents lifecycle state.

## Boundaries & Constraints

**Always:**
- Background `run` emits native argv `--bg [--resume <id> | --session-id <uuid>] <native-options...> -- <task>`: `claude --bg`, then at most one caller-supplied identity flag (byte-for-byte, same uniform construction as foreground), then non-conflicting native pass-through, then `--`, then the single task argument. No `-p`, `--input-format`, `--output-format`, or `--no-session-persistence` is ever added for background.
- `status --cwd <abs> <id>` spawns exactly `claude agents --json --all --cwd <abs>` with `shell: false` and that cwd; parses its stdout as JSON; returns the one entry whose `.id` strictly equals `<id>` as unaltered JSON on exit `0`, preserving native `state`, process `status`, and `waitingFor` fields without any Plugin-specific mapping.
- When no entry's `.id` exactly equals `<id>`, `status` emits exactly `{"status":"not-found","ref":"<id>"}` and exits `1` — inventing no lifecycle state or result.
- `agents logs <id>` spawns native `claude logs <id>` with inherited stdio and preserves native stdout, stderr, and exit code byte-for-byte.
- Preserve every prior invariant: foreground `run` unchanged; `--ephemeral`+`--background` still rejected before spawn; the AD-4 closed conflict set still rejects reserved tokens appearing as native pass-through after `--`; native stdout/stderr/exit preserved with `shell: false`; task read once from stdin, never truncated or shell-evaluated.
- The skill/README present state semantics: `working`/`blocked` logs are non-final (with `waitingFor` when present); `done` exposes native final output plus attach/resume info; `failed`/`stopped` preserve native failure evidence and partial logs marked non-final while retaining attach/resume info; a `PARTIAL OUTPUT` label is added only on an explicit native/host truncation signal; launch output is never presented as task completion.

**Block If:**
- The intent requires the adapter to select, rank, or infer a background session by name, Session Identifier, prefix, recency, or current row when no exact `id` matches — it must not; if such a requirement surfaces, HALT.

**Never:**
- Never add print/output-format/ephemeral flags to a background launch, and never present `claude --bg` launch success as task completion (skill concern).
- Never enable `agents attach`, `agents stop`, or the bare `agents --cwd` native view — those arrive in Story 1.6. Leave explicit "not available until Story 1.6" guards.
- Never parse, wrap, reserialize, map, or invent Claude lifecycle state, truncation, or output; `status` returns the native entry verbatim and `logs` streams native output unchanged.
- Never add a Plugin session/job store, state file, dependency, helper module, or second test file.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Background launch | `run --cwd <abs> --background`, task on stdin | native argv `--bg -- <task>`; native launch stdout + short `id` and exit preserved | No error expected |
| Background pass-through | `run --cwd <abs> --background -- --model opus`, task on stdin | native argv `--bg --model opus -- <task>`; no print/format/persistence flags added | No error expected |
| Background + identity | `run --cwd <abs> --background --resume S1` | native argv `--bg --resume S1 -- <task>`; identity flag before native options | No error expected |
| Ephemeral + background | `run --cwd <abs> --ephemeral --background` | exit `2` before spawn, both options named | Pre-spawn input error |
| Status exact match | `status --cwd <abs> ID2`, agents list has ID1/ID2/ID3 | spawns `agents --json --all --cwd <abs>`; stdout is ID2 entry verbatim; exit `0` | No error expected |
| Status not-found | `status --cwd <abs> NOPE`, list has other ids/names/prefixes | stdout exactly `{"status":"not-found","ref":"NOPE"}`; exit `1` | Diagnostic negative |
| Status native failure | `agents --json --all` exits nonzero or emits non-JSON | native stderr/stdout preserved; exit `1`; no invented entry | Native error preserved |
| Status bad grammar | `status <id>` (no `--cwd`), or missing id, or extra args | exit `2`, stderr diagnostic, Claude not spawned | Pre-spawn input error |
| Agents logs | `agents logs ID2` | spawns `claude logs ID2`; native recent output + exit preserved unchanged | Native error preserved |
| Agents 1.6-gated | `agents attach ID`, `agents stop ID`, or `agents --cwd <abs>` | exit `2`, stderr names Story 1.6; Claude not spawned | Pre-spawn input error |

</intent-contract>

## Code Map

- `plugins/claude-code/scripts/claude-adapter.mjs` -- `parseRunArguments` gates `--background` (lines ~148-151); remove the gate and return `background`. `runForeground` (lines ~422-487) holds the task-read + spawn-and-exit logic to share. Add `runBackground`, `parseStatusArguments`/`runStatus`, and an `agents` dispatcher; extend the bottom command switch (lines ~489-500).
- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- add the background/observe recipe (launch, status, logs, state semantics); narrow the "later stories" line to attach/stop, consultation, review, write, concurrency.
- `README.md` -- mirror background launch/status/logs docs; narrow the "unavailable at this story boundary" line (line 66) and update the summary line (line 5).
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- one-file fake-CLI suite. Update the `["status"]` "unknown command" case (now a real command), the `--background` future-option test (now live → gate `agents attach/stop/view` for 1.6), and the SKILL.md/README exact-content assertions. Add launch/pass-through/identity/status-match/not-found/native-failure/grammar/logs/1.6-gate coverage and two-simultaneous-id isolation.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` -- flip `1-5-launch-and-observe-background-sessions` from `backlog` to its worked status.

## Tasks & Acceptance

**Execution:**
- `plugins/claude-code/scripts/claude-adapter.mjs` -- in `parseRunArguments`, remove the `--background is not available until Story 1.5` block and return `background` in the parsed options (keep the `--ephemeral`+`--background` conflict and all other checks). Extract the shared task-read and spawn-and-preserve-exit logic out of `runForeground` (behavior identical) so both `runForeground` and a new `runBackground` reuse it; `runBackground` builds argv `["--bg", ...identityFlag, ...nativeOptions, "--", task]`. Add `parseStatusArguments` (exactly `--cwd <abs> <id>`, validate cwd, non-empty id) and `runStatus` (spawn `agents --json --all --cwd <cwd>` captured; on native failure preserve output and exit `1`; parse JSON array of entries; exact `.id` match → emit entry verbatim exit `0`; else emit `{"status":"not-found","ref":"<id>"}` exit `1`). Add an `agents` dispatcher: `agents logs <id>` → spawn `claude logs <id>` streaming/inherited; `agents attach|stop <id>` and bare `agents --cwd ...` → `failInput` naming Story 1.6. Extend the command switch to route `status` and `agents`, and update the empty-command usage string. -- adds the full background surface for this story while gating 1.6.
- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- add a background section: `run --background` launches `claude --bg` and returns native launch info + short `id` (never presented as completion); `status --cwd <cwd> <id>` returns the exact native entry or `not-found`; `agents logs <id>` retrieves native recent logs; document the per-state final/non-final presentation, `waitingFor`, attach/resume info, and the explicit-signal-only `PARTIAL OUTPUT` rule; narrow the closing "later stories" line to attach/stop lifecycle, consultation, review, write delegation, and concurrency. -- makes async delegation and observation usable by Codex.
- `README.md` -- mirror the background launch/status/logs documentation and per-state presentation; narrow the "unavailable at this story boundary" line to attach/stop, consultation, review, write, concurrency; update the top summary sentence. -- keeps user docs truthful.
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- update the SKILL.md and README exact/`match` assertions to the new content; change the `["status"]` unknown-command case to a still-unknown token; replace the `--background` future-option assertion with `agents attach`/`agents stop`/`agents --cwd` 1.6 gates; keep `--ephemeral`+`--background` exiting `2`. Add tests: background launch argv `--bg -- <task>` with native launch/exit preserved; background native pass-through order; background identity-flag placement; status exact-match returns the entry verbatim; status `not-found` emits exactly `{"status":"not-found","ref":"<id>"}` exit `1` even when names/prefixes/newer ids exist; status native-failure preservation; status grammar errors exit `2` with no spawn; `agents logs <id>` routes to `claude logs <id>` preserving output/exit; two simultaneous background ids each resolve to only their own entry with no cross-contamination. -- deterministic offline fake-CLI proof of every AC and I/O row.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` -- update the story key's status. -- tracking fidelity.

**Acceptance Criteria:** (system-level; per-scenario transport/exit behavior is covered by the I/O matrix and its unit tests)
- Given a ready setup and a task on stdin, when `run --background` executes, then native `claude --bg` receives the task as one positional argv element with no print/input-format/output-format/ephemeral flag, and the native launch output and short `id` are preserved unchanged.
- Given `status --cwd <abs> <id>` and a native agents list, when exactly one entry's `id` equals `<id>`, then that entry's native `state`/`status`/`waitingFor` are returned verbatim on exit `0`; when none matches, then only `{"status":"not-found","ref":"<id>"}` is returned on exit `1`.
- Given two simultaneous background ids, when each is queried via `status` (and its logs via `agents logs`), then no state, output, or identity crosses between the two sessions.
- Given the offline fake-CLI suite, when it runs on the active runtime and on exact Node 24.11.0, then all prior tests plus the new background/status/logs/isolation tests pass deterministically with no real login or model call.

## Spec Change Log

## Review Triage Log

### 2026-07-15 — Review pass
- intent_gap: 0
- bad_spec: 0
- patch: 6: (high 0, medium 0, low 6)
- defer: 0
- reject: 10
- addressed_findings:
  - `[low]` `[patch]` `runStatus` crashed with `TypeError` if `claude agents --json --all` returned an array containing a `null` element; guarded the find predicate (`e && e.id === id`) and added a null-entry-tolerance test.
  - `[low]` `[patch]` `runStatus` native-failure/signal path could exit `1` with no output on any channel when native stdout+stderr were both empty; now emits a fallback `claude-adapter:` diagnostic via the existing `nativeError` helper (both the nonzero-exit and unparseable-JSON branches), with a test.
  - `[low]` `[patch]` Background flag-exclusion assertions checked the test's own `bgArgs` fixture instead of the real spawned argv; repointed them at `calls[0]` and added a `--no-session-persistence` exclusion assertion.
  - `[low]` `[patch]` No test paired `run --background` with invalid stdin, leaving `runBackground`'s null-task guard unverified; added empty/whitespace/NUL `--background` cases to the grammar-validation test.
  - `[low]` `[patch]` `agents` grammar-error and unknown-sub-command paths (bare `agents`, `agents logs` with missing/extra id, `agents bogus`) were untested; added a coverage block asserting exit `2` with no spawn.
  - `[low]` `[patch]` Reverted an incidental out-of-scope edit that flipped a foreground test fixture's curly `“Unicode”` quotes to straight quotes, restoring the original Unicode-in-task coverage.
- rejected (notable):
  - The strongest reviewer claim — "`--ephemeral`+`--background` rejection was removed" (raised 3×, one as a blocker) — is a false positive from diff-only information asymmetry: the check lives at `claude-adapter.mjs:142-144`, before the diff hunk, and is exercised by the passing `invalid option combinations` test.
  - `agents logs` using `process.cwd()`, non-JSON native stdout on failure, whitespace-only ids, and the bare-`agents` "view" message were rejected as faithful to the frozen lifecycle contract (grammar omits `--cwd` for logs; preserve-native-output; opaque-id; bare `agents` *is* the native view).
  - Intent-alignment's observation that the never-present-as-completion / non-final-marking / `PARTIAL OUTPUT` ACs are documented (SKILL.md, exact-match locked) rather than runtime-tested was rejected: the intent itself assigns presentation/marking to the skill layer, the adapter is a stateless pass-through with no per-state branch to test, and this matches the accepted Story 1.4 precedent.

## Design Notes

Frozen native argv shapes (extend the Story 1.3/1.4 contract):

```text
# background launch
claude --bg [--resume <id> | --session-id <uuid>] <native-options...> -- <task>
# status lookup (captured, parsed)
claude agents --json --all --cwd <abs>
# logs passthrough (streamed)
claude logs <id>
```

- **Identity flags on background:** the grammar (`[--background] [--resume|--session-id]`) permits identity with background, and `parseRunArguments` already parses/validates them uniformly. Background emits the same one-flag `identityFlag` array as foreground — dropping a caller-supplied flag would silently alter intent, and it is not in the invalid-combination set, so it cannot be rejected. If native `claude --bg` rejects it, that native error is preserved. No new branch is needed.
- **status is capture-and-select, not transform:** it reuses the captured-stdout spawn path (like the readiness probes), finds the entry by strict `.id ===`, and emits it verbatim. No field is renamed, defaulted, or mapped. `not-found` is a fixed two-key object; native failure (nonzero exit or non-JSON stdout) preserves native output and exits `1`.
- **logs and background launch are pass-through pipes:** they inherit stdio and let native stdout/stderr/exit flow unchanged, exactly like `runForeground`. All "non-final"/"PARTIAL OUTPUT"/attach-resume framing is skill-presentation reading the state from `status`, never adapter logic.
- **Agents shape assumption:** the adapter treats `claude agents --json --all` stdout as a JSON array of entry objects each carrying `id`. If the live shape differs, that surfaces at release acceptance (see residual risk) — offline tests pin the documented array shape.

## Verification

**Commands:**
- `node --test plugins/claude-code/tests/claude-adapter.test.mjs` -- expected: all tests pass on the active runtime.
- `~/.local/share/mise/installs/node/24.11.0/bin/node --test plugins/claude-code/tests/claude-adapter.test.mjs` (or the exact-24.11.0 node available on this machine) -- expected: all tests pass on the release floor.
- `node --check plugins/claude-code/scripts/claude-adapter.mjs` -- expected: exit 0.
- `python3 "${CODEX_HOME:-$HOME/.codex}/skills/.system/plugin-creator/scripts/validate_plugin.py" plugins/claude-code` -- expected: exit 0.
- `git diff --check` -- expected: no whitespace errors.

**Manual checks (if no CLI):**
- Live authenticated background smoke test (launch `run --background` → capture short `id` → `status` reports a native state → `agents logs <id>` shows output) is deferred to explicit release acceptance; do not launch a real background model call while native auth is logged out. The live `claude agents --json --all` output shape is confirmed there.

## Auto Run Result

Status: done

**Summary:** Added the background session surface to the stateless adapter. `run --background` is now live (its Story-1.5 gate removed) and launches native `claude --bg [--resume|--session-id] <native-opts> -- <task>` with no print/input-format/output-format/ephemeral flags; the task-read and spawn-and-preserve-exit logic was factored into shared `readTask`/`spawnInherited` helpers so foreground behavior is unchanged. A new `status --cwd <cwd> <id>` command reads `claude agents --json --all --cwd <cwd>`, returns the exact `.id`-matched entry verbatim on exit `0` or `{"status":"not-found","ref":"<id>"}` on exit `1`, and preserves native output on native failure. A new `agents logs <id>` sub-command streams `claude logs <id>` unchanged, with `agents attach`/`agents stop`/bare `agents` view gated to Story 1.6. All state/final-marking/`PARTIAL OUTPUT` framing stays skill-presentation, documented in SKILL.md and README.

**Files changed:**
- `plugins/claude-code/scripts/claude-adapter.mjs` — removed the `--background` gate; extracted `readTask`/`spawnInherited`; added `runBackground`, `parseStatusArguments`/`runStatus` (with null-entry guard and empty-output fallback diagnostic), and the `runAgents` dispatcher; extended the command switch and empty-command usage.
- `plugins/claude-code/skills/invoke-claude/SKILL.md` — added the background launch/status/logs recipe and per-state presentation rules; narrowed the "later stories" line to attach/stop (1.6) and beyond.
- `README.md` — mirrored the background docs; narrowed the "unavailable at this boundary" line and updated the summary sentence.
- `plugins/claude-code/tests/claude-adapter.test.mjs` — enabled-behavior tests for background launch/pass-through/identity, status match/not-found/native-failure/grammar/null-entry, `agents logs` routing and grammar, `--background` invalid-stdin, two-simultaneous-id isolation, and the updated SKILL.md/README content assertions; only `agents` lifecycle remains gated.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — story flipped to `done`.

**Review findings:** 6 low patches applied (2 adapter-hardening: null-array-element guard + empty-output diagnostic; 3 test-quality/coverage: real flag-exclusion asserts, `--background` invalid-stdin cases, `agents` grammar coverage; 1 revert of an incidental out-of-scope quote edit). 0 intent gaps, 0 bad-spec loopbacks, 0 deferred, 10 rejected — including a 3×-raised false-positive "blocker" (the `--ephemeral`+`--background` check is intact at `claude-adapter.mjs:142-144`, outside the diff hunk, and passing its test).

**Verification:**
- `node --check claude-adapter.mjs` → exit 0.
- `node --test` suite on the active runtime → 38/38 pass.
- exact Node 24.11.0 `node --test` → 38/38 pass.
- `validate_plugin.py plugins/claude-code` → passed.
- `git diff --check` → no whitespace errors.

**Residual risks:**
- Live authenticated background smoke test is deferred to explicit release acceptance (native auth is logged out); no real background model call was made. Offline coverage proves the `--bg` argv reaches Claude, exact `.id` selection, `not-found`, native-failure preservation, and logs routing, but not live async execution or the real `claude agents --json --all` payload shape.
- The adapter assumes `claude agents --json --all` emits a JSON array of entry objects each carrying `id`. If the live shape differs, `status` reports its native failure path (preserved output, exit `1`); the real shape is confirmed at release acceptance.
- `followup_review_recommended: false` — all fixes were localized low-severity hardening/test patches with no change to happy-path adapter behavior.
