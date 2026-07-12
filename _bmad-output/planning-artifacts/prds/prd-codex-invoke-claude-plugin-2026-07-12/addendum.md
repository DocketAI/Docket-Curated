# Product Addendum

## Product and packaging boundaries

- The product is a thin wrapper that documents and standardizes use of the locally installed Claude Code CLI, not a new agent runtime.
- Codex can start Claude agents, send tasks, receive results, resume sessions, continue discussions, request reviews, and explicitly delegate code-writing work.
- Selection policy is outside the Plugin. Repository instructions, user instructions, or the Calling Codex Agent determine whether Claude should be invoked.
- The behavioral reference is OpenAI's official Codex plugin for Claude Code, inverted so Codex can delegate to Claude.
- The deliverable follows Codex's native Plugin package and Custom Marketplace conventions; it is not merely a standalone local skill.
- Skill metadata is capability-based so Codex can select the Plugin when external instructions call for the capability, while users can also invoke it explicitly.

## Native capability assumptions

The v1 requirements assume that the installed Claude CLI supplies these native primitives:

- Non-interactive invocation with structured final or streaming output.
- Stable session identifiers and exact session resumption.
- Native foreground and background agent execution.
- Background-job status, log or output retrieval, attachment to a running job, and cancellation.
- Native model, effort, budget, tool, and permission controls.
- Local project context, authentication, configuration, and session persistence.

The Plugin documents reliable common workflows around these primitives and preserves pass-through for additional options. It does not duplicate the complete Claude CLI surface or introduce its own session-memory model.

## Identity and option invariants

Every continuation and Background Job lifecycle operation uses an explicit native Session Identifier or job reference. The Plugin does not provide implicit latest-session lookup or maintain task-to-session association state.

Native option pass-through is bounded only by the Plugin Invariants required to preserve the chosen workflow: working repository, execution mode, explicit native identity, machine-readable foreground output, requested persistence, and an explicit permission-bypass choice. Conflicting options fail before Claude invocation; other options pass through.

## Version compatibility

The v1 minimum supported versions are Codex CLI `0.144.1` and Claude Code `2.1.207` on macOS. Release acceptance runs on those exact baseline versions. Newer versions remain usable when required native capability probes succeed.

## Background lifecycle and result fidelity

For Background Jobs, `claude agents --json --all` is the status source of truth. The Plugin preserves the Claude CLI's native `status` and optional `waitingFor` fields without mapping them into a second state model. An explicit job reference that is absent from the listing yields the Plugin diagnostic `not-found`.

Foreground result fidelity uses Claude's final machine-readable result record as the source of truth. Background output is retrieved through the native job-state, log, or attach interfaces. If Codex, the shell, or another host boundary truncates output, the Plugin marks the result as partial and preserves the native Session Identifier or job reference rather than claim completeness or create a replacement result store.

## Review scope

A working-tree review includes staged, unstaged, and untracked non-ignored files and excludes committed changes. A base-branch review includes committed changes from `merge-base(base, HEAD)` through `HEAD` and excludes working-tree state.
