# Current-Technology Review

**Verdict: FAIL — two high-severity technology-contract errors block the proposed package and lifecycle design; one medium-severity runtime floor is obsolete.**

## Evidence checked

- Local baselines: `codex-cli 0.144.1`, Claude Code `2.1.207`, Node.js `25.6.1`.
- Local Claude capability probes: `claude --help`, `claude auth status`, `claude agents --help`, `claude agents --json --all`, and help for `attach`, `logs`, `stop`, `respawn`, and `rm`.
- Official OpenAI Codex plugin creator and manifest guidance: [plugin creator](https://github.com/openai/codex/blob/main/codex-rs/skills/src/assets/samples/plugin-creator/SKILL.md), [plugin/marketplace spec](https://github.com/openai/codex/blob/main/codex-rs/skills/src/assets/samples/plugin-creator/references/plugin-json-spec.md).
- Official Anthropic documentation: [CLI reference](https://code.claude.com/docs/en/cli-usage), [agent view and shell lifecycle](https://code.claude.com/docs/en/agent-view), [sessions](https://code.claude.com/docs/en/sessions).
- Official Node.js lifecycle: [Node.js EOL releases](https://nodejs.org/en/about/eol), [Node 18.18 test runner](https://nodejs.org/download/release/v18.18.1/docs/api/test.html).

## Findings

### HIGH — The repository-root package topology is not a valid repo/team marketplace layout

**Spine:** lines 79–83 and 118–133.

The spine makes the repository root both the plugin root (`.codex-plugin/plugin.json`, `skills/`) and the marketplace root (`.agents/plugins/marketplace.json`). Current official Codex scaffolding requires a repo/team marketplace entry with `source.path: "./plugins/<plugin-name>"`, and the corresponding plugin root lives under `<repo>/plugins/<plugin-name>/`. The Codex source-path validator does not accept the marketplace root itself as a local plugin source. Therefore the structural seed cannot produce the claimed marketplace-installable plugin without an unsupported parent-path workaround or duplication.

**Required correction:** make the repository the marketplace root and place the complete plugin at `plugins/claude-code/` (including `.codex-plugin/plugin.json`, `skills/`, adapter, test, and README), while keeping `.agents/plugins/marketplace.json` at repository root. Alternatively, make this repository only the plugin root and keep the marketplace catalog outside it; do not claim both roots are identical.

### HIGH — The PTY-only lifecycle premise is stale and omits documented scriptable commands

**Spine:** lines 43–47, 73–77, 150–155, and 166–172.

The spine says output inspection, attach, and cancellation lack documented non-interactive commands and must go through the `claude agents` PTY. Current official Claude Code documentation, and the installed `2.1.207` baseline itself, expose `claude logs <id>`, `claude attach <id>`, and `claude stop <id>` (`kill` alias), plus `respawn` and `rm`. The current docs also define `claude agents --json --all`, its `id`, `state` values (`working`, `blocked`, `done`, `failed`, `stopped`), and `waitingFor`. Thus AD-7's status schema is supported, but its PTY-only output/cancellation conclusion and the Deferred trigger are false today. This needlessly prevents reliable headless FR-10/FR-12 automation.

**Required correction:** route exact-reference output and cancellation to native `logs` and `stop`, retain `attach` or `agents` only for interactive takeover, and update the minimal adapter surface or explicitly let the skill call these native commands directly. Remove the headless-lifecycle Deferred item.

### MEDIUM — Node.js 18.18 is functional but not a supportable current minimum

**Spine:** lines 108–116 and 166–173.

Node 18.18 provides `.mjs`, `child_process.spawn`, and `node:test`, so the APIs are available. However, Node 18 reached end of life in March 2025 and receives no security fixes; at 18.18 the test runner is also documented as experimental. Pinning an already-EOL runtime as a new July 2026 plugin's minimum conflicts with the gate's verified-current criterion and extends release acceptance onto an unmaintained platform.

**Required correction:** use a maintained Node LTS floor (currently Node 22 or 24, chosen according to the intended support window) and verify the fake-CLI suite on that exact floor. The locally installed Node 25.6.1 proves local execution only; it does not validate the Node 18.18 floor.

## Claims verified as supported

- Codex `0.144.1` locally exposes plugin marketplace/add/list/remove commands, and current official Codex guidance requires `.codex-plugin/plugin.json` plus plugin-local `skills/`.
- Claude Code `2.1.207` locally supports `--print`, text input, JSON/stream-JSON output, `--resume`, `--session-id`, `--bg`, `auth status`, `agents --json --all`, and the documented shell lifecycle commands. `claude auth status` is JSON and currently reports logged out on this machine.
- The `2.1.207` Claude floor is above the documented introductions of `agents --json` (`2.1.145`), `waitingFor` (`2.1.162`), and the background supervisor resilience relied on by the spine (`2.1.200`).
- Shell-free `child_process.spawn(command, args, { shell: false })`, `.mjs` ESM, and `node:test` are native Node capabilities; no runtime dependency is needed for the adapter.

## Final Fix Validation — 2026-07-12

**Verdict: PASS — all three technology-contract findings are resolved; no material finding remains in the validated scope.**

- **Marketplace topology resolved:** AD-8 and the Structural Seed now put `.agents/plugins/marketplace.json` at the marketplace repository root, use `source.path: "./plugins/claude-code"`, and place `.codex-plugin/plugin.json` plus plugin contents under `plugins/claude-code/`. This matches current official Codex repo/team marketplace scaffolding.
- **Native lifecycle resolved:** AD-2, AD-6, AD-7, AD-10, and the capability map now route exact background IDs through documented `claude logs <id>`, `claude attach <id>`, and `claude stop <id>`, while retaining bare `claude agents` only as an optional interactive view. This matches both official Anthropic documentation and local Claude Code `2.1.207` help.
- **Node floor resolved:** the Stack and Deferred sections now require Node.js `24.11.0` LTS. Official Node.js release evidence identifies `24.11.0` as the release that moved Node 24 into LTS, with support through April 2028; `.mjs`, `child_process.spawn`, and `node:test` are built in.
