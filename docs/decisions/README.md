# Architecture Decision Records

This directory records the significant architecture decisions for the `claude-code` Codex Plugin, using [MADR](https://adr.github.io/madr/) (Markdown Any Decision Records).

- One decision per file, named `NNNN-title-with-dashes.md`.
- Start new records from [`adr-template.md`](adr-template.md).
- ADRs are immutable once accepted. To change a decision, add a new ADR and mark the old one `superseded by ADR-NNNN`.

The decisions below were extracted from the project's architecture spine (`_bmad-output/.../ARCHITECTURE-SPINE.md`, decisions AD-1…AD-10), the PRD, the SPEC, and the adversarial-divergence architecture review, which records the rejected alternatives.

## Index

| ADR | Title | Status |
| --- | --- | --- |
| [0000](0000-use-madr-for-architecture-decisions.md) | Use MADR for architecture decisions | Accepted |
| [0001](0001-bridge-the-native-claude-cli.md) | Bridge the native Claude Code CLI and keep no Plugin lifecycle state | Accepted |
| [0002](0002-stateless-four-command-adapter.md) | Expose a stateless four-command adapter grammar | Accepted |
| [0003](0003-address-sessions-by-exact-native-identifier.md) | Address every session by its exact native identifier | Accepted |
| [0004](0004-shell-free-stdin-transport-and-closed-conflict-set.md) | Transport tasks shell-free over stdin with a closed conflict set | Accepted |
| [0005](0005-pass-native-output-through-unchanged.md) | Pass native output and exit status through unchanged | Accepted |
| [0006](0006-diagnostic-capability-gated-readiness.md) | Make readiness diagnostic and capability-gated | Accepted |
| [0007](0007-repo-is-the-marketplace-package-no-dependencies.md) | Ship the repository as the marketplace package with no runtime dependencies | Accepted |
| [0008](0008-policy-neutral-skill-recipes.md) | Keep skill recipes capable but policy-neutral | Accepted |
| [0009](0009-verify-with-a-fake-cli-by-default.md) | Verify with a fake CLI by default | Accepted |
| [0010](0010-target-macos-only-for-v1.md) | Target macOS only for v1 | Accepted |
