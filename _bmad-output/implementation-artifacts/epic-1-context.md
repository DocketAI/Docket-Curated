# Epic 1 Context: Install and Operate the Claude Bridge

<!-- Generated from planning artifacts. Regenerate with compile-epic-context if planning docs change. -->

## Goal

A developer installs the Plugin from a Custom Marketplace and a Calling Codex Agent can verify Claude readiness, start fresh Claude Sessions, continue or resume exact sessions by identifier, run work in foreground or background, inspect and cancel background jobs, and receive native results with full metadata — all without a second runtime, daemon, or Plugin-owned session state.

## Stories

- Story 1.1: Package and Discover the Plugin
- Story 1.2: Diagnose Claude Readiness
- Story 1.3: Run Foreground Claude Sessions
- Story 1.4: Continue and Hand Off Exact Sessions
- Story 1.5: Launch and Observe Background Sessions
- Story 1.6: Attach to and Stop Background Sessions

## Requirements & Constraints

**Distribution and discovery**
- The Plugin ships as a Codex Plugin under `plugins/claude-code/` and is registered in `.agents/plugins/marketplace.json` with catalog source path `./plugins/claude-code`.
- The Plugin package contains exactly: `.codex-plugin/plugin.json`, `skills/invoke-claude/SKILL.md`, `scripts/claude-adapter.mjs`, and `tests/claude-adapter.test.mjs`. No package-manager manifest, build step, MCP server, hook, daemon, or state directory.
- Skill metadata describes capabilities only; it must not claim Claude is preferable to Codex for any class of work.

**Readiness (`check`)**
- Must return exactly these fields: `status`, `stage`, `claudeVersion`, `authenticated`, `missingCapabilities`, `nativeError`, `nextSteps`. Unavailable scalars are `null`; collections are arrays.
- Evaluation order (first failure wins): Node runtime → Claude binary → Claude version → required capabilities → auth command → auth state → ready.
- Status values: `ready`, `missing`, `unsupported`, `unauthenticated`, `unusable`.
- Capability probes must cover: `--print`, text/JSON modes, `--resume`, `--session-id`, `--bg`, permission-mode, allowed/disallowed-tool, `agents --json --all --cwd`, `auth status --json`, `logs`, `attach`, `stop`.
- Readiness never installs, upgrades, authenticates, configures, or otherwise mutates Claude Code.
- Non-ready outcomes must stop delegation and provide actionable but non-executing native guidance.

**Session lifecycle**
- Every resumable foreground result must expose the native Session Identifier and a directly usable `claude --resume <session-id>` handoff command.
- Resume and follow-up require the exact native Session Identifier; background lifecycle operations require the exact short `id` from `entry.id` in `claude agents --json --all`. No fallback to `--continue`, display names, prefixes, or recency.
- Concurrent sessions share no Plugin state; cross-session contamination of prompt, context, or result is a hard failure condition.

**Foreground execution**
- Adapter receives the task on stdin, passes it to Claude as a single positional argv value with `shell: false`. Task text is never truncated or evaluated.
- Must enforce: `--print`, text input (`--input-format text`), JSON output (`--output-format json`), and the supplied repository cwd.
- Exit 0 = success; any non-zero exit preserves native stdout, stderr, and exit code unchanged. No substitute result invented.
- Truncation is indicated only by an explicit native/host signal; without that signal, no truncation is inferred.

**Background execution**
- `run --background` uses `claude --bg` with no print/output-format flags. Returns native launch info and short `id`. Never presents launch success as task completion.
- `status --cwd <cwd> <id>` matches exactly `entry.id`; returns `{"status":"not-found","ref":"<id>"}` when absent. No name/prefix/recency matching.
- State-specific output semantics: `working`/`blocked` → logs marked non-final; `done` → native final output + attach/resume info; `failed`/`stopped` → native errors + partial logs marked non-final.
- `agents stop <id>` checks state first; does not stop `done`/`failed`/`stopped` entries; verifies status after stop.

**Option pass-through and conflicts**
- Reserved conflict set (rejected before spawn, including `--flag=value` forms): `-p`, `--print`, `--input-format`, `--output-format`, `--bg`, `--background`, `-c`, `--continue`, `-r`, `--resume`, `--session-id`, `--fork-session`, `--from-pr`, `--no-session-persistence`, `--replay-user-messages`, `--include-partial-messages`, `--include-hook-events`, `--prompt-suggestions`.
- Invalid combinations: `--resume` + `--session-id`; `--ephemeral` + `--background`; `--ephemeral` + `--resume`.
- All other native options (model, effort, budget, tool, permission, etc.) pass through unchanged after `--`.
- Permission bypass is never added implicitly; caller must supply it explicitly, and it remains subject to host Codex and Claude native controls.

**Exit codes**
- Plugin exit `0`: success. Exit `1`: valid diagnostic negative. Exit `2`: malformed or conflicting adapter input (before Claude starts). After Claude starts, its exit code wins.

**Testing**
- One `node:test` file with a fake `claude` injected via `PATH`. Must cover: complete grammar, readiness schema and precedence, task/argv transport, closed conflict set, foreground/background result semantics, exact `entry.id` matching, native logs/attach/stop routing, output/exit preservation, not-found, and concurrent isolation.
- Release acceptance: install from Custom Marketplace, verify `invoke-claude` in a new Codex task, run authenticated smoke tests for fresh/resume/foreground/background/status/logs/attach/stop flows.

## Technical Decisions

**Paradigm — Adapter (AD-1, AD-2)**
The Plugin is a stateless Node.js ESM adapter. It does not own lifecycle state. Claude owns sessions, background jobs, authentication, configuration, and persistence. The adapter translates Plugin Invariants into shell-free native invocations.

**Four-command grammar (AD-2)**
Exactly: `check [--cwd <path>]`; `run --cwd <path> [--background] [--resume <id> | --session-id <uuid>] [--ephemeral] [-- <native-opts>]`; `status --cwd <path> <bg-id>`; `agents [--cwd <path> | <logs|attach|stop> <bg-id>]`. No additional commands.

**Process execution (AD-4, AD-5)**
- Foreground `run`: `claude -p --input-format text --output-format json` + task as positional arg, `shell: false`, explicit cwd, inherited environment. Waits for exit.
- Background `run`: `claude --bg` + task as positional arg, no output-format flags. Returns native launch output.
- `agents logs/attach/stop` route to native `claude logs/attach/stop`.

**Stack**
- Runtime: Node.js 24.11.0 LTS minimum, built-ins only, no dependencies.
- Baselines: Codex CLI 0.144.1, Claude Code 2.1.207 minimum, macOS only for v1.

**No Plugin state (AD-1, AD-3)**
No Plugin persistence, global mutable state, session database, or memory layer. The caller retains each native Session Identifier or job reference.

**Structural layout**
```
codex-invoke-claude-plugin/
  .agents/plugins/marketplace.json
  plugins/claude-code/
    .codex-plugin/plugin.json
    skills/invoke-claude/SKILL.md
    scripts/claude-adapter.mjs
    tests/claude-adapter.test.mjs
  README.md
```

## Cross-Story Dependencies

- Story 1.1 (Plugin structure and manifest) must exist before any other story can be tested via marketplace install; however, the adapter and tests (Stories 1.2–1.6) can be developed against the file layout in parallel.
- Story 1.2 (`check`) defines the readiness gate; Stories 1.3–1.6 depend on its output contract for pre-delegation validation in skill recipes, but the adapter commands themselves do not call `check` internally.
- Story 1.3 (foreground `run`) establishes the core transport contract (stdin task, argv passing, JSON output, exit semantics) that Stories 1.4 and 1.5 extend with `--resume`/`--session-id` and `--background` respectively.
- Story 1.4 (session identity and resume) depends on Story 1.3 for the Session Identifier source: the foreground JSON result contains the native session ID that subsequent resume/follow-up calls consume.
- Story 1.5 (background `status`) depends on Story 1.3's `run --background` to produce the `id` that `status` later looks up.
- Story 1.6 (attach/stop) depends on Story 1.5 for the background `id` and the pre-stop status check contract.
