---
baseline_commit: d369c0dc2410928e8c699c8da17c7702de98eb11
---

# Story 1.3: Run Foreground Claude Sessions

Status: done

## Story

As a Calling Codex Agent,
I want to run a fresh Claude task in the foreground with native controls,
so that I receive a complete machine-readable result without losing Claude semantics.

## Acceptance Criteria

1. Given a ready Claude setup, an absolute repository cwd, and a non-empty delegated task on helper stdin, when fresh foreground `run` executes, then it spawns active `claude` with an argv array and `shell: false`, and passes the complete task as one positional argument without evaluation, rewriting, or truncation.
2. Given a foreground invocation, when native argv is constructed, then the adapter enforces `-p --input-format text --output-format json`, runs in the exact cwd, inherits the active environment and Claude configuration, and closes native stdin after consuming helper stdin.
3. Given Claude exits `0`, when foreground work completes, then native stdout is returned byte-for-byte as the final result, leaving Session Identifier, usage metadata, findings, evidence, references, uncertainties, and next steps available without a Plugin envelope or schema rewrite.
4. Given Claude exits nonzero after spawning, when control returns, then native stdout, stderr, and numeric exit status are preserved, and no substitute result or implicit Codex implementation is produced.
5. Given an explicit native, shell, or Codex host truncation signal, when the skill presents the foreground result, then it leaves the native payload unchanged and adds a separate `PARTIAL OUTPUT` label while retaining the exact continuation reference; without an explicit signal it makes no truncation claim.
6. Given an empty/whitespace-only task, NUL-containing task, malformed adapter invocation, invalid cwd, unavailable Story 1.4/1.5 adapter option, duplicate adapter option, or malformed delimiter, when `run` validates input, then it exits `2` with a concise stderr diagnostic before spawning Claude.
7. Given native options after the adapter `--` delimiter, when none conflicts with Plugin Invariants, then every token and spelling passes through unchanged in original order, including explicit model, effort, budget, tool, permission, schema, settings, and permission-bypass choices.
8. Given any reserved lifecycle/output option from AD-4, including a long `--flag=value` form, when pass-through validation runs, then it exits `2` before spawn and reports the exact supplied conflicting token.
9. Given an invalid AD-4 combination, when adapter validation runs, then `--resume` with `--session-id`, `--ephemeral` with `--background`, and `--ephemeral` with `--resume` each exit `2` before spawn and identify both options.
10. Given fresh foreground `run --ephemeral`, when native argv is constructed, then it adds exactly one `--no-session-persistence`; without `--ephemeral` it adds none.
11. Given Claude cannot spawn after the separate readiness gate or terminates without a numeric status, when foreground control returns, then native output already emitted remains intact and the adapter returns an actionable exit-`1` diagnostic without fabricating a Claude result.
12. Given the offline suite, when it exercises task transport, cwd/environment, pass-through, every conflict alias/form, invalid combinations, ephemeral mapping, large output, native success/failure, spawn failure, and explicit/absent truncation signals, then all behavior is deterministic without a real login or model call.

## Tasks / Subtasks

- [x] Task 1: Extend dispatch and fresh-foreground grammar without regressing `check` (AC: 1, 6, 9)
  - [x] Dispatch only `check` and `run`; keep `status` and `agents` unavailable.
  - [x] Accept Story 1.3 grammar `run --cwd <absolute-path> [--ephemeral] [-- <native-options...>]` while recognizing `--background`, `--resume <id>`, and `--session-id <uuid>` only to report invalid combinations or later-story unavailability before spawn.
  - [x] Require `--cwd` first and exactly once; reject duplicate/missing adapter flags, unknown/surplus pre-delimiter tokens, an empty native-options delimiter, or another bare `--` inside native options.
  - [x] Reuse one cwd validator for both commands without changing any Story 1.2 readiness record, probe, timeout, or exit behavior.

- [x] Task 2: Read and validate delegated task stdin exactly once (AC: 1, 6)
  - [x] Validate argv/cwd/conflicts before reading fd `0`; then read helper stdin once as UTF-8 text.
  - [x] Reject empty or whitespace-only input and NUL text with exit `2`; preserve the original accepted string, including leading/trailing whitespace, newlines, Unicode, quotes, backticks, `$()`, and option-looking prefixes.
  - [x] Pass accepted task text as one positional argv element and close/ignore native Claude stdin so Claude cannot consume the helper input a second time.

- [x] Task 3: Enforce Plugin-owned arguments and closed conflicts (AC: 2, 7-10)
  - [x] Construct native argv in deterministic order: `-p`, text input, JSON output, optional `--no-session-persistence`, pass-through native tokens, native `--` terminator, then the single task argument.
  - [x] Scan the exact AD-4 closed conflict set: `-p`, `--print`, `--input-format`, `--output-format`, `--bg`, `--background`, `-c`, `--continue`, `-r`, `--resume`, `--session-id`, `--fork-session`, `--from-pr`, `--no-session-persistence`, `--replay-user-messages`, `--include-partial-messages`, `--include-hook-events`, and `--prompt-suggestions`.
  - [x] Reject exact aliases and long `--flag=value` forms, naming the exact supplied token. Do not expand the conflict set to model, effort, budget, tools, permissions, schema, settings, MCP, bypass, or other native controls.
  - [x] Pass explicit `--dangerously-skip-permissions` or `--permission-mode bypassPermissions` only when caller-supplied; never add bypass.
  - [x] Map `--ephemeral` to exactly one native `--no-session-persistence` and reject all three AD-4 invalid combinations before later-story availability errors.

- [x] Task 4: Preserve foreground process output and termination (AC: 2-5, 11)
  - [x] Use a separate foreground `spawnSync` with `stdio: ["ignore", "inherit", "inherit"]`, inherited environment, exact cwd, argv array, and `shell: false`; do not reuse readiness's 15-second diagnostic timeout.
  - [x] Do not parse, validate, wrap, reserialize, buffer, truncate, or label native JSON; native stdout/stderr stream directly through the adapter.
  - [x] Copy every numeric native exit status exactly. For a pre-spawn error or signal-only termination, emit a concise adapter diagnostic after preserved native output and exit `1`.
  - [x] Do not run `check` internally; the installed skill owns the separate readiness gate.

- [x] Task 5: Add the foreground skill recipe without later work modes (AC: 1-11)
  - [x] After a successful readiness gate, instruct Codex to launch the absolute adapter path with `run --cwd`, write the exact task through the host process API's stdin/input channel, and close EOF; never embed the task in a shell command, `echo`, `printf`, command substitution, or an interpolating heredoc.
  - [x] Document `--ephemeral`, the adapter/native `--` delimiter, policy-neutral pass-through, explicit-only bypass, and native result/exit fidelity.
  - [x] Add the explicit-signal-only `PARTIAL OUTPUT` presentation rule outside unchanged native output; retain exact Session Identifier/resume reference when available.
  - [x] Do not add resume/handoff, background, lifecycle, consultation, review, write, concurrency, selection, coordination, or recursion recipes.

- [x] Task 6: Extend the one-file fake-CLI suite (AC: 1-12)
  - [x] Preserve all 15 readiness/package tests and use the existing PATH-injected fake executable; record fake stdin as well as argv/cwd/environment.
  - [x] Assert fresh success transport with shell metacharacters, Unicode, newlines, leading/trailing whitespace, an option-looking task, exact cwd/env, one task argv element, native stdin EOF, and no readiness probes or shell side effects.
  - [x] Table-test every reserved alias and every long conflict `--flag=value`, all invalid combinations, unavailable future flags, malformed grammar/cwd/task/delimiter, and no-spawn behavior.
  - [x] Assert allowed split/equal native options retain order and spelling, explicit bypass is never implicit, and ephemeral placement is exact.
  - [x] Assert byte-identical success JSON and simultaneous nonzero stdout/stderr with exact native status; include more than 1 MiB native stdout to prevent buffered/truncated implementations.
  - [x] Assert missing/non-executable runtime spawn diagnostics, signal-only termination, explicit marker payload unchanged plus static skill `PARTIAL OUTPUT`, and unmarked payload unchanged/unlabeled.
  - [x] Keep a finite outer harness timeout; no production test hook, second test file, model call, or authenticated dependency.

- [x] Task 7: Document and validate the foreground boundary (AC: 1-12)
  - [x] Update README for fresh foreground, stdin task transport, native options, ephemeral mode, native output/exits, and the continued absence of resume/background/review/write/concurrency support.
  - [x] Run active and exact Node `24.11.0` suites, Node syntax check, Plugin validator, and `git diff --check`.
  - [x] Do not run a real foreground model call while native auth remains logged out; authenticated live execution remains explicit release acceptance.

### Review Findings

- [x] [Review][Patch] Reject attached short resume forms `-rSESSION` and `-r=SESSION` before fresh foreground spawn [plugins/claude-code/scripts/claude-adapter.mjs:157]
- [x] [Review][Patch] Pin exact Story 1.4/1.5 unavailability diagnostics for future adapter options [plugins/claude-code/tests/claude-adapter.test.mjs:828]
- [x] [Review][Patch] Assert foreground spawn diagnostics retain native ENOENT/EACCES details [plugins/claude-code/tests/claude-adapter.test.mjs:978]
- [x] [Review][Patch] Pin the README foreground command, stdin, ephemeral, pass-through, and output contract [plugins/claude-code/tests/claude-adapter.test.mjs:312]

## Dev Notes

### Scope and Boundary

- Story 1.3 implements fresh foreground `run` only. `check` remains byte-for-byte compatible in behavior.
- Story 1.4 owns `--resume`, `--session-id`, Session Identifier handoff rendering, and follow-up context. Story 1.5 owns `--background` and `status`; Story 1.6 owns `agents` lifecycle operations.
- Epic 2 owns consultation, review, write, and concurrency recipes. The Plugin still makes no selection, coordination, ownership, synthesis, or recursion decisions.
- The skill runs the existing readiness gate before `run`; the adapter does not replay readiness probes internally.

### Frozen Foreground Contract

```text
helper stdin: <complete delegated task>

node <absolute-adapter> run --cwd <absolute-repository-path> [--ephemeral] [-- <native-options...>]

claude -p --input-format text --output-format json [--no-session-persistence] <native-options...> -- <task-as-one-argv-element>
```

- `--` in adapter grammar separates adapter options from native options. The adapter adds a second, native end-of-options marker before the task so an option-looking task remains positional and variadic native options cannot consume it.
- Native pass-through is intentionally schema-free. The closed conflict scan owns only Plugin invariants; native Claude validates everything else.
- A reserved-looking token is rejected even if a caller intended it as a split value for another native option. Use a native `--option=value` form when a literal value must begin with a reserved token.
- Foreground model work has no Plugin timeout. Native output uses inherited streams to avoid `spawnSync` `maxBuffer`; the adapter consumes task stdin first and gives Claude EOF.
- Exit `2` is pre-spawn malformed/conflicting adapter input. Once Claude spawns, its numeric status wins exactly. Spawn/signal cases without a native numeric status use Plugin exit `1` plus stderr diagnostic.
- Exit-`0` JSON is opaque. Do not freeze or parse Claude's evolving result schema; returning bytes unchanged preserves `result`, `session_id`, usage, cost, model, permission-denial, structured-output, and future native fields.

### Previous Story Intelligence

- Reuse the current `spawnSync`, cwd validation, native diagnostic, PATH-injected fake, and exact release-baseline approach; do not add files or dependencies.
- Readiness probes deliberately have a 15-second timeout, while their test harness has 20 seconds. Do not apply either timeout to foreground work.
- Story 1.2 review required exact option declarations instead of prose substring matches and executable tests for boundary behavior. Story 1.3 conflict tests must likewise exercise near-miss and equals forms.
- Current local Claude is `2.1.207` and logged out. Its help confirms print/text/JSON, persistence, model, effort, budget, tools, permissions, schema, settings, resume, identity, background, and bypass controls.

### Fixed File Surface

Modify only:

```text
README.md
plugins/claude-code/skills/invoke-claude/SKILL.md
plugins/claude-code/scripts/claude-adapter.mjs
plugins/claude-code/tests/claude-adapter.test.mjs
_bmad-output/implementation-artifacts/1-3-run-foreground-claude-sessions.md
_bmad-output/implementation-artifacts/sprint-status.yaml
```

- No package manifest, dependency, helper module, second test file, build step, daemon, state, MCP server, app, hook, or runtime store.

### Verification Standard

- Default tests are offline, fake-CLI-only, deterministic, non-billable, and do not require Claude auth.
- The fake child must receive EOF on stdin and one exact task positional argument. Test side-effect-looking shell text without evaluating it.
- The >1 MiB output case is specifically required to prevent replacing inherited streams with buffered `spawnSync` output.
- Exact Node `24.11.0` evidence remains mandatory in addition to the active runtime.
- Skill task transport uses the host execution surface's direct stdin/input channel. Shell interpolation is forbidden because arbitrary quotes, substitutions, backticks, whitespace, and final-newline state must reach fd `0` unchanged.

### Latest Technical Notes

- Official Claude docs use `claude -p "query" --output-format json`; JSON output preserves `result`, `session_id`, usage, cost, and related native metadata. The adapter intentionally keeps that payload opaque.
- Official docs also state print mode can consume piped stdin. Because the helper itself consumes stdin for task transport, Claude child stdin must be closed to prevent duplicate prompt ingestion.
- Local Claude `2.1.207` has variadic native options such as tools/config lists. The native end-of-options marker before the task prevents those options from consuming the task.

### References

- [Source: _bmad-output/planning-artifacts/epics.md#Story-1.3-Run-Foreground-Claude-Sessions]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md#AD-2-Four-command-stateless-adapter-ADOPTED]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md#AD-4-Invocation-transport-preserves-Plugin-Invariants-ADOPTED]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md#AD-5-Native-output-and-exit-semantics-cross-the-bridge-unchanged-ADOPTED]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md#AD-10-Verification-uses-a-fake-CLI-by-default-ADOPTED]
- [Source: _bmad-output/specs/spec-codex-invoke-claude-plugin/lifecycle-contracts.md#Result-matrix]
- [Source: _bmad-output/implementation-artifacts/1-2-diagnose-claude-readiness.md#Previous-Story-Intelligence]
- [Source: https://code.claude.com/docs/en/cli-reference]
- [Source: https://code.claude.com/docs/en/headless]
- [Source: https://nodejs.org/docs/latest-v24.x/api/child_process.html#child_processspawnsynccommand-args-options]

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Debug Log References

- RED: foreground documentation and seven runtime groups failed against the readiness-only Story 1.2 adapter; 15 readiness/package tests remained green.
- GREEN: active Node `v25.6.1` passed 22/22 tests after fresh foreground grammar, stdin transport, conflict validation, output streaming, and native status propagation were implemented.
- Release floor: exact Node `v24.11.0` passed the full 22/22 suite.
- Plugin/syntax/whitespace validation: current Plugin validator, `node --check`, and `git diff --check` all exited `0`.
- Live readiness remained `unauthenticated` on Claude `2.1.207`; no model call, login, or configuration mutation was attempted.
- Independent acceptance audit found one unknown-command diagnostic issue; the patch and targeted regression were re-audited clean.
- Code review applied all four accepted patches; targeted blind and verification re-reviews were clean, and the full active and exact-Node suites passed 23/23.
### Implementation Plan

- Extend the existing adapter dispatch and fake CLI in place; keep readiness behavior unchanged.
- Validate every invariant before reading task stdin or spawning, then relay foreground native streams/status without a result envelope.
- Update only the fresh-foreground skill/README boundary and verify exact release/runtime baselines.

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created.
- Implemented fresh foreground `run` with exact cwd/environment, stdin-to-one-positional-task transport, native EOF, and shell-free argv.
- Enforced Plugin-owned print/text/JSON controls, ephemeral persistence mapping, all AD-4 conflicts/forms, future-option combination guards, and schema-free native pass-through.
- Streamed native stdout/stderr directly, preserved numeric exits exactly, and added actionable spawn/signal diagnostics without parsing or wrapping JSON.
- Updated the skill and README for the policy-neutral foreground recipe and explicit-signal-only partial-output presentation.
- Expanded the one-file suite from 15 to 22 tests, including shell metacharacters, option-looking tasks, large output, failures, signals, conflicts, passthrough, and no-spawn validation.
- Verified active and exact Node baselines plus independent acceptance re-audit; story is ready for code review.
- Resolved all four code-review findings, expanded the suite to 23 tests, and closed Story 1.3 after clean targeted re-reviews.

### File List

- README.md
- plugins/claude-code/skills/invoke-claude/SKILL.md
- plugins/claude-code/scripts/claude-adapter.mjs
- plugins/claude-code/tests/claude-adapter.test.mjs
- _bmad-output/implementation-artifacts/1-3-run-foreground-claude-sessions.md
- _bmad-output/implementation-artifacts/sprint-status.yaml
## Change Log

- 2026-07-12: Created Story 1.3 with the frozen fresh-foreground transport, conflict, passthrough, output, and verification contract.
- 2026-07-12: Implemented and verified fresh foreground Claude execution; story is ready for code review.
- 2026-07-12: Applied all accepted review patches, passed 23/23 on active and exact Node 24.11.0, and marked Story 1.3 done.
