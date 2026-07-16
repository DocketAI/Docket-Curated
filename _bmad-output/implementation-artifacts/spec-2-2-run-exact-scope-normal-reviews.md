---
title: 'Story 2.2: Run Exact-Scope Normal Reviews'
type: 'feature'
created: '2026-07-16'
status: 'done'
baseline_revision: '472d511e3e20aed0a1074245dc3433983f8f91fd'
final_revision: '638fc2aa6124ca9823f85d02d26de611e341db42'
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

**Problem:** Codex has no documented, enforced way to ask Claude for a defect-focused correctness review of an *exact* repository change target. The `invoke-claude` skill still lists "Review" as later-story, so there is no Normal Review recipe, no exact-scope target construction, and no empty-target no-spawn contract.

**Approach:** Add a policy-neutral **Normal Review** recipe to `SKILL.md` (and mirror it in `README.md`) that composes the existing `run` command with fixed read-only native authority (`--permission-mode plan --allowed-tools Read Grep Glob` plus the specific read-only Git commands, `--disallowed-tools Edit Write NotebookEdit`), establishes exactly one of two targets (Working Tree or Base Branch) via read-only Git preflight before spawn, returns the empty-target diagnostic without spawning when there is nothing to review, rejects caller override/target-changing options before spawn, transports the caller's review instructions verbatim, and returns native output unchanged. No adapter code changes — `run` already passes these native options through.

## Boundaries & Constraints

**Always:**
- Native authority is exactly `--permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit` after the adapter `--` delimiter. The allowlist grants only Read, Grep, Glob, and those three read-only Git commands; Edit, Write, and NotebookEdit are explicitly denied.
- **Working Tree Review Target** = staged, unstaged, and untracked non-ignored files at invocation time; committed-only and ignored changes excluded.
- **Base Branch Review Target** = committed changes in `merge-base(<base>, HEAD)..HEAD` only; staged, unstaged, untracked, and ignored changes excluded.
- Target construction runs as read-only Git **preflight before invoking `run`**. If the base branch cannot be resolved or has no usable merge base, the review fails before Claude starts and reports the target-resolution failure — no silent fallback to the working tree or another base.
- On a clean Working Tree Review Target or an empty `merge-base(<base>, HEAD)..HEAD` range, the recipe returns exactly `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`, substitutes no other target, inspects no unrelated content, and fabricates no findings.
- Before invoking `run`, reject any caller-supplied permission-mode, tool allow/deny/restrict, permission-bypass, or target-changing option — `--permission-mode`, `--allowed-tools`, `--allowedTools`, `--disallowed-tools`, `--disallowedTools`, `--tools`, `--dangerously-skip-permissions`, and `--add-dir` (including `--flag=value` forms) — naming the exact rejected option and not spawning Claude.
- The established target descriptor and the complete caller-authored review instructions reach Claude verbatim as one positional argv value via the host stdin channel; the recipe adds no semantic rewriting and no opinion about whether Claude should have been selected.
- Findings are defect-focused correctness assessments. On failure, denial, or no result, native stdout, stderr, exit status, evidence, file/line references, uncertainty, residual risk, metadata, and continuation identifiers pass through unchanged; the recipe never retries at broader authority, never fabricates a finding or a successful review, and never substitutes a Codex-authored critique.
- `PARTIAL OUTPUT` presentation applies only on an explicit native/host truncation signal (inherited from the existing skill contract); no truncation is inferred otherwise.
- Verification stays offline via the fake-CLI `node:test` suite (AD-10); tests never authenticate or spawn real Claude.

**Block If:**
- The pinned Claude baseline (2.1.207) does not honor the `Bash(git <cmd> *)` prefix-pattern form in `--allowed-tools` (e.g. it requires the `Bash(git <cmd>:*)` colon form, or rejects the space form), or `--allowed-tools`/`--disallowed-tools` are not variadic so the tool tokens become stray positionals. These are live-behavior facts the offline suite cannot settle. Current Claude Code docs confirm the space form and variadic flags; if implementation evidence contradicts that, HALT rather than guessing an alternate serialization.

**Never:**
- Do not add a new adapter command or modify `claude-adapter.mjs` grammar (AD-2/AD-9: the adapter is closed at `check`, `run`, `status`, `agents`; `--permission-mode`/`--allowed-tools`/`--disallowed-tools` are not reserved and already pass through).
- Do not implement adversarial challenge behavior (assumptions/tradeoffs/alternatives/failure modes) — that is Story 2.3, which inherits this recipe's target rules.
- Do not add background execution, concurrency, write authority, a result envelope, or any coordination policy. Normal Review is foreground only.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Working Tree target, changes present | Review instructions on stdin; target = working tree with staged/unstaged/untracked non-ignored files | `run --cwd <abs> -- --permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit` spawns Claude; native JSON passes through on exit 0 | No error expected |
| Base Branch target, commits present | Instructions + base ref; `merge-base(base, HEAD)..HEAD` non-empty | Same authority argv; target scoped to committed range only | No error expected |
| Unresolvable base | Base ref that cannot resolve or has no merge base | Fails before spawn, reports target-resolution failure; no fallback | Fail pre-spawn; no substitute target |
| Empty target | Clean working tree, or empty committed range | Returns `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`; no spawn | Diagnostic pre-spawn; no fabricated findings |
| Caller override / target-changing option | Instructions + `--permission-mode acceptEdits` (or `--allowed-tools Bash`, `--disallowed-tools`, `--tools`, `--dangerously-skip-permissions`, `--add-dir`) | Recipe rejects before invoking `run`, names the exact rejected option, does not spawn | Reject pre-spawn; no substitute answer |
| Native failure / no result | Claude exits nonzero, denies authority, or returns no result | Native stdout, stderr, exit status returned unchanged; no retry, no fabricated finding or successful review | Preserve native evidence |

</intent-contract>

## Code Map

- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- recipe surface; add a `## Normal Review (defect-focused, read-only)` section (canonical target-construction spec that Story 2.3 will reference) and update the trailing later-stories line to drop "Review".
- `plugins/claude-code/scripts/claude-adapter.mjs` -- the `run` command the recipe composes; **no change** — `--permission-mode`/`--allowed-tools`/`--disallowed-tools`/`Bash(...)` tokens are not in `RESERVED_NATIVE_OPTIONS` and do not match the `-r` guard, so they already pass through verbatim.
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- fake-CLI suite (AD-10); update the exact-match SKILL.md string in `discovery content remains approved and policy-neutral`, update the README `Review ... remain unavailable` assertion in `package and discovery contract is exact`, and add Normal Review static-contract and argv-transport tests.
- `README.md` -- user-facing capability doc; add a Normal Review section, update the line-5 capability summary, and change the trailing availability line to drop review.

## Tasks & Acceptance

**Execution:**
- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- add `## Normal Review (defect-focused, read-only)` documenting: the two targets (Working Tree / Base Branch) with their exact inclusion/exclusion rules; read-only Git preflight before `run`, including unresolvable-base pre-spawn failure with no fallback and the exact empty-target diagnostic `No reviewable changes found for <target>. Claude was not invoked.`; the exact authority argv (`--permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit`); reject the override/target-changing family (naming `--add-dir` alongside the consultation family) before invoking `run`; verbatim transport of the target descriptor plus caller instructions via stdin; foreground only; defect-focused findings; native output/exit unchanged with no retry, no fabricated finding/review, no substitute; `PARTIAL OUTPUT` only on explicit signal. Update the final paragraph to "Write delegation and concurrency recipes are added by later Plugin stories." (drop "Review").
- `README.md` -- add a `## Ask Claude for a defect-focused Normal Review` section mirroring the recipe (two targets, preflight/no-spawn diagnostic, unresolvable-base failure, authority allowlist + git commands + denied write tools, override/`--add-dir` rejection, verbatim instructions, native passthrough, no fabrication). Update the line-5 capability summary to include Normal Review, and change the trailing "Reviews and multi-agent workflows are implemented by later stories." line to reflect Normal Review now available (adversarial review, write delegation, and concurrency remain later-story).
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- (a) update the exact SKILL.md string in `discovery content remains approved and policy-neutral` to match the new file; (b) update the README `Review ... remain unavailable` assertion in `package and discovery contract is exact` to reflect Normal Review now available; (c) add a `normal review recipe documents exact target rules, authority, and no-spawn contract` test asserting SKILL.md contains the two target names, the exact empty-target diagnostic string, unresolvable-base no-fallback wording, the full authority argv (`--permission-mode plan`, `--allowed-tools Read Grep Glob`, the three `Bash(git ...)` patterns, `--disallowed-tools Edit Write NotebookEdit`), the override/target-changing rejection family including `--add-dir`, verbatim/no-rewrite wording, and no-retry/no-fabrication/no-substitute wording; (d) add a `normal review authority argv transports exactly through run` test that runs the adapter with the full Normal Review native options after `--` and instructions on stdin and asserts the fake `claude` received `[...ownedForegroundArguments, ...normalReviewNativeArgs, "--", task]` with native JSON passing through on exit 0.

**Acceptance Criteria:**
- Given a Working Tree Review request with changes present, when Codex follows `SKILL.md`, then the documented invocation composes `run` with the exact Normal Review authority argv, the target covers staged/unstaged/untracked non-ignored files (committed-only and ignored excluded), and instructions reach Claude verbatim on stdin.
- Given a resolvable base branch, when a Base Branch Review is requested, then the documented target is only committed changes in `merge-base(<base>, HEAD)..HEAD` with staged/unstaged/untracked/ignored excluded.
- Given an unresolvable base or one with no usable merge base, when target construction runs, then the recipe fails before Claude starts and reports the target-resolution failure without selecting another base or the working tree.
- Given a clean Working Tree Target or an empty committed range, when preflight completes, then the recipe returns exactly `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`, with no substitute target and no fabricated findings.
- Given caller-supplied permission-mode, tool-list, allowed/disallowed-tool, permission-bypass, or target-changing (`--add-dir`) options, when the recipe validates them, then it rejects the conflicting override before Claude starts and names the exact rejected option.
- Given `SKILL.md` after this change, when the test suite statically reads it, then the two target rules, the exact authority argv, the empty-target diagnostic, the override/`--add-dir` rejection family, and the verbatim/no-retry/no-fabrication contracts are all asserted present.
- Given the full `node --test` suite, when it runs offline against the fake CLI, then every test passes — including the updated exact SKILL.md and README assertions and the two new Normal Review tests — with no real Claude spawn or authentication.
- Given `README.md` after this change, when a reader scans it, then Normal Review is listed as available and only adversarial review, write delegation, and concurrency are described as later-story.

## Design Notes

Same architecture as the Story 2.1 consultation recipe: Normal Review is a **prose skill recipe over the closed `run` grammar**, not adapter logic. Target construction, the empty-target no-spawn diagnostic, unresolvable-base failure, and override rejection are Codex/recipe behaviors performed *before* `run` is invoked — the adapter has (and is permitted) no review awareness (AD-2/AD-9). The offline suite therefore statically asserts the SKILL.md/README contract and functionally asserts only that the authority argv transports through `run` verbatim (mirroring 2.1's two consultation tests). Real target precision, real no-mutation, and real allowlist enforcement are the deferred authenticated smoke test's job (AD-10), not this unattended offline pass.

Read-only Git set rationale: `git status` enumerates the Working Tree Target (staged/unstaged/untracked non-ignored, respecting `.gitignore`); `git diff` shows change content for both targets (`git diff`, `git diff --staged`, `git diff <base>...HEAD`); `git merge-base` resolves the Base Branch range. Untracked file *content* is read via the Read tool. This is the minimal set that establishes both targets. The `Bash(git <cmd> *)` space form and variadic `--allowed-tools`/`--disallowed-tools` are confirmed by current Claude Code docs; the Block-If governs if the pinned baseline disagrees.

Write this section as the canonical target-construction spec so Story 2.3 (Adversarial Review) can reference it by name rather than re-deriving; do not pre-build 2.3 here.

Example authority argv the fake CLI must observe:
```text
claude -p --input-format text --output-format json --permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit -- <target descriptor + verbatim instructions>
```

## Verification

**Commands:**
- `node --test plugins/claude-code/tests/claude-adapter.test.mjs` -- expected: all tests pass, including the updated exact SKILL.md/README assertions and the two new Normal Review tests.

**Manual checks (if no CLI):**
- Read the new `SKILL.md` Normal Review section and confirm the two target rules, preflight/no-spawn diagnostic, unresolvable-base failure, authority argv, override/`--add-dir` rejection, and verbatim/no-fabrication contracts read coherently and match the README and tests.

## Spec Change Log

_No amendments. No bad_spec loopback occurred._

## Review Triage Log

### 2026-07-16 — Review pass
- intent_gap: 0
- bad_spec: 0
- patch: 0
- defer: 0
- reject: 29: (high 0, medium 3, low 26)
- addressed_findings:
  - none

Rejection rationale (four reviewers; severity set here, not by reviewers):
- **Pre-spawn recipe behaviors (target construction, empty-target no-spawn, unresolved-base failure, override rejection) are prose-only — not adapter-enforced and not functionally tested offline** (dominant theme; verification-gap ×3, intent-alignment Reading B, blind-hunter, edge-case-hunter). Rejected on intent + architecture authority, identical to Story 2.1. AD-2/AD-9 make Normal Review a *skill recipe* over the closed `run` grammar; the adapter is intentionally review-unaware. Story 2.4 (write delegation) invokes the **same** `run` and requires it to pass `--permission-mode`/write tools/`--add-dir` through when the caller selects them — so adapter-level rejection would break a sibling story's intent. AD-10 explicitly splits verification: the offline suite *statically asserts* the empty-target no-spawn diagnostic and the recipe contracts, while the *deferred authenticated smoke test* exercises real target types, empty forms, unresolved bases, override rejection, and repository-state comparison. The final AC's "fake-CLI suite and authenticated smoke test" coupling is satisfied by that split, not violated. (medium ×3: empty-target, unresolved-base, override-rejection deferral — real guarantees rest on the deferred smoke test, but this is the mandated architecture.)
- **Test-mechanics findings — "second test is a stub", "`ownedForegroundArguments` undefined", "regex `/Do not retry.../` case-mismatch"** (blind-hunter). False: these were artifacts of the abbreviated diff paraphrase sent to the reviewer. The real test body (lines 1668+) has full runtime assertions, `ownedForegroundArguments` is defined at line 42, the SKILL text uses capital "Do not retry at broader permission", and the full suite passes 47/47 — impossible if any were true (a `ReferenceError` would crash the suite).
- **Missing tools in `--disallowed-tools` (`MultiEdit`, `TodoWrite`) / missing options in rejection set (`--mcp-config`, `--system-prompt`, `--append-system-prompt`, `--resume`)** (blind + edge-case). The allowlist is *positive* (`--allowed-tools Read Grep Glob Bash(git…)` grants exactly those); every unlisted tool — MultiEdit, TodoWrite, MCP tools — is unavailable regardless, and plan mode plus non-interactive `-p` preserves read-only. `--resume` is already adapter-reserved and cannot pass through as a native option. None are in the intent's named rejection set; adding them is scope creep. Same rejection as Story 2.1's `MultiEdit`/`--mcp-config` finding.
- **Git operational edge cases (octopus/multiple merge-bases, untracked-directory enumeration, deleted-unstaged files, descriptor/instruction separator, preflight-vs-Claude git-state race, `--add-dir` two-token bypass, `<base>`/target selection mechanism)** (edge-case-hunter). The intent defines the target *semantically*; the recipe states those semantics verbatim (`merge-base(<base>, HEAD)..HEAD`, "staged/unstaged/untracked non-ignored"). How Claude enumerates or diffs with its granted git tools is operational detail the intent deliberately does not over-specify ("never over-specify how"). Target selection and `<base>` are caller-driven — inherent to an LLM-executed recipe. The `--add-dir` two-token form is already covered ("including `--flag=value` forms" plus the bare form is the default rejected form). Speculative, not caused by the change; prefer reject over defer.
- **README/SKILL wording divergence, README omits the `git status`/Read clarification, `<target>` placeholder ambiguity, "defect-focused not enforced", "no test asserts old line removed", `Bash(git status *)` glob coverage, "PARTIAL OUTPUT undefined"** (blind-hunter). Cosmetic or false: the README is an intentional summary of the operational SKILL.md recipe (same split as Story 2.1); the byte-exact `discovery content` test pins the whole SKILL.md string, so a kept-duplicate old line or any wording drift *would* fail it; `<target>` matches the intent's own verbatim notation; enforcing "defect-focused" by constraining the caller would violate the verbatim/no-rewrite invariant; `Bash(git <cmd> *)` pattern parsing and variadic-flag behavior are already captured as the spec's Block-If and residual risk (deferred to smoke test); `PARTIAL OUTPUT` is the inherited existing-skill contract, unchanged by this story.

## Auto Run Result

Status: done
Blocking condition: none

**Summary:** Added a policy-neutral, defect-focused **Normal Review** recipe to the `invoke-claude` skill — documented prose that composes the existing `run` command with `--permission-mode plan --allowed-tools Read Grep Glob "Bash(git status *)" "Bash(git diff *)" "Bash(git merge-base *)" --disallowed-tools Edit Write NotebookEdit`, establishes exactly one of two exact targets (Working Tree or Base Branch) via read-only Git preflight before spawn, fails pre-spawn on an unresolvable base with no fallback, returns the exact empty-target no-spawn diagnostic when there is nothing to review, rejects the caller override/target-changing family (including `--add-dir`) before spawn, transports the target descriptor plus caller instructions verbatim, and returns native output unchanged with no retry, no fabricated finding/review, and no substitute critique. No adapter code changed: `run` already passes these native options through, and the same conduit is required by Story 2.4.

**Files changed:**
- `plugins/claude-code/skills/invoke-claude/SKILL.md` — added `## Normal Review (defect-focused, read-only)` recipe (canonical target-construction spec for Story 2.3 to reference); updated the trailing later-stories line to drop "Review".
- `README.md` — added the Normal Review section; updated the capability summary and the consultation-section trailing availability line to drop review.
- `plugins/claude-code/tests/claude-adapter.test.mjs` — updated the exact-match SKILL.md string and the README availability assertion; added a static Normal-Review-contract test and an authority argv-transport test.

**Review findings:** 0 intent gaps, 0 bad-spec, 0 patches applied, 0 deferred, 29 rejected (medium 3 / low 26; rejected on intent/architecture authority — mirroring Story 2.1 — or as false paraphrase artifacts / cosmetic). No spec amendment or implementation loopback.

**Verification:** `node --test plugins/claude-code/tests/claude-adapter.test.mjs` — 47 tests pass, 0 fail (offline fake CLI; no auth, no real spawn). Matrix audit: all six I/O rows covered by a test that ran and passed (argv-transport test for the authority-argv rows; static-contract test for the prose rows), the maximal coverage possible offline under AD-2/AD-9/AD-10.

**Residual risks:**
- Live `Bash(git <cmd> *)` prefix-pattern parsing and variadic `--allowed-tools`/`--disallowed-tools` acceptance against the pinned baseline (2.1.207) are verified only by the deferred AD-10 authenticated smoke test; the spec Block-If governs if the space form or variadic behavior is wrong.
- Target construction, empty-target no-spawn, unresolved-base failure, and override rejection are recipe-prose contracts a Codex caller must honor; by architecture they are not (and cannot be) enforced in the shared, policy-neutral `run` adapter.
