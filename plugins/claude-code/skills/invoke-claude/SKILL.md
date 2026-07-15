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

Background lifecycle, consultation, review, write delegation, and concurrency recipes are added by later Plugin stories.
