# Architecture Reviewer Gate — Adversarial Divergence Lens

**Artifact:** `ARCHITECTURE-SPINE.md`  
**Verdict:** **CHANGES REQUIRED** — the Adapter boundary is appropriately small, but the command and lifecycle contracts are not yet precise enough to keep independently implemented skill recipes, adapter logic, and tests compatible.

## Method

For each finding, the pair below represents two units built independently one level below the spine. Each unit can plausibly claim compliance with every adopted AD, yet the pair does not interoperate or yields materially different behavior.

## Findings

### HIGH — `run` has no canonical command grammar

**Evidence:** AD-2 assigns fresh, resume, follow-up, foreground, and background behavior to `run` but defines no adapter arguments (`ARCHITECTURE-SPINE.md:43-47`). AD-4 says native options begin after `--`, while only naming the concepts the adapter owns (`:55-59`). The conventions likewise require an explicit cwd without specifying how it is supplied (`:99-106`).

**Divergence pair:**

- The adapter implements `run --cwd <path> --resume <id> --background -- <native-options>`.
- The skill implements `run --mode background --session <id> --cwd=<path> -- <native-options>`.

Both preserve stdin transport, native argv after `--`, explicit identity, cwd, and execution mode. They still cannot communicate.

**Why it matters:** Every recipe depends on this seam. Tests written from either interpretation could pass against their own fake CLI while the installed skill fails against the adapter.

**Disposition:** **Autofix.** Bind the complete adapter grammar: positional command, wrapper-owned flags and value forms, required/optional arguments, defaults, forbidden combinations, delimiter behavior, and stdin requirements. Keep the surface small; this is a contract, not a new abstraction.

### HIGH — Foreground and background `run` do not have separately bound completion/result semantics

**Evidence:** AD-4 says the adapter owns execution mode (`ARCHITECTURE-SPINE.md:55-59`), but AD-5 only fixes foreground invocation and output (`:61-65`). AD-3 requires fresh resumable runs to expose a Session Identifier (`:49-53`), while no rule says what a successful background launch emits, when the adapter returns, or which native reference must be retained.

**Divergence pair:**

- One adapter treats background as a native launch option, waits only for a native job record, emits that record, and exits while Claude continues.
- Another starts a detached child, emits a foreground-style acknowledgement or process-derived reference, and exits as soon as spawning succeeds.

Both are stateless, use native Claude execution, and can claim to preserve native output. Only the first necessarily yields a reference usable by `status`.

**Why it matters:** This can strand background work, mislabel launch success as task completion, or produce a reference that lifecycle commands cannot consume. It also leaves foreground resume versus follow-up indistinguishable at the wire boundary.

**Disposition:** **Autofix.** Bind per-mode invocation and return conditions using verified native semantics: when `run` returns, which native record reaches stdout, which Session Identifier/job reference the caller retains, and what counts as launch failure versus task failure. Do not add a Plugin envelope.

### HIGH — Native-reference matching is undefined

**Evidence:** AD-3 permits either a native Session Identifier or job reference (`ARCHITECTURE-SPINE.md:49-53`). AD-7 requires `status <native-ref>` to return the “exact matched native object” from `claude agents --json --all`, but does not name the eligible native field or collision behavior (`:73-77`). “Native identifiers retain native names and values” does not define the lookup (`:99-104`).

**Divergence pair:**

- One `status` implementation compares the supplied value only with a top-level job `id` using byte-for-byte string equality.
- Another searches both job and session fields, accepts prefixes or case-normalized values, and returns the first match.

Both use only the documented native JSON surface and return an unchanged native object. They can select different sessions from the same input.

**Why it matters:** Exact attribution under concurrency is the central reliability invariant. Ambiguous matching defeats AD-3 even without any Plugin state.

**Disposition:** **Autofix.** Bind the supported reference kinds to verified native JSON field paths, strict comparison rules, and zero/one/multiple-match outcomes. Prefer exact equality and fail closed on ambiguity. If Session Identifiers are not present in the agent listing, state that `status` accepts only the native job reference rather than implying interchangeability.

### HIGH — The reserved-option/conflict contract is not enumerable

**Evidence:** AD-4 reserves cwd, execution mode, identity, machine output, persistence, and permission-bypass behavior, then requires conflicting native options to fail (`ARCHITECTURE-SPINE.md:55-59`). It never binds the native flags or aliases in those categories, nor defines same-value duplicates, opposite flags, or the failure precedence. AD-10 promises tests for “option conflicts” without defining the matrix (`:91-95`).

**Divergence pair:**

- One adapter rejects only exact duplicate spellings such as its known output-format and resume flags.
- Another rejects every native flag in a semantic category, including aliases and permission flags, even when the caller supplies the adapter-owned value.

Both can reasonably claim to preserve Plugin Invariants. Their pass-through behavior and safety posture differ.

**Why it matters:** A recipe may work under one implementation and fail under another; worse, a newly accepted alias can silently override an adapter-owned invariant in the narrower implementation.

**Disposition:** **Autofix.** Bind a closed reserved-option table for the supported Claude baseline: adapter-owned native flags and aliases, required values, whether identical duplicates are accepted, and conflicting combinations. Capability probes must fail `check` when that contract can no longer be established.

### HIGH — Exact-reference output/cancellation is not implementable through the declared `agents` seam

**Evidence:** AD-3 requires explicit addressing for output and cancellation (`ARCHITECTURE-SPINE.md:49-53`). AD-7 exposes only the global native interactive agent view for those operations, refuses UI scraping or automation, and simultaneously says the skill addresses the exact reference and reruns status after cancellation (`:73-77`). The Deferred section confirms there is no headless exact-reference path (`:166-173`).

**Divergence pair:**

- One skill launches `agents`, tells the operator which reference to select, and treats the eventual selection/cancellation as user-confirmed.
- Another drives the PTY by row text or keystrokes to select the requested reference and then reruns `status`.

The first cannot guarantee that the selected row is the requested reference. The second violates the prohibition on automating undocumented UI semantics. No pair of skill and adapter implementations can satisfy all stated guarantees.

**Why it matters:** Under concurrent sessions, output can be attributed to or cancellation applied to the wrong job. This is an enforceability gap, not merely omitted syntax.

**Disposition:** **Discuss or autofix the guarantee boundary.** Until Claude provides a documented exact-reference command, define `agents` as a user-confirmed native-UI handoff: the Plugin must display the requested reference before launch, but selection correctness and the cancellation action are not Plugin-enforced. Retain the exact-reference guarantee only for operations whose native surface accepts or deterministically matches that reference.

### MEDIUM — `check` producer and consumers have no stable JSON schema or failure precedence

**Evidence:** AD-6 enumerates statuses and says a record names the failing stage, native error, and actionable commands, but does not bind field names, types, required/conditional fields, or which failure wins when several checks fail (`ARCHITECTURE-SPINE.md:67-71`). The data convention only says Plugin diagnostic records contain a `status` (`:99-106`).

**Divergence pair:**

- The adapter emits `{status, stage, error, commands: string[]}` and stops at the first failed probe.
- The skill expects `{status, failure: {stage, nativeError}, remediation: {commands: string[]}}`, or expects authentication failure to outrank version/capability failures.

Each independently follows the prose, but readiness gating breaks or reports inconsistent remediation.

**Why it matters:** `check` is the only Plugin-owned machine response consumed by recipes. Native pass-through cannot repair ambiguity in this record.

**Disposition:** **Autofix.** Bind the minimal JSON schema and deterministic check order/precedence. Recommended required fields are `status` and `stage`; conditionally bind version, native error, and remediation command arrays only where available.

### MEDIUM — “Required capabilities” are not a shared probe contract

**Evidence:** AD-6 requires capability probing without enumerating the observable capabilities (`ARCHITECTURE-SPINE.md:67-71`). AD-10 says readiness is tested but does not fix what must be proven (`:91-95`).

**Divergence pair:**

- One adapter probes only command/flag presence in help output.
- Another executes non-billable structured probes for JSON result shape, resume identity, background launch, agent listing, and PTY availability.

Both may mark the same newer Claude version differently, and both can claim to have probed “required capabilities.”

**Why it matters:** Forward compatibility is only as strong as this shared definition; otherwise NFR-15 reduces to implementation preference.

**Disposition:** **Autofix.** Enumerate the minimum capabilities that must be observable for each command (`run`, `status`, `agents`) and require all of them for `ready`. Leave the exact non-billable probe mechanics to implementation if necessary.

## Divergence Matrix

| Seam | Independent units | Missing binding | Severity |
| --- | --- | --- | --- |
| `run` invocation | Skill recipe ↔ adapter parser | Canonical grammar and defaults | High |
| Execution lifecycle | Adapter launcher ↔ skill result handling | Per-mode return/reference semantics | High |
| `status` lookup | Adapter matcher ↔ caller-held native ref | Eligible fields and exact-match rules | High |
| Native pass-through | Recipe argv ↔ adapter validator | Reserved-option/conflict table | High |
| Output/cancel | Skill PTY handoff ↔ native agent view | Enforceable exact-reference path | High |
| Readiness result | Adapter producer ↔ skill consumer | JSON schema and failure precedence | Medium |
| Forward compatibility | Capability probe ↔ command implementations | Required capability set | Medium |

## Gate Summary

- Critical: 0
- High: 5
- Medium: 2
- Low: 0

The spine should not be finalized until the command grammar, per-mode result semantics, identifier matching, and conflict matrix are bound. The native-UI lifecycle limitation requires an explicit guarantee-boundary decision; it cannot be solved by implementation detail while preserving AD-1 and AD-7.

## Final Fix Validation

**Verdict:** **PASS** — all five high-severity divergence pairs are resolved by the revised spine.

| Retried divergence pair | Result | Revised binding |
| --- | --- | --- |
| Skill recipe ↔ adapter command grammar | Pass | AD-2 fixes the complete four-command grammar, option ordering, value forms, and lifecycle subcommands. |
| Adapter launcher ↔ result consumer completion semantics | Pass | AD-5 separately binds foreground process completion and background launch/reference semantics. |
| Caller-held reference ↔ `status` matcher | Pass | AD-3 and AD-7 restrict background identity to exact `entry.id` equality and exclude names, session IDs, prefixes, and recency. |
| Native option pass-through ↔ invariant validator | Pass | AD-4 supplies a closed conflict set, covers `--flag=value`, and names forbidden adapter-option combinations. |
| Exact lifecycle request ↔ native lifecycle operation | Pass | AD-7 replaces global-UI-only control with exact-id native `logs`, `attach`, and `stop` commands; bare `agents` is now optional viewing only. |

The earlier capability-probe divergence is also resolved: AD-6 enumerates the required observable capabilities, and AD-10 binds their verification surface.

**Previously remaining non-blocking finding:** the `check` JSON record lacked a field-level schema and deterministic failure-stage precedence. This is resolved by the final validation below.

## Final Readiness Validation

**Verdict:** **PASS** — the revised AD-6 fixes the exact seven-field readiness record, null/array representation, status vocabulary, ordered evaluation stages, and first-failure precedence. AD-10 explicitly requires the fake CLI suite to verify both schema and precedence. The final producer/consumer divergence is closed.

**Remaining critical/high findings:** None.
