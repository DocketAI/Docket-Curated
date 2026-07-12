---
baseline_commit: d369c0dc2410928e8c699c8da17c7702de98eb11
---

# Story 1.1: Package and Discover the Plugin

Status: done

## Story

As a developer,
I want to install the `claude-code` Plugin from a Custom Marketplace,
so that Codex can discover and explicitly invoke `invoke-claude`.

## Acceptance Criteria

1. Given the marketplace repository, when its package structure is inspected, then `.agents/plugins/marketplace.json` points to `./plugins/claude-code`, and the Plugin manifest exists at `plugins/claude-code/.codex-plugin/plugin.json`.
2. Given the Plugin manifest, when Codex validates it, then its stable name is `claude-code`, and it exposes the skill directory containing `invoke-claude`.
3. Given Codex CLI `0.144.1` with the Custom Marketplace configured, when the Plugin is installed, then installation succeeds without marketplace-path or manifest errors, and a newly started Codex task can explicitly invoke the `invoke-claude` skill from the `claude-code` Plugin.
4. Given Codex examines the skill metadata, when deciding whether the capability applies, then the metadata describes available Claude invocation capabilities, and it contains no policy claiming Claude is preferable to Codex for any class of work.
5. Given the Plugin package and repository distribution surface, when their contents are inspected, then the approved manifest, skill, adapter, test, marketplace, and root README locations exist, and this story introduces no package-manager manifest, MCP server, app, hook, daemon, state directory, runtime dependency, or build step.

## Tasks / Subtasks

- [x] Task 1: Create the repo-local Custom Marketplace catalog (AC: 1, 3, 5)
  - [x] Create `.agents/plugins/marketplace.json` using the current Codex repo/team marketplace schema.
  - [x] Set the stable marketplace name to `codex-invoke-claude` and `interface.displayName` to `Codex Invoke Claude` so the install selector is deterministic.
  - [x] Add exactly one `claude-code` entry with `source: { "source": "local", "path": "./plugins/claude-code" }`, `policy.installation: "AVAILABLE"`, `policy.authentication: "ON_INSTALL"`, and category `Developer Tools`.
  - [x] Keep the source path relative to the marketplace root; do not use the older `url` descriptor shape or the Claude marketplace's string-valued `source` shape.

- [x] Task 2: Create a validator-compliant Codex Plugin manifest (AC: 1, 2, 4, 5)
  - [x] Create `plugins/claude-code/.codex-plugin/plugin.json` with name `claude-code`, initial strict-semver version `0.1.0`, a factual capability description, and `skills: "./skills/"`.
  - [x] Supply real publisher metadata without claiming OpenAI or Anthropic authorship. Use `Maneesh` for both `author.name` and `interface.developerName` unless repository ownership evidence establishes a different real publisher.
  - [x] Include every current required interface field: `displayName`, `shortDescription`, `longDescription`, `developerName`, `category`, non-empty string-array `capabilities`, and `defaultPrompt`.
  - [x] Keep interface text capability-based and policy-neutral. Starter prompts may explicitly request Claude invocation but must not state or imply that Claude is better than or preferred over Codex.
  - [x] Omit unsupported or unused extension fields, including `hooks`, `apps`, `mcpServers`, asset paths, and placeholder URLs.

- [x] Task 3: Seed the discoverable `invoke-claude` skill without implementing later stories (AC: 2, 3, 4, 5)
  - [x] Create `plugins/claude-code/skills/invoke-claude/SKILL.md` with YAML frontmatter containing exactly two fields: non-empty `name: invoke-claude` and a capability-oriented `description`. Omit the optional `disable-model-invocation` field.
  - [x] Describe the skill as a bridge for invoking and communicating with the user's existing Claude Code CLI and native sessions. Do not encode model-selection policy, work-class preference, recursion policy, file ownership, synthesis policy, or concurrent-writer coordination.
  - [x] Keep the Story 1.1 body limited to package identity, current discovery semantics, and the fact that later stories add readiness and runtime recipes. Do not advertise or instruct use of `check`, `run`, `status`, `agents`, reviews, write delegation, or lifecycle flows before those stories implement them.
  - [x] Verify installed discovery through the namespaced form `$claude-code:invoke-claude`; the skill's internal name remains `invoke-claude`.

- [x] Task 4: Add the final adapter and test paths with a fail-closed Story 1.1 boundary (AC: 5)
  - [x] Create `plugins/claude-code/scripts/claude-adapter.mjs` as a dependency-free Node ESM entrypoint. Until command stories extend it, every invocation must fail closed with a concise stderr diagnostic and exit `2`; it must never spawn `claude` or return a success placeholder.
  - [x] Do not implement readiness, option parsing, `check`, `run`, session resume, background work, status, logs, attach, stop, review, consultation, editing, or fake-Claude behavior in this story.
  - [x] Create the single final test file at `plugins/claude-code/tests/claude-adapter.test.mjs` using only `node:test`, `node:assert`, and other `node:` built-ins. Do not create a second test file or test framework.
  - [x] Add Story 1.1 package-contract tests for JSON parsing, exact marketplace/plugin/source/skills names, required manifest/interface fields, skill path and frontmatter identity, the six new implementation files, policy-neutral metadata, fail-closed adapter behavior, and absence of forbidden Plugin-package surfaces.
  - [x] Scope forbidden-surface assertions to files introduced by this story and the distributable marketplace/Plugin surface. Preserve the repository's existing BMad development infrastructure; `.codex/hooks.json` and `.bmad-loop/` are not Plugin runtime contents and must not be deleted or repurposed.

- [x] Task 5: Document installation and discovery without overstating functionality (AC: 3, 4, 5)
  - [x] Create the root `README.md`; do not add a second README inside `plugins/claude-code/`.
  - [x] State the macOS v1 boundary and that the finished Plugin reuses an already installed Claude Code CLI rather than installing, configuring, authenticating, or replacing it.
  - [x] Document the current local marketplace flow: `codex plugin marketplace add <repository-root>`, then `codex plugin add claude-code@codex-invoke-claude`.
  - [x] Tell the user to start a new Codex task after installation and explicitly invoke `$claude-code:invoke-claude` for the Story 1.1 discovery check.
  - [x] Describe only packaging/discovery as implemented at this story boundary. Do not claim that Claude readiness, spawning, reviews, resume, background lifecycle, or multi-agent orchestration already works.

- [x] Task 6: Validate the package and release-discovery boundary (AC: 1-5)
  - [x] Run `node --test plugins/claude-code/tests/claude-adapter.test.mjs` on Node.js `24.11.0` or newer; `.mjs` must remain ESM without adding `package.json`. Newer Node versions are acceptable for development checks, but exact release-baseline evidence must also be recorded on Node.js `24.11.0`.
  - [x] Run the current local Codex validator: `python3 /Users/maneesh/.codex/skills/.system/plugin-creator/scripts/validate_plugin.py plugins/claude-code`.
  - [x] Confirm `codex --version` is the pinned `0.144.1` baseline for release acceptance, then add the repository marketplace and install `claude-code@codex-invoke-claude` in a disposable or explicitly authorized Codex configuration.
  - [x] Start a new Codex task and verify `$claude-code:invoke-claude` is discoverable and loadable. Record the exact marketplace-add, plugin-add, and new-task evidence; do not treat successful installation as proof that later Claude runtime stories work.
  - [x] Do not make a real Claude login, model call, or authenticated smoke test in Story 1.1. Those checks begin with readiness and runtime stories.

### Review Findings

- [x] [Review][Patch] Record the exact release-acceptance commands and observed results rather than summary assertions [_bmad-output/implementation-artifacts/1-1-package-and-discover-the-plugin.md:160]
- [x] [Review][Patch] Add the current Codex Plugin validator command to the documented test flow [README.md:36]
- [x] [Review][Patch] Enforce the approved policy-neutral metadata and skill body instead of relying on a narrow phrase blacklist [plugins/claude-code/tests/claude-adapter.test.mjs:137]
- [x] [Review][Patch] Reject duplicate frontmatter keys when asserting the exact two-field skill contract [plugins/claude-code/tests/claude-adapter.test.mjs:82]
- [x] [Review][Patch] Clarify that Node 24.11.0 is the exact release baseline while newer versions remain supported [README.md:12]

## Dev Notes

### Scope and Story Boundary

- Story 1.1 implements only FR1 and FR29 / CAP-1: distribution, native manifest validation, installation, and discovery.
- Story 1.2 owns Node/Claude version floors, capability probes, authentication checks, readiness results, and fake readiness fixtures.
- Stories 1.3-1.6 own foreground execution, transport, native option pass-through, exact resume/handoff, and background lifecycle operations.
- Epic 2 owns consultation, Normal Review, Adversarial Review, write delegation, and concurrent orchestration recipes.
- The Plugin never decides when Claude is preferable. Capability metadata may make the skill discoverable, but selection remains with the calling Codex agent and repository instructions.

### Current Native Codex Packaging Contract

- This is a Codex Plugin, not a Claude Plugin. Mirror the official inverse's thin-wrapper thesis and repository topology, but use Codex-native `.agents/plugins/marketplace.json` and `.codex-plugin/plugin.json` formats.
- The current Codex `0.144.1` repo/team marketplace schema uses a local source object:

  ```json
  {
    "source": "local",
    "path": "./plugins/claude-code"
  }
  ```

- Do not copy the official Claude marketplace entry's string `"source": "./plugins/codex"`, and do not copy older third-party Codex examples that use `source: "url"` for local paths.
- Plugin manifest `name` is the component namespace. The user-facing explicit skill reference is therefore `$claude-code:invoke-claude`, even though the folder/frontmatter skill name is `invoke-claude`.
- The current local validator rejects unsupported top-level fields such as `hooks`. Use its accepted schema rather than copying drifted fields from cached plugins.

### Fixed File Surface

All six implementation files are NEW:

```text
.agents/plugins/marketplace.json
README.md
plugins/claude-code/.codex-plugin/plugin.json
plugins/claude-code/skills/invoke-claude/SKILL.md
plugins/claude-code/scripts/claude-adapter.mjs
plugins/claude-code/tests/claude-adapter.test.mjs
```

- Do not edit `.gitignore`, planning artifacts, `_bmad`, `.agents/skills`, `.claude/skills`, `.codex/hooks.json`, or `.bmad-loop` while implementing this story.
- Do not add `package.json`, lockfiles, dependencies, transpilation, build scripts, MCP/app/hook manifests, daemons, state directories, assets, or optional skill UI metadata.
- Later stories extend the same adapter, skill, and single test file. Do not create parallel helpers or temporary frameworks.

### Implementation Guardrails

- Runtime: macOS v1; Codex CLI `0.144.1` baseline; Claude Code `2.1.207` floor/baseline for later readiness work; Node.js ESM `24.11.0` LTS minimum.
- Use Node built-ins only. Import built-ins with the `node:` scheme. Respect the repository preference for absolute imports; no relative internal JavaScript imports are needed in this story.
- The adapter seed must fail closed and do no work. An empty/comment-only module exits `0` and would falsely signal success; do not use one.
- Static tests should parse the two JSON files and inspect the simple skill frontmatter without adding a YAML dependency. The official validator provides the full frontmatter/schema check.
- Tests must be deterministic, offline, non-billable, and independent of Claude installation/authentication.
- Never claim OpenAI created or endorses this inverse Plugin. The OpenAI plugin is a design reference only.

### Verification Standard

- Automated: direct `node --test` package-contract suite plus the current Codex Plugin validator.
- Manual release acceptance: add this repo as a non-default local marketplace, install with the catalog name, then use a newly started Codex task to prove namespaced skill discovery.
- Configuration mutation is outside the repository. Use a disposable Codex home/config when practical; otherwise obtain explicit authorization before changing the user's primary Codex marketplace/plugin configuration.
- A discovered skill is not yet a functioning Claude bridge. Do not use a Claude model call to compensate for unimplemented later stories.

### Project Structure Notes

- The architecture's structural seed is final-form: root marketplace and README, with manifest/skill/adapter/test under `plugins/claude-code/`.
- The repository already contains BMad and Codex development-loop files. They are authoring infrastructure, not part of the distributable `claude-code` Plugin package; preserve them and keep new package assertions scoped accordingly.
- No previous implementation story exists. Establish these paths and names once so later stories can extend them without migration.

### References

- [Source: _bmad-output/planning-artifacts/epics.md#Story-1.1-Package-and-Discover-the-Plugin]
- [Source: _bmad-output/specs/spec-codex-invoke-claude-plugin/SPEC.md#CAP-1-Install-and-discover]
- [Source: _bmad-output/specs/spec-codex-invoke-claude-plugin/SPEC.md#Constraints]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md#AD-8-Repository-root-is-the-complete-Plugin-package-ADOPTED]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md#AD-9-Skill-recipes-are-capable-but-policy-neutral-ADOPTED]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md#AD-10-Verification-uses-a-fake-CLI-by-default-ADOPTED]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-codex-invoke-claude-plugin-2026-07-12/ARCHITECTURE-SPINE.md#Structural-Seed]
- [Source: /Users/maneesh/.codex/skills/.system/plugin-creator/references/plugin-json-spec.md#Marketplace-JSON-sample-spec]
- [Source: /Users/maneesh/.codex/skills/.system/plugin-creator/scripts/validate_plugin.py#validate_manifest_shape]
- [Source: /Users/maneesh/.codex/skills/.system/plugin-creator/scripts/validate_plugin.py#validate_skill_manifest]
- [Source: /Users/maneesh/.codex/skills/.system/plugin-creator/references/installing-and-updating.md#Marketplace-Rules]
- [Source: /Users/maneesh/.claude/plugins/marketplaces/openai-codex/.claude-plugin/marketplace.json]
- [Source: /Users/maneesh/.claude/plugins/marketplaces/openai-codex/plugins/codex/.claude-plugin/plugin.json]
- [Source: https://nodejs.org/docs/latest-v24.x/api/test.html]
- [Source: https://nodejs.org/docs/latest-v24.x/api/packages.html#determining-module-system]

## Dev Agent Record

### Agent Model Used

GPT-5 Codex

### Debug Log References

- Task 1 RED: marketplace parse failed with `ENOENT`; GREEN: exact catalog contract assertion passed.
- Task 2 RED: Plugin manifest parse failed with `ENOENT`; GREEN: manifest schema and policy-neutral metadata assertions passed.
- Task 3 RED: skill read failed with `ENOENT`; GREEN: exact two-field frontmatter, namespaced invocation, policy-neutral description, and current Plugin validator passed.
- Tasks 4-5 RED: package suite failed on missing adapter/README; GREEN: all three package, metadata, and fail-closed adapter tests passed.
- Task 6 exact release acceptance:
  - `/tmp/node24.11.OAXbyp/bin/node --version && /tmp/node24.11.OAXbyp/bin/node --test plugins/claude-code/tests/claude-adapter.test.mjs` → Node `v24.11.0`, 3/3 tests passed.
  - `python3 /Users/maneesh/.codex/skills/.system/plugin-creator/scripts/validate_plugin.py plugins/claude-code` → `Plugin validation passed`.
  - `CODEX_HOME=/tmp/codex-plugin-test.yJNwlp codex plugin marketplace add /Users/maneesh/Developer/personal-project/codex-invoke-claude-plugin --json` → marketplace `codex-invoke-claude`, `alreadyAdded: false`.
  - `CODEX_HOME=/tmp/codex-plugin-test.yJNwlp codex plugin list --marketplace codex-invoke-claude --available --json` → `claude-code` version `0.1.0` available from `./plugins/claude-code`.
  - `CODEX_HOME=/tmp/codex-plugin-test.yJNwlp codex plugin add claude-code@codex-invoke-claude --json` → version `0.1.0` installed in the disposable cache.
  - `CODEX_HOME=/tmp/codex-plugin-test.yJNwlp codex plugin list --marketplace codex-invoke-claude --json` → `installed: true`, `enabled: true`.
  - `CODEX_HOME=/tmp/codex-plugin-test.yJNwlp codex debug prompt-input '$claude-code:invoke-claude discovery check'` → fresh prompt included `claude-code:invoke-claude` from the installed cache.
  - No Claude or model call was used for acceptance; the disposable environment was removed after validation.
- Definition of done: independent final review found no blockers across all five acceptance criteria.
- Code review patches: Node `v24.11.0` rerun passed 3/3, current Codex Plugin validator passed, and `git diff --check` passed.

### Implementation Plan

- Build the six fixed files with Node built-ins only; validate each contract before checking off its task.
- Keep the adapter fail-closed and defer all Claude runtime behavior to later stories.

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created
- Created the repo-local `codex-invoke-claude` marketplace with one native local-source `claude-code` entry.
- Added the strict-semver `claude-code` manifest with current required interface metadata and only the skill extension surface.
- Added the discoverable `invoke-claude` skill metadata without runtime recipes or model-selection policy.
- Added the two-line fail-closed ESM adapter, one built-in `node:test` package suite, and a scope-accurate root README.
- Verified exact Node and Codex baselines, isolated marketplace installation, and local new-task skill injection without modifying primary Codex configuration.
- Story 1.1 implementation and code review are complete.
- Resolved all five code-review patch findings; no review action items remain.

### File List

- .agents/plugins/marketplace.json
- plugins/claude-code/.codex-plugin/plugin.json
- plugins/claude-code/skills/invoke-claude/SKILL.md
- plugins/claude-code/scripts/claude-adapter.mjs
- plugins/claude-code/tests/claude-adapter.test.mjs
- README.md
- _bmad-output/implementation-artifacts/1-1-package-and-discover-the-plugin.md
- _bmad-output/implementation-artifacts/sprint-status.yaml

## Change Log

- 2026-07-12: Added the marketplace-installable Story 1.1 package/discovery surface and offline contract verification.
- 2026-07-12: Resolved five code-review findings covering release evidence, documented validation, policy pinning, duplicate frontmatter, and Node support wording.
