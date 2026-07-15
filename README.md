# Codex Invoke Claude

`claude-code` is a Codex Plugin that will let Codex invoke and communicate with the user's existing Claude Code CLI and native sessions. It does not install, configure, authenticate, bundle, or replace Claude Code.

The Plugin currently provides marketplace packaging, skill discovery, readiness diagnostics, fresh foreground Claude execution, and session resume and handoff. Reviews, background lifecycle, and multi-agent workflows are implemented by later stories.

## Requirements

- macOS (v1 supported platform)
- Codex CLI 0.144.1 for the Story 1.1 release baseline
- Claude Code 2.1.207 or newer for readiness and later runtime stories
- Node.js 24.11.0 or newer; release evidence uses exactly 24.11.0

## Install from this marketplace

Add the repository root as a local Custom Marketplace:

```text
codex plugin marketplace add <repository-root>
```

Install the Plugin:

```text
codex plugin add claude-code@codex-invoke-claude
```

Start a new Codex task so the installed skill is loaded. Verify discovery by explicitly invoking:

```text
$claude-code:invoke-claude
```

## Check readiness

The installed skill derives the adapter's absolute path from its own loaded `SKILL.md` location. Before delegation, it runs:

```text
node <absolute-adapter-path> check --cwd <absolute-repository-path>
```

`check` returns one JSON record and starts no Claude task:

- `ready`: the Node and Claude versions, required CLI capabilities, and native authentication are usable.
- `missing`: `claude` cannot be resolved from the active `PATH`.
- `unsupported`: Node or Claude is below the supported floor, or required Claude capabilities are absent.
- `unauthenticated`: native authentication status reports no usable login.
- `unusable`: a native version, help, or authentication diagnostic failed or returned malformed output.

Only `ready` exits `0`; valid diagnostic negatives exit `1`, and malformed adapter input exits `2`. Guidance in `nextSteps` is informational. The Plugin never executes installation, upgrade, login, configuration, or provider changes.

## Run a fresh or resumed foreground task

After readiness reports `ready`, launch:

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> [--resume <id> | --session-id <uuid>] [--ephemeral] [-- <native-options...>]
```

Send the complete delegated task through the host process API's stdin/input channel and close EOF. Do not interpolate the task into a shell command. The adapter passes it to Claude as one positional argument, enforces print mode with text input and JSON output, and closes native stdin.

Use `--resume <id>` to continue an exact prior session by its native identifier. Use `--session-id <uuid>` to start a fresh session with a chosen identifier. These options are mutually exclusive; `--ephemeral` cannot be combined with `--resume`. Use `--ephemeral` to add native `--no-session-persistence`. Additional non-conflicting Claude options follow the adapter `--` delimiter unchanged. The Plugin never adds permission bypass; an explicitly supplied native bypass remains subject to host and Claude controls.

Native stdout, stderr, and numeric exit status pass through without a Plugin result envelope. The adapter does not parse or infer truncation from Claude JSON. When the result exits `0` and the native JSON carries a `session_id` field, present that exact identifier and the directly usable `claude --resume <session_id>` command for handoff or follow-up.

Background lifecycle, consultation, review, write delegation, and concurrency remain unavailable at this story boundary.

## Test

```text
node --test plugins/claude-code/tests/claude-adapter.test.mjs
python3 "${CODEX_HOME:-$HOME/.codex}/skills/.system/plugin-creator/scripts/validate_plugin.py" plugins/claude-code
```
