---
title: 'Story 2.1: Run Read-Only Consultation'
type: 'feature'
created: '2026-07-16'
status: 'done'
baseline_revision: 'b8997976c7555532a75cb9c0d98caa30187f0eb2'
review_loop_iteration: 0
followup_review_recommended: false
final_revision: '3ecdd07c328f29e578a24471371fd8a05b54515d'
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

**Problem:** Codex has no documented, enforced way to ask Claude for read-only investigation, brainstorming, or discussion; the `invoke-claude` skill currently states consultation is "added by later stories," so there is no consultation recipe and no read-only authority contract.

**Approach:** Add a policy-neutral **Consultation** recipe to `SKILL.md` that composes the existing `run` command with fixed read-only native authority (`--permission-mode plan --allowed-tools Read Grep Glob`), transports the caller's task verbatim via stdin, rejects caller-supplied permission/tool/bypass overrides before spawn, and returns native output unchanged. No adapter code changes — `run` already transports these native options.

## Boundaries & Constraints

**Always:**
- The consultation recipe constructs native authority as `--permission-mode plan` with the tool allowlist being exactly `Read`, `Grep`, and `Glob` (native form: `--allowed-tools Read Grep Glob` after the adapter `--` delimiter).
- The complete caller-authored task, scope, and focus reach Claude verbatim via the host stdin channel as one positional argv value — no semantic rewriting, no Plugin opinion about whether Claude should have been selected.
- Before invoking `run`, the recipe rejects any caller-supplied permission-mode, tool allow/deny/restrict (`--permission-mode`, `--allowed-tools`/`--allowedTools`, `--disallowed-tools`/`--disallowedTools`, `--tools`), or permission-bypass (`--dangerously-skip-permissions`) option — including `--flag=value` forms — and names the exact rejected option. `Bash`, `Edit`, `Write`, and `NotebookEdit` are never added to the allowlist.
- On failure, denial, or a Claude request for unavailable authority, native stdout, stderr, exit status, findings, alternatives, uncertainty, evidence, and continuation identifiers pass through unchanged; the recipe never retries at broader permissions and never substitutes a Codex-authored answer.
- `PARTIAL OUTPUT` presentation applies only on an explicit native/host truncation signal (inherited from the existing skill contract); no truncation is inferred otherwise.
- Verification stays offline via the fake-CLI `node:test` suite (AD-10); tests never authenticate or spawn real Claude.

**Block If:**
- The pinned Claude baseline (2.1.207) rejects the variadic `--allowed-tools Read Grep Glob` argv form (i.e. the flag is not variadic and `Grep`/`Glob` become stray positionals). This is a live-behavior fact the offline suite cannot settle — if implementation evidence shows the form is wrong, HALT rather than guessing an alternate serialization.

**Never:**
- Do not add a new adapter command or modify `claude-adapter.mjs` grammar (AD-2/AD-9: the adapter is closed at `check`, `run`, `status`, `agents`).
- Do not add background, review-target, or empty-target no-spawn logic — those belong to Stories 2.2/2.3/2.5. Consultation is foreground only.
- Do not add Plugin state, a result envelope, or any coordination policy.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Happy path | Consultation task on stdin; no conflicting caller options | `run --cwd <abs> -- --permission-mode plan --allowed-tools Read Grep Glob` spawns `claude -p --input-format text --output-format json --permission-mode plan --allowed-tools Read Grep Glob -- <task>`; native JSON passes through on exit 0 | No error expected |
| Non-conflicting caller native option | Task + caller `--model opus` | Authority flags plus `--model opus` transported after `--`, task verbatim | No error expected |
| Caller permission/tool/bypass override | Task + caller `--permission-mode acceptEdits` (or `--allowed-tools Bash`, `--dangerously-skip-permissions`, `--tools ...`) | Recipe rejects before invoking `run`, names the exact rejected option, does not spawn Claude | Reject pre-spawn; no substitute answer |
| Native failure / denied authority | Claude exits nonzero or denies authority | Native stdout, stderr, and exit status returned unchanged; no retry at broader permission, no Codex-authored substitute | Preserve native evidence |

</intent-contract>

## Code Map

- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- recipe surface; add the `## Consultation (read-only)` section and update the trailing "added by later stories" sentence so it no longer lists consultation.
- `plugins/claude-code/scripts/claude-adapter.mjs` -- the `run` command the recipe composes; **no change** — `--permission-mode`/`--allowed-tools` are not in `RESERVED_NATIVE_OPTIONS`, so they already pass through verbatim.
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- fake-CLI suite (AD-10); update the exact-match `discovery content remains approved and policy-neutral` SKILL string and the `package and discovery contract is exact` README assertions, and add consultation tests.
- `README.md` -- user-facing capability doc; add a Consultation section and update the capability summary + trailing availability line.

## Tasks & Acceptance

**Execution:**
- `plugins/claude-code/skills/invoke-claude/SKILL.md` -- add a `## Consultation (read-only)` recipe section documenting: compose `run` with `--permission-mode plan --allowed-tools Read Grep Glob` after `--`; task verbatim via stdin (reuse the existing foreground stdin/EOF transport wording); reject the caller permission/tool/bypass override family before invoking `run`, naming the exact option; foreground only; native output/exit unchanged with no retry at broader authority and no substitute answer; `PARTIAL OUTPUT` only on explicit signal. Update the final paragraph to "Review, write delegation, and concurrency recipes are added by later Plugin stories." (drop "Consultation").
- `README.md` -- add a `## Ask Claude for read-only consultation` section mirroring the recipe (plan mode + exactly Read/Grep/Glob, override rejection, verbatim task, native passthrough). Update the line-5 capability summary to include consultation, and change the trailing "Consultation, review, write delegation, and concurrency remain unavailable..." line to "Review, write delegation, and concurrency remain unavailable at this story boundary."
- `plugins/claude-code/tests/claude-adapter.test.mjs` -- (a) update the exact SKILL.md string in `discovery content remains approved and policy-neutral` to match the new file; (b) update the two README assertions in `package and discovery contract is exact` (the capability summary and the "remain unavailable" regex) to reflect consultation now available; (c) add a `consultation recipe documents the exact read-only allowlist and rejection contract` test asserting SKILL.md contains `--permission-mode plan`, `--allowed-tools Read Grep Glob`, the rejected-override family, "verbatim"/no-rewrite wording, and no-retry/no-substitute wording; (d) add a `consultation authority argv transports exactly through run` test that runs the adapter with `["run","--cwd",repoRoot,"--","--permission-mode","plan","--allowed-tools","Read","Grep","Glob"]` and a task on stdin and asserts the fake `claude` received `[...ownedForegroundArguments,"--permission-mode","plan","--allowed-tools","Read","Grep","Glob","--",task]` with native JSON passing through on exit 0.

**Acceptance Criteria:**
- Given the consultation recipe and a task with no conflicting options, when Codex follows `SKILL.md`, then the documented invocation is `run --cwd <abs> -- --permission-mode plan --allowed-tools Read Grep Glob` with the task sent verbatim on stdin and native output returned unchanged.
- Given `SKILL.md` after this change, when the test suite statically reads it, then the exact consultation allowlist (`--permission-mode plan`, `--allowed-tools Read Grep Glob`) and the override-rejection, verbatim-task, and no-retry/no-substitute contracts are all asserted present.
- Given the full `node --test` suite, when it runs offline against the fake CLI, then every test passes — including the updated exact SKILL.md and README assertions and the new consultation argv-transport test — with no real Claude spawn or authentication.
- Given `README.md` after this change, when a reader scans it, then consultation is listed as available and only review, write delegation, and concurrency are described as later-story.

## Design Notes

Native form of the allowlist: Claude Code's headless `--allowedTools`/`--allowed-tools` is variadic (docs show multiple space-separated tool patterns), so under `shell: false` it is passed as separate argv tokens `--allowed-tools Read Grep Glob`. Plan mode (`--permission-mode plan`) is itself read-only; pairing it with the tool allowlist is defense in depth and satisfies "exactly Read, Grep, Glob." The offline suite pins this argv form; the authenticated smoke test (AD-10, deferred acceptance — not run in this unattended, unauthenticated pass) is what confirms real no-mutation and real plan-mode behavior against the pinned baseline. If the smoke test shows `--allowed-tools` is not variadic, that is a Block-If condition, not a silent serialization change.

Example recipe invocation (adapter argv the fake CLI must observe):
```text
claude -p --input-format text --output-format json --permission-mode plan --allowed-tools Read Grep Glob -- <verbatim task>
```

## Verification

**Commands:**
- `node --test plugins/claude-code/tests/claude-adapter.test.mjs` -- expected: all tests pass, including updated exact SKILL.md/README assertions and the two new consultation tests.

**Manual checks (if no CLI):**
- Read the new `SKILL.md` Consultation section and confirm the allowlist, override-rejection, verbatim-task, and no-retry/no-substitute contracts read coherently and match the README and tests.

## Spec Change Log

_No amendments. No bad_spec loopback occurred._

## Review Triage Log

### 2026-07-16 — Review pass
- intent_gap: 0
- bad_spec: 0
- patch: 0
- defer: 0
- reject: 14: (high 0, medium 0, low 14)
- addressed_findings:
  - none

Rejection rationale (four reviewers; severity set here, not by reviewers):
- **Consultation is prose-enforced, not adapter-enforced; no functional rejection/no-spawn test** (all four reviewers, dominant theme). Rejected on intent + architecture authority: AD-2/AD-9 make consultation a *skill recipe* over the closed `run` grammar, and Story 2.4 (write delegation) invokes the **same** `run` and requires it to pass `--permission-mode`/write tools through when the caller selects them — so adapter-level rejection of those flags would break a sibling story's intent. The intent names "the consultation recipe" as validator; prose satisfies it. Reviewers had by-design diff-only asymmetry. AD-10's "no-spawn diagnostic" is the *review* empty-target case (Stories 2.2/2.3), not consultation.
- **Variadic `--allowed-tools` real-CLI parsing unverified.** Already captured as a Block-If and residual risk in this spec; real-behavior verification is the authenticated smoke test per AD-10 (deferred acceptance, not this unattended pass). Current Claude docs confirm the flag is variadic.
- **"Foreground only" prose-only / `--background` not caught by a test.** Same prose-recipe model as above; no adapter consultation-awareness exists or is permitted.
- **`MultiEdit`/`--mcp-config` not in the forbidden/rejection list.** The allowlist is positive (`--allowed-tools Read Grep Glob` grants exactly three); plan mode plus non-interactive `-p` preserves read-only regardless; not named in the intent's rejection set.
- **README omits the write-tool clause** — factually false; the clause is present at `README.md:137`.
- **Test/prose nits** (split proximity regex; regex assertions redundant with the exact-match string test; `invocations[0].cwd` redundant; stdin→argv wording; "no opinion" disclaimer; session-identity omission; comment anchors to doc format). Cosmetic; the full exact-match SKILL.md test already guards all prose regression; wording is intent-verbatim or consistent with already-shipped sections; session identity is out of Story 2.1 scope.

## Auto Run Result

Status: done
Blocking condition: none

**Summary:** Added a policy-neutral read-only **Consultation** recipe to the `invoke-claude` skill — documented prose that composes the existing `run` command with `--permission-mode plan --allowed-tools Read Grep Glob`, transports the caller's task verbatim via stdin, rejects caller permission/tool/bypass overrides before spawn (naming the exact option), and returns native output unchanged with no retry at broader authority and no substitute answer. No adapter code changed: `run` already passes these native options through, and the same conduit is required by Story 2.4.

**Files changed:**
- `plugins/claude-code/skills/invoke-claude/SKILL.md` — added `## Consultation (read-only)` recipe; updated the trailing later-stories line to drop consultation.
- `README.md` — added the consultation section; updated the capability summary and trailing availability line.
- `plugins/claude-code/tests/claude-adapter.test.mjs` — added a static consultation-contract test and an argv-transport test; updated the exact-match SKILL.md string and the two README assertions.
- `_bmad-output/implementation-artifacts/epic-2-context.md` — compiled epic-2 planning context (new).

**Review findings:** 0 patches applied, 0 deferred, 14 rejected (all low consequence; rejected on intent/architecture authority or as false/cosmetic). No spec amendment or implementation loopback.

**Verification:** `node --test plugins/claude-code/tests/claude-adapter.test.mjs` — 45 tests pass, 0 fail (offline fake CLI; no auth, no real spawn). Matrix audit: all four I/O rows covered by passing tests.

**Residual risks:**
- Live `--allowed-tools` variadic acceptance and real plan-mode no-mutation are verified only by the deferred AD-10 authenticated smoke test, not the offline suite (spec Block-If governs if the flag is not variadic).
- Override rejection and foreground-only are recipe-prose contracts a Codex caller must honor; by architecture they are not (and cannot be) enforced in the shared `run` adapter.
