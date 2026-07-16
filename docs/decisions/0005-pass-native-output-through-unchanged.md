---
status: accepted
date: 2026-07-12
decision-makers: Maneesh
---

# Pass native output and exit status through unchanged

## Context and Problem Statement

When Claude produces a result, the plugin must return it to Codex. A plugin-defined response model would tempt rewriting, condensing, re-attributing, or falsely marking work complete — and inferring "the output was cut off" from length alone would fabricate a claim Claude never made.

## Decision Drivers

* Codex must see Claude's real output, exit status, and structured fields — not a plugin paraphrase.
* Launch success must never be presented as task completion (especially for background runs).
* Truncation is a claim; it must come from an explicit signal, never a heuristic.

## Considered Options

* Pass native stdout/stderr/exit status through unchanged, with no plugin result envelope
* Wrap results in a plugin envelope that normalizes/summarizes output
* Infer completion and truncation from output content/length

## Decision Outcome

Chosen option: "Pass native output through unchanged, no envelope". Foreground `run` invokes `claude -p --input-format text --output-format json`, waits for process exit, and treats the single native JSON result as final only after exit `0`. Background `run` invokes `claude --bg` (no print/output-format flags), returns the native launch text and short background `id`, and never presents launch as completion. Native stdout, stderr, structured fields, and post-spawn exit status are unchanged; adapter diagnostics go to stderr. Exit codes: `0` plugin success, `1` a valid diagnostic negative, `2` malformed/conflicting adapter input — and after Claude starts, Claude's exit code wins. The adapter never infers truncation from length; only an explicit truncation marker from Claude, the shell, or the Codex host triggers a separate `PARTIAL OUTPUT` label placed *outside* the unchanged native payload.

### Consequences

* Good, because Codex always receives faithful native output and status.
* Good, because there is no envelope or result store to drift or misattribute.
* Bad, because Codex (not the plugin) must interpret and synthesize native output — the plugin adds no convenience summary.

### Confirmation

The fake-CLI suite covers foreground/background result semantics, output and exit preservation, and both the explicit-truncation-signal and no-signal cases for the `PARTIAL OUTPUT` contract.

## Pros and Cons of the Options

### Unchanged pass-through, no envelope

* Good, because faithful and stateless.
* Neutral, because interpretation is the caller's job.

### Normalizing plugin envelope

* Bad, because it rewrites/condenses Claude's output and can misattribute or falsely complete it.

### Inferring completion/truncation

* Bad, because it fabricates claims Claude never made and can strand background work by mislabeling launch as done.

## More Information

Source: architecture spine AD-5, refined by the adversarial-divergence review ("per-mode completion/result semantics"). Binds FR-6, FR-10–FR-11, FR-14, FR-20–FR-22, FR-24, NFR-5–NFR-7.
