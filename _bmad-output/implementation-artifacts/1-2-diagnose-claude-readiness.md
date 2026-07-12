---
baseline_commit: d369c0dc2410928e8c699c8da17c7702de98eb11
---

# Story 1.2: Diagnose Claude Readiness

Status: done

## Story

As a Calling Codex Agent,
I want to verify the active Claude setup before delegation,
so that I start work only when the native CLI is compatible and authenticated.

## Acceptance Criteria

1. Given Node.js `24.11.0` or newer, Claude Code `2.1.207` or newer, all required capabilities, and usable native authentication, when `check` runs, then it exits `0` with status `ready`, and no Claude task is started.
2. Given any readiness outcome, when `check` returns its machine-readable record, then it contains exactly `status`, `stage`, `claudeVersion`, `authenticated`, `missingCapabilities`, `nativeError`, and `nextSteps`; unavailable scalar values are `null`, and collection values are arrays.
3. Given multiple readiness failures, when `check` evaluates them, then the first failure wins in this order: Node runtime, Claude binary, Claude version, required capabilities, authentication command, authentication state; the returned stage identifies that failure, and no later probe runs.
4. Given no Claude executable resolves from the active `PATH`, when readiness runs, then it exits `1` with status `missing` and returns native installation guidance without executing it.
5. Given Claude is below the version floor or lacks a required capability, when readiness runs, then it exits `1` with status `unsupported` and reports the detected version or every missing capability.
6. Given native authentication reports no usable login, when readiness runs, then it exits `1` with status `unauthenticated` and returns the native login command without invoking it.
7. Given a version, capability, or authentication command returns malformed or otherwise unusable output, when readiness runs, then it exits `1` with status `unusable` and preserves the failing stage and native error.
8. Given malformed adapter input, including an unknown command or invalid `--cwd`, when validation runs, then it exits `2` with a concise stderr diagnostic, emits no readiness JSON, and never spawns Claude.
9. Given any non-ready outcome, when `invoke-claude` handles it, then no delegated Claude process starts and no installation, upgrade, authentication, configuration, provider setting, or native Claude state is modified.
10. Given the offline test suite, when readiness fixtures exercise every outcome and precedence combination, then all records, exits, guidance, and no-mutation behavior are verified without a real login or model call.

## Tasks / Subtasks

- [x] Task 1: Define the deterministic `check` command contract (AC: 1-8)
  - [x] Accept only `check [--cwd <absolute-path>]`; omitted `--cwd` uses the adapter process cwd.
  - [x] Reject unknown, missing, repeated, relative, nonexistent, non-directory, or surplus arguments with exit `2` before any Claude spawn.
  - [x] Emit exactly one compact JSON record on stdout for every syntactically valid `check`; keep adapter validation diagnostics on stderr.
  - [x] Use only the stable stage tokens `node-runtime`, `claude-binary`, `claude-version`, `capabilities`, `authentication-command`, `authentication-state`, and `ready`.

- [x] Task 2: Implement ordered version and binary readiness checks (AC: 1-5, 7)
  - [x] Compare the active Node version numerically against `24.11.0` before resolving or invoking Claude.
  - [x] Resolve the active `claude` exclusively through inherited `PATH` by spawning `claude --version` with an argv array, `shell: false`, the validated cwd, inherited environment, and UTF-8 output.
  - [x] Distinguish an `ENOENT`-style missing executable from other spawn or output failures.
  - [x] Parse the first semantic `major.minor.patch` version from native output and compare it numerically against Claude Code `2.1.207`.

- [x] Task 3: Probe every required native capability without starting work (AC: 1, 3, 5, 7, 9)
  - [x] Probe only native help surfaces: `claude --help`, `claude agents --help`, `claude auth status --help`, `claude logs --help`, `claude attach --help`, and `claude stop --help`.
  - [x] Verify and report these labels in this exact order: `--print`, `--input-format text`, `--output-format json`, `--resume`, `--session-id`, `--bg`, `--permission-mode`, `--allowed-tools`, `--disallowed-tools`, `agents --json --all --cwd`, `auth status --json`, `logs`, `attach`, `stop`.
  - [x] Map the first nine labels to separate flag/choice tokens in `claude --help`; map `agents --json --all --cwd` to all four tokens in `claude agents --help`; map `auth status --json` to `--json` in `claude auth status --help`; and map `logs`, `attach`, and `stop` to their exact direct-help usage signatures `Usage: claude <command> <id>`.
  - [x] Run all six help probes in the fixed order. If any is failed, empty, or otherwise unusable, the first unusable help probe wins at `capabilities`, because complete missing-capability aggregation is impossible; otherwise return every absent predicate together as `unsupported`.
  - [x] Never use a prompt, `--print`, `--bg`, a real `agents --json` listing, or any install/update/login/configuration command as a readiness probe.

- [x] Task 4: Diagnose native authentication without mutating it (AC: 1, 3, 6, 7, 9)
  - [x] Run only `claude auth status --json` after every earlier stage passes.
  - [x] Parse a JSON object with a boolean `loggedIn`; valid `loggedIn: false` is `unauthenticated` even when the native command exits `1`.
  - [x] Treat malformed JSON, missing/non-boolean `loggedIn`, spawn failure, or contradictory `loggedIn: true` with nonzero exit as `unusable` at `authentication-command`.
  - [x] Return `ready` only for valid `loggedIn: true` with native exit `0`; never invoke `claude auth login`.

- [x] Task 5: Freeze readiness records and non-executing guidance (AC: 2-7)
  - [x] Keep exactly the seven specified keys without requiring serialized key order, and use `null` for unavailable `claudeVersion`, `authenticated`, or `nativeError`; always use arrays for `missingCapabilities` and `nextSteps`.
  - [x] Use these exact one-item guidance arrays where applicable: Node floor `Use Node.js 24.11.0 or newer.`; missing binary `Install Claude Code: https://code.claude.com/docs/en/setup`; old Claude `Upgrade Claude Code to 2.1.207 or newer: claude update`; missing capabilities `Upgrade Claude Code and rerun readiness: claude update`; unauthenticated `claude auth login`.
  - [x] For unusable native output, choose the first non-empty trimmed value in this order: stderr, stdout, spawn-error message, then `<native command> returned no usable output`; set `nextSteps` to exactly `Run <native command> and repair the reported Claude Code error.`.
  - [x] Use exit `0` only for `ready`, exit `1` for every valid diagnostic negative, and exit `2` only for malformed adapter input.

- [x] Task 6: Teach the skill to gate delegation on readiness (AC: 1, 4-9)
  - [x] Derive the absolute adapter path from the absolute path of the installed `SKILL.md`; do not assume a repository-relative installation path.
  - [x] Instruct Codex to run `node <absolute-adapter-path> check --cwd <absolute-repository-path>` before delegation.
  - [x] Continue only on exit `0` and status `ready`; otherwise present the record and `nextSteps`, stop, and do not execute those steps automatically.
  - [x] Keep the skill capability-based and policy-neutral; do not add decision policy, task execution recipes, recursion rules, lifecycle behavior, or coordination policy.

- [x] Task 7: Extend the single offline fake-CLI suite (AC: 1-10)
  - [x] Preserve all still-valid Story 1.1 package/frontmatter/policy assertions while replacing the obsolete byte-for-byte discovery-only skill body and blanket fail-closed adapter assertions; continue using only `node:test`, `node:assert`, and Node built-ins.
  - [x] Inject one temporary executable named `claude` through `PATH`; configure exact argv responses and log every invocation without adding a production test hook.
  - [x] Cover ready, missing binary, old Node, old Claude, every missing-capability group, malformed/failed version, help, and authentication output, unauthenticated native exit `1`, and all first-failure precedence boundaries.
  - [x] Assert exact seven-key records, stable stages, values, capability order, guidance, exits, validated cwd, inherited environment, and that no later probe runs after the first failure.
  - [x] Assert no test or adapter path invokes a task, print/background execution, agent listing, login, install, update, configuration, or repository mutation.
  - [x] Exercise the Node floor by importing the ESM adapter in an isolated Node subprocess with `process.versions.node` redefined; do not add an environment override or test-only branch to production code.

- [x] Task 8: Document and validate the readiness boundary (AC: 1-10)
  - [x] Update the root README with the `check` command, five statuses, Node/Claude floors, non-mutating behavior, and installed absolute-path guidance without advertising Story 1.3+ execution.
  - [x] Run the suite on the exact Node.js `24.11.0` release baseline and on the active supported Node version.
  - [x] Run the current Codex Plugin validator and `git diff --check`.
  - [x] Run a read-only live `check` against the active local Claude CLI; record the actual result without logging in or changing setup.

### Review Findings

- [x] [Review][Patch] Bound every native readiness probe to 15 seconds and report timeouts as `unusable` [plugins/claude-code/scripts/claude-adapter.mjs:88]
- [x] [Review][Patch] Require exact declared options on `agents` and `auth status` help instead of unrestricted substring matches [plugins/claude-code/scripts/claude-adapter.mjs:223]
- [x] [Review][Patch] Add isolated near-miss fixtures for compound capability predicates [plugins/claude-code/tests/claude-adapter.test.mjs:445]
- [x] [Review][Patch] Verify a resolvable but non-executable Claude binary is `unusable`, not `missing` [plugins/claude-code/tests/claude-adapter.test.mjs:373]
- [x] [Review][Patch] Pin `loggedIn: false` with native exit `0` as `unauthenticated` [plugins/claude-code/tests/claude-adapter.test.mjs:508]
- [x] [Review][Patch] Synchronize the duplicated sprint `last_updated` metadata [./sprint-status.yaml:2]
- [x] [Review][Patch] Give the timeout regression harness an independent 20-second deadline [plugins/claude-code/tests/claude-adapter.test.mjs:136]

## Dev Notes

### Scope and Story Boundary

- Story 1.2 implements FR2-FR4 / CAP-2 only: native readiness diagnosis and the skill's pre-delegation gate.
- Stories 1.3-1.6 own `run`, task transport, native option pass-through, resume/handoff, `status`, and background lifecycle operations. Those commands must still fail with adapter exit `2` in this story.
- Epic 2 owns consultation, review, write delegation, and multi-agent recipes. Do not introduce them here.
- The Plugin reports capability; it does not decide whether Claude should be selected and never installs, upgrades, configures, or authenticates Claude.

### Frozen Readiness Contract

The stdout object contains exactly this semantic schema; serialized key order is not part of the contract:

```json
{
  "status": "ready",
  "stage": "ready",
  "claudeVersion": "2.1.207",
  "authenticated": true,
  "missingCapabilities": [],
  "nativeError": null,
  "nextSteps": []
}
```

- `missing`: stage `claude-binary`, version/authentication `null`, empty missing-capability array, installation guidance.
- `unsupported`: stage `node-runtime`, `claude-version`, or `capabilities`; preserve any already detected Claude version and return every missing capability in the frozen order.
- `unauthenticated`: stage `authentication-state`, detected version, `authenticated: false`, native error `null`, and only `claude auth login` in `nextSteps`.
- `unusable`: the first failing command stage, detected data from completed earlier stages, unavailable authentication as `null`, and a trimmed native error string.
- `ready`: stage `ready`, detected version, `authenticated: true`, empty arrays, and exit `0`.

Capability predicates are token-based rather than contiguous-string matches. For example, `--input-format text` requires both `--input-format` and its `text` choice on root help, while `agents --json --all --cwd` requires all four tokens on `agents --help`. Direct lifecycle commands require their exact usage signatures. If help probing itself is unusable, that first bad probe wins over any missing flags observed in earlier usable help because the adapter cannot truthfully report the complete missing set.

For every unusable native diagnostic, `nativeError` uses trimmed stderr, then trimmed stdout, then the spawn error message, then the exact fallback `<native command> returned no usable output`. Its only next step is `Run <native command> and repair the reported Claude Code error.`. This applies consistently to `claude --version`, every help probe, and `claude auth status --json`.

### Safe Probe Sequence

1. Inspect `process.versions.node`.
2. Spawn `claude --version`.
3. Spawn `claude --help`.
4. Spawn `claude agents --help`.
5. Spawn `claude auth status --help`.
6. Spawn `claude logs --help`.
7. Spawn `claude attach --help`.
8. Spawn `claude stop --help`.
9. Spawn `claude auth status --json`.

All native invocations use `spawnSync("claude", argv, { cwd, env: process.env, encoding: "utf8", shell: false })`. Node 24 documents the returned `stdout`, `stderr`, `status`, and `error` fields; inspect those fields directly and do not construct a shell command string.

### Current Local Claude Baseline

- Local reconnaissance on 2026-07-12 resolved `/Users/maneesh/.local/bin/claude` and reported `2.1.207 (Claude Code)`.
- Its root, `agents`, `auth status`, `logs`, `attach`, and `stop` help surfaces expose all required v1 capability tokens.
- `claude auth status --json` currently returns a valid `loggedIn: false` record with native exit `1`. A live Story 1.2 smoke check should therefore report `unauthenticated`, not `unusable`, unless the local setup changes.
- Local observations are development evidence, not hard-coded executable paths or authentication state.

### Fixed File Surface

Modify only:

```text
README.md
plugins/claude-code/skills/invoke-claude/SKILL.md
plugins/claude-code/scripts/claude-adapter.mjs
plugins/claude-code/tests/claude-adapter.test.mjs
_bmad-output/implementation-artifacts/1-2-diagnose-claude-readiness.md
_bmad-output/implementation-artifacts/sprint-status.yaml
```

- Do not add a second test file, helper module, package manifest, dependency, lockfile, build step, daemon, state directory, MCP server, app, hook, or Plugin-owned authentication/session storage.
- Preserve Story 1.1 package contracts and the final-form paths.

### Verification Standard

- Default verification is deterministic, offline, non-billable, and independent of a real Claude install or login.
- The fake executable is test-owned and selected only through `PATH`, matching production resolution semantics.
- Readiness may inspect help/version/authentication status, but it must not list active agents or start, resume, attach, stop, or otherwise alter native work.
- Exact Node `24.11.0` evidence is required in addition to the active newer development runtime.

### Project Structure Notes

- Extend the existing single ESM adapter and test file in place; absolute `node:` built-in imports satisfy the no-relative-import preference without internal modules.
- The installed skill may live in a Codex cache. Runtime instructions must calculate the sibling `scripts/claude-adapter.mjs` from the loaded skill file's absolute location (`skills/invoke-claude/SKILL.md` -> Plugin root -> `scripts/claude-adapter.mjs`).
- The canonical seven-field readiness schema intentionally has no resolved-executable-path field. Do not add an eighth key even though a source PRD mentions reporting the resolved executable.

### References

- [Source: _bmad-output/planning-artifacts/epics.md#Story-1.2-Diagnose-Claude-Readiness]
- [Source: _bmad-output/specs/spec-codex-invoke-claude-plugin/SPEC.md#CAP-2-Diagnose-readiness]
- [Source: _bmad-output/specs/spec-codex-invoke-claude-plugin/SPEC.md#Constraints]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md#AD-2-Four-command-stateless-adapter-ADOPTED]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md#AD-6-Readiness-is-diagnostic-and-capability-gated-ADOPTED]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md#AD-10-Verification-uses-a-fake-CLI-by-default-ADOPTED]
- [Source: _bmad-output/implementation-artifacts/1-1-package-and-discover-the-plugin.md#Scope-and-Story-Boundary]
- [Source: https://nodejs.org/docs/latest-v24.x/api/child_process.html#child_processspawnsynccommand-args-options]
- [Source: https://nodejs.org/docs/latest-v24.x/api/test.html]
- [Source: https://code.claude.com/docs/en/cli-reference]
- [Source: https://code.claude.com/docs/en/authentication]

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Debug Log References

- RED: the expanded readiness suite initially passed only the input-validation case; all readiness and documentation assertions failed against the Story 1.1 adapter.
- GREEN: active Node `v25.6.1` passed 13/13 tests after implementing ordered probes, native auth parsing, exact diagnostics, and installed-skill guidance.
- Release floor: `/tmp/node-v24.11.0-darwin-arm64/bin/node --version` reported `v24.11.0`; its full suite passed 13/13 tests.
- Plugin validation: `python3 /Users/maneesh/.codex/skills/.system/plugin-creator/scripts/validate_plugin.py plugins/claude-code` reported `Plugin validation passed`.
- Static/whitespace validation: `node --check plugins/claude-code/scripts/claude-adapter.mjs` and `git diff --check` both exited `0`.
- Live read-only check exited `1` with `status: unauthenticated`, stage `authentication-state`, Claude `2.1.207`, no missing capabilities, and `claude auth login` as non-executed guidance.
- Independent acceptance audit's capability-coverage finding was resolved by asserting all 14 missing labels in frozen order; targeted re-audit confirmed resolution.
- Code-review patches: active and exact Node `24.11.0` suites passed 15/15; runtime timeout, near-miss, EACCES, and logged-out exit `0` regressions passed.
- Final targeted blind and verification-gap re-reviews both reported clean.

### Implementation Plan

- Implement the ordered fail-closed readiness state machine with Node built-ins only.
- Drive it through one PATH-injected fake Claude executable and preserve the Story 1.1 package suite.
- Update only readiness-facing skill and README documentation, then verify the exact release floor and current local diagnostic.

### Completion Notes List

- Implemented the final-form `check [--cwd <absolute-path>]` grammar with exit `2` pre-spawn validation.
- Added ordered Node, binary, Claude version, six help-surface, and native authentication probes using inherited `PATH`/environment and `shell: false`.
- Added exact seven-field records for `ready`, `missing`, `unsupported`, `unauthenticated`, and `unusable`, including deterministic guidance and first-failure behavior.
- Updated the installed skill and README to gate delegation without selecting Claude, executing setup guidance, or advertising later runtime commands.
- Expanded the one-file offline suite to 13 tests covering every readiness outcome, all 14 capabilities, failures, precedence, cwd/environment transport, and no-task/no-mutation behavior.
- Verified on exact Node `24.11.0`, active Node `25.6.1`, the current Plugin validator, syntax check, diff check, and the real logged-out Claude `2.1.207` setup.
- Resolved all six code-review findings with a 15-second diagnostic timeout, exact subcommand option parsing, targeted regression coverage, and synchronized sprint metadata.
- Added an independent harness deadline so removing the production timeout causes a finite test failure instead of hanging verification.

### File List

- README.md
- plugins/claude-code/skills/invoke-claude/SKILL.md
- plugins/claude-code/scripts/claude-adapter.mjs
- plugins/claude-code/tests/claude-adapter.test.mjs
- _bmad-output/implementation-artifacts/1-2-diagnose-claude-readiness.md
- _bmad-output/implementation-artifacts/sprint-status.yaml

## Change Log

- 2026-07-12: Created Story 1.2 with frozen readiness stages, probe order, guidance, and offline verification contract.
- 2026-07-12: Clarified compound capability predicates, unusable-probe precedence, deterministic native errors, and exact repair guidance after independent story review.
- 2026-07-12: Implemented and verified the non-mutating Claude readiness diagnostic; story is ready for code review.
- 2026-07-12: Resolved six code-review findings covering timeout behavior, exact capability detection, verification gaps, and sprint metadata consistency.
- 2026-07-12: Closed the timeout-test verification gap with a separate 20-second harness deadline.
