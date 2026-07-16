---
status: accepted
date: 2026-07-12
decision-makers: Maneesh
---

# Transport tasks shell-free over stdin with a closed conflict set

## Context and Problem Statement

The delegated task is arbitrary user/agent text that must reach Claude exactly, and the caller may also pass native Claude options. Interpolating the task into a shell command would risk injection and corruption, and unrestricted option pass-through could silently override the invariants the adapter owns (cwd, execution mode, identity, output format, persistence, permission bypass).

## Decision Drivers

* Task text must reach Claude verbatim — never truncated, evaluated, or shell-interpreted.
* The adapter must own a fixed set of invariants that no caller option may override.
* The recipe author and the adapter validator are built independently; "which options conflict" must be enumerable, not a judgment call (divergence review, HIGH).

## Considered Options

* Task on stdin + single positional argv with `shell: false`, plus a closed reserved-option conflict table
* Task interpolated into a shell command string
* Task as an argv value but with open, best-effort option filtering

## Decision Outcome

Chosen option: "stdin + single positional argv with `shell: false`, plus a closed conflict set". `run` reads the complete task from stdin, rejects an empty task, and passes it to `claude` as one positional argv value with `shell: false`. The adapter owns cwd, execution mode, explicit identity, foreground machine output, requested persistence, and the absence of implicit permission bypass. A closed set of native flags (including `--flag=value` forms) conflicts with those owned invariants and fails *before* Claude starts: `-p`, `--print`, `--input-format`, `--output-format`, `--bg`, `--background`, `-c`, `--continue`, `-r`, `--resume`, `--session-id`, `--fork-session`, `--from-pr`, `--no-session-persistence`, `--replay-user-messages`, `--include-partial-messages`, `--include-hook-events`, `--prompt-suggestions`. The combinations `--resume` with `--session-id`, and `--ephemeral` with `--background` or `--resume`, also fail pre-spawn. All other native options pass through unchanged.

### Consequences

* Good, because task text cannot be shell-injected or mangled, and cannot collide with argv.
* Good, because the conflict set is a closed table the tests can exhaustively cover.
* Bad, because the conflict table is tied to the supported Claude baseline and must be revisited when native flags change — capability probing in `check` guards this.

### Confirmation

The fake-CLI suite covers task/argv transport, the closed conflict set with `--flag=value` forms, and the forbidden adapter-option combinations.

## Pros and Cons of the Options

### stdin + positional argv, `shell: false`, closed conflict set

* Good, because verbatim, injection-proof, enumerable.
* Neutral, because the conflict table needs maintenance across Claude versions.

### Shell command string

* Bad, because it invites injection and quoting corruption of arbitrary task text.

### Open best-effort option filtering

* Bad, because a newly accepted alias could silently override an adapter-owned invariant — the exact narrow-implementation hazard the divergence review identified.

## More Information

Source: architecture spine AD-4, refined by the adversarial-divergence review ("reserved-option/conflict contract is not enumerable"). Binds FR-5, FR-7–FR-9, FR-13, FR-18–FR-19, FR-25–FR-26, FR-28, FR-30, NFR-1–NFR-3, NFR-6.
