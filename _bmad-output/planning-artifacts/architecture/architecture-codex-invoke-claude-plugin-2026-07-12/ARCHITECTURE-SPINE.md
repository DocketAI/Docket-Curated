---
name: 'Codex Invoke Claude Plugin'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: Adapter
scope: 'Marketplace-installable macOS Codex Plugin for invoking the existing Claude Code CLI'
status: final
created: '2026-07-12'
updated: '2026-07-12'
binds: [FR-1..FR-30, NFR-1..NFR-15]
sources:
  - '../../prds/prd-codex-invoke-claude-plugin-2026-07-12/prd.md'
  - '../../prds/prd-codex-invoke-claude-plugin-2026-07-12/addendum.md'
  - 'https://learn.chatgpt.com/docs/build-plugins'
  - 'https://code.claude.com/docs/en/agent-view'
  - 'https://nodejs.org/en/about/previous-releases'
companions: []
---

# Architecture Spine — Codex Invoke Claude Plugin

## Design Paradigm

**Adapter.** The `invoke-claude` skill expresses workflows, the stateless Node.js adapter validates Plugin Invariants and translates them into shell-free native invocations, and Claude Code remains the runtime and source of truth.

```mermaid
flowchart LR
    Codex["Calling Codex Agent"] --> Skill["invoke-claude skill"]
    Skill --> Adapter["claude-adapter.mjs"]
    Adapter -->|"argv + positional task; shell false"| CLI["Native Claude CLI"]
    CLI --> Runtime["Claude sessions, jobs, auth, config, and memory"]
    Adapter -->|"inherited PTY"| Agents["Native claude agents view"]
```

Dependencies flow only left to right. Nothing under the Plugin may become a runtime dependency of Claude Code or persist a shadow representation of Claude state.

## Invariants & Rules

### AD-1 — Native Claude owns execution and lifecycle state [ADOPTED]

- **Binds:** FR-5–FR-14, FR-23–FR-27, NFR-4–NFR-11
- **Prevents:** A second runtime, scheduler, daemon, session database, association map, or private-state parser.
- **Rule:** The Plugin invokes the active native Claude CLI and keeps no mutable lifecycle state. Claude owns sessions, background jobs, authentication, configuration, persistence, memory, supervision, and usage data.

### AD-2 — Four-command stateless adapter [ADOPTED]

- **Binds:** FR-2–FR-14, FR-19–FR-22, FR-27, NFR-11, NFR-13–NFR-14
- **Prevents:** Helper commands proliferating into a duplicate Claude API.
- **Rule:** `claude-adapter.mjs` has this complete grammar: `check [--cwd <absolute-path>]`; `run --cwd <absolute-path> [--background] [--resume <session-id> | --session-id <uuid>] [--ephemeral] [-- <native-options...>]`; `status --cwd <absolute-path> <background-id>`; and `agents [--cwd <absolute-path> | <logs|attach|stop> <background-id>]`. Adapter options precede `--`; native options follow it. Fresh, resume, follow-up, foreground, and background work use `run`; review, brainstorming, consultation, and editing remain skill recipes.

### AD-3 — Every lifecycle operation is explicitly addressed [ADOPTED]

- **Binds:** FR-6–FR-14, FR-23–FR-24, NFR-4–NFR-7
- **Prevents:** Latest-session ambiguity and cross-session prompt, status, or result attribution.
- **Rule:** Resume and follow-up require the exact native Session Identifier returned by foreground JSON. Background lifecycle operations require the exact short `id` printed by `claude --bg` or present as `entry.id` in `claude agents --json --all`; `status` never matches `name`, `sessionId`, prefixes, or recency. Fresh resumable runs expose the returned native Session Identifier, and the skill reports the directly usable `claude --resume <session-id>` handoff command. Independent invocations share no Plugin state and may run concurrently.

### AD-4 — Invocation transport preserves Plugin Invariants [ADOPTED]

- **Binds:** FR-5, FR-7–FR-9, FR-13, FR-18–FR-19, FR-25–FR-26, FR-28, FR-30, NFR-1–NFR-3, NFR-6
- **Prevents:** Shell injection, prompt corruption, incidental repository changes, lifecycle conflicts, and implicit permission escalation.
- **Rule:** `run` receives the complete task on stdin, rejects an empty task, and passes it to `claude` as one positional argv value using `shell: false`; it never truncates or evaluates task text. The adapter owns cwd, execution mode, explicit identity, foreground machine output, requested persistence, and the absence of implicit permission bypass. The closed pass-through conflict set is `-p`, `--print`, `--input-format`, `--output-format`, `--bg`, `--background`, `-c`, `--continue`, `-r`, `--resume`, `--session-id`, `--fork-session`, `--from-pr`, `--no-session-persistence`, `--replay-user-messages`, `--include-partial-messages`, `--include-hook-events`, and `--prompt-suggestions`, including `--flag=value` forms. Conflicts and the combinations `--resume` with `--session-id`, or `--ephemeral` with `--background` or `--resume`, fail before Claude starts; all other native options pass through unchanged.

### AD-5 — Native output and exit semantics cross the bridge unchanged [ADOPTED]

- **Binds:** FR-6, FR-10–FR-11, FR-14, FR-20–FR-22, FR-24, NFR-5–NFR-7
- **Prevents:** A Plugin response model that rewrites, condenses, misattributes, or falsely completes Claude output.
- **Rule:** Foreground `run` invokes `claude -p --input-format text --output-format json`, waits for process exit, and treats the single native JSON result as final only after exit `0`. Background `run` invokes `claude --bg` without print or output-format flags, returns the native launch text and short background `id`, and never presents launch success as task completion. Native stdout, stderr, structured fields, and post-spawn exit status remain unchanged. Adapter diagnostics use stderr. Exit `0` means Plugin success, `1` a valid diagnostic negative, and `2` malformed or conflicting adapter input; after Claude starts, its exit code wins. The adapter never infers truncation from output length. Only explicit truncation metadata or a marker supplied by Claude, the shell, or the Codex host surface triggers partial presentation; the skill instructs the Calling Codex Agent to add a separate `PARTIAL OUTPUT` label outside the unchanged native payload and retain the exact attach or resume reference. Without an explicit signal, the Plugin makes no truncation claim and creates no result envelope or store. Write-capable recipes require Claude to identify touched files in its result.

### AD-6 — Readiness is diagnostic and capability-gated [ADOPTED]

- **Binds:** FR-2–FR-4, NFR-8–NFR-10, NFR-15
- **Prevents:** Delegation through a missing, unauthenticated, incompatible, or silently drifted Claude installation.
- **Rule:** `check` resolves `claude` from active `PATH`, checks the version floor, runs native authentication status, and verifies these capabilities: `--print`, text input, JSON output, `--resume`, `--session-id`, `--bg`, permission mode, allowed/disallowed tools, `agents --json --all --cwd`, `auth status --json`, `logs`, `attach`, and `stop`. Its single JSON record has exactly `status`, `stage`, `claudeVersion`, `authenticated`, `missingCapabilities`, `nativeError`, and `nextSteps`; unavailable values are `null` and collections are arrays. Evaluation order is Node runtime, Claude binary, Claude version, capabilities, authentication command, authentication state, then ready; the first failing stage wins. Status is one of `ready`, `missing`, `unsupported`, `unauthenticated`, or `unusable`. It exits nonzero unless ready, provides actionable but non-executing native installation or login commands, and never installs, upgrades, configures, or authenticates Claude.

### AD-7 — Background lifecycle uses exact native identifiers [ADOPTED]

- **Binds:** FR-9–FR-12, FR-14, FR-20, NFR-6, NFR-15
- **Prevents:** Ambiguous session selection, terminal-UI scraping, private-state reads, direct process signaling, or invented lifecycle states.
- **Rule:** `status` reads `claude agents --json --all --cwd <cwd>`, matches exactly one `entry.id`, preserves native `state`, `status`, and `waitingFor`, and otherwise returns only `{"status":"not-found","ref":"<id>"}`. `agents logs <id>`, `agents attach <id>`, and `agents stop <id>` invoke native `claude logs`, `claude attach`, and `claude stop`; bare `agents` may open the native view. Logs from `working` or `blocked` entries are marked non-final. The skill checks `status` before stop, does not stop `done`, `failed`, or `stopped` entries again, and verifies status after a stop.

### AD-8 — Repository root is the complete Plugin package [ADOPTED]

- **Binds:** FR-1, FR-29, NFR-11–NFR-14
- **Prevents:** Invalid marketplace paths, build pipelines, unused extension surfaces, and installation ambiguity.
- **Rule:** The marketplace repository root contains `.agents/plugins/marketplace.json`, `README.md`, and the Plugin package at `plugins/claude-code/`. The catalog uses local source path `./plugins/claude-code`; that package contains the manifest, skill, adapter, and test. Neither root contains a package-manager manifest, runtime dependency, compilation step, MCP server, app, hook, daemon, or state directory.

### AD-9 — Skill recipes are capable but policy-neutral [ADOPTED]

- **Binds:** FR-15–FR-18, FR-25–FR-29, NFR-1–NFR-3, NFR-12–NFR-14
- **Prevents:** The Plugin deciding when Claude is preferable, imposing coordination policy, or weakening review boundaries.
- **Rule:** Skill metadata describes capabilities only. Recipes preserve caller-authored task, scope, permissions, and coordination instructions. Consultation uses native `--permission-mode plan` with exactly `Read`, `Grep`, and `Glob`; `Bash`, `Edit`, `Write`, `NotebookEdit`, caller tool-list or permission-mode overrides, and permission bypass are rejected before spawn. Review recipes use the same plan/no-write boundary and additionally permit only the specific read-only Git commands needed to establish the selected target. They reject caller-supplied permission mode, tool-list, allowed/disallowed-tool, and permission-bypass options instead of allowing overrides. Working-tree scope is staged, unstaged, and untracked non-ignored files only; base-branch scope is `merge-base(base, HEAD)..HEAD` committed changes only and fails if the base cannot be resolved. A clean Working Tree Review Target or an empty `merge-base(base, HEAD)..HEAD` range returns `No reviewable changes found for <target>. Claude was not invoked.` before `run`; the recipe never substitutes another target or inspects unrelated content. Normal Review asks for correctness findings; Adversarial Review inherits every target rule and also challenges assumptions, tradeoffs, alternatives, and failure modes. Write capability and native bypass require explicit caller choices.

### AD-10 — Verification uses a fake CLI by default [ADOPTED]

- **Binds:** FR-1–FR-4, FR-8–FR-18, FR-20–FR-26, FR-28, FR-30, NFR-1–NFR-10, NFR-15
- **Prevents:** Billable, authenticated, flaky, or stateful default tests and untested transport boundaries.
- **Rule:** One `node:test` file injects a fake `claude` through `PATH` and covers the complete adapter grammar, readiness schema and failure precedence, task and argv transport, the closed conflict set, foreground/background result semantics, exact `entry.id` matching, native logs/attach/stop routing, output and exit preservation, not-found, and concurrent isolation. The same file statically asserts the skill recipe's exact consultation allowlist, empty-target no-spawn diagnostic, and explicit-signal-only `PARTIAL OUTPUT` presentation contract; fake-boundary fixtures cover both an explicit truncation signal and absence of a signal. Release acceptance also installs the Plugin from its Custom Marketplace, verifies `invoke-claude` is available in a new Codex task, and runs an explicit authenticated smoke test for real spawn, resume, background, status, logs, attach, and stop. Tests and diagnostics never sign in.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming | Marketplace Plugin `claude-code`; skill `invoke-claude`; helper commands `check`, `run`, `status`, `agents`; native identifiers retain native names and values. |
| Data and formats | JSON is the machine format. `run` and matched `status` return native records without an envelope. Plugin diagnostic records contain a `status`; validation prose goes to stderr. |
| Process execution | Resolve executables from active `PATH`; inherit environment; set explicit repository cwd; read tasks from helper stdin and pass each as one positional argv value; never evaluate a shell command string. |
| State and concurrency | No Plugin persistence or global mutable state. The caller retains each native Session Identifier or job reference. |
| Permissions | Preserve Codex and Claude authority boundaries. Never add bypass flags or mutate authentication. |
| Errors | Validate before spawn where possible; use Plugin exit `1` for valid negatives and `2` for malformed/conflicting calls; preserve native exit codes after spawn. |

## Stack

| Name | Version |
| --- | --- |
| Codex CLI and Plugin format | 0.144.1 baseline |
| Claude Code | 2.1.207 minimum and baseline |
| Node.js ESM | 24.11.0 LTS minimum |
| Node test runner | Node.js 24.11.0 built-in |
| macOS | v1 supported platform |

## Structural Seed

```text
codex-invoke-claude-plugin/
  .agents/plugins/
    marketplace.json
  plugins/claude-code/
    .codex-plugin/
      plugin.json
    skills/invoke-claude/
      SKILL.md
    scripts/
      claude-adapter.mjs
    tests/
      claude-adapter.test.mjs
  README.md
```

### Operational envelope

| Dimension | Binding |
| --- | --- |
| Deployment | Installed from the configured Custom Marketplace into Codex; no separately deployed service. |
| Runtime | Short-lived local Node process spawning the existing local Claude process on macOS. |
| Configuration | Active `PATH`, environment, repository cwd, and native Claude configuration are inherited; the Plugin adds no secrets or provider configuration. |
| Persistence | Native Claude session and background-job storage only. |
| Concurrency | Independent adapter and Claude processes addressed by native identifiers; no shared Plugin state. |
| Observability | Native stdout, stderr, exit codes, structured results, status objects, logs, attach, stop, and agent view. |
| Failure boundary | Pre-spawn validation is Plugin-owned; post-spawn execution, authentication, permission, provider, and service failures remain native and identifiable. |
| Release acceptance | Marketplace install and new-task discovery, the offline fake-CLI suite, and an explicit authenticated smoke test on the pinned Codex and Claude baselines. |

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| Distribution and discovery — FR-1, FR-29 | Plugin manifest, marketplace catalog, skill metadata | AD-8, AD-9 |
| Readiness — FR-2–FR-4 | `check` | AD-2, AD-6 |
| Fresh, continuation, resume, foreground, background — FR-5–FR-9 | Skill recipes, `run`, native Claude CLI | AD-1–AD-5 |
| Status, output, cancellation — FR-10–FR-12 | `status`, `agents`, native Claude lifecycle | AD-3, AD-7 |
| Explicit identity and handoff — FR-13–FR-14 | Skill recipes, native result metadata | AD-3, AD-5 |
| Review, consultation, and editing — FR-15–FR-18 | Skill recipes over `run` | AD-4, AD-9 |
| Native controls, results, metadata, failures — FR-19–FR-22 | `run`, native structured output | AD-4–AD-6 |
| Concurrent sessions and instruction fidelity — FR-23–FR-27 | Independent processes and caller-held identifiers | AD-1, AD-3–AD-5, AD-9 |
| Permissions and option pass-through — FR-28, FR-30 | Skill recipes and adapter validation | AD-4, AD-9 |
| Security and authority — NFR-1–NFR-3 | Adapter validation and native controls | AD-4, AD-9 |
| Reliability and fidelity — NFR-4–NFR-7 | Explicit identity and native passthrough | AD-3, AD-5, AD-7 |
| Platform and dependency policy — NFR-8–NFR-11 | Readiness, stack, package | AD-1, AD-6, AD-8 |
| Discoverability and maintainability — NFR-12–NFR-15 | Manifest, skill, readiness probes | AD-6, AD-8–AD-10 |

## Deferred

| Decision | Revisit condition |
| --- | --- |
| Linux or Windows support and a minimum macOS release | Product scope expands beyond macOS v1 or baseline testing proves an OS floor is necessary. |
| Additional adapter commands | A required accepted workflow cannot be expressed safely through `run`, `status`, `agents`, or native option pass-through. |
| Runtime dependencies or a package-manager manifest | A required behavior cannot be implemented correctly with Node 24.11 built-ins. |
