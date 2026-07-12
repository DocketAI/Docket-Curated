# Lifecycle and Delegation Contracts

## Readiness

- Readiness completes before any delegated work starts.
- An unready result identifies the failing stage, preserves the native error when available, and gives native installation or login commands without executing them.
- Compatibility is capability-based at and above the release floor; unsupported native semantics are diagnosed, not emulated.

## Addressing and handoff

- Foreground resume and follow-up use the exact native Session Identifier returned by Claude JSON.
- Background status, logs, attach, and stop use the exact short background `id` returned by Claude.
- No lifecycle operation resolves by recency, inferred caller association, display name, or prefix.
- A resumable result exposes both its Session Identifier and the directly usable `claude --resume <session-id>` command.

## Result matrix

| Native outcome | Required Plugin behavior |
| --- | --- |
| Foreground exit `0` | Return the final native JSON result, Session Identifier, metadata, and evidence. |
| Foreground nonzero exit | Preserve native stdout, stderr, and exit status; do not fabricate a result. |
| Background launch | Return the native short `id` and management references; never present launch as task completion. |
| `working` | Return native state and recent logs as non-final output with the background `id`. |
| `blocked` | Return native state, `waitingFor` when present, and recent logs as non-final output with the background `id`. |
| `done` | Return exposed native final output and attach or resume information. |
| `failed` | Return native failure evidence and any partial logs as non-final, retaining attach or resume information. |
| `stopped` | Return native stopped state and any partial logs as non-final, retaining attach or resume information. |
| `not-found` | Return only the Plugin `not-found` diagnostic for the supplied `id`; invent no state or result. |

- Stop checks native state first. `done`, `failed`, and `stopped` are no-ops whose unchanged state is reported; an active stop is followed by native status verification.
- The adapter never detects truncation heuristically and never wraps native output. When a native or host boundary supplies explicit truncation metadata or a marker, the skill/Calling Codex presentation adds a separate `PARTIAL OUTPUT` label and retains the exact attach or resume reference. Without an explicit signal, no truncation claim is made. No replacement result store is created.

## Delegation modes

- Consultation, brainstorming, and discussion use `--permission-mode plan` with exactly `Read`, `Grep`, and `Glob`; they reject `Bash`, `Edit`, `Write`, `NotebookEdit`, caller tool-list or permission-mode overrides, and permission bypass before spawn.
- Normal Review reports correctness findings and preserves evidence, file paths, line references, uncertainty, and residual risk.
- Adversarial Review uses the same read-only authority and additionally challenges assumptions, tradeoffs, alternatives, and failure modes.
- Working Tree Review covers staged, unstaged, and untracked non-ignored files; it excludes committed-only and ignored changes.
- Base Branch Review covers committed `merge-base(base, HEAD)..HEAD` changes; it excludes working-tree state and fails if the base cannot be resolved.
- A clean Working Tree Review Target or empty Base Branch Review range returns `No reviewable changes found for <target>. Claude was not invoked.` before Claude starts. No alternate target or unrelated repository content is substituted. Adversarial Review inherits this rule.
- Write delegation requires explicit native write authority, the caller's complete scope and coordination instructions, and touched-file reporting.

## Result fidelity and orchestration

- Preserve Claude findings, evidence, file and line references, uncertainties, permission failures, native errors, usage metadata, identifiers, and continuation information without semantic condensation.
- Multiple sessions remain independent. Codex retains identifiers, coordinates file scope, compares opinions, and synthesizes outcomes; the Plugin performs none of those orchestration decisions.
- A failed or missing Claude invocation never turns into an implicit Codex implementation or substitute review.
