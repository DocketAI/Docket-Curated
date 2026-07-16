# AGENTS.md

Guidance for AI agents (Codex, Claude Code) contributing to this repository.
`CLAUDE.md` is a symlink to this file so both hosts read the same instructions.

## What this repo is

`docket-curated` — Docket's private plugin marketplace for **Codex** and **Claude Code**. Each plugin lives under `plugins/<name>/` and registers in the catalog for the host(s) it targets:

- Codex: `.agents/plugins/marketplace.json` + `plugins/<name>/.codex-plugin/plugin.json`
- Claude Code: `.claude-plugin/marketplace.json` + `plugins/<name>/.claude-plugin/plugin.json`

See [CONTRIBUTING.md](CONTRIBUTING.md) for manifest shapes and layout, and [docs/decisions/](docs/decisions/) for the architecture decisions (ADRs) — **read the relevant ADR before changing a constraint it records.**

## Non-negotiable invariants

These are load-bearing decisions, not preferences. Do not violate them without a new ADR:

- **No runtime dependencies, no build step.** The adapter is a single ESM file using Node 24.11 built-ins; tests use the built-in `node:test` runner. Do not add `package.json`, dependencies, or a compile step. ([ADR-0007](docs/decisions/0007-repo-is-the-marketplace-package-no-dependencies.md))
- **The plugin bridges the native Claude CLI and holds no state.** No daemon, scheduler, session database, or shadow state. ([ADR-0001](docs/decisions/0001-bridge-the-native-claude-cli.md))
- **Shell-free invocation.** Tasks pass on stdin as one positional argv with `shell: false` — never interpolated into a shell string. ([ADR-0004](docs/decisions/0004-shell-free-stdin-transport-and-closed-conflict-set.md))
- **Native output/exit pass through unchanged.** No result envelope, no truncation inference. ([ADR-0005](docs/decisions/0005-pass-native-output-through-unchanged.md))
- **Exact native identifiers only** for lifecycle operations — no prefix/recency/name matching. ([ADR-0003](docs/decisions/0003-address-sessions-by-exact-native-identifier.md))

## Working here

- **Absolute imports** over relative where a choice exists.
- Match the surrounding code's style; keep diffs minimal and load-bearing.
- Adding or changing a significant decision → add an ADR from [`docs/decisions/adr-template.md`](docs/decisions/adr-template.md) and link it in the index. ADRs are immutable; supersede rather than rewrite.

## Verify before claiming done

Run the plugin's tests and validator; include the output in the PR as evidence.

```text
node --test plugins/claude-code/tests/claude-adapter.test.mjs
python3 "${CODEX_HOME:-$HOME/.codex}/skills/.system/plugin-creator/scripts/validate_plugin.py" plugins/claude-code
```

## Commit standard

Commits MUST follow [Conventional Commits v1.0.0](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>[optional scope][optional !]: <description>

[optional body]

[optional footer(s)]
```

- **type** — one of: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- **scope** (optional) — the plugin or area affected, e.g. `feat(claude-code): ...`, `docs(adr): ...`.
- **description** — imperative mood, lower-case, no trailing period.
- **breaking change** — append `!` after the type/scope (`feat(claude-code)!: ...`) **and/or** add a `BREAKING CHANGE: <what and why>` footer.

Examples:

```text
feat(claude-code): add background session status polling
fix(claude-code): reject --resume combined with --session-id
docs(adr): record dual-host marketplace decision
chore: bump claude-code plugin version to 0.2.0
```

## PRs

- Branch off `main`; do not commit directly to `main`.
- One plugin per PR where possible; bump the plugin's `plugin.json` `version` on behavior changes.
- Add a row to the appropriate **Available plugins** table in [README.md](README.md).
