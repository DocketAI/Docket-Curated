---
title: 'Story 1.6: Attach to and Stop Background Sessions'
type: 'feature'
created: '2026-07-15'
baseline_revision: '181bbc9400b60bae26043f5d1988a25f8e941742'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
final_revision: '9f33bd237121fffda6a982fed956844f42fe7789'
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-1-context.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-1-5-launch-and-observe-background-sessions.md'
  - '{project-root}/_bmad-output/specs/spec-codex-invoke-claude-plugin/lifecycle-contracts.md'
warnings: [oversized]
---

<intent-contract>

## Intent

**Problem:** The adapter can launch and observe background sessions but cannot act on them. `agents attach <id>`, `agents stop <id>`, and the bare `agents --cwd <cwd>` native view are all still hard-gated with "not available until Story 1.6" errors. A Calling Codex Agent therefore cannot intervene in async work — it cannot open a session's interactive view, attach to a running session, or stop one — completing the epic's background lifecycle.

**Approach:** Un-gate the three sub-commands as thin native pass-throughs, siblings of the existing `agents logs <id>`: `agents attach <id>` → `claude attach <id>` (interactive terminal I/O), `agents stop <id>` → `claude stop <id>` (native output/exit preserved), and `agents --cwd <abs>` → `claude agents --cwd <abs>` (interactive native view scoped to that cwd). The adapter stays stateless and invents no lifecycle state. The pre-stop state confirmation, terminal-state no-op, post-stop verification, and not-found-before-invoke guard are **skill-orchestration recipes** composing the existing `status --cwd <cwd> <id>` command with the new actions — exactly the Story 1.5 division of labor (adapter = pass-through; skill = state reading/presentation). The AD-2 grammar gives `attach`/`stop` a bare `<id>` with no `--cwd`, so the adapter cannot and does not run its own state lookup for them.

## Boundaries & Constraints

**Always:**
- `agents attach <id>` spawns native `claude attach <id>` with `shell: false`, inherited stdout/stderr **and inherited stdin** (interactive terminal I/O), preserving native exit status byte-for-byte.
- `agents stop <id>` spawns native `claude stop <id>` with `shell: false`, inherited stdout/stderr and ignored stdin, preserving native stdout, stderr, and exit status unchanged.
- `agents --cwd <abs>` validates `<abs>` (absolute, existing directory) then spawns native `claude agents --cwd <abs>` scoped to that cwd with `shell: false` and inherited terminal I/O (stdin inherited); it never scrapes, reinterprets, or automates the native UI.
- `attach`/`stop`/`logs` share one uniform sub-command dispatch: the native command name equals the sub-command name, argv is exactly `[<sub-command>, <id>]`, and `logs`/`stop` keep stdin ignored while `attach` inherits stdin. `logs` behavior stays byte-for-byte identical to Story 1.5.
- Grammar validation before any spawn: `agents attach|stop|logs <id>` requires exactly one non-empty `<id>` (missing, empty, or extra tokens → exit `2`, no spawn); `agents --cwd <abs>` requires exactly `--cwd` plus one valid absolute existing dir (else exit `2`, no spawn); bare `agents` with no tokens → exit `2`, no spawn; an unknown sub-command → exit `2`, no spawn.
- The skill/README document the stop orchestration recipe: before `agents stop`, run `status --cwd <cwd> <id>` to confirm the exact native state; if `not-found`, report not-found and do **not** invoke stop; if the native entry reports a terminal state (`done`, `failed`, or `stopped`), report the unchanged state as a clear no-op and do **not** invoke stop; only for an active state (`working`/`blocked`) invoke `agents stop <id>`, then rerun `status --cwd <cwd> <id>` to report the resulting native state. Attach follows the same not-found guard: confirm existence via `status` before invoking attach so an absent id yields not-found without acting on another session.
- Preserve every prior invariant: `check`, foreground `run`, background `run`, `status`, and `agents logs` are unchanged; the AD-4 closed conflict set, `--ephemeral`+`--background` and other invalid combinations, `shell: false`, stdin-task-read-once, and native output/exit preservation all still hold.

**Block If:**
- The intent requires the adapter to select, rank, or infer a background session by name, Session Identifier, prefix, recency, or current row when no exact `id` matches for attach or stop — it must not. If such a requirement surfaces, HALT.
- The intent requires the adapter itself (not the skill) to branch on lifecycle state to decide whether to stop, or to run its own cwd-scoped `agents --json` lookup inside `agents stop`/`agents attach` — the frozen AD-2 grammar gives those sub-commands no `--cwd`, so this is not implementable as specified. If such a requirement is asserted as mandatory adapter behavior, HALT.

**Never:**
- Never map, wrap, reserialize, or invent Claude lifecycle state, truncation, or output; attach/stop/view stream native output unchanged.
- Never invoke native stop against a session whose exact `id` was not first confirmed (skill guard), and never stop a `done`/`failed`/`stopped` entry (skill no-op).
- Never add a `--cwd` flag to `agents attach|stop|logs`, and never enable a bare `agents` (no `--cwd`) view.
- Never add a Plugin session/job store, state file, dependency, helper module, or second test file.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Attach routes | `agents attach ID2` | spawns `claude attach ID2` with inherited stdin/stdout/stderr; native exit preserved | Native error preserved |
| Stop routes | `agents stop ID2` | spawns `claude stop ID2`; native stdout/stderr/exit preserved | Native error preserved |
| View routes | `agents --cwd <abs>` | validates cwd; spawns `claude agents --cwd <abs>` scoped to `<abs>`, interactive | No error expected |
| Attach/stop native failure | `claude attach|stop <id>` exits nonzero | native stderr/stdout and nonzero exit preserved; no success synthesized | Native error preserved |
| Attach/stop/logs grammar | missing id, empty id, or extra id token | exit `2`, stderr diagnostic, Claude not spawned | Pre-spawn input error |
| View grammar | `agents --cwd` (no path), `agents --cwd relative`, `agents --cwd <missing>` | exit `2`, stderr diagnostic, Claude not spawned | Pre-spawn input error |
| Bare/unknown agents | `agents` (no tokens), `agents bogus` | exit `2`, stderr diagnostic, Claude not spawned | Pre-spawn input error |
| Two-session isolation | `agents attach ID1` / `agents stop ID1` while ID2 also active | native argv carries only `ID1`; ID2 never referenced | No error expected |

</intent-contract>

## Code Map

- `plugins/claude-code/scripts/claude-adapter.mjs` -- `runAgents` (lines ~559-582) holds the three Story-1.6 gates to remove: bare/`--cwd` view gate (~560-562), `attach` gate (~573-576), `stop` gate (~577-580). Replace with: a `--cwd` view branch (validate cwd, spawn `["agents", "--cwd", cwd]` with inherited stdin) and a unified `logs|attach|stop` sub-command branch (`[sub, id]`, `attach` inherits stdin). `spawnInherited` (lines ~448-478) currently hardcodes `stdio: ["ignore", "inherit", "inherit"]`; add an optional stdin-mode parameter (default `"ignore"`) so `attach` and the view pass `"inherit"`. Command switch (~597-598) already routes `agents` to `runAgents` — unchanged.
- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- replace the closing "Attach, stop, ... added by Story 1.6" line with an attach/stop/view lifecycle section (routing, the stop state-check/no-op/post-stop-verify recipe, the attach not-found guard, the view's no-UI-automation rule); narrow the trailing "later stories" line to consultation, review, write delegation, and concurrency.
- `README.md` -- mirror the attach/stop/view docs and the stop orchestration recipe; narrow the "unavailable at this story boundary" line (line 94) to consultation/review/write/concurrency; update the top summary sentence (line 5).
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- remove/replace the `agents 1.6-gated sub-commands` test (attach/stop/view now route); update the README `Attach and stop lifecycle.*remain unavailable` assertion and the exact SKILL.md content string to the new content. Add: attach routing + native-failure; stop routing + native-failure; view routing (cwd-scoped) + view grammar errors; attach/stop grammar errors; two-session attach/stop isolation. Keep the existing `agents grammar and unknown sub-commands` invalid cases (`["agents"]`, `["agents","logs"]`, etc.) passing.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` -- flip `1-6-attach-to-and-stop-background-sessions` from `backlog` to its worked status.

## Tasks & Acceptance

**Execution:**
- `plugins/claude-code/scripts/claude-adapter.mjs` -- add an optional `stdin = "ignore"` parameter to `spawnInherited` and use it as `stdio[0]`. Rewrite `runAgents`: bare `agents` (no tokens) → `failInput` (exit 2); `agents --cwd <abs>` → require exactly two tokens with a valid absolute existing dir (`validateCwd`), then `spawnInherited(["agents", "--cwd", cwd], cwd, "inherit")`; `agents <logs|attach|stop> <id>` → require exactly one non-empty id, then `spawnInherited([sub, id], process.cwd(), sub === "attach" ? "inherit" : "ignore")`; any other sub-command → `failInput`. Remove all three Story-1.6 gates. Leave `check`/`run`/`status`/`logs` behavior byte-for-byte unchanged. -- completes the background lifecycle surface as native pass-throughs.
- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- add a lifecycle section documenting: `agents attach <id>` → `claude attach <id>` (interactive, native exit preserved) with a preceding `status` not-found guard; `agents stop <id>` → `claude stop <id>` with the full recipe (confirm exact state via `status` first; not-found → report, do not stop; `done`/`failed`/`stopped` → report unchanged terminal state as a clear no-op, do not stop; `working`/`blocked` → stop then rerun `status` to report the resulting state); `agents --cwd <cwd>` opens the native agent view scoped to that cwd with no UI scraping/automation. Narrow the closing line to consultation, review, write delegation, and concurrency. -- makes intervention usable by Codex while keeping state reading in the skill layer. -- must keep frontmatter to exactly `name` and `description`.
- `README.md` -- mirror the attach/stop/view documentation and the stop orchestration recipe; narrow the "unavailable at this story boundary" line to consultation/review/write/concurrency; update the top summary sentence to state attach/stop lifecycle is now provided. -- keeps user docs truthful.
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- replace the exact SKILL.md content assertion and the README `Attach and stop lifecycle.*remain unavailable` assertion with the new content; delete the `agents 1.6-gated sub-commands` test. Add fake-CLI tests: `agents attach <id>` routes to `claude attach <id>` preserving output/exit (and a native-failure case); `agents stop <id>` routes to `claude stop <id>` preserving output/exit (and a native-failure case); `agents --cwd <abs>` routes to `claude agents --cwd <abs>` with the child cwd equal to `<abs>`; view grammar errors (`--cwd` missing path, relative, non-existent) exit `2` with no spawn; attach/stop grammar errors (missing/empty/extra id) exit `2` with no spawn; two-session isolation — `agents attach ID1`/`agents stop ID1` argv carries only `ID1` and never `ID2`. Keep the `agents grammar and unknown sub-commands` invalid cases passing. -- deterministic offline proof of every AC and I/O row.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` -- update the story key's status. -- tracking fidelity.

**Acceptance Criteria:** (system-level; per-command transport/exit behavior is covered by the I/O matrix and its unit tests)
- Given an explicit background `id`, when `agents attach <id>` executes, then native `claude attach <id>` runs with inherited terminal I/O and its native exit status and terminal behavior are preserved.
- Given a valid terminal and `agents --cwd <cwd>`, when it executes, then the native Claude agent view opens scoped to that cwd and the Plugin neither scrapes nor automates undocumented UI behavior; a missing/invalid `--cwd` exits `2` before spawn.
- Given an attach or stop request without an exact background `id` (missing/empty/extra token), when the adapter validates it, then it exits `2` before invoking Claude and never selects by name, Session Identifier, prefix, recency, or current row.
- Given a `working` or `blocked` session, when the documented stop recipe runs, then the skill confirms the exact native state via `status`, invokes `claude stop <id>`, and reruns `status` to report the resulting native state; given a `done`/`failed`/`stopped` session, native stop is not invoked and the unchanged state is returned as a clear no-op; given an absent `id`, the recipe returns `not-found` (from `status`) without invoking attach or stop against another session.
- Given native attach or stop fails after invocation, when control returns, then native stdout, stderr, and exit status remain available and no success state is synthesized.
- Given two active background sessions, when one is attached to or stopped, then only the exact supplied `id` appears in the native argv and the other session is never referenced.
- Given the offline fake-CLI suite on the active runtime and on exact Node 24.11.0, when it exercises view, attach, stop routing, grammar/missing-id, native failure, and two-session isolation, then all prior tests plus the new lifecycle tests pass deterministically with no real login or model call.

## Spec Change Log

## Review Triage Log

### 2026-07-15 — Review pass
- intent_gap: 0
- bad_spec: 0
- patch: 4: (high 0, medium 1, low 3)
- defer: 0
- reject: 10
- addressed_findings:
  - `[low]` `[patch]` `agents attach|stop|logs <id>` accepted a `--`-prefixed token as the id (`!rest[0]` is truthy for `--resume`), letting it reach native `claude` as a flag instead of a positional id — violating AC3's "exits `2` before invoking Claude". Added a `rest[0].startsWith("--")` guard to the shared sub-command branch (root-cause, one guard for all three), matching the foreground identity-value guard, plus `agents attach --resume` / `agents stop --all` rejection tests.
  - `[medium]` `[patch]` The story's core new capability — stdin inheritance for interactive `agents attach` and `agents --cwd` view — was asserted nowhere; flipping `"inherit"`→`"ignore"` left every test green. Added stdin-sentinel assertions: attach and view assert the caller's stdin reaches native claude (`invocations[0].stdin === "<sentinel>"`), stop asserts stdin is ignored (`=== ""`).
  - `[low]` `[patch]` The working directory passed to native for `agents attach`/`stop` was unasserted. Added `invocations[0].cwd === resolve(repoRoot)` assertions to both.
  - `[low]` `[patch]` Added a clarifying comment on the `logs|attach|stop` branch documenting the stateless-pass-through contract (lifecycle protocol lives in the skill; only attach is interactive), addressing the readability/latent-invariant concerns raised by three reviewers.
- rejected (notable):
  - The strongest adversarial claim — "tests assert `result.stdout`/`result.stderr` on inherited-stdio commands, which are always `null`, so they only pass via a fabricated mock" — is a false positive from diff-only information asymmetry: the test's outer `spawnSync(node, adapter, {encoding:"utf8"})` captures the *adapter's* stdout, into which the fake claude's `inherit`ed stdout flows; the assertion is a real end-to-end check, and the shipped Story 1.5 `agents logs` test uses the identical pattern.
  - The intent-alignment auditor's central observation — ACs 3–6/9 read as if the *adapter* enforces the lifecycle protocol (state-gate stop, not-found pre-check), while the diff places that in the skill layer — was rejected on the authority of the intent itself: the binding AD-2 grammar gives `attach`/`stop` a bare `<id>` with **no** `--cwd`, making an adapter-side cwd-scoped state lookup impossible; AC4/AC5 explicitly say "the **skill** confirms the exact native state"; and the shipped Story 1.5 review rejected the identical finding, establishing the stateless-adapter/skill-orchestration division as precedent.
  - Whitespace-only ids (`agents attach "   "`) were rejected as faithful to the opaque-id contract — the identical finding was explicitly rejected in the Story 1.5 review. Whitespace-only `--cwd` paths are already rejected by `validateCwd` (`isAbsolute("  ")` is `false`). `agents --cwd` setting the process cwd to the viewed dir matches the existing `runStatus` pattern. An `attach` TTY guard, doc placeholder shorthand (`<abs>`), the AC-mandated two-session isolation test's "cannot fail by design", and a speculative fake-CLI `readFileSync(0)` fragility were all rejected as out-of-scope, already-correct, or noise.

## Design Notes

Frozen native argv shapes (extend the Story 1.3/1.4/1.5 contract):

```text
# interactive attach (inherited stdin/stdout/stderr)
claude attach <id>
# stop (output/exit preserved, stdin ignored)
claude stop <id>
# native agent view scoped to cwd (interactive)
claude agents --cwd <abs>
```

- **Thin pass-through, not adapter state logic.** The AD-2 grammar is `agents [--cwd <path> | <logs|attach|stop> <bg-id>]` — `attach`/`stop`/`logs` take a bare `<id>` with **no** `--cwd`. The adapter cannot run a cwd-scoped `agents --json --all` lookup for them, so it does not: attach/stop/view are pass-throughs identical in shape to the shipped `agents logs`. This matches the Story 1.5 review's accepted precedent that the adapter is a stateless pass-through and all state reading/presentation is the skill layer's job.
- **Stop orchestration lives in the skill.** "Checks state first / no-op on terminal state / verify after stop / not-found before invoke" is a skill recipe composing the existing `status --cwd <cwd> <id>` (which *does* carry `--cwd`) with `agents stop <id>`. The skill knows the launch cwd; the adapter's `stop` does not need one. The recipe reads the native lifecycle state from the verbatim `status` entry — no field is renamed or mapped, consistent with how Story 1.5's SKILL.md already names `working`/`blocked`/`done`/`failed`/`stopped`.
- **Stdin inheritance is the only new adapter capability.** `attach` and the native `agents --cwd` view are interactive TUIs that need the caller's terminal, so `spawnInherited` gains an optional stdin mode (`"inherit"` for those two, default `"ignore"` everywhere else). Foreground/background `run` keep stdin ignored — they already read the task once via `readFileSync(0)` and must give native Claude EOF; `logs`/`stop` are non-interactive and stay ignored too.
- **View requires `--cwd`.** Bare `agents` (no tokens) stays an input error, matching the AC which always pairs the view with `--cwd <cwd>` and every other cwd-scoped command's explicit-absolute-path rule.

## Verification

**Commands:**
- `node --check plugins/claude-code/scripts/claude-adapter.mjs` -- expected: exit 0.
- `node --test plugins/claude-code/tests/claude-adapter.test.mjs` -- expected: all tests pass on the active runtime.
- `~/.local/share/mise/installs/node/24.11.0/bin/node --test plugins/claude-code/tests/claude-adapter.test.mjs` (or the exact-24.11.0 node available on this machine) -- expected: all tests pass on the release floor.
- `python3 "${CODEX_HOME:-$HOME/.codex}/skills/.system/plugin-creator/scripts/validate_plugin.py" plugins/claude-code` -- expected: exit 0.
- `git diff --check` -- expected: no whitespace errors.

**Manual checks (if no CLI):**
- Live authenticated attach/stop smoke test (launch `run --background` → `status` reports an active state → `agents attach <id>` opens the session → `agents stop <id>` → `status` reports `stopped`) is deferred to explicit release acceptance; do not launch a real background model call while native auth is logged out. The real `claude attach`/`claude stop` terminal behavior is confirmed there.

## Auto Run Result

Status: done

**Summary:** Completed Epic 1's background lifecycle by un-gating the three Story-1.6 sub-commands as stateless native pass-throughs. `agents attach <id>` → `claude attach <id>` with inherited terminal I/O (stdin inherited for interactivity); `agents stop <id>` → `claude stop <id>` with native output/exit preserved (stdin ignored); bare `agents --cwd <abs>` → `claude agents --cwd <abs>` (interactive native view scoped to that cwd). `spawnInherited` gained an optional stdin-mode parameter (default `"ignore"`) so only attach and the view inherit the caller's stdin; foreground/background `run`, `logs`, and `stop` keep stdin ignored. The stop state-check/terminal-no-op/post-stop-verify recipe and the attach/stop not-found guard are skill-orchestration composing the existing `status --cwd <cwd> <id>` command — the adapter invents no lifecycle state, consistent with the frozen AD-2 grammar (which gives attach/stop no `--cwd`) and the shipped Story 1.5 division of labor.

**Files changed:**
- `plugins/claude-code/scripts/claude-adapter.mjs` — added `stdin = "ignore"` param to `spawnInherited`; rewrote `runAgents` to remove all three 1.6 gates and route the `--cwd` view (validated, stdin inherited) and a unified `logs|attach|stop <id>` branch (attach inherits stdin; `--`-prefixed id rejected before spawn); added a stateless-pass-through clarifying comment.
- `plugins/claude-code/skills/invoke-claude/SKILL.md` — added the `## Background session lifecycle` section (attach not-found guard; stop state-check/no-op/post-stop-verify recipe; view no-UI-automation rule); narrowed the closing line to consultation/review/write/concurrency.
- `README.md` — mirrored the attach/stop/view docs and stop recipe; updated the top summary sentence; narrowed the "unavailable at this boundary" line.
- `plugins/claude-code/tests/claude-adapter.test.mjs` — deleted the 1.6-gate test; updated the exact SKILL.md content assertion and README assertions; added attach/stop routing (+ native-failure, stdin/cwd assertions), `--cwd` view routing (+ stdin/cwd), view grammar errors, attach/stop grammar errors (incl. `--`-prefixed id), and two-session attach/stop isolation.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — `1-6-attach-to-and-stop-background-sessions` flipped `backlog` → `done`.

**Review findings:** 4 patches applied (1 medium: stdin-inheritance verification gap on the story's core new capability; 3 low: `--`-prefixed-id flag-injection guard, attach/stop cwd assertions, stateless-pass-through comment). 0 intent gaps, 0 bad-spec loopbacks, 0 deferred, 10 rejected — including a false-positive "fabricated mock" claim (the harness captures real inherited output end-to-end) and the intent-alignment "adapter should enforce lifecycle state" divergence (foreclosed by the binding AD-2 grammar, AC4's explicit "the skill confirms", and Story 1.5 precedent).

**Verification:**
- `node --check claude-adapter.mjs` → exit 0.
- `node --test` suite on the active runtime → 43/43 pass.
- exact Node 24.11.0 `node --test` → 43/43 pass.
- `validate_plugin.py plugins/claude-code` → passed.
- `git diff --check` → no whitespace errors.
- Matrix Test Audit: every I/O row (attach/stop/view routing, native failure, attach/stop/view grammar, bare/unknown agents, two-session isolation) is covered by a test that ran and passed.

**Residual risks:**
- Live authenticated attach/stop/view smoke test is deferred to explicit release acceptance (native auth is logged out); no real interactive session was opened. Offline coverage proves the `attach`/`stop`/`agents --cwd` argv, stdin mode, and cwd reach native claude and that native output/exit are preserved, but not live interactive TUI behavior.
- `attach` and the `--cwd` view inherit the adapter's stdin; in Codex's task-runner context this is the task terminal — expected for interactive TUIs, but a caller invoking the adapter without a usable terminal will get native claude's own non-TTY error rather than an adapter-level diagnostic (rejected as out of scope: the intent requires inherited terminal I/O, not a TTY guard).
- `followup_review_recommended: false` — all fixes were localized low/medium test-hardening and one input-validation guard with no change to happy-path adapter behavior.
