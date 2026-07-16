# Docket Curated

`docket-curated` is Docket's private plugin marketplace for both **Codex** and **Claude Code**. Plugins live under `plugins/<name>/` and are registered in the respective marketplace catalog for each host.

| Host | Catalog | Install command |
| --- | --- | --- |
| Codex CLI | [`.agents/plugins/marketplace.json`](.agents/plugins/marketplace.json) | `codex plugin add <name>@docket-curated` |
| Claude Code | [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json) | `/plugin install <name>@docket-curated` |

## Requirements

- macOS (v1 supported platform)
- Access to the `DocketAI/Docket-Curated` GitHub repository, authenticated over either SSH (keys) or HTTPS (a credential helper or personal access token, e.g. via `gh auth login`)

Individual plugins may add their own requirements — see the plugin's README.

## Add the marketplace

### Codex

Over SSH:

```text
codex plugin marketplace add git@github.com:DocketAI/Docket-Curated.git --ref main
```

Or over HTTPS (if you use a Git credential helper / PAT instead of SSH keys):

```text
codex plugin marketplace add https://github.com/DocketAI/Docket-Curated.git --ref main
```

### Claude Code

```text
/plugin marketplace add DocketAI/Docket-Curated
```

## Install a plugin

### Codex

```text
codex plugin add <plugin-name>@docket-curated
```

Start a new Codex task so the installed skill is loaded.

### Claude Code

```text
/plugin install <plugin-name>@docket-curated
```

## Available plugins

### Codex plugins

| Plugin | Description | Docs |
| --- | --- | --- |
| `claude-code` | Lets Codex invoke and communicate with the user's existing Claude Code CLI and native sessions (readiness checks, foreground/background runs, reviews, write delegation, concurrent sessions). It does not install, configure, authenticate, or replace Claude Code. | [plugins/claude-code](plugins/claude-code/README.md) |

### Claude Code plugins

No Claude Code plugins yet. See [CONTRIBUTING.md](CONTRIBUTING.md) to publish one.

## Publish a new plugin

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full plugin layout, manifest fields, and conventions for both hosts. In short:

### Codex plugin

1. Create the plugin under `plugins/<name>/` with a `.codex-plugin/plugin.json` manifest.
2. Add an entry to [`.agents/plugins/marketplace.json`](.agents/plugins/marketplace.json):

   ```json
   {
     "name": "<name>",
     "source": { "source": "local", "path": "./plugins/<name>" },
     "policy": { "installation": "AVAILABLE", "authentication": "ON_INSTALL" },
     "category": "Developer Tools"
   }
   ```

3. Add a `README.md` and a row to the **Codex plugins** table above.
4. Validate: `python3 "${CODEX_HOME:-$HOME/.codex}/skills/.system/plugin-creator/scripts/validate_plugin.py" plugins/<name>`
5. Run the plugin's own tests, then commit and push to `main`.

### Claude Code plugin

1. Create the plugin under `plugins/<name>/` with a `.claude-plugin/plugin.json` manifest and a `skills/` directory.
2. Add an entry to [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json):

   ```json
   {
     "name": "<name>",
     "source": "./plugins/<name>",
     "description": "One-line description."
   }
   ```

3. Add a `README.md` and a row to the **Claude Code plugins** table above.
4. Validate: `claude plugin validate plugins/<name>`
5. Commit and push to `main`.
