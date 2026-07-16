---
status: accepted
date: 2026-07-12
decision-makers: Maneesh
---

# Ship the repository as the marketplace package with no runtime dependencies

## Context and Problem Statement

The plugin is distributed through a Codex Custom Marketplace and installed by path. We need a repository layout that installs unambiguously, needs no build pipeline, and cannot drift into unused extension surfaces (MCP servers, hooks, daemons, state directories).

## Decision Drivers

* Marketplace install must resolve a valid, self-contained package path.
* No compilation or package-manager step to run at install or contribution time.
* Every file present should be load-bearing — no speculative extension points.

## Considered Options

* Repo root is the marketplace; the plugin package lives at `plugins/claude-code/`; Node built-ins only
* A `src/` + build step producing a published/bundled artifact
* Add runtime dependencies (arg parser, test framework, etc.)

## Decision Outcome

Chosen option: "repo root is the marketplace, package at `plugins/claude-code/`, built-ins only". The root contains `.agents/plugins/marketplace.json`, `README.md`, and the package at `plugins/claude-code/` (manifest, skill, adapter, test). The catalog uses local source path `./plugins/claude-code`. Neither the root nor the package contains a package-manager manifest, runtime dependency, compilation step, MCP server, app, hook, daemon, or state directory. The adapter is a single ESM file using Node 24.11 built-ins; tests use the built-in `node:test` runner.

### Consequences

* Good, because install is a path resolution with nothing to build; contribution is edit-and-run.
* Good, because there is no dependency supply chain to audit or update.
* Bad, because behaviors that genuinely need a library must first clear a deferred, ADR-gated decision to add one.

### Confirmation

The plugin validator (`validate_plugin.py`) and marketplace install + new-task discovery are part of release acceptance; the absence of a `package.json`/dependencies is visible in the tree.

## Pros and Cons of the Options

### Repo-as-package, built-ins only

* Good, because zero build, zero dependencies, self-contained install.
* Neutral, because it constrains implementation to the standard library.

### `src/` + build step

* Bad, because it adds a pipeline and a published-vs-source gap for no current benefit.

### Add runtime dependencies

* Bad, because Node 24.11 built-ins already cover arg parsing, spawning, and testing; a dependency adds supply-chain and maintenance cost.

## More Information

Source: architecture spine AD-8, the Stack table, and the Deferred item "Runtime dependencies or a package-manager manifest". Enables [ADR-0000](0000-use-madr-for-architecture-decisions.md)'s tooling-free ADR format. Binds FR-1, FR-29, NFR-11–NFR-14.
