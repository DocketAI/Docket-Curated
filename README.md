# Codex Invoke Claude

`claude-code` is a Codex Plugin that will let Codex invoke and communicate with the user's existing Claude Code CLI and native sessions. It does not install, configure, authenticate, bundle, or replace Claude Code.

The Plugin currently provides marketplace packaging, skill discovery, readiness diagnostics, fresh foreground Claude execution, session resume and handoff, background session launch and observation, background session attach and stop lifecycle, read-only consultation, Normal Review, Adversarial Review, write delegation, and concurrent independent session orchestration.

## Requirements

- macOS (v1 supported platform)
- Codex CLI 0.144.1 for the Story 1.1 release baseline
- Claude Code 2.1.207 or newer for readiness and later runtime stories
- Node.js 24.11.0 or newer; release evidence uses exactly 24.11.0

## Install from Docket's private marketplace

You need access to the `DocketAI/Docket-Curated` GitHub repository and working Git SSH authentication.

Add the private repository as a Custom Marketplace:

```text
codex plugin marketplace add git@github.com:DocketAI/Docket-Curated.git --ref main
```

Install the Plugin:

```text
codex plugin add claude-code@docket-curated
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

## Run a background task and observe its status

To launch work without blocking, add `--background`:

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> --background [--resume <id> | --session-id <uuid>] [-- <native-options...>]
```

Send the task through stdin and close EOF exactly as for a foreground run. The adapter launches `claude --bg` and returns native launch output and the short `id`. Never present launch success as task completion.

To query the native state of a background session:

```text
node <absolute-adapter-path> status --cwd <absolute-repository-path> <id>
```

`status` spawns `claude agents --json --all --cwd <cwd>` and returns the entry whose `id` exactly equals the supplied `<id>`, with native `state`, `status`, and `waitingFor` fields unchanged. When no entry matches, it returns `{"status":"not-found","ref":"<id>"}` on exit `1`.

State-specific presentation: `working` or `blocked` logs are non-final with `waitingFor` when present; `done` exposes native final output with attach or resume information; `failed` or `stopped` preserves native failure evidence and partial logs as non-final. Only when a native or host boundary supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label and retain the exact background `id`. Without an explicit signal, make no truncation claim.

To retrieve recent logs for a background session:

```text
node <absolute-adapter-path> agents logs <id>
```

`agents logs <id>` routes to `claude logs <id>`, streaming native output and preserving the exit code unchanged.

## Attach to and stop background sessions

Before attaching to or stopping a session, confirm it exists: run `status --cwd <cwd> <id>`; if `not-found`, report it and do not invoke attach or stop.

To attach to a running background session:

```text
node <absolute-adapter-path> agents attach <id>
```

`agents attach <id>` routes to `claude attach <id>` with inherited terminal I/O; native exit status is preserved.

To stop a running background session, confirm the native state first:

1. Run `status --cwd <cwd> <id>` to confirm the exact native state.
2. If `not-found`, report it and do not invoke stop.
3. If the state is `done`, `failed`, or `stopped`, report the unchanged state as a no-op and do not invoke stop.
4. If the state is `working` or `blocked`, invoke `agents stop <id>`, then rerun `status --cwd <cwd> <id>` to report the resulting state.

```text
node <absolute-adapter-path> agents stop <id>
```

`agents stop <id>` routes to `claude stop <id>`, preserving native stdout, stderr, and exit status.

To open the native Claude agent view scoped to a directory:

```text
node <absolute-adapter-path> agents --cwd <absolute-directory-path>
```

`agents --cwd <abs>` opens the native view scoped to that directory. Do not scrape, reinterpret, or automate the native UI.

## Ask Claude for read-only consultation

After readiness reports `ready`, compose the adapter `run` command with fixed read-only authority:

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode plan --allowed-tools Read Grep Glob
```

Send the complete task through the host process API's stdin/input channel and close EOF. Do not interpolate the task into a shell command. The task reaches Claude verbatim; the Plugin adds no opinion about whether Claude should have been selected.

Before invoking `run`, reject any caller-supplied `--permission-mode`, `--allowed-tools`, `--allowedTools`, `--disallowed-tools`, `--disallowedTools`, `--tools`, or `--dangerously-skip-permissions` option (including `--flag=value` forms) and name the exact rejected option. `Bash`, `Edit`, `Write`, and `NotebookEdit` are never added to the allowlist.

Consultation is foreground only. Native stdout, stderr, and numeric exit status pass through without a Plugin result envelope or substitute answer. On failure, denial, or a Claude request for unavailable authority, native output is preserved unchanged. The Plugin never retries at broader permission and never substitutes a Codex-authored answer.

## Ask Claude for a defect-focused Normal Review

After readiness reports `ready`, establish the review target with a read-only Git preflight, then compose the adapter `run` command with fixed read-only authority:

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit
```

Choose exactly one of two targets before invoking `run`:

- **Working Tree Review Target:** staged, unstaged, and untracked non-ignored files at invocation time; committed-only and ignored changes excluded.
- **Base Branch Review Target:** committed changes in `merge-base(<base>, HEAD)..HEAD` only; staged, unstaged, untracked, and ignored changes excluded.

Target construction is a read-only Git preflight before invoking `run`. If the base branch cannot be resolved or has no usable merge base, the review fails before Claude starts and reports the target-resolution failure with no silent fallback to the working tree or another base.

On a clean Working Tree Review Target or an empty committed range, return exactly `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`. No substitute target is selected and no findings are fabricated.

Before invoking `run`, reject any caller-supplied `--permission-mode`, `--allowed-tools`, `--allowedTools`, `--disallowed-tools`, `--disallowedTools`, `--tools`, `--dangerously-skip-permissions`, or `--add-dir` option (including `--flag=value` forms) and name the exact rejected option. Do not spawn Claude after rejection.

Send the established target descriptor and the complete caller-authored review instructions through the host process API's stdin/input channel and close EOF. Do not interpolate the task into a shell command. The target descriptor and instructions reach Claude verbatim; the Plugin adds no semantic rewriting.

Normal Review is foreground only. Findings are defect-focused correctness assessments. Native stdout, stderr, and numeric exit status pass through without a Plugin result envelope or substitute answer. On failure, denial, or no result, native output is preserved unchanged. The Plugin never retries at broader permission and never fabricates a finding, a successful review, or a Codex-authored critique.

## Ask Claude for a focused Adversarial Review

After readiness reports `ready`, inherit the Normal Review target construction, read-only Git preflight, unresolvable-base pre-spawn failure with no fallback, and empty-target no-spawn diagnostic exactly, then compose the adapter `run` command with fixed read-only authority:

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit
```

The authority argv is byte-identical to Normal Review. Choose exactly one of the two review targets (Working Tree Review Target or Base Branch Review Target) using the same inclusion and exclusion rules as Normal Review. If the base branch cannot be resolved or has no usable merge base, the review fails before Claude starts and reports the target-resolution failure with no silent fallback to the working tree or another base.

On a clean Working Tree Review Target or an empty committed range, return exactly `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`. No substitute target is selected and no findings are fabricated.

Before invoking `run`, reject any caller-supplied `--permission-mode`, `--allowed-tools`, `--allowedTools`, `--disallowed-tools`, `--disallowedTools`, `--tools`, `--dangerously-skip-permissions`, or `--add-dir` option (including `--flag=value` forms) and name the exact rejected option. Do not spawn Claude after rejection.

Send the established target descriptor and the caller's complete focus text, scope, constraints, and requested challenge areas through the host process API's stdin/input channel and close EOF. Do not interpolate the task into a shell command. The target descriptor and focus instructions reach Claude verbatim; the Plugin adds no semantic rewriting.

Adversarial Review is foreground only. Findings challenge assumptions, tradeoffs, alternatives, and failure modes while addressing the supplied focus. Native stdout, stderr, and numeric exit status pass through without a Plugin result envelope or substitute answer. On failure, denial, or no result, native output is preserved unchanged. The Plugin never retries at broader permission and never fabricates a finding, a successful review, or substitutes a Normal Review or a Codex-authored critique.

## Delegate explicit write-capable work

After readiness reports `ready`, compose the adapter `run` command with the caller-selected write authority after the adapter `--` delimiter. An illustrative caller-composed authority (the caller selects these; the Plugin selects none on its own):

```text
node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode acceptEdits --allowed-tools Read Grep Glob Edit Write
```

Write tools and a write-capable permission mode are present only when the caller explicitly includes them after the adapter `--` delimiter. The Plugin never adds `--dangerously-skip-permissions`; if the caller does not explicitly select permission bypass, none is present. A denial is returned without retry at broader authority.

Every caller-selected authority remains subject to the host Codex authority boundary and Claude's native validation; the recipe asserts no authority the caller did not request.

Send the complete caller-authored task, scope, constraints, and coordination instructions through the host process API's stdin/input channel and close EOF. Do not interpolate the task into a shell command. The complete instructions reach Claude verbatim; the Plugin adds no coordination policy and neither enforces, rejects, nor supplements caller coordination instructions about file scopes, worktrees, locks, or other agents.

Claude reports the files it touched on completion. Native stdout, stderr, and numeric exit status pass through without a Plugin result envelope. Findings, evidence, uncertainty, native metadata, and continuation identifiers are preserved. When the result exits `0` and the native JSON carries a `session_id` field, present that exact identifier and the directly usable `claude --resume <session_id>` command for handoff. Codex remains responsible for inspecting changes, coordinating other agents, testing, synthesis, and follow-up.

On failure, denial, or partial completion, native stdout, stderr, exit status, permission evidence, partial result, and continuation information remain available unchanged. The Plugin neither rolls back repository changes nor silently finishes the work itself.

## Orchestrate concurrent independent sessions

Invoke the adapter once per task to launch concurrent sessions. Each invocation is an independent native process that returns its own foreground `session_id` or background `id`. The caller holds the task-to-identifier mapping; the Plugin records no mapping and creates no peer-to-peer channel between sessions.

Every follow-up and lifecycle operation — `run --resume <id>`, `status --cwd <cwd> <id>`, `agents logs <id>`, `agents attach <id>`, `agents stop <id>` — addresses only the exact supplied identifier. All other concurrent sessions remain unchanged.

The Plugin creates no scheduler, session database, memory layer, shadow association, or shared mutable state between invocations. Each session receives only its own caller-authored task, scope, constraints, and coordination instructions verbatim; no rewriting, no truncation, and no crossover of prompt, context, state, or result occurs between sessions.

The Plugin imposes no file ownership, locking, worktree, scheduling, synthesis, or recursion policy. Comparing and synthesizing concurrent results is the caller's responsibility.

When one session fails, blocks, or returns partial output while another completes, each native outcome and continuation reference remains independently actionable. One session's outcome is never substituted for or attributed to another.

## Test

```text
node --test plugins/claude-code/tests/claude-adapter.test.mjs
python3 "${CODEX_HOME:-$HOME/.codex}/skills/.system/plugin-creator/scripts/validate_plugin.py" plugins/claude-code
```
