# Approved-Fix Validation

## Verdict

**PARTIAL PASS — two of the four approved fixes are closed; two retain release-acceptance blockers.** Explicit lifecycle addressing is consistently stateless, and native pass-through is bounded by a minimal set of Plugin Invariants. Background state semantics and the version support rule are not yet testable without interpretation.

## Remaining blockers

### 1. Background state labels still have no observable classification contract

- **Surface:** Background semantics
- **Evidence:** `prd.md:58` declares `working`, `blocked`, `done`, `failed`, and `stopped` to be native Claude Code states. `prd.md:108-112` specifies the response/output expected after a state has been selected, but neither the PRD nor `addendum.md:15-24` defines the native observation that selects each state or how native states are mapped when their vocabulary differs.
- **Blocker:** Two implementations can classify the same waiting, cancelled, crashed, or completed native job differently while both satisfying the prose. Acceptance tests therefore lack an oracle for the key branch that determines status, output finality, and cancellation behavior.
- **Minimum closure:** Define each state by an observable native condition at the pinned baseline, or define an explicit mapping from the pinned Claude Code status payload to the Plugin response vocabulary, including cancellation-versus-failure and permission/user-input waiting.

### 2. Exact-version support conflicts with the readiness "version floor"

- **Surface:** macOS version baseline
- **Evidence:** `prd.md:262` says the v1 baseline is Codex CLI `0.144.1` and Claude Code `2.1.207`, and that newer versions remain unsupported until the acceptance suite passes. In contrast, `prd.md:87-90` treats support as a tested version floor: any detected version at or above the floor is `ready`, while only versions below it are `unsupported`.
- **Blocker:** A newer, untested CLI version must be both `ready` under the readiness table and `unsupported` under NFR-8. The same environment can therefore produce opposite conforming outcomes.
- **Minimum closure:** Choose one rule: an exact/allowlisted tested-version set that rejects untested newer versions, or a minimum-version floor that accepts newer versions. Make the readiness outcomes and NFR-8 use the same rule.

## Closed fixes

- **Explicit lifecycle identifiers:** Closed. `prd.md:95-112`, `prd.md:175-182`, `prd.md:209-210`, and `addendum.md:26` consistently require caller-supplied native identifiers and prohibit implicit lookup or Plugin-owned task association state.
- **Minimal Plugin Invariants:** Closed. `prd.md:60`, `prd.md:163-173`, and `addendum.md:28` bound rejection to the workflow properties the Plugin must control and leave other native options as pass-through.
