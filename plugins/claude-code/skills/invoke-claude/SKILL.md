---
name: invoke-claude
description: Provides a bridge for Codex to invoke and communicate with the user's existing Claude Code CLI and native sessions.
---

# Invoke Claude

Use `$claude-code:invoke-claude` to load this capability from the `claude-code` Plugin.

## Readiness gate

Before delegating any Claude work, derive the Plugin root from this loaded `SKILL.md` absolute path. From `skills/invoke-claude/SKILL.md`, the adapter is `../../scripts/claude-adapter.mjs`.

Run the adapter using absolute paths:

```text
node <absolute-adapter-path> check --cwd <absolute-repository-path>
```

On macOS, Claude Code stores login credentials in Keychain. When Codex uses a sandboxed permission profile, invoke this readiness command with host sandbox escalation (for example, `sandbox_permissions: "require_escalated"`) and use the same host escalation for every later adapter command. Do not first run the command inside the sandbox: approval or auto-review does not remove the sandbox unless escalation is requested, and blocked Keychain access can make Claude report `loggedIn: false`.

If host escalation is denied or unavailable, report that result and stop. Do not run `claude auth login` as a workaround, treat a sandbox-produced `loggedIn: false` as proof that the user is logged out, or add `--dangerously-skip-permissions`; host escalation does not broaden any Claude-native permission or tool boundary.

Continue only when the process exits `0` and its JSON status is `ready`. For every other status, present the unchanged readiness record and its `nextSteps`, then stop. Never execute a next step automatically and never start delegated Claude work after a non-ready result.

The readiness command only inspects the active Node runtime and the existing Claude CLI's version, help, and authentication status. It does not install, upgrade, configure, authenticate, list sessions, or start a Claude task.

## Fresh or resumed foreground run

After readiness reports `ready`, launch the absolute adapter command without embedding the delegated task in the shell command:

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> [--resume <id> | --session-id <uuid>] [--ephemeral] [-- <native-options...>]
```

Write the exact task through the host process API's stdin/input channel, then close EOF. Do not use `echo`, `printf`, command substitution, or an interpolating heredoc. The adapter consumes helper stdin once and gives native Claude EOF.

The adapter enforces foreground print mode with text input and JSON output. Use `--resume <id>` to continue an exact prior session; use `--session-id <uuid>` to start a fresh session with a chosen identifier. These options are mutually exclusive. `--ephemeral` disables native session persistence and cannot be combined with `--resume`. Tokens after the adapter `--` delimiter pass to Claude unchanged when they do not conflict with Plugin-owned execution, identity, persistence, or output controls. Permission bypass is never added; an explicit caller-supplied native bypass remains subject to Codex and Claude authority boundaries.

Return native stdout, stderr, and exit status without a Plugin result envelope or substitute answer. Only when Claude, the shell, or the Codex host supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact Session Identifier or resume reference. Without an explicit signal, make no truncation claim.

When the result exits `0` and the native JSON carries a `session_id` field, present that exact identifier and the directly usable `claude --resume <session_id>` command for handoff or follow-up.

## Background run and observation

To launch work without blocking, add `--background`:

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> --background [--resume <id> | --session-id <uuid>] [-- <native-options...>]
```

Write the task through the host process API's stdin/input channel and close EOF exactly as for a foreground run. The adapter spawns `claude --bg` and passes through native launch output and the short `id`. Never present native launch success as task completion; it is launch confirmation only.

To query the state of a background session:

```text
node <absolute-adapter-path> status --cwd <absolute-repository-path> <id>
```

`status` returns the exact native entry from `claude agents --json --all --cwd <cwd>` whose `id` exactly equals the supplied `<id>`, preserving native `state`, `status`, and `waitingFor` fields without mapping. When no entry's `id` matches, it returns exactly `{"status":"not-found","ref":"<id>"}` on exit `1`. State-specific presentation rules:

- `working` or `blocked`: logs are non-final output with the background `id`; include `waitingFor` when present.
- `done`: present native final output and attach or resume information.
- `failed` or `stopped`: preserve native failure evidence and any partial logs as non-final, retaining attach or resume information.

Only when a native or host boundary supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact background `id`. Without an explicit signal, make no truncation claim.

To retrieve recent logs for a background session:

```text
node <absolute-adapter-path> agents logs <id>
```

`agents logs <id>` routes directly to `claude logs <id>`, streaming native output and preserving exit code unchanged.

## Background session lifecycle

Before attaching to or stopping a background session, confirm the session exists: run `status --cwd <cwd> <id>` and check for `not-found`. If `not-found`, report it and do not invoke attach or stop.

To attach to a running background session:

```text
node <absolute-adapter-path> agents attach <id>
```

`agents attach <id>` routes to `claude attach <id>` with inherited terminal I/O; native exit status is preserved unchanged.

To stop a running background session:

1. Run `status --cwd <cwd> <id>` to confirm the exact native state.
2. If `not-found`, report it and do not invoke stop.
3. If the state is `done`, `failed`, or `stopped`, report the unchanged state as a no-op and do not invoke stop.
4. If the state is `working` or `blocked`, invoke:

```text
node <absolute-adapter-path> agents stop <id>
```

Then rerun `status --cwd <cwd> <id>` to report the resulting native state. `agents stop <id>` routes to `claude stop <id>`, preserving native stdout, stderr, and exit status unchanged.

To open the native Claude agent view scoped to a directory:

```text
node <absolute-adapter-path> agents --cwd <absolute-directory-path>
```

`agents --cwd <abs>` opens the native agent view scoped to that directory with inherited terminal I/O. Do not scrape, reinterpret, or automate the native UI behavior.

## Consultation (read-only)

After readiness reports `ready`, compose the `run` command with fixed read-only native authority after the adapter `--` delimiter:

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode plan --allowed-tools Read Grep Glob
```

Write the complete caller-authored task through the host process API's stdin/input channel, then close EOF. Do not use `echo`, `printf`, command substitution, or an interpolating heredoc. The task reaches Claude verbatim as one positional argv value; the Plugin adds no opinion about whether Claude should have been selected.

Before invoking `run`, reject any caller-supplied permission-mode, tool allow/deny/restrict, or permission-bypass option — including `--permission-mode`, `--allowed-tools`, `--allowedTools`, `--disallowed-tools`, `--disallowedTools`, `--tools`, and `--dangerously-skip-permissions` (including `--flag=value` forms) — and name the exact rejected option. Do not spawn Claude after rejection. `Bash`, `Edit`, `Write`, and `NotebookEdit` are never added to the allowlist.

Consultation is foreground only. Return native stdout, stderr, and exit status without a Plugin result envelope or substitute answer. On failure, denial, or a Claude request for unavailable authority, preserve native output unchanged. Do not retry at broader permission and do not substitute a Codex-authored answer. Only when Claude, the shell, or the Codex host supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload. Without an explicit signal, make no truncation claim.

## Normal Review (defect-focused, read-only)

After readiness reports `ready`, establish the review target with a read-only Git preflight, then compose the `run` command with fixed read-only native authority after the adapter `--` delimiter:

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit
```

Choose exactly one of two targets before invoking `run`:

- **Working Tree Review Target:** staged, unstaged, and untracked non-ignored files at invocation time; committed-only and ignored changes excluded. Enumerate the target with `git status`; read untracked file content via the Read tool.
- **Base Branch Review Target:** committed changes in `merge-base(<base>, HEAD)..HEAD` only; staged, unstaged, untracked, and ignored changes excluded. Resolve the range with `git merge-base`; inspect change content with `git diff`.

Target construction is a read-only Git preflight before invoking `run`. If the base branch cannot be resolved or has no usable merge base, the review fails before Claude starts and reports the target-resolution failure; there is no silent fallback to the working tree or another base.

On a clean Working Tree Review Target or an empty `merge-base(<base>, HEAD)..HEAD` range, return exactly `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`. Substitute no other target, inspect no unrelated content, and fabricate no findings.

Before invoking `run`, reject any caller-supplied permission-mode, tool allow/deny/restrict, permission-bypass, or target-changing option — including `--permission-mode`, `--allowed-tools`, `--allowedTools`, `--disallowed-tools`, `--disallowedTools`, `--tools`, `--dangerously-skip-permissions`, and `--add-dir` (including `--flag=value` forms) — and name the exact rejected option. Do not spawn Claude after rejection.

Write the established target descriptor and the complete caller-authored review instructions through the host process API's stdin/input channel, then close EOF. Do not use `echo`, `printf`, command substitution, or an interpolating heredoc. The target descriptor and instructions reach Claude verbatim as one positional argv value; the Plugin adds no semantic rewriting and no opinion about whether Claude should have been selected.

Normal Review is foreground only. Findings are defect-focused correctness assessments. Return native stdout, stderr, and exit status without a Plugin result envelope or substitute answer. On failure, denial, or no result, native output is preserved unchanged. Do not retry at broader permission and do not fabricate a finding or a successful review and do not substitute a Codex-authored critique. Only when Claude, the shell, or the Codex host supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact Session Identifier or resume reference. Without an explicit signal, make no truncation claim.

## Adversarial Review (assumption-challenging, read-only)

After readiness reports `ready`, inherit the Normal Review section's two review targets, read-only Git preflight, unresolvable-base pre-spawn failure with no fallback, and empty-target no-spawn diagnostic exactly, then compose the `run` command with fixed read-only native authority after the adapter `--` delimiter:

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit
```

The authority argv is byte-identical to Normal Review. On a clean Working Tree Review Target or an empty `merge-base(<base>, HEAD)..HEAD` range, return exactly `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`. Substitute no other target, inspect no unrelated content, and fabricate no findings. If the base branch cannot be resolved or has no usable merge base, the review fails before Claude starts and reports the target-resolution failure; there is no silent fallback to the working tree or another base.

Before invoking `run`, reject any caller-supplied permission-mode, tool allow/deny/restrict, permission-bypass, or target-changing option — including `--permission-mode`, `--allowed-tools`, `--allowedTools`, `--disallowed-tools`, `--disallowedTools`, `--tools`, `--dangerously-skip-permissions`, and `--add-dir` (including `--flag=value` forms) — and name the exact rejected option. Do not spawn Claude after rejection.

Write the established target descriptor and the caller's complete focus text, scope, constraints, and requested challenge areas through the host process API's stdin/input channel, then close EOF. Do not use `echo`, `printf`, command substitution, or an interpolating heredoc. The target descriptor and focus instructions reach Claude verbatim as one positional argv value; the Plugin adds no semantic rewriting and no opinion about whether Claude should have been selected.

Adversarial Review is foreground only. Findings challenge assumptions, tradeoffs, alternatives, and failure modes while addressing the supplied focus. Return native stdout, stderr, and exit status without a Plugin result envelope or substitute answer. On failure, denial, or no result, native output is preserved unchanged. Do not retry at broader permission and do not fabricate a finding or a successful review and do not substitute a Normal Review or a Codex-authored critique. Only when Claude, the shell, or the Codex host supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact Session Identifier or resume reference. Without an explicit signal, make no truncation claim.

## Write Delegation (explicit write authority)

After readiness reports `ready`, compose the `run` command with the caller-selected write authority after the adapter `--` delimiter. An illustrative caller-composed authority (the caller selects these; the Plugin selects none on its own):

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode acceptEdits --allowed-tools Read Grep Glob Edit Write
```

Write tools and a write-capable permission mode are present only when the caller explicitly includes them after the adapter `--` delimiter. The Plugin never adds `--dangerously-skip-permissions`; if the caller does not explicitly select permission bypass, none is present. A denial by Claude or the host Codex boundary is returned as-is; the Plugin never retries at broader authority.

Every caller-selected authority remains subject to the host Codex authority boundary and Claude's native validation; the recipe asserts no authority the caller did not request.

Write the complete caller-authored task, scope, constraints, and coordination instructions — including any instructions mentioning other agents, file scopes, worktrees, locks, or concurrency — through the host process API's stdin/input channel, then close EOF. Do not use `echo`, `printf`, command substitution, or an interpolating heredoc. The complete instructions reach Claude verbatim as one positional argv value with no semantic rewriting and no truncation; the Plugin adds no coordination policy and neither enforces, rejects, nor supplements caller coordination instructions.

Claude reports the files it touched on completion. Return native stdout, stderr, and exit status without a Plugin result envelope. Findings, evidence, uncertainty, native metadata, and continuation identifiers are preserved. When the result exits `0` and the native JSON carries a `session_id` field, present that exact identifier and the directly usable `claude --resume <session_id>` command for handoff. Codex remains responsible for inspecting changes, coordinating other agents, testing, synthesis, and follow-up.

On failure, denial, or partial completion, native stdout, stderr, exit status, permission evidence, partial result, and continuation information remain available unchanged. The Plugin neither rolls back repository changes nor silently finishes the work itself. Do not retry at broader authority.

Only when Claude, the shell, or the Codex host supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact Session Identifier or resume reference. Without an explicit signal, make no truncation claim.

## Concurrent Independent Sessions (orchestration)

Concurrency is achieved by invoking the adapter once per task. Each invocation is an independent native process that returns its own foreground `session_id` or background `id`. The caller holds the task-to-identifier mapping; the Plugin records no mapping and creates no peer-to-peer channel between sessions.

Every follow-up and lifecycle operation — `run --resume <id>`, `status --cwd <cwd> <id>`, `agents logs <id>`, `agents attach <id>`, `agents stop <id>` — addresses only the exact supplied identifier. All other concurrent sessions remain unchanged.

The Plugin creates no scheduler, session database, memory layer, shadow association, or shared mutable state between invocations. Each session receives only its own caller-authored task, scope, constraints, and multi-agent coordination instructions verbatim as one positional argv value. No rewriting, no truncation, and no crossover of prompt, context, state, or result occurs between sessions.

The Plugin imposes no file ownership, locking, worktree, scheduling, synthesis, or recursion policy. Comparing and synthesizing concurrent results is the caller's responsibility.

Independent failure: when one session fails, blocks, or returns partial output while another completes, each native outcome and continuation reference remains independently actionable. One session's outcome is never substituted for or attributed to another.

Only when a native or host boundary supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact identifier. Without an explicit signal, make no truncation claim.
