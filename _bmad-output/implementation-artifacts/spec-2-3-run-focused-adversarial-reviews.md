---
title: 'Story 2.3: Run Focused Adversarial Reviews'
type: 'feature'
created: '2026-07-16'
status: 'done'
baseline_revision: '76b7b839c1507edf88b8a45c5279ad3985403900'
final_revision: 'da111c97ac3e6bc24848e6564a85533cda5a51e0'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-2-context.md'
  - '{project-root}/plugins/claude-code/skills/invoke-claude/SKILL.md'
  - '{project-root}/plugins/claude-code/scripts/claude-adapter.mjs'
  - '{project-root}/plugins/claude-code/tests/claude-adapter.test.mjs'
  - '{project-root}/README.md'
warnings: [oversized]
---

<intent-contract>

## Intent

**Problem:** Codex has no documented, enforced way to ask Claude for an *adversarial* review — one that challenges assumptions, tradeoffs, alternatives, and failure modes — of an exact repository change target. The `invoke-claude` skill lists adversarial review as later-story; only defect-focused Normal Review exists.

**Approach:** Add a policy-neutral **Adversarial Review** recipe to `SKILL.md` (and mirror it in `README.md`) that reuses Story 2.2's Normal Review target-construction, unresolvable-base, empty-target no-spawn, override-rejection, and authority-argv rules *by reference* (identical read-only authority: `--permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit`), and differs only in the framing: the caller's complete focus text, scope, constraints, and requested challenge areas reach Claude verbatim, findings challenge assumptions/tradeoffs/alternatives/failure modes, and the recipe never substitutes a Normal Review or a Codex-authored critique. No adapter code changes — `run` already passes these native options through.

## Boundaries & Constraints

**Always:**
- Native authority is exactly `--permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit` after the adapter `--` delimiter — byte-identical to Normal Review. Allowlist grants only Read, Grep, Glob, and those three read-only Git commands; Edit, Write, NotebookEdit explicitly denied.
- Target construction inherits Normal Review exactly: **Working Tree Review Target** (staged/unstaged/untracked non-ignored files at invocation; committed-only and ignored excluded) or **Base Branch Review Target** (committed changes in `merge-base(<base>, HEAD)..HEAD` only). Run as read-only Git preflight before invoking `run`; the SKILL.md Adversarial section references the Normal Review section as the canonical target spec rather than re-deriving the rules.
- Unresolvable base (cannot resolve or no usable merge base) fails before Claude starts and reports the target-resolution failure; no silent fallback to the working tree or another base.
- On a clean Working Tree Review Target or an empty `merge-base(<base>, HEAD)..HEAD` range, return exactly `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`; substitute no other target, inspect no unrelated content, fabricate no findings.
- Before invoking `run`, reject any caller-supplied permission-mode, tool allow/deny/restrict, permission-bypass, or target-changing option — `--permission-mode`, `--allowed-tools`, `--allowedTools`, `--disallowed-tools`, `--disallowedTools`, `--tools`, `--dangerously-skip-permissions`, and `--add-dir` (including `--flag=value` forms) — naming the exact rejected option and not spawning Claude.
- The established target descriptor and the caller's **complete** focus text, scope, constraints, and requested challenge areas reach Claude verbatim as one positional argv value via the host stdin channel; the recipe adds no semantic rewriting and no opinion about the approach being reviewed or whether Claude should have been selected.
- Findings challenge assumptions, tradeoffs, alternatives, and failure modes while addressing the supplied focus. On failure, denial, or no result, native stdout, stderr, exit status, counterarguments, evidence, file/line references, uncertainty, residual risk, metadata, and continuation identifiers pass through unchanged; the recipe never retries at broader authority, never fabricates a finding or successful review, and never substitutes a Normal Review or a Codex-authored critique.
- `PARTIAL OUTPUT` presentation applies only on an explicit native/host truncation signal (inherited contract); no truncation is inferred otherwise.
- Verification stays offline via the fake-CLI `node:test` suite (AD-10); tests never authenticate or spawn real Claude.

**Block If:**
- The pinned Claude baseline (2.1.207) does not honor the `Bash(git <cmd> *)` prefix-pattern form or variadic `--allowed-tools`/`--disallowed-tools`. These live-behavior facts are already governed by Story 2.2's Block-If and confirmed present by that story's shipped recipe; do not re-litigate offline. Only HALT if implementation evidence newly contradicts the shipped Normal Review authority.

**Never:**
- Do not add a new adapter command or modify `claude-adapter.mjs` grammar (AD-2/AD-9: adapter closed at `check`, `run`, `status`, `agents`; these native options already pass through).
- Do not re-derive or fork the target-construction rules — reference Story 2.2's Normal Review section. Do not change Normal Review's behavior or wording except the trailing later-story line.
- Do not add background execution, concurrency, write authority, a result envelope, or coordination policy. Adversarial Review is foreground only.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Working Tree target, changes present | Focus/challenge instructions on stdin; working-tree target | `run --cwd <abs> -- --permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit` spawns Claude; native JSON passes through on exit 0 | No error expected |
| Base Branch target, commits present | Instructions + base ref; `merge-base(base, HEAD)..HEAD` non-empty | Same authority argv; target scoped to committed range only | No error expected |
| Unresolvable base | Base ref that cannot resolve or has no merge base | Fails before spawn, reports target-resolution failure; no fallback | Fail pre-spawn; no substitute target |
| Empty target | Clean working tree, or empty committed range | Returns `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`; no spawn | Diagnostic pre-spawn; no fabricated findings |
| Caller override / target-changing option | Instructions + `--permission-mode acceptEdits` (or `--allowed-tools Bash`, `--disallowed-tools`, `--tools`, `--dangerously-skip-permissions`, `--add-dir`) | Recipe rejects before invoking `run`, names the exact rejected option, does not spawn | Reject pre-spawn; no substitute answer |
| Native failure / no result | Claude exits nonzero, denies authority, or returns no result | Native stdout, stderr, exit status returned unchanged; no retry, no fabricated finding, no substitute Normal Review | Preserve native evidence |

</intent-contract>

## Code Map

- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- recipe surface; add a `## Adversarial Review (assumption-challenging, read-only)` section after Normal Review and before the trailing later-stories line. It references the Normal Review section for target-construction and authority, and specifies the adversarial delta (complete focus transport, challenge areas, no-substitute-Normal-Review).
- `plugins/claude-code/scripts/claude-adapter.mjs` -- the `run` command the recipe composes; **no change** — authority tokens already pass through verbatim.
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- fake-CLI suite (AD-10); update the exact-match SKILL.md string in `discovery content remains approved and policy-neutral`; update the README availability assertions in `package and discovery contract is exact`; add an Adversarial Review static-contract test and an authority-argv-transport test.
- `README.md` -- user-facing capability doc; add an Adversarial Review section, update the line-5 capability summary, and update the consultation-section trailing availability line to drop adversarial review.

## Tasks & Acceptance

**Execution:**
- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- add `## Adversarial Review (assumption-challenging, read-only)` documenting: it inherits the Normal Review section's two targets, read-only Git preflight, unresolvable-base pre-spawn failure with no fallback, the exact empty-target diagnostic `No reviewable changes found for <target>. Claude was not invoked.`, the exact authority argv, and the override/target-changing rejection family (including `--add-dir`) — stated by reference to the Normal Review section, not re-derived; the adversarial delta — the caller's complete focus text, scope, constraints, and requested challenge areas reach Claude verbatim as one positional argv value with no semantic rewriting and no opinion about the approach; findings challenge assumptions, tradeoffs, alternatives, and failure modes; foreground only; native output/exit unchanged with no retry, no fabricated finding/review, and explicitly **no substitute Normal Review or Codex-authored critique**; `PARTIAL OUTPUT` only on explicit signal. Keep the trailing "Write delegation and concurrency recipes are added by later Plugin stories." line unchanged (adversarial is no longer later-story).
- `README.md` -- add a `## Ask Claude for a focused Adversarial Review` section mirroring the recipe (inherited targets/preflight/no-spawn diagnostic/unresolvable-base failure/authority allowlist + git commands + denied write tools/override + `--add-dir` rejection, complete focus verbatim, challenge areas, native passthrough, no fabrication, no substitute Normal Review). Update the line-5 capability summary to list Adversarial Review as available and leave only write delegation and concurrency as later-story. Update the consultation-section trailing line (currently `Adversarial review, write delegation, and concurrency remain unavailable at this story boundary.`) to `Write delegation and concurrency remain unavailable at this story boundary.`
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- (a) update the exact SKILL.md string in `discovery content remains approved and policy-neutral` to include the new Adversarial Review section verbatim; (b) in `package and discovery contract is exact`, update the README assertions so Adversarial Review is asserted available and only write delegation and concurrency remain in the "remain unavailable" match (e.g. `/focused Adversarial Review/` present; `/write delegation.*and concurrency remain unavailable/s`); (c) add an `adversarial review recipe documents inherited target rules, authority, and adversarial framing` test asserting SKILL.md contains the Adversarial Review heading, a reference to the Normal Review target rules, the exact empty-target diagnostic string, the full authority argv (`--permission-mode plan`, `--allowed-tools Read Grep Glob`, the three `Bash(git ...)` patterns, `--disallowed-tools Edit Write NotebookEdit`), the override/`--add-dir` rejection family, the challenge-area wording (assumptions, tradeoffs, alternatives, failure modes), complete/verbatim focus transport wording, and the no-substitute-Normal-Review wording; (d) add an `adversarial review authority argv transports exactly through run` test that runs the adapter with the full authority native options after `--` and adversarial instructions on stdin and asserts the fake `claude` received `[...ownedForegroundArguments, ...adversarialReviewNativeArgs, "--", task]` with native JSON passing through on exit 0 — pinning that adversarial uses the identical (non-broadened) authority.

**Acceptance Criteria:**
- Given a Working Tree or Base Branch Adversarial Review request with changes present, when Codex follows `SKILL.md`, then the documented invocation composes `run` with the exact authority argv identical to Normal Review, the target follows the inherited inclusion/exclusion rules, and the complete focus instructions reach Claude verbatim on stdin.
- Given an unresolvable base or one with no usable merge base, when target construction runs, then the recipe fails before Claude starts and reports the target-resolution failure without selecting another base or the working tree.
- Given a clean Working Tree Target or an empty committed range, when preflight completes, then the recipe returns exactly `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`, with no substitute target and no fabricated findings.
- Given caller-supplied permission-mode, tool-list, allowed/disallowed-tool, permission-bypass, or target-changing (`--add-dir`) options, when the recipe validates them, then it rejects the conflicting override before Claude starts and names the exact rejected option.
- Given `SKILL.md` after this change, when the test suite statically reads it, then the inherited target/authority contract, the challenge-area framing, the complete/verbatim focus transport, and the no-substitute-Normal-Review guarantee are all asserted present.
- Given the full `node --test` suite, when it runs offline against the fake CLI, then every test passes — including the updated exact SKILL.md and README assertions and the two new Adversarial Review tests — with no real Claude spawn or authentication.
- Given `README.md` after this change, when a reader scans it, then Adversarial Review is listed as available and only write delegation and concurrency are described as later-story.

## Design Notes

Same architecture as Stories 2.1/2.2: a **prose skill recipe over the closed `run` grammar**, not adapter logic. Story 2.2's Design Notes explicitly instructed writing the Normal Review section as the canonical target-construction spec "so Story 2.3 can reference it by name rather than re-deriving" — do exactly that. The adversarial authority argv is byte-identical to Normal Review's; the offline suite therefore statically asserts the new SKILL.md/README contract and functionally asserts that adversarial transports that identical authority through `run` (regression guard against silently broadening adversarial authority). Real target precision, real no-mutation, and real allowlist enforcement remain the deferred authenticated smoke test's job (AD-10), consistent with the Story 2.2 triage rationale.

The only substantive product difference from Normal Review: the caller's *complete* challenge focus is transported verbatim and findings adversarially challenge assumptions/tradeoffs/alternatives/failure modes, with an explicit prohibition on downgrading to a defect-focused Normal Review or a Codex-authored critique. Everything else is inherited by reference to keep the two recipes from drifting.

Example authority argv the fake CLI must observe (identical to Normal Review):
```text
claude -p --input-format text --output-format json --permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit -- <target descriptor + verbatim focus instructions>
```

## Verification

**Commands:**
- `node --test plugins/claude-code/tests/claude-adapter.test.mjs` -- expected: all tests pass, including the updated exact SKILL.md/README assertions and the two new Adversarial Review tests.

**Manual checks (if no CLI):**
- Read the new `SKILL.md` Adversarial Review section and confirm the inherited target/authority reference, the challenge-area framing, the complete/verbatim focus transport, and the no-substitute-Normal-Review guarantee read coherently and match the README and tests.

## Spec Change Log

_No amendments. No bad_spec loopback occurred._

## Review Triage Log

### 2026-07-16 — Review pass
- intent_gap: 0
- bad_spec: 0
- patch: 1: (high 0, medium 0, low 1)
- defer: 0
- reject: 18: (high 0, medium 3, low 15)
- addressed_findings:
  - `[low]` `[patch]` Removed the tautological self-comparison assertion (and its misleading "byte-identical to Normal Review — not broadened" comment) from the `adversarial review authority argv transports exactly through run` test. As written it compared `adversarialReviewNativeArgs` to a same-page literal copy of itself — it could never fail and verified none of the property its comment claimed. The byte-identical-authority invariant is already fully guarded by the pinned exact SKILL.md string in `discovery content remains approved and policy-neutral`. Suite still passes 49/49.

Rejection rationale (four reviewers; severity set here, not by reviewers):
- **Pre-spawn recipe behaviors (target construction, empty-target no-spawn, unresolvable-base failure, override rejection, "inherit exactly") are prose-only — not adapter-enforced and not functionally tested offline** (dominant theme; blind-hunter ×4, edge-case-hunter, verification-gap, intent-alignment Reading A surface split). Rejected on intent + architecture authority, identical to Stories 2.1/2.2. AD-2/AD-9 make Adversarial Review a *skill recipe* over the closed, policy-neutral `run` grammar; the adapter is intentionally review-unaware, and the sibling write-delegation story (2.4) requires that same `run` to pass `--permission-mode`/write tools/`--add-dir` through when the caller selects them — so adapter-level rejection would break a sibling story's intent. AD-10 splits verification: the offline suite *statically asserts* the recipe contract (pinned exact SKILL.md string + adversarial-specific matches) and the argv transport, while the *deferred authenticated smoke test* exercises real target types, empty forms, unresolved bases, override rejection, focus transport, and repository-state comparison. (medium ×3: option-rejection, unresolved-base, and empty-target deferral — real guarantees rest on the deferred smoke test, but this is the mandated architecture.)
- **stdin vs. "one positional argv value" is a contradiction** (blind-hunter ×2). False: this is the shipped two-hop transport wording, byte-identical to the reviewed consultation and Normal Review sections. The caller writes to the *adapter's* stdin; the adapter consumes it and hands native `claude` the task as its positional argv after `--` (with claude's own stdin empty). The transport test proves exactly this (`input: task` on adapter stdin; `calls` end `"--", task`; `invocations[0].stdin === ""`). Reviewer lacked adapter-transport context (by-design asymmetry).
- **Test-mechanics findings — "discovery content shown only in a comment", "`ownedForegroundArguments` undefined"** (blind-hunter). False artifacts of the abbreviated diff paraphrase sent to the reviewer. The real test file includes the Adversarial section verbatim in the pinned array and `ownedForegroundArguments` is defined at module scope; the full suite passes 49/49, impossible if either were true.
- **README/SKILL section titles differ; README omits the truncation/`PARTIAL OUTPUT` clause** (blind-hunter, edge-case-hunter). Intentional and consistent with the shipped convention: README uses task-phrased headings and is a summary that omits operational truncation detail; SKILL uses capability headings and carries the full operational contract — exactly as the shipped consultation and Normal Review sections do.
- **Truncation signal "undefined"** (blind-hunter, edge-case-hunter). Inherited existing-skill contract, unchanged by this story; deliberately native/host-supplied and not over-specified. Same rejection as Story 2.2.
- **Flag-parsing edge cases (`--flag value` space form "uncovered", multiple simultaneous flags, case-insensitive variants, `--flag=value` parsing not described)** (blind-hunter, edge-case-hunter). The bare option name (`--permission-mode`, etc.) *is* the primary rejected space form; `--flag=value` is named as additionally covered. How Codex parses argv is operational detail the intent deliberately does not over-specify. Same rejection as Story 2.2's `--add-dir` two-token finding.
- **Empty/whitespace-only focus text has no pre-spawn guard; background request has no rejection path** (edge-case-hunter). Adding a non-empty-focus guard would violate the verbatim/no-opinion invariant ("the Plugin adds no opinion"); the recipe composes `run` without `--background` exactly as the shipped consultation and Normal Review recipes do — neither defines a background-rejection path. Not in intent.
- **Redundant `assert.match` calls and missing cross-test argv comparison** (verification-gap). The ten inherited-authority matches are backstopped by the pinned exact SKILL.md string; four adversarial-specific matches provide the new coverage. A cross-test comparison would be redundant with that pinned string. Harmless; the reviewer itself concluded "No verification gaps found."

## Auto Run Result

Status: done
Blocking condition: none

**Summary:** Added a policy-neutral **Adversarial Review** recipe to the `invoke-claude` skill — documented prose that composes the existing `run` command with authority byte-identical to Normal Review (`--permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit`), inherits Story 2.2's Normal Review target-construction, read-only Git preflight, unresolvable-base pre-spawn failure with no fallback, empty-target no-spawn diagnostic, and override/`--add-dir` rejection family *by reference*, transports the caller's complete focus text/scope/constraints/challenge-areas verbatim, produces findings that challenge assumptions/tradeoffs/alternatives/failure modes, and never substitutes a Normal Review or Codex-authored critique. No adapter code changed: `run` already passes these native options through, and the same conduit is required by Story 2.4.

**Files changed:**
- `plugins/claude-code/skills/invoke-claude/SKILL.md` — added `## Adversarial Review (assumption-challenging, read-only)` recipe (references the Normal Review section for target rules; identical authority argv; adversarial framing; no-substitute-Normal-Review guarantee) before the trailing later-stories line.
- `README.md` — added the `## Ask Claude for a focused Adversarial Review` section; updated the capability summary and the consultation-section trailing availability line to drop adversarial review.
- `plugins/claude-code/tests/claude-adapter.test.mjs` — updated the exact-match SKILL.md string and README availability assertions; added a static adversarial-contract test and an authority argv-transport test; removed a tautological self-comparison assertion during review.

**Review findings:** 0 intent gaps, 0 bad-spec, 1 patch applied (low: removed misleading tautological test assertion), 0 deferred, 18 rejected (medium 3 / low 15; rejected on intent/architecture authority — mirroring Stories 2.1/2.2 — or as false paraphrase artifacts / cosmetic / shipped-convention). No spec amendment or implementation loopback.

**Verification:** `node --test plugins/claude-code/tests/claude-adapter.test.mjs` — 49 tests pass, 0 fail (offline fake CLI; no auth, no real spawn). Matrix audit: all six I/O rows covered by a test that ran and passed — the two authority-argv rows by the argv-transport test, the four pre-spawn/prose rows (base-branch scoping, unresolvable base, empty-target diagnostic, override rejection, native-failure passthrough) by the static-contract test — the maximal coverage possible offline under AD-2/AD-9/AD-10.

**Residual risks:**
- Real target precision, real no-mutation, real allowlist enforcement, override rejection, and complete focus transport for Adversarial Review are recipe-prose contracts a Codex caller must honor; by architecture they are not (and cannot be) enforced in the shared, policy-neutral `run` adapter, and are verified only by the deferred AD-10 authenticated smoke test.
- Adversarial and Normal Review authority argvs are asserted byte-identical only via the pinned SKILL.md string, not by a cross-test comparison; a future edit that broadens one section's authority in the test file without touching SKILL.md would not be caught offline (but the SKILL.md contract itself remains correct and pinned).
