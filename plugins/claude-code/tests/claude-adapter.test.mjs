import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const pluginRoot = fileURLToPath(new URL("../", import.meta.url));
const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
const adapterPath = join(pluginRoot, "scripts", "claude-adapter.mjs");

const readinessKeys = [
  "authenticated",
  "claudeVersion",
  "missingCapabilities",
  "nativeError",
  "nextSteps",
  "stage",
  "status",
];

const probeArguments = [
  ["--version"],
  ["--help"],
  ["agents", "--help"],
  ["auth", "status", "--help"],
  ["logs", "--help"],
  ["attach", "--help"],
  ["stop", "--help"],
  ["auth", "status", "--json"],
];

const ownedForegroundArguments = [
  "-p",
  "--input-format",
  "text",
  "--output-format",
  "json",
];

const reservedNativeOptions = [
  "-p",
  "--print",
  "--input-format",
  "--output-format",
  "--bg",
  "--background",
  "-c",
  "--continue",
  "-r",
  "--resume",
  "--session-id",
  "--fork-session",
  "--from-pr",
  "--no-session-persistence",
  "--replay-user-messages",
  "--include-partial-messages",
  "--include-hook-events",
  "--prompt-suggestions",
];

const defaultResponses = () => ({
  [JSON.stringify(["--version"])]: { status: 0, stdout: "2.1.207 (Claude Code)\n" },
  [JSON.stringify(["--help"])]: {
    status: 0,
    stdout: [
      "Usage: claude [options] [command] [prompt]",
      "                            only works with --output-format=stream-json",
      "--print",
      "--input-format <format> Input format:",
      '                            "text" (default), or "stream-json"',
      "                            (choices: \"text\", \"stream-json\")",
      "--output-format <format> Output format:",
      '                            "text", "json", or "stream-json"',
      "--resume <session-id>",
      "--session-id <uuid>",
      "--bg",
      "--permission-mode <mode>",
      "--allowed-tools <tools>",
      "--disallowed-tools <tools>",
    ].join("\n"),
  },
  [JSON.stringify(["agents", "--help"])]: {
    status: 0,
    stdout: "Usage: claude agents [options]\n--json\n--all\n--cwd <path>\n",
  },
  [JSON.stringify(["auth", "status", "--help"])]: {
    status: 0,
    stdout: "Usage: claude auth status [options]\n--json\n",
  },
  [JSON.stringify(["logs", "--help"])]: {
    status: 0,
    stdout: "Usage: claude logs <id>\n",
  },
  [JSON.stringify(["attach", "--help"])]: {
    status: 0,
    stdout: "Usage: claude attach <id>\n",
  },
  [JSON.stringify(["stop", "--help"])]: {
    status: 0,
    stdout: "Usage: claude stop <id>\n",
  },
  [JSON.stringify(["auth", "status", "--json"])]: {
    status: 0,
    stdout: '{"loggedIn":true,"authMethod":"oauth"}\n',
  },
});

const createFakeClaude = () => {
  const directory = mkdtempSync(join(tmpdir(), "invoke-claude-"));
  const executable = join(directory, "claude");
  const log = join(directory, "calls.jsonl");
  writeFileSync(
    executable,
    [
      `#!${process.execPath}`,
      'import { appendFileSync, readFileSync, writeFileSync } from "node:fs";',
      "const args = process.argv.slice(2);",
      'const stdin = readFileSync(0, "utf8");',
      "const invocation = {",
      "  args,",
      "  cwd: process.cwd(),",
      "  sentinel: process.env.FAKE_CLAUDE_SENTINEL,",
      "  stdin,",
      "};",
      'appendFileSync(process.env.FAKE_CLAUDE_LOG, `${JSON.stringify(invocation)}\\n`);',
      "const responses = JSON.parse(process.env.FAKE_CLAUDE_RESPONSES);",
      "const response = responses[JSON.stringify(args)] ?? {",
      "  status: 97,",
      '  stderr: `unexpected fake Claude invocation: ${JSON.stringify(args)}\\n`,',
      "};",
      'if (response.stdout) writeFileSync(1, response.stdout);',
      'if (response.stdoutBytes) writeFileSync(1, "x".repeat(response.stdoutBytes));',
      'if (response.stderr) writeFileSync(2, response.stderr);',
      "if (response.signal) process.kill(process.pid, response.signal);",
      "if (response.hang) setInterval(() => {}, 1_000);",
      "else process.exit(response.status);",
      "",
    ].join("\n"),
  );
  chmodSync(executable, 0o755);
  return { directory, executable, log };
};

const runAdapter = ({
  args = ["check", "--cwd", repoRoot],
  responses = defaultResponses(),
  pathMode = "fake",
  nodeArgs = [],
  input,
} = {}) => {
  const fake = createFakeClaude();
  if (pathMode === "non-executable") chmodSync(fake.executable, 0o644);
  const env = {
    ...process.env,
    PATH: pathMode === "missing" ? join(fake.directory, "missing") : fake.directory,
    FAKE_CLAUDE_LOG: fake.log,
    FAKE_CLAUDE_RESPONSES: JSON.stringify(responses),
    FAKE_CLAUDE_SENTINEL: "inherited",
  };
  const result = spawnSync(process.execPath, [...nodeArgs, adapterPath, ...args], {
    cwd: repoRoot,
    encoding: "utf8",
    env,
    input,
    maxBuffer: 4 * 1024 * 1024,
    shell: false,
    timeout: 20_000,
  });
  const invocations = existsSync(fake.log)
    ? readFileSync(fake.log, "utf8")
        .trim()
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    : [];
  const calls = invocations.map(({ args: invocationArgs }) => invocationArgs);
  rmSync(fake.directory, { force: true, recursive: true });
  return { result, calls, invocations };
};

const parseReadiness = (result) => {
  assert.equal(result.stderr, "");
  const record = JSON.parse(result.stdout);
  assert.deepEqual(Object.keys(record).sort(), readinessKeys);
  assert.ok(Array.isArray(record.missingCapabilities));
  assert.ok(Array.isArray(record.nextSteps));
  return record;
};

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

test("package and discovery contract is exact", () => {
  const marketplace = readJson(join(repoRoot, ".agents", "plugins", "marketplace.json"));
  assert.deepEqual(marketplace, {
    name: "docket-curated",
    interface: { displayName: "Docket Curated" },
    plugins: [
      {
        name: "claude-code",
        source: { source: "local", path: "./plugins/claude-code" },
        policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
        category: "Developer Tools",
      },
    ],
  });

  const manifest = readJson(join(pluginRoot, ".codex-plugin", "plugin.json"));
  assert.deepEqual(Object.keys(manifest).sort(), [
    "author",
    "description",
    "interface",
    "name",
    "skills",
    "version",
  ]);
  assert.equal(manifest.name, "claude-code");
  assert.equal(manifest.version, "0.1.1");
  assert.equal(manifest.skills, "./skills/");
  assert.deepEqual(Object.keys(manifest.author), ["name"]);
  assert.equal(manifest.author.name, "Maneesh");
  assert.deepEqual(Object.keys(manifest.interface).sort(), [
    "capabilities",
    "category",
    "defaultPrompt",
    "developerName",
    "displayName",
    "longDescription",
    "shortDescription",
  ]);
  for (const field of [
    "description",
    "displayName",
    "shortDescription",
    "longDescription",
    "developerName",
    "category",
  ]) {
    const value = field === "description" ? manifest[field] : manifest.interface[field];
    assert.equal(typeof value, "string");
    assert.ok(value.trim());
  }
  for (const field of ["capabilities", "defaultPrompt"]) {
    const values = manifest.interface[field];
    assert.ok(Array.isArray(values) && values.length > 0);
    assert.ok(values.every((value) => typeof value === "string" && value.trim()));
  }

  const skill = readFileSync(join(pluginRoot, "skills", "invoke-claude", "SKILL.md"), "utf8");
  const frontmatterMatch = skill.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(frontmatterMatch);
  const frontmatterLines = frontmatterMatch[1].split("\n");
  assert.equal(frontmatterLines.length, 2);
  const frontmatter = Object.fromEntries(
    frontmatterLines.map((line) => {
      const separator = line.indexOf(":");
      assert.notEqual(separator, -1);
      return [line.slice(0, separator), line.slice(separator + 1).trim()];
    }),
  );
  assert.deepEqual(Object.keys(frontmatter).sort(), ["description", "name"]);
  assert.equal(frontmatter.name, "invoke-claude");
  assert.ok(frontmatter.description);
  assert.match(skill, /\$claude-code:invoke-claude/);

  const requiredFiles = [
    ".agents/plugins/marketplace.json",
    "README.md",
    "plugins/claude-code/.codex-plugin/plugin.json",
    "plugins/claude-code/skills/invoke-claude/SKILL.md",
    "plugins/claude-code/scripts/claude-adapter.mjs",
    "plugins/claude-code/tests/claude-adapter.test.mjs",
  ];
  assert.ok(requiredFiles.every((path) => existsSync(join(repoRoot, path))));

  assert.deepEqual(readdirSync(pluginRoot, { recursive: true }).sort(), [
    ".codex-plugin",
    ".codex-plugin/plugin.json",
    "README.md",
    "scripts",
    "scripts/claude-adapter.mjs",
    "skills",
    "skills/invoke-claude",
    "skills/invoke-claude/SKILL.md",
    "tests",
    "tests/claude-adapter.test.mjs",
  ]);

  for (const path of [
    "package.json",
    "package-lock.json",
    "npm-shrinkwrap.json",
    "pnpm-lock.yaml",
    "yarn.lock",
    "bun.lock",
    "bun.lockb",
    "deno.json",
    "deno.jsonc",
  ]) {
    assert.equal(existsSync(join(repoRoot, path)), false);
    assert.equal(existsSync(join(pluginRoot, path)), false);
  }

  const marketplaceReadme = readFileSync(join(repoRoot, "README.md"), "utf8");
  assert.match(
    marketplaceReadme,
    /codex plugin marketplace add git@github\.com:DocketAI\/Docket-Curated\.git --ref main/,
  );
  const readme = readFileSync(join(pluginRoot, "README.md"), "utf8");
  assert.match(readme, /codex plugin add claude-code@docket-curated/);
  assert.match(readme, /\$claude-code:invoke-claude/);
  assert.match(readme, /check --cwd <absolute-repository-path>/);
  assert.match(readme, /ready.*missing.*unsupported.*unauthenticated.*unusable/s);
  assert.match(readme, /run --cwd <absolute-repository-path> \[--resume <id> \| --session-id <uuid>\] \[--ephemeral\]/);
  assert.match(readme, /stdin\/input channel and close EOF/);
  assert.match(readme, /Do not interpolate the task into a shell command/);
  assert.match(readme, /--ephemeral.*--no-session-persistence/);
  assert.match(readme, /non-conflicting Claude options.*adapter `--` delimiter/);
  assert.match(readme, /Native stdout, stderr, and numeric exit status pass through/);
  assert.match(readme, /run --cwd.*--background/);
  assert.match(readme, /status --cwd <absolute-repository-path> <id>/);
  assert.match(readme, /agents logs <id>/);
  assert.match(readme, /not-found/);
  assert.match(readme, /agents attach <id>/);
  assert.match(readme, /agents stop <id>/);
  assert.match(readme, /agents --cwd <absolute-directory-path>/);
  assert.match(readme, /read-only consultation/);
  assert.match(readme, /defect-focused Normal Review/);
  assert.match(readme, /focused Adversarial Review/);
  assert.match(readme, /[Dd]elegate explicit write-capable work/);
  assert.match(readme, /[Oo]rchestrate concurrent independent sessions/);
});

test("discovery content remains approved and policy-neutral", () => {
  const manifest = readJson(join(pluginRoot, ".codex-plugin", "plugin.json"));
  const skill = readFileSync(join(pluginRoot, "skills", "invoke-claude", "SKILL.md"), "utf8");
  assert.equal(
    manifest.description,
    "Invoke and communicate with the user's existing Claude Code CLI and native sessions from Codex.",
  );
  assert.deepEqual(manifest.interface, {
    displayName: "Claude Code Bridge",
    shortDescription: "Invoke the existing Claude Code CLI",
    longDescription:
      "Adds an invoke-claude skill that lets Codex use the user's existing Claude Code CLI and its native sessions.",
    developerName: "Maneesh",
    category: "Developer Tools",
    capabilities: ["Interactive"],
    defaultPrompt: ["Use the invoke-claude skill for this task."],
  });
  assert.equal(
    skill,
    [
      "---",
      "name: invoke-claude",
      "description: Provides a bridge for Codex to invoke and communicate with the user's existing Claude Code CLI and native sessions.",
      "---",
      "",
      "# Invoke Claude",
      "",
      "Use `$claude-code:invoke-claude` to load this capability from the `claude-code` Plugin.",
      "",
      "## Readiness gate",
      "",
      "Before delegating any Claude work, derive the Plugin root from this loaded `SKILL.md` absolute path. From `skills/invoke-claude/SKILL.md`, the adapter is `../../scripts/claude-adapter.mjs`.",
      "",
      "Run the adapter using absolute paths:",
      "",
      "```text",
      "node <absolute-adapter-path> check --cwd <absolute-repository-path>",
      "```",
      "",
      "On macOS, Claude Code stores login credentials in Keychain. When Codex uses a sandboxed permission profile, invoke this readiness command with host sandbox escalation (for example, `sandbox_permissions: \"require_escalated\"`) and use the same host escalation for every later adapter command. Do not first run the command inside the sandbox: approval or auto-review does not remove the sandbox unless escalation is requested, and blocked Keychain access can make Claude report `loggedIn: false`.",
      "",
      "If host escalation is denied or unavailable, report that result and stop. Do not run `claude auth login` as a workaround, treat a sandbox-produced `loggedIn: false` as proof that the user is logged out, or add `--dangerously-skip-permissions`; host escalation does not broaden any Claude-native permission or tool boundary.",
      "",
      "Continue only when the process exits `0` and its JSON status is `ready`. For every other status, present the unchanged readiness record and its `nextSteps`, then stop. Never execute a next step automatically and never start delegated Claude work after a non-ready result.",
      "",
      "The readiness command only inspects the active Node runtime and the existing Claude CLI's version, help, and authentication status. It does not install, upgrade, configure, authenticate, list sessions, or start a Claude task.",
      "",
      "## Fresh or resumed foreground run",
      "",
      "After readiness reports `ready`, launch the absolute adapter command without embedding the delegated task in the shell command:",
      "",
      "```text",
      "node <absolute-adapter-path> run --cwd <absolute-repository-path> [--resume <id> | --session-id <uuid>] [--ephemeral] [-- <native-options...>]",
      "```",
      "",
      "Write the exact task through the host process API's stdin/input channel, then close EOF. Do not use `echo`, `printf`, command substitution, or an interpolating heredoc. The adapter consumes helper stdin once and gives native Claude EOF.",
      "",
      "The adapter enforces foreground print mode with text input and JSON output. Use `--resume <id>` to continue an exact prior session; use `--session-id <uuid>` to start a fresh session with a chosen identifier. These options are mutually exclusive. `--ephemeral` disables native session persistence and cannot be combined with `--resume`. Tokens after the adapter `--` delimiter pass to Claude unchanged when they do not conflict with Plugin-owned execution, identity, persistence, or output controls. Permission bypass is never added; an explicit caller-supplied native bypass remains subject to Codex and Claude authority boundaries.",
      "",
      "Return native stdout, stderr, and exit status without a Plugin result envelope or substitute answer. Only when Claude, the shell, or the Codex host supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact Session Identifier or resume reference. Without an explicit signal, make no truncation claim.",
      "",
      "When the result exits `0` and the native JSON carries a `session_id` field, present that exact identifier and the directly usable `claude --resume <session_id>` command for handoff or follow-up.",
      "",
      "## Background run and observation",
      "",
      "To launch work without blocking, add `--background`:",
      "",
      "```text",
      "node <absolute-adapter-path> run --cwd <absolute-repository-path> --background [--resume <id> | --session-id <uuid>] [-- <native-options...>]",
      "```",
      "",
      "Write the task through the host process API's stdin/input channel and close EOF exactly as for a foreground run. The adapter spawns `claude --bg` and passes through native launch output and the short `id`. Never present native launch success as task completion; it is launch confirmation only.",
      "",
      "To query the state of a background session:",
      "",
      "```text",
      "node <absolute-adapter-path> status --cwd <absolute-repository-path> <id>",
      "```",
      "",
      "`status` returns the exact native entry from `claude agents --json --all --cwd <cwd>` whose `id` exactly equals the supplied `<id>`, preserving native `state`, `status`, and `waitingFor` fields without mapping. When no entry's `id` matches, it returns exactly `{\"status\":\"not-found\",\"ref\":\"<id>\"}` on exit `1`. State-specific presentation rules:",
      "",
      "- `working` or `blocked`: logs are non-final output with the background `id`; include `waitingFor` when present.",
      "- `done`: present native final output and attach or resume information.",
      "- `failed` or `stopped`: preserve native failure evidence and any partial logs as non-final, retaining attach or resume information.",
      "",
      "Only when a native or host boundary supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact background `id`. Without an explicit signal, make no truncation claim.",
      "",
      "To retrieve recent logs for a background session:",
      "",
      "```text",
      "node <absolute-adapter-path> agents logs <id>",
      "```",
      "",
      "`agents logs <id>` routes directly to `claude logs <id>`, streaming native output and preserving exit code unchanged.",
      "",
      "## Background session lifecycle",
      "",
      "Before attaching to or stopping a background session, confirm the session exists: run `status --cwd <cwd> <id>` and check for `not-found`. If `not-found`, report it and do not invoke attach or stop.",
      "",
      "To attach to a running background session:",
      "",
      "```text",
      "node <absolute-adapter-path> agents attach <id>",
      "```",
      "",
      "`agents attach <id>` routes to `claude attach <id>` with inherited terminal I/O; native exit status is preserved unchanged.",
      "",
      "To stop a running background session:",
      "",
      "1. Run `status --cwd <cwd> <id>` to confirm the exact native state.",
      "2. If `not-found`, report it and do not invoke stop.",
      "3. If the state is `done`, `failed`, or `stopped`, report the unchanged state as a no-op and do not invoke stop.",
      "4. If the state is `working` or `blocked`, invoke:",
      "",
      "```text",
      "node <absolute-adapter-path> agents stop <id>",
      "```",
      "",
      "Then rerun `status --cwd <cwd> <id>` to report the resulting native state. `agents stop <id>` routes to `claude stop <id>`, preserving native stdout, stderr, and exit status unchanged.",
      "",
      "To open the native Claude agent view scoped to a directory:",
      "",
      "```text",
      "node <absolute-adapter-path> agents --cwd <absolute-directory-path>",
      "```",
      "",
      "`agents --cwd <abs>` opens the native agent view scoped to that directory with inherited terminal I/O. Do not scrape, reinterpret, or automate the native UI behavior.",
      "",
      "## Consultation (read-only)",
      "",
      "After readiness reports `ready`, compose the `run` command with fixed read-only native authority after the adapter `--` delimiter:",
      "",
      "```text",
      "node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode plan --allowed-tools Read Grep Glob",
      "```",
      "",
      "Write the complete caller-authored task through the host process API's stdin/input channel, then close EOF. Do not use `echo`, `printf`, command substitution, or an interpolating heredoc. The task reaches Claude verbatim as one positional argv value; the Plugin adds no opinion about whether Claude should have been selected.",
      "",
      "Before invoking `run`, reject any caller-supplied permission-mode, tool allow/deny/restrict, or permission-bypass option — including `--permission-mode`, `--allowed-tools`, `--allowedTools`, `--disallowed-tools`, `--disallowedTools`, `--tools`, and `--dangerously-skip-permissions` (including `--flag=value` forms) — and name the exact rejected option. Do not spawn Claude after rejection. `Bash`, `Edit`, `Write`, and `NotebookEdit` are never added to the allowlist.",
      "",
      "Consultation is foreground only. Return native stdout, stderr, and exit status without a Plugin result envelope or substitute answer. On failure, denial, or a Claude request for unavailable authority, preserve native output unchanged. Do not retry at broader permission and do not substitute a Codex-authored answer. Only when Claude, the shell, or the Codex host supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload. Without an explicit signal, make no truncation claim.",
      "",
      "## Normal Review (defect-focused, read-only)",
      "",
      "After readiness reports `ready`, establish the review target with a read-only Git preflight, then compose the `run` command with fixed read-only native authority after the adapter `--` delimiter:",
      "",
      "```text",
      "node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode plan --allowed-tools Read Grep Glob \"Bash(git status *)\" \"Bash(git diff *)\" \"Bash(git merge-base *)\" --disallowed-tools Edit Write NotebookEdit",
      "```",
      "",
      "Choose exactly one of two targets before invoking `run`:",
      "",
      "- **Working Tree Review Target:** staged, unstaged, and untracked non-ignored files at invocation time; committed-only and ignored changes excluded. Enumerate the target with `git status`; read untracked file content via the Read tool.",
      "- **Base Branch Review Target:** committed changes in `merge-base(<base>, HEAD)..HEAD` only; staged, unstaged, untracked, and ignored changes excluded. Resolve the range with `git merge-base`; inspect change content with `git diff`.",
      "",
      "Target construction is a read-only Git preflight before invoking `run`. If the base branch cannot be resolved or has no usable merge base, the review fails before Claude starts and reports the target-resolution failure; there is no silent fallback to the working tree or another base.",
      "",
      "On a clean Working Tree Review Target or an empty `merge-base(<base>, HEAD)..HEAD` range, return exactly `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`. Substitute no other target, inspect no unrelated content, and fabricate no findings.",
      "",
      "Before invoking `run`, reject any caller-supplied permission-mode, tool allow/deny/restrict, permission-bypass, or target-changing option — including `--permission-mode`, `--allowed-tools`, `--allowedTools`, `--disallowed-tools`, `--disallowedTools`, `--tools`, `--dangerously-skip-permissions`, and `--add-dir` (including `--flag=value` forms) — and name the exact rejected option. Do not spawn Claude after rejection.",
      "",
      "Write the established target descriptor and the complete caller-authored review instructions through the host process API's stdin/input channel, then close EOF. Do not use `echo`, `printf`, command substitution, or an interpolating heredoc. The target descriptor and instructions reach Claude verbatim as one positional argv value; the Plugin adds no semantic rewriting and no opinion about whether Claude should have been selected.",
      "",
      "Normal Review is foreground only. Findings are defect-focused correctness assessments. Return native stdout, stderr, and exit status without a Plugin result envelope or substitute answer. On failure, denial, or no result, native output is preserved unchanged. Do not retry at broader permission and do not fabricate a finding or a successful review and do not substitute a Codex-authored critique. Only when Claude, the shell, or the Codex host supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact Session Identifier or resume reference. Without an explicit signal, make no truncation claim.",
      "",
      "## Adversarial Review (assumption-challenging, read-only)",
      "",
      "After readiness reports `ready`, inherit the Normal Review section's two review targets, read-only Git preflight, unresolvable-base pre-spawn failure with no fallback, and empty-target no-spawn diagnostic exactly, then compose the `run` command with fixed read-only native authority after the adapter `--` delimiter:",
      "",
      "```text",
      "node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode plan --allowed-tools Read Grep Glob \"Bash(git status *)\" \"Bash(git diff *)\" \"Bash(git merge-base *)\" --disallowed-tools Edit Write NotebookEdit",
      "```",
      "",
      "The authority argv is byte-identical to Normal Review. On a clean Working Tree Review Target or an empty `merge-base(<base>, HEAD)..HEAD` range, return exactly `No reviewable changes found for <target>. Claude was not invoked.` before calling `run`. Substitute no other target, inspect no unrelated content, and fabricate no findings. If the base branch cannot be resolved or has no usable merge base, the review fails before Claude starts and reports the target-resolution failure; there is no silent fallback to the working tree or another base.",
      "",
      "Before invoking `run`, reject any caller-supplied permission-mode, tool allow/deny/restrict, permission-bypass, or target-changing option — including `--permission-mode`, `--allowed-tools`, `--allowedTools`, `--disallowed-tools`, `--disallowedTools`, `--tools`, `--dangerously-skip-permissions`, and `--add-dir` (including `--flag=value` forms) — and name the exact rejected option. Do not spawn Claude after rejection.",
      "",
      "Write the established target descriptor and the caller's complete focus text, scope, constraints, and requested challenge areas through the host process API's stdin/input channel, then close EOF. Do not use `echo`, `printf`, command substitution, or an interpolating heredoc. The target descriptor and focus instructions reach Claude verbatim as one positional argv value; the Plugin adds no semantic rewriting and no opinion about whether Claude should have been selected.",
      "",
      "Adversarial Review is foreground only. Findings challenge assumptions, tradeoffs, alternatives, and failure modes while addressing the supplied focus. Return native stdout, stderr, and exit status without a Plugin result envelope or substitute answer. On failure, denial, or no result, native output is preserved unchanged. Do not retry at broader permission and do not fabricate a finding or a successful review and do not substitute a Normal Review or a Codex-authored critique. Only when Claude, the shell, or the Codex host supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact Session Identifier or resume reference. Without an explicit signal, make no truncation claim.",
      "",
      "## Write Delegation (explicit write authority)",
      "",
      "After readiness reports `ready`, compose the `run` command with the caller-selected write authority after the adapter `--` delimiter. An illustrative caller-composed authority (the caller selects these; the Plugin selects none on its own):",
      "",
      "```text",
      "node <absolute-adapter-path> run --cwd <absolute-repository-path> -- --permission-mode acceptEdits --allowed-tools Read Grep Glob Edit Write",
      "```",
      "",
      "Write tools and a write-capable permission mode are present only when the caller explicitly includes them after the adapter `--` delimiter. The Plugin never adds `--dangerously-skip-permissions`; if the caller does not explicitly select permission bypass, none is present. A denial by Claude or the host Codex boundary is returned as-is; the Plugin never retries at broader authority.",
      "",
      "Every caller-selected authority remains subject to the host Codex authority boundary and Claude's native validation; the recipe asserts no authority the caller did not request.",
      "",
      "Write the complete caller-authored task, scope, constraints, and coordination instructions — including any instructions mentioning other agents, file scopes, worktrees, locks, or concurrency — through the host process API's stdin/input channel, then close EOF. Do not use `echo`, `printf`, command substitution, or an interpolating heredoc. The complete instructions reach Claude verbatim as one positional argv value with no semantic rewriting and no truncation; the Plugin adds no coordination policy and neither enforces, rejects, nor supplements caller coordination instructions.",
      "",
      "Claude reports the files it touched on completion. Return native stdout, stderr, and exit status without a Plugin result envelope. Findings, evidence, uncertainty, native metadata, and continuation identifiers are preserved. When the result exits `0` and the native JSON carries a `session_id` field, present that exact identifier and the directly usable `claude --resume <session_id>` command for handoff. Codex remains responsible for inspecting changes, coordinating other agents, testing, synthesis, and follow-up.",
      "",
      "On failure, denial, or partial completion, native stdout, stderr, exit status, permission evidence, partial result, and continuation information remain available unchanged. The Plugin neither rolls back repository changes nor silently finishes the work itself. Do not retry at broader authority.",
      "",
      "Only when Claude, the shell, or the Codex host supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact Session Identifier or resume reference. Without an explicit signal, make no truncation claim.",
      "",
      "## Concurrent Independent Sessions (orchestration)",
      "",
      "Concurrency is achieved by invoking the adapter once per task. Each invocation is an independent native process that returns its own foreground `session_id` or background `id`. The caller holds the task-to-identifier mapping; the Plugin records no mapping and creates no peer-to-peer channel between sessions.",
      "",
      "Every follow-up and lifecycle operation — `run --resume <id>`, `status --cwd <cwd> <id>`, `agents logs <id>`, `agents attach <id>`, `agents stop <id>` — addresses only the exact supplied identifier. All other concurrent sessions remain unchanged.",
      "",
      "The Plugin creates no scheduler, session database, memory layer, shadow association, or shared mutable state between invocations. Each session receives only its own caller-authored task, scope, constraints, and multi-agent coordination instructions verbatim as one positional argv value. No rewriting, no truncation, and no crossover of prompt, context, state, or result occurs between sessions.",
      "",
      "The Plugin imposes no file ownership, locking, worktree, scheduling, synthesis, or recursion policy. Comparing and synthesizing concurrent results is the caller's responsibility.",
      "",
      "Independent failure: when one session fails, blocks, or returns partial output while another completes, each native outcome and continuation reference remains independently actionable. One session's outcome is never substituted for or attributed to another.",
      "",
      "Only when a native or host boundary supplies an explicit truncation signal, add a separate `PARTIAL OUTPUT` label outside the unchanged payload and retain the exact identifier. Without an explicit signal, make no truncation claim.",
      "",
    ].join("\n"),
  );
});

test("check reports ready with the exact schema and safe probe sequence", () => {
  const { result, calls, invocations } = runAdapter();
  assert.equal(result.status, 0);
  assert.deepEqual(parseReadiness(result), {
    status: "ready",
    stage: "ready",
    claudeVersion: "2.1.207",
    authenticated: true,
    missingCapabilities: [],
    nativeError: null,
    nextSteps: [],
  });
  assert.deepEqual(calls, probeArguments);
  assert.ok(invocations.every(({ cwd }) => cwd === resolve(repoRoot)));
  assert.ok(invocations.every(({ sentinel }) => sentinel === "inherited"));
});

test("adapter input validation exits 2 before invoking Claude", () => {
  const invalidArguments = [
    [],
    ["run", "--cwd", repoRoot],
    ["check", "--cwd", "relative/path"],
    ["check", "--cwd", join(repoRoot, "does-not-exist")],
    ["check", "--cwd", adapterPath],
    ["check", "--cwd", repoRoot, "--cwd", repoRoot],
    ["check", "--cwd", repoRoot, "extra"],
  ];
  for (const args of invalidArguments) {
    const { result, calls } = runAdapter({ args });
    assert.equal(result.status, 2);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^claude-adapter: /);
    assert.deepEqual(calls, []);
  }
});

test("check uses the process cwd when --cwd is omitted", () => {
  const { result, calls } = runAdapter({ args: ["check"] });
  assert.equal(result.status, 0);
  assert.equal(parseReadiness(result).status, "ready");
  assert.deepEqual(calls, probeArguments);
});

test("missing Claude is diagnosed without running later probes", () => {
  const { result, calls } = runAdapter({ pathMode: "missing" });
  assert.equal(result.status, 1);
  assert.deepEqual(parseReadiness(result), {
    status: "missing",
    stage: "claude-binary",
    claudeVersion: null,
    authenticated: null,
    missingCapabilities: [],
    nativeError: null,
    nextSteps: ["Install Claude Code: https://code.claude.com/docs/en/setup"],
  });
  assert.deepEqual(calls, []);
});

test("old Node wins before Claude resolution", () => {
  const directory = mkdtempSync(join(tmpdir(), "invoke-claude-node-"));
  const preload = join(directory, "old-node.mjs");
  writeFileSync(
    preload,
    'Object.defineProperty(process.versions, "node", { value: "24.10.9" });\n',
  );
  try {
    const { result, calls } = runAdapter({ nodeArgs: ["--import", preload] });
    assert.equal(result.status, 1);
    assert.deepEqual(parseReadiness(result), {
      status: "unsupported",
      stage: "node-runtime",
      claudeVersion: null,
      authenticated: null,
      missingCapabilities: [],
      nativeError: null,
      nextSteps: ["Use Node.js 24.11.0 or newer."],
    });
    assert.deepEqual(calls, []);
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

test("old Claude and malformed version stop at the version stage", () => {
  const oldResponses = defaultResponses();
  oldResponses[JSON.stringify(["--version"])].stdout = "2.1.99 (Claude Code)\n";
  const old = runAdapter({ responses: oldResponses });
  assert.equal(old.result.status, 1);
  assert.deepEqual(parseReadiness(old.result), {
    status: "unsupported",
    stage: "claude-version",
    claudeVersion: "2.1.99",
    authenticated: null,
    missingCapabilities: [],
    nativeError: null,
    nextSteps: ["Upgrade Claude Code to 2.1.207 or newer: claude update"],
  });
  assert.deepEqual(old.calls, [["--version"]]);

  const malformedResponses = defaultResponses();
  malformedResponses[JSON.stringify(["--version"])].stdout = "unknown version\n";
  const malformed = runAdapter({ responses: malformedResponses });
  assert.equal(malformed.result.status, 1);
  assert.deepEqual(parseReadiness(malformed.result), {
    status: "unusable",
    stage: "claude-version",
    claudeVersion: null,
    authenticated: null,
    missingCapabilities: [],
    nativeError: "unknown version",
    nextSteps: ["Run claude --version and repair the reported Claude Code error."],
  });
  assert.deepEqual(malformed.calls, [["--version"]]);
});

test("capability diagnosis aggregates every missing predicate in stable order", () => {
  const responses = defaultResponses();
  responses[JSON.stringify(["--help"])].stdout = [
    "Usage: claude [options] [command] [prompt]",
    "Use --print, --bg, and --allowed-tools when those options are available.",
  ].join("\n");
  responses[JSON.stringify(["agents", "--help"])].stdout =
    "Usage: claude agents [options]\n";
  responses[JSON.stringify(["auth", "status", "--help"])].stdout =
    "Usage: claude auth status [options]\n";
  responses[JSON.stringify(["logs", "--help"])].stdout = "Usage: claude logs\n";
  responses[JSON.stringify(["attach", "--help"])].stdout = "Usage: claude attach\n";
  responses[JSON.stringify(["stop", "--help"])].stdout = "Usage: claude stop\n";

  const { result, calls } = runAdapter({ responses });
  assert.equal(result.status, 1);
  assert.deepEqual(parseReadiness(result), {
    status: "unsupported",
    stage: "capabilities",
    claudeVersion: "2.1.207",
    authenticated: null,
    missingCapabilities: [
      "--print",
      "--input-format text",
      "--output-format json",
      "--resume",
      "--session-id",
      "--bg",
      "--permission-mode",
      "--allowed-tools",
      "--disallowed-tools",
      "agents --json --all --cwd",
      "auth status --json",
      "logs",
      "attach",
      "stop",
    ],
    nativeError: null,
    nextSteps: ["Upgrade Claude Code and rerun readiness: claude update"],
  });
  assert.deepEqual(calls, probeArguments.slice(0, 7));
});

test("compound capability predicates reject isolated near misses", () => {
  const cases = [
    {
      label: "--input-format text",
      mutate(responses) {
        responses[JSON.stringify(["--help"])].stdout = responses[
          JSON.stringify(["--help"])
        ].stdout
          .replace('"text" (default), or "stream-json"', '"stream-json"')
          .replace('(choices: "text", "stream-json")', '(choices: "stream-json")');
      },
    },
    {
      label: "--output-format json",
      mutate(responses) {
        responses[JSON.stringify(["--help"])].stdout = responses[
          JSON.stringify(["--help"])
        ].stdout.replace(
          '"text", "json", or "stream-json"',
          '"text" or "stream-json"',
        );
      },
    },
    {
      label: "agents --json --all --cwd",
      mutate(responses) {
        responses[JSON.stringify(["agents", "--help"])].stdout =
          "Usage: claude agents [options]\n--json-lines\n--all\n--cwd <path>\n";
      },
    },
    {
      label: "agents --json --all --cwd",
      mutate(responses) {
        responses[JSON.stringify(["agents", "--help"])].stdout =
          "Usage: claude agents [options]\n--json\n--all-active\n--cwd <path>\n";
      },
    },
    {
      label: "agents --json --all --cwd",
      mutate(responses) {
        responses[JSON.stringify(["agents", "--help"])].stdout =
          "Usage: claude agents [options]\n--json\n--all\n--cwd-root <path>\n";
      },
    },
    {
      label: "auth status --json",
      mutate(responses) {
        responses[JSON.stringify(["auth", "status", "--help"])].stdout =
          "Usage: claude auth status [options]\n--json-lines\n";
      },
    },
  ];

  for (const { label, mutate } of cases) {
    const responses = defaultResponses();
    mutate(responses);
    const { result, calls } = runAdapter({ responses });
    const record = parseReadiness(result);
    assert.equal(result.status, 1);
    assert.equal(record.status, "unsupported");
    assert.deepEqual(record.missingCapabilities, [label]);
    assert.deepEqual(calls, probeArguments.slice(0, 7));
  }
});

test("the first unusable help probe wins the capabilities stage", () => {
  const responses = defaultResponses();
  responses[JSON.stringify(["--help"])].stdout = "--print\n";
  responses[JSON.stringify(["agents", "--help"])] = { status: 0, stdout: "" };
  const { result, calls } = runAdapter({ responses });
  assert.equal(result.status, 1);
  assert.deepEqual(parseReadiness(result), {
    status: "unusable",
    stage: "capabilities",
    claudeVersion: "2.1.207",
    authenticated: null,
    missingCapabilities: [],
    nativeError: "claude agents --help returned no usable output",
    nextSteps: [
      "Run claude agents --help and repair the reported Claude Code error.",
    ],
  });
  assert.deepEqual(calls, probeArguments.slice(0, 3));
});

test("authentication distinguishes logged out from unusable native output", () => {
  for (const status of [0, 1]) {
    const loggedOutResponses = defaultResponses();
    loggedOutResponses[JSON.stringify(["auth", "status", "--json"])] = {
      status,
      stdout: '{"loggedIn":false,"authMethod":"none"}\n',
    };
    const loggedOut = runAdapter({ responses: loggedOutResponses });
    assert.equal(loggedOut.result.status, 1);
    assert.deepEqual(parseReadiness(loggedOut.result), {
      status: "unauthenticated",
      stage: "authentication-state",
      claudeVersion: "2.1.207",
      authenticated: false,
      missingCapabilities: [],
      nativeError: null,
      nextSteps: ["claude auth login"],
    });
    assert.deepEqual(loggedOut.calls, probeArguments);
  }

  const malformedResponses = defaultResponses();
  malformedResponses[JSON.stringify(["auth", "status", "--json"])] = {
    status: 0,
    stdout: "{not-json\n",
  };
  const malformed = runAdapter({ responses: malformedResponses });
  assert.equal(malformed.result.status, 1);
  assert.deepEqual(parseReadiness(malformed.result), {
    status: "unusable",
    stage: "authentication-command",
    claudeVersion: "2.1.207",
    authenticated: null,
    missingCapabilities: [],
    nativeError: "{not-json",
    nextSteps: [
      "Run claude auth status --json and repair the reported Claude Code error.",
    ],
  });
});

test("successful-looking auth on a failing command is unusable", () => {
  const responses = defaultResponses();
  responses[JSON.stringify(["auth", "status", "--json"])] = {
    status: 1,
    stdout: '{"loggedIn":true}\n',
    stderr: "native auth command failed\n",
  };
  const { result } = runAdapter({ responses });
  assert.equal(result.status, 1);
  assert.deepEqual(parseReadiness(result), {
    status: "unusable",
    stage: "authentication-command",
    claudeVersion: "2.1.207",
    authenticated: null,
    missingCapabilities: [],
    nativeError: "native auth command failed",
    nextSteps: [
      "Run claude auth status --json and repair the reported Claude Code error.",
    ],
  });
});

test("native command failures preserve stderr and exact repair guidance", () => {
  const versionResponses = defaultResponses();
  versionResponses[JSON.stringify(["--version"])] = {
    status: 1,
    stdout: "version stdout\n",
    stderr: "version stderr\n",
  };
  const version = runAdapter({ responses: versionResponses });
  assert.equal(version.result.status, 1);
  assert.equal(parseReadiness(version.result).nativeError, "version stderr");
  assert.deepEqual(parseReadiness(version.result).nextSteps, [
    "Run claude --version and repair the reported Claude Code error.",
  ]);
  assert.deepEqual(version.calls, [["--version"]]);

  const helpResponses = defaultResponses();
  helpResponses[JSON.stringify(["--help"])] = {
    status: 1,
    stdout: "help stdout\n",
    stderr: "help stderr\n",
  };
  const help = runAdapter({ responses: helpResponses });
  assert.equal(help.result.status, 1);
  assert.deepEqual(parseReadiness(help.result), {
    status: "unusable",
    stage: "capabilities",
    claudeVersion: "2.1.207",
    authenticated: null,
    missingCapabilities: [],
    nativeError: "help stderr",
    nextSteps: ["Run claude --help and repair the reported Claude Code error."],
  });
  assert.deepEqual(help.calls, probeArguments.slice(0, 2));

  const authResponses = defaultResponses();
  authResponses[JSON.stringify(["auth", "status", "--json"])] = {
    status: 0,
    stdout: '{"authMethod":"oauth"}\n',
  };
  const auth = runAdapter({ responses: authResponses });
  assert.equal(auth.result.status, 1);
  assert.deepEqual(parseReadiness(auth.result), {
    status: "unusable",
    stage: "authentication-command",
    claudeVersion: "2.1.207",
    authenticated: null,
    missingCapabilities: [],
    nativeError: '{"authMethod":"oauth"}',
    nextSteps: [
      "Run claude auth status --json and repair the reported Claude Code error.",
    ],
  });
});

test("spawn errors distinguish missing, unusable, and timed-out Claude", () => {
  const nonExecutable = runAdapter({ pathMode: "non-executable" });
  const nonExecutableRecord = parseReadiness(nonExecutable.result);
  assert.equal(nonExecutable.result.status, 1);
  assert.equal(nonExecutableRecord.status, "unusable");
  assert.equal(nonExecutableRecord.stage, "claude-version");
  assert.match(nonExecutableRecord.nativeError, /EACCES|permission denied/i);
  assert.deepEqual(nonExecutableRecord.nextSteps, [
    "Run claude --version and repair the reported Claude Code error.",
  ]);
  assert.deepEqual(nonExecutable.calls, []);

  const responses = defaultResponses();
  responses[JSON.stringify(["--version"])] = { status: 0, hang: true };
  const timedOut = runAdapter({ responses });
  const timedOutRecord = parseReadiness(timedOut.result);
  assert.equal(timedOut.result.status, 1);
  assert.equal(timedOutRecord.status, "unusable");
  assert.equal(timedOutRecord.stage, "claude-version");
  assert.match(timedOutRecord.nativeError, /ETIMEDOUT/i);
  assert.deepEqual(timedOut.calls, [["--version"]]);
});

test("fresh foreground transports one exact task without shell evaluation", () => {
  const directory = mkdtempSync(join(tmpdir(), "invoke-claude-task-"));
  const marker = join(directory, "shell-evaluated");
  const task = `  inspect “Unicode”\nquotes ' \" and backtick \`\n$(touch ${marker})\n--print\n  `;
  const expectedArguments = [...ownedForegroundArguments, "--", task];
  const nativeJson =
    '{"type":"result","result":"ok","session_id":"session-1","usage":{"input_tokens":3}}\n';
  const responses = {
    [JSON.stringify(expectedArguments)]: { status: 0, stdout: nativeJson },
  };

  try {
    const { result, calls, invocations } = runAdapter({
      args: ["run", "--cwd", repoRoot],
      input: task,
      responses,
    });
    assert.equal(result.status, 0);
    assert.equal(result.stdout, nativeJson);
    assert.equal(result.stderr, "");
    assert.deepEqual(calls, [expectedArguments]);
    assert.equal(invocations[0].cwd, resolve(repoRoot));
    assert.equal(invocations[0].sentinel, "inherited");
    assert.equal(invocations[0].stdin, "");
    assert.equal(existsSync(marker), false);

    const optionTask = "--resume is task text, not a native option";
    const optionArguments = [...ownedForegroundArguments, "--", optionTask];
    const optionLooking = runAdapter({
      args: ["run", "--cwd", repoRoot],
      input: optionTask,
      responses: {
        [JSON.stringify(optionArguments)]: { status: 0, stdout: "ok\n" },
      },
    });
    assert.equal(optionLooking.result.status, 0);
    assert.deepEqual(optionLooking.calls, [optionArguments]);
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

test("foreground grammar and task validation fail before Claude starts", () => {
  const invalid = [
    { args: ["run"], input: "task" },
    { args: ["run", "--cwd"], input: "task" },
    { args: ["run", "--cwd", "relative"], input: "task" },
    { args: ["run", "--cwd", join(repoRoot, "missing")], input: "task" },
    { args: ["run", "--cwd", adapterPath], input: "task" },
    { args: ["run", "--cwd", repoRoot, "--cwd", repoRoot], input: "task" },
    { args: ["run", "--cwd", repoRoot, "--unknown"], input: "task" },
    { args: ["run", "--cwd", repoRoot, "--ephemeral", "--ephemeral"], input: "task" },
    { args: ["run", "--cwd", repoRoot, "--background", "--background"], input: "task" },
    { args: ["run", "--cwd", repoRoot, "--resume", "one", "--resume", "two"], input: "task" },
    { args: ["run", "--cwd", repoRoot, "--session-id", "one", "--session-id", "two"], input: "task" },
    { args: ["run", "--cwd", repoRoot, "--resume"], input: "task" },
    { args: ["run", "--cwd", repoRoot, "--session-id"], input: "task" },
    { args: ["run", "--cwd", repoRoot, "--"], input: "task" },
    { args: ["run", "--cwd", repoRoot, "--", "--model", "opus", "--"], input: "task" },
    { args: ["run", "--cwd", repoRoot], input: "" },
    { args: ["run", "--cwd", repoRoot], input: " \n\t" },
    { args: ["run", "--cwd", repoRoot], input: "bad\0task" },
    { args: ["run", "--cwd", repoRoot, "--background"], input: "" },
    { args: ["run", "--cwd", repoRoot, "--background"], input: " \n\t" },
    { args: ["run", "--cwd", repoRoot, "--background"], input: "bad\0task" },
  ];

  for (const item of invalid) {
    const { result, calls } = runAdapter(item);
    assert.equal(result.status, 2, JSON.stringify(item.args));
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^claude-adapter: /);
    assert.deepEqual(calls, []);
  }

  const unknown = runAdapter({ args: ["bogus"], input: "task" });
  assert.equal(unknown.result.status, 2);
  assert.equal(unknown.result.stderr, "claude-adapter: unknown command: bogus\n");
  assert.deepEqual(unknown.calls, []);
});

test("invalid option combinations are rejected before spawn", () => {
  const combinations = [
    {
      args: ["--resume", "session", "--session-id", "uuid"],
      expected: ["--resume", "--session-id"],
    },
    {
      args: ["--ephemeral", "--background"],
      expected: ["--ephemeral", "--background"],
    },
    {
      args: ["--ephemeral", "--resume", "session"],
      expected: ["--ephemeral", "--resume"],
    },
  ];

  for (const combination of combinations) {
    const { result, calls } = runAdapter({
      args: ["run", "--cwd", repoRoot, ...combination.args],
      input: "task",
    });
    assert.equal(result.status, 2);
    for (const option of combination.expected) assert.match(result.stderr, new RegExp(option));
    assert.deepEqual(calls, []);
  }
});

test("foreground pass-through and ephemeral mapping preserve exact native argv", () => {
  const task = "implement exactly this";
  const nativeOptions = [
    "--model",
    "opus",
    "--effort=high",
    "--max-budget-usd",
    "2",
    "--tools",
    "Read",
    "--permission-mode",
    "bypassPermissions",
    "--json-schema",
    '{"type":"object"}',
    "--settings=project.json",
    "--settings=--print",
    "--dangerously-skip-permissions",
  ];
  const expectedArguments = [
    ...ownedForegroundArguments,
    "--no-session-persistence",
    ...nativeOptions,
    "--",
    task,
  ];
  const responses = {
    [JSON.stringify(expectedArguments)]: { status: 0, stdout: "native\n" },
  };
  const { result, calls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--ephemeral", "--", ...nativeOptions],
    input: task,
    responses,
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "native\n");
  assert.deepEqual(calls, [expectedArguments]);
  assert.equal(calls[0].filter((value) => value === "--no-session-persistence").length, 1);
});

test("every reserved native option and long equals form fails closed", () => {
  const conflicts = [
    ...reservedNativeOptions,
    "-rSESSION",
    "-r=SESSION",
    ...reservedNativeOptions
      .filter((option) => option.startsWith("--"))
      .map((option) => `${option}=reserved`),
  ];
  for (const conflict of conflicts) {
    const { result, calls } = runAdapter({
      args: ["run", "--cwd", repoRoot, "--", conflict],
      input: "task",
    });
    assert.equal(result.status, 2, conflict);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, new RegExp(conflict.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.deepEqual(calls, []);
  }
});

test("foreground preserves native failure, large output, and truncation payloads", () => {
  const task = "task";
  const expectedArguments = [...ownedForegroundArguments, "--", task];

  const failed = runAdapter({
    args: ["run", "--cwd", repoRoot],
    input: task,
    responses: {
      [JSON.stringify(expectedArguments)]: {
        status: 42,
        stdout: "partial native stdout\n",
        stderr: "native stderr\n",
      },
    },
  });
  assert.equal(failed.result.status, 42);
  assert.equal(failed.result.stdout, "partial native stdout\n");
  assert.equal(failed.result.stderr, "native stderr\n");

  const large = runAdapter({
    args: ["run", "--cwd", repoRoot],
    input: task,
    responses: {
      [JSON.stringify(expectedArguments)]: { status: 0, stdoutBytes: 1_100_000 },
    },
  });
  assert.equal(large.result.status, 0);
  assert.equal(large.result.stdout.length, 1_100_000);
  assert.match(large.result.stdout, /^x+$/);

  const marker = '{"result":"PARTIAL_OUTPUT","session_id":"session-2"}\n';
  const marked = runAdapter({
    args: ["run", "--cwd", repoRoot],
    input: task,
    responses: {
      [JSON.stringify(expectedArguments)]: { status: 0, stdout: marker },
    },
  });
  assert.equal(marked.result.stdout, marker);

  const skill = readFileSync(join(pluginRoot, "skills", "invoke-claude", "SKILL.md"), "utf8");
  assert.match(skill, /explicit truncation signal/);
  assert.match(skill, /separate `PARTIAL OUTPUT` label outside the unchanged payload/);
  assert.match(skill, /Without an explicit signal, make no truncation claim/);
});

test("foreground spawn and signal failures remain actionable", () => {
  for (const pathMode of ["missing", "non-executable"]) {
    const { result, calls } = runAdapter({
      args: ["run", "--cwd", repoRoot],
      input: "task",
      pathMode,
    });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /^claude-adapter: unable to start claude:/);
    assert.match(
      result.stderr,
      pathMode === "missing" ? /ENOENT/ : /EACCES|permission denied/i,
    );
    assert.deepEqual(calls, []);
  }

  const task = "task";
  const expectedArguments = [...ownedForegroundArguments, "--", task];
  const signaled = runAdapter({
    args: ["run", "--cwd", repoRoot],
    input: task,
    responses: {
      [JSON.stringify(expectedArguments)]: { status: 0, signal: "SIGTERM" },
    },
  });
  assert.equal(signaled.result.status, 1);
  assert.match(signaled.result.stderr, /terminated by signal SIGTERM/);
  assert.deepEqual(signaled.calls, [expectedArguments]);
});

test("resume and session-id transport exact identity argv", () => {
  const task = "implement this feature";

  const resumeArguments = [...ownedForegroundArguments, "--resume", "session-abc", "--", task];
  const { result: resumeResult, calls: resumeCalls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--resume", "session-abc"],
    input: task,
    responses: {
      [JSON.stringify(resumeArguments)]: { status: 0, stdout: '{"session_id":"session-abc"}\n' },
    },
  });
  assert.equal(resumeResult.status, 0);
  assert.deepEqual(resumeCalls, [resumeArguments]);

  const sessionIdArguments = [...ownedForegroundArguments, "--session-id", "uuid-123", "--", task];
  const { result: sessionIdResult, calls: sessionIdCalls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--session-id", "uuid-123"],
    input: task,
    responses: {
      [JSON.stringify(sessionIdArguments)]: { status: 0, stdout: '{"session_id":"uuid-123"}\n' },
    },
  });
  assert.equal(sessionIdResult.status, 0);
  assert.deepEqual(sessionIdCalls, [sessionIdArguments]);

  // --session-id + --ephemeral is permitted; identity comes before --no-session-persistence
  const sessionEphemeralArguments = [
    ...ownedForegroundArguments,
    "--session-id", "uuid-456",
    "--no-session-persistence",
    "--",
    task,
  ];
  const { result: seResult, calls: seCalls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--session-id", "uuid-456", "--ephemeral"],
    input: task,
    responses: {
      [JSON.stringify(sessionEphemeralArguments)]: { status: 0, stdout: "ok\n" },
    },
  });
  assert.equal(seResult.status, 0);
  assert.deepEqual(seCalls, [sessionEphemeralArguments]);

  // identity flag must precede caller-supplied native options after the delimiter
  const resumeWithNative = [
    ...ownedForegroundArguments,
    "--resume", "session-abc",
    "--model", "opus",
    "--",
    task,
  ];
  const { result: rnResult, calls: rnCalls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--resume", "session-abc", "--", "--model", "opus"],
    input: task,
    responses: {
      [JSON.stringify(resumeWithNative)]: { status: 0, stdout: "ok\n" },
    },
  });
  assert.equal(rnResult.status, 0);
  assert.deepEqual(rnCalls, [resumeWithNative]);
  assert.ok(
    rnCalls[0].indexOf("--resume") < rnCalls[0].indexOf("--model"),
    "identity flag must appear before native pass-through options",
  );

  const sessionIdWithNative = [
    ...ownedForegroundArguments,
    "--session-id", "uuid-123",
    "--model", "opus",
    "--",
    task,
  ];
  const { result: snResult, calls: snCalls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--session-id", "uuid-123", "--", "--model", "opus"],
    input: task,
    responses: {
      [JSON.stringify(sessionIdWithNative)]: { status: 0, stdout: "ok\n" },
    },
  });
  assert.equal(snResult.status, 0);
  assert.deepEqual(snCalls, [sessionIdWithNative]);
});

test("two-session isolation carries only the supplied identity per run", () => {
  const task = "task";
  const args1 = [...ownedForegroundArguments, "--resume", "S1", "--", task];
  const args2 = [...ownedForegroundArguments, "--resume", "S2", "--", task];

  const run1 = runAdapter({
    args: ["run", "--cwd", repoRoot, "--resume", "S1"],
    input: task,
    responses: { [JSON.stringify(args1)]: { status: 0, stdout: '{"session_id":"S1"}\n' } },
  });
  assert.equal(run1.result.status, 0);
  assert.deepEqual(run1.calls, [args1]);

  const run2 = runAdapter({
    args: ["run", "--cwd", repoRoot, "--resume", "S2"],
    input: task,
    responses: { [JSON.stringify(args2)]: { status: 0, stdout: '{"session_id":"S2"}\n' } },
  });
  assert.equal(run2.result.status, 0);
  assert.deepEqual(run2.calls, [args2]);

  assert.ok(!run1.calls[0].includes("S2"), "run1 argv must not carry S2");
  assert.ok(!run2.calls[0].includes("S1"), "run2 argv must not carry S1");
});

test("unknown resume id preserves native failure without substitution", () => {
  const task = "task";
  const args = [...ownedForegroundArguments, "--resume", "BAD-ID", "--", task];
  const { result, calls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--resume", "BAD-ID"],
    input: task,
    responses: {
      [JSON.stringify(args)]: { status: 1, stderr: "session not found\n", stdout: "" },
    },
  });
  assert.equal(result.status, 1);
  assert.equal(result.stderr, "session not found\n");
  assert.deepEqual(calls, [args]);
});

test("exit-0 native JSON with session_id passes through for handoff rendering", () => {
  const task = "task";
  const nativeJson = '{"type":"result","result":"done","session_id":"session-xyz","usage":{}}\n';
  const expectedArguments = [...ownedForegroundArguments, "--resume", "session-xyz", "--", task];
  const { result, calls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--resume", "session-xyz"],
    input: task,
    responses: {
      [JSON.stringify(expectedArguments)]: { status: 0, stdout: nativeJson },
    },
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, nativeJson);
  assert.deepEqual(calls, [expectedArguments]);

  const skill = readFileSync(join(pluginRoot, "skills", "invoke-claude", "SKILL.md"), "utf8");
  assert.match(skill, /session_id/);
  assert.match(skill, /claude --resume <session_id>/);
});

test("background launch spawns --bg with task as positional and preserves native output", () => {
  const task = "do this in background";
  const bgArgs = ["--bg", "--", task];
  const responses = {
    [JSON.stringify(bgArgs)]: { status: 0, stdout: '{"id":"short-bg-1","status":"launched"}\n' },
  };
  const { result, calls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--background"],
    input: task,
    responses,
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '{"id":"short-bg-1","status":"launched"}\n');
  assert.deepEqual(calls, [bgArgs]);
  assert.ok(!calls[0].includes("-p"), "background must not include -p");
  assert.ok(!calls[0].includes("--input-format"), "background must not include --input-format");
  assert.ok(!calls[0].includes("--output-format"), "background must not include --output-format");
  assert.ok(!calls[0].includes("--no-session-persistence"), "background must not include --no-session-persistence");
});

test("background native pass-through order preserves --bg before native options", () => {
  const task = "background task";
  const bgPassArgs = ["--bg", "--model", "opus", "--", task];
  const responses = {
    [JSON.stringify(bgPassArgs)]: { status: 0, stdout: '{"id":"bg-2"}\n' },
  };
  const { result, calls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--background", "--", "--model", "opus"],
    input: task,
    responses,
  });
  assert.equal(result.status, 0);
  assert.deepEqual(calls, [bgPassArgs]);
  assert.ok(calls[0].indexOf("--bg") < calls[0].indexOf("--model"));
});

test("background with identity flag places identity after --bg and before native options", () => {
  const task = "bg task";
  const bgResumeArgs = ["--bg", "--resume", "S1", "--", task];
  const responses = {
    [JSON.stringify(bgResumeArgs)]: { status: 0, stdout: '{"id":"bg-3"}\n' },
  };
  const { result, calls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--background", "--resume", "S1"],
    input: task,
    responses,
  });
  assert.equal(result.status, 0);
  assert.deepEqual(calls, [bgResumeArgs]);
  assert.ok(calls[0].indexOf("--bg") < calls[0].indexOf("--resume"));
  assert.ok(calls[0].indexOf("--resume") < calls[0].indexOf("--"));

  // session-id on background
  const bgSessionArgs = ["--bg", "--session-id", "uuid-bg", "--", task];
  const { result: sidResult, calls: sidCalls } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--background", "--session-id", "uuid-bg"],
    input: task,
    responses: { [JSON.stringify(bgSessionArgs)]: { status: 0, stdout: '{"id":"bg-4"}\n' } },
  });
  assert.equal(sidResult.status, 0);
  assert.deepEqual(sidCalls, [bgSessionArgs]);
});

test("status matches exact id and returns entry verbatim on exit 0", () => {
  const entries = [
    { id: "ID1", state: "done", status: "completed" },
    { id: "ID2", state: "working", status: "running", waitingFor: null },
    { id: "ID3", state: "failed", status: "error" },
  ];
  const agentsKey = JSON.stringify(["agents", "--json", "--all", "--cwd", repoRoot]);
  const { result, calls } = runAdapter({
    args: ["status", "--cwd", repoRoot, "ID2"],
    responses: { [agentsKey]: { status: 0, stdout: `${JSON.stringify(entries)}\n` } },
  });
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), entries[1]);
  assert.deepEqual(calls, [["agents", "--json", "--all", "--cwd", repoRoot]]);
});

test("status not-found emits exact diagnostic and exits 1 even when names and prefixes exist", () => {
  const entries = [
    { id: "ID1", state: "done", name: "session-one" },
    { id: "ID1-suffix", state: "working" },
    { id: "ID10", state: "done" },
  ];
  const agentsKey = JSON.stringify(["agents", "--json", "--all", "--cwd", repoRoot]);
  const { result, calls } = runAdapter({
    args: ["status", "--cwd", repoRoot, "NOPE"],
    responses: { [agentsKey]: { status: 0, stdout: `${JSON.stringify(entries)}\n` } },
  });
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout), { status: "not-found", ref: "NOPE" });
  assert.deepEqual(calls, [["agents", "--json", "--all", "--cwd", repoRoot]]);
});

test("status native failure preserves native output and exits 1", () => {
  const agentsKey = JSON.stringify(["agents", "--json", "--all", "--cwd", repoRoot]);

  // nonzero exit from agents command
  const nonzero = runAdapter({
    args: ["status", "--cwd", repoRoot, "ID1"],
    responses: { [agentsKey]: { status: 1, stderr: "native agents error\n", stdout: "" } },
  });
  assert.equal(nonzero.result.status, 1);
  assert.match(nonzero.result.stderr, /native agents error/);

  // non-JSON stdout from agents command
  const nonJson = runAdapter({
    args: ["status", "--cwd", repoRoot, "ID1"],
    responses: { [agentsKey]: { status: 0, stdout: "not json output\n" } },
  });
  assert.equal(nonJson.result.status, 1);
  assert.equal(nonJson.result.stdout, "not json output\n");

  // nonzero exit with no native output still yields an adapter diagnostic
  const silent = runAdapter({
    args: ["status", "--cwd", repoRoot, "ID1"],
    responses: { [agentsKey]: { status: 3, stdout: "", stderr: "" } },
  });
  assert.equal(silent.result.status, 1);
  assert.match(silent.result.stderr, /^claude-adapter: /);
});

test("status tolerates a null entry in the native array without crashing", () => {
  const agentsKey = JSON.stringify(["agents", "--json", "--all", "--cwd", repoRoot]);
  const entries = [null, { id: "ID1", state: "working" }];
  const { result } = runAdapter({
    args: ["status", "--cwd", repoRoot, "ID1"],
    responses: { [agentsKey]: { status: 0, stdout: `${JSON.stringify(entries)}\n` } },
  });
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), { id: "ID1", state: "working" });
});

test("status grammar errors exit 2 before spawn", () => {
  const invalid = [
    ["status"],
    ["status", "ID1"],
    ["status", "--cwd", repoRoot],
    ["status", "--cwd", repoRoot, "ID1", "extra"],
    ["status", "--cwd", "relative/path", "ID1"],
  ];
  for (const args of invalid) {
    const { result, calls } = runAdapter({ args });
    assert.equal(result.status, 2, JSON.stringify(args));
    assert.match(result.stderr, /^claude-adapter: /);
    assert.deepEqual(calls, []);
  }
});

test("agents logs routes to claude logs and preserves native output and exit", () => {
  const logsKey = JSON.stringify(["logs", "job-123"]);
  const { result, calls } = runAdapter({
    args: ["agents", "logs", "job-123"],
    responses: { [logsKey]: { status: 0, stdout: "recent log output\n" } },
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "recent log output\n");
  assert.deepEqual(calls, [["logs", "job-123"]]);

  // nonzero exit preserved
  const failedKey = JSON.stringify(["logs", "bad-id"]);
  const failed = runAdapter({
    args: ["agents", "logs", "bad-id"],
    responses: { [failedKey]: { status: 1, stderr: "logs not found\n" } },
  });
  assert.equal(failed.result.status, 1);
  assert.match(failed.result.stderr, /logs not found/);
});

test("agents grammar and unknown sub-commands fail before spawn", () => {
  const invalid = [
    ["agents"],
    ["agents", "logs"],
    ["agents", "logs", "id1", "id2"],
    ["agents", "bogus"],
  ];
  for (const args of invalid) {
    const { result, calls } = runAdapter({ args });
    assert.equal(result.status, 2, JSON.stringify(args));
    assert.match(result.stderr, /^claude-adapter: /);
    assert.deepEqual(calls, []);
  }
});

test("agents attach routes to claude attach and preserves native output and exit", () => {
  const attachKey = JSON.stringify(["attach", "job-456"]);
  const { result, calls, invocations } = runAdapter({
    args: ["agents", "attach", "job-456"],
    input: "interactive stdin sentinel\n",
    responses: { [attachKey]: { status: 0, stdout: "attached to session\n" } },
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "attached to session\n");
  assert.deepEqual(calls, [["attach", "job-456"]]);
  // attach is interactive: caller stdin and cwd reach native claude
  assert.equal(invocations[0].stdin, "interactive stdin sentinel\n");
  assert.equal(invocations[0].cwd, resolve(repoRoot));

  // native failure preserved
  const failKey = JSON.stringify(["attach", "bad-id"]);
  const failed = runAdapter({
    args: ["agents", "attach", "bad-id"],
    responses: { [failKey]: { status: 1, stderr: "session not found\n" } },
  });
  assert.equal(failed.result.status, 1);
  assert.match(failed.result.stderr, /session not found/);
});

test("agents stop routes to claude stop and preserves native output and exit", () => {
  const stopKey = JSON.stringify(["stop", "job-789"]);
  const { result, calls, invocations } = runAdapter({
    args: ["agents", "stop", "job-789"],
    input: "should-be-ignored\n",
    responses: { [stopKey]: { status: 0, stdout: "stopped\n" } },
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "stopped\n");
  assert.deepEqual(calls, [["stop", "job-789"]]);
  // stop is non-interactive: stdin is ignored (native sees empty), cwd is the launch dir
  assert.equal(invocations[0].stdin, "");
  assert.equal(invocations[0].cwd, resolve(repoRoot));

  // native failure preserved
  const failKey = JSON.stringify(["stop", "bad-stop-id"]);
  const failed = runAdapter({
    args: ["agents", "stop", "bad-stop-id"],
    responses: { [failKey]: { status: 1, stderr: "stop failed\n" } },
  });
  assert.equal(failed.result.status, 1);
  assert.match(failed.result.stderr, /stop failed/);
});

test("agents --cwd routes to native agent view scoped to the given directory", () => {
  const viewKey = JSON.stringify(["agents", "--cwd", repoRoot]);
  const { result, calls, invocations } = runAdapter({
    args: ["agents", "--cwd", repoRoot],
    input: "view stdin sentinel\n",
    responses: { [viewKey]: { status: 0, stdout: "agent view output\n" } },
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "agent view output\n");
  assert.deepEqual(calls, [["agents", "--cwd", repoRoot]]);
  assert.equal(invocations[0].cwd, resolve(repoRoot));
  // the native view is interactive: caller stdin reaches native claude
  assert.equal(invocations[0].stdin, "view stdin sentinel\n");
});

test("agents view grammar errors exit 2 before spawn", () => {
  const invalid = [
    ["agents", "--cwd"],
    ["agents", "--cwd", "relative/path"],
    ["agents", "--cwd", join(repoRoot, "does-not-exist")],
    ["agents", "--cwd", repoRoot, "extra"],
  ];
  for (const args of invalid) {
    const { result, calls } = runAdapter({ args });
    assert.equal(result.status, 2, JSON.stringify(args));
    assert.match(result.stderr, /^claude-adapter: /);
    assert.deepEqual(calls, []);
  }
});

test("agents attach and stop grammar errors exit 2 before spawn", () => {
  const invalid = [
    ["agents", "attach"],
    ["agents", "attach", "id1", "id2"],
    ["agents", "attach", "--resume"],
    ["agents", "stop"],
    ["agents", "stop", "id1", "id2"],
    ["agents", "stop", "--all"],
  ];
  for (const args of invalid) {
    const { result, calls } = runAdapter({ args });
    assert.equal(result.status, 2, JSON.stringify(args));
    assert.match(result.stderr, /^claude-adapter: /);
    assert.deepEqual(calls, []);
  }
});

test("two-session attach and stop isolation carry only the supplied id", () => {
  const attach1Key = JSON.stringify(["attach", "ID1"]);
  const attach1 = runAdapter({
    args: ["agents", "attach", "ID1"],
    responses: { [attach1Key]: { status: 0, stdout: "attached-1\n" } },
  });
  assert.equal(attach1.result.status, 0);
  assert.deepEqual(attach1.calls, [["attach", "ID1"]]);
  assert.ok(!attach1.calls[0].includes("ID2"), "attach ID1 must not carry ID2");

  const stop1Key = JSON.stringify(["stop", "ID1"]);
  const stop1 = runAdapter({
    args: ["agents", "stop", "ID1"],
    responses: { [stop1Key]: { status: 0, stdout: "stopped-1\n" } },
  });
  assert.equal(stop1.result.status, 0);
  assert.deepEqual(stop1.calls, [["stop", "ID1"]]);
  assert.ok(!stop1.calls[0].includes("ID2"), "stop ID1 must not carry ID2");
});

test("two simultaneous background ids resolve to only their own entry", () => {
  const entries = [
    { id: "BG-1", state: "working", status: "running" },
    { id: "BG-2", state: "done", status: "completed", result: "ok" },
  ];
  const agentsKey = JSON.stringify(["agents", "--json", "--all", "--cwd", repoRoot]);
  const responses = { [agentsKey]: { status: 0, stdout: `${JSON.stringify(entries)}\n` } };

  const status1 = runAdapter({
    args: ["status", "--cwd", repoRoot, "BG-1"],
    responses,
  });
  assert.equal(status1.result.status, 0);
  assert.deepEqual(JSON.parse(status1.result.stdout), entries[0]);
  assert.ok(!status1.result.stdout.includes("BG-2"), "BG-1 result must not contain BG-2");

  const status2 = runAdapter({
    args: ["status", "--cwd", repoRoot, "BG-2"],
    responses,
  });
  assert.equal(status2.result.status, 0);
  assert.deepEqual(JSON.parse(status2.result.stdout), entries[1]);
  assert.ok(!status2.result.stdout.includes("BG-1"), "BG-2 result must not contain BG-1");
});

test("consultation recipe documents the exact read-only allowlist and rejection contract", () => {
  const skill = readFileSync(join(pluginRoot, "skills", "invoke-claude", "SKILL.md"), "utf8");
  assert.match(skill, /--permission-mode plan/);
  assert.match(skill, /--allowed-tools Read Grep Glob/);
  // rejected-override family must all be named
  assert.match(skill, /--permission-mode/);
  assert.match(skill, /--allowed-tools/);
  assert.match(skill, /--allowedTools/);
  assert.match(skill, /--disallowed-tools/);
  assert.match(skill, /--disallowedTools/);
  assert.match(skill, /--tools/);
  assert.match(skill, /--dangerously-skip-permissions/);
  // verbatim/no-rewrite wording
  assert.match(skill, /verbatim/);
  // no-retry/no-substitute wording
  assert.match(skill, /Do not retry at broader permission/);
  assert.match(skill, /do not substitute/);
});

test("consultation authority argv transports exactly through run", () => {
  const task = "investigate this issue";
  const consultationNativeArgs = ["--permission-mode", "plan", "--allowed-tools", "Read", "Grep", "Glob"];
  const expectedArguments = [...ownedForegroundArguments, ...consultationNativeArgs, "--", task];
  const nativeJson = '{"type":"result","result":"ok","session_id":"session-consult-1","usage":{"input_tokens":5}}\n';
  const responses = {
    [JSON.stringify(expectedArguments)]: { status: 0, stdout: nativeJson },
  };

  const { result, calls, invocations } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--", ...consultationNativeArgs],
    input: task,
    responses,
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, nativeJson);
  assert.equal(result.stderr, "");
  assert.deepEqual(calls, [expectedArguments]);
  assert.equal(invocations[0].cwd, resolve(repoRoot));
  assert.equal(invocations[0].stdin, "");
});

test("normal review recipe documents exact target rules, authority, and no-spawn contract", () => {
  const skill = readFileSync(join(pluginRoot, "skills", "invoke-claude", "SKILL.md"), "utf8");
  // two target names
  assert.match(skill, /Working Tree Review Target/);
  assert.match(skill, /Base Branch Review Target/);
  // exact empty-target diagnostic string
  assert.match(skill, /No reviewable changes found for <target>\. Claude was not invoked\./);
  // unresolvable-base no-fallback wording
  assert.match(skill, /there is no silent fallback to the working tree or another base/);
  // full authority argv
  assert.match(skill, /--permission-mode plan/);
  assert.match(skill, /--allowed-tools Read Grep Glob/);
  assert.match(skill, /Bash\(git status \*\)/);
  assert.match(skill, /Bash\(git diff \*\)/);
  assert.match(skill, /Bash\(git merge-base \*\)/);
  assert.match(skill, /--disallowed-tools Edit Write NotebookEdit/);
  // override/target-changing rejection family including --add-dir
  assert.match(skill, /--add-dir/);
  assert.match(skill, /--dangerously-skip-permissions/);
  // verbatim/no-rewrite wording
  assert.match(skill, /verbatim as one positional argv value/);
  assert.match(skill, /no semantic rewriting/);
  // no-retry/no-fabrication/no-substitute wording
  assert.match(skill, /Do not retry at broader permission/);
  assert.match(skill, /do not fabricate a finding/);
  assert.match(skill, /do not substitute a Codex-authored critique/);
});

test("normal review authority argv transports exactly through run", () => {
  const task = "review these changes for defects";
  const normalReviewNativeArgs = [
    "--permission-mode", "plan",
    "--allowed-tools", "Read", "Grep", "Glob",
    "Bash(git status *)", "Bash(git diff *)", "Bash(git merge-base *)",
    "--disallowed-tools", "Edit", "Write", "NotebookEdit",
  ];
  const expectedArguments = [...ownedForegroundArguments, ...normalReviewNativeArgs, "--", task];
  const nativeJson = '{"type":"result","result":"ok","session_id":"session-review-1","usage":{"input_tokens":8}}\n';
  const responses = {
    [JSON.stringify(expectedArguments)]: { status: 0, stdout: nativeJson },
  };

  const { result, calls, invocations } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--", ...normalReviewNativeArgs],
    input: task,
    responses,
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, nativeJson);
  assert.equal(result.stderr, "");
  assert.deepEqual(calls, [expectedArguments]);
  assert.equal(invocations[0].cwd, resolve(repoRoot));
  assert.equal(invocations[0].stdin, "");
});

test("adversarial review recipe documents inherited target rules, authority, and adversarial framing", () => {
  const skill = readFileSync(join(pluginRoot, "skills", "invoke-claude", "SKILL.md"), "utf8");
  // heading
  assert.match(skill, /## Adversarial Review/);
  // reference to Normal Review target rules
  assert.match(skill, /Normal Review section/);
  // exact empty-target diagnostic string
  assert.match(skill, /No reviewable changes found for <target>\. Claude was not invoked\./);
  // unresolvable-base no-fallback wording
  assert.match(skill, /there is no silent fallback to the working tree or another base/);
  // full authority argv
  assert.match(skill, /--permission-mode plan/);
  assert.match(skill, /--allowed-tools Read Grep Glob/);
  assert.match(skill, /Bash\(git status \*\)/);
  assert.match(skill, /Bash\(git diff \*\)/);
  assert.match(skill, /Bash\(git merge-base \*\)/);
  assert.match(skill, /--disallowed-tools Edit Write NotebookEdit/);
  // override/--add-dir rejection family
  assert.match(skill, /--add-dir/);
  assert.match(skill, /--dangerously-skip-permissions/);
  // challenge-area wording
  assert.match(skill, /assumptions.*tradeoffs.*alternatives.*failure modes/s);
  // complete/verbatim focus transport wording
  assert.match(skill, /verbatim as one positional argv value/);
  assert.match(skill, /no semantic rewriting/);
  // no-substitute-Normal-Review wording
  assert.match(skill, /do not substitute a Normal Review/);
});

test("adversarial review authority argv transports exactly through run", () => {
  const task = "challenge the assumptions and tradeoffs in these changes";
  const adversarialReviewNativeArgs = [
    "--permission-mode", "plan",
    "--allowed-tools", "Read", "Grep", "Glob",
    "Bash(git status *)", "Bash(git diff *)", "Bash(git merge-base *)",
    "--disallowed-tools", "Edit", "Write", "NotebookEdit",
  ];
  const expectedArguments = [...ownedForegroundArguments, ...adversarialReviewNativeArgs, "--", task];
  const nativeJson = '{"type":"result","result":"ok","session_id":"session-adversarial-1","usage":{"input_tokens":10}}\n';
  const responses = {
    [JSON.stringify(expectedArguments)]: { status: 0, stdout: nativeJson },
  };

  const { result, calls, invocations } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--", ...adversarialReviewNativeArgs],
    input: task,
    responses,
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, nativeJson);
  assert.equal(result.stderr, "");
  assert.deepEqual(calls, [expectedArguments]);
  assert.equal(invocations[0].cwd, resolve(repoRoot));
  assert.equal(invocations[0].stdin, "");
});

test("write delegation recipe documents explicit caller-selected authority, no implicit bypass, and no coordination policy", () => {
  const skill = readFileSync(join(pluginRoot, "skills", "invoke-claude", "SKILL.md"), "utf8");
  // heading
  assert.match(skill, /## Write Delegation \(explicit write authority\)/);
  // caller-selected-authority wording
  assert.match(skill, /only when the caller explicitly/);
  // no-implicit-bypass / never adds --dangerously-skip-permissions
  assert.match(skill, /never adds `--dangerously-skip-permissions`/);
  // no-retry-on-denial wording
  assert.match(skill, /never retries at broader authority/);
  // verbatim transport wording
  assert.match(skill, /verbatim as one positional argv value/);
  // no-coordination-policy wording (worktrees/locks/other agents)
  assert.match(skill, /worktrees.*locks.*other agents|other agents.*worktrees.*locks/s);
  // touched-file reporting wording
  assert.match(skill, /files it touched/);
  // no-rollback / no-silent-completion wording
  assert.match(skill, /neither rolls back.*nor silently/s);
});

test("write delegation caller-selected authority transports exactly through run", () => {
  const task = "implement this feature with write access";
  const writeAuthority = [
    "--permission-mode", "acceptEdits",
    "--allowed-tools", "Read", "Grep", "Glob", "Edit", "Write",
  ];
  const expectedArguments = [...ownedForegroundArguments, ...writeAuthority, "--", task];
  const nativeJson = '{"type":"result","result":"ok","session_id":"session-write-1","usage":{"input_tokens":7}}\n';
  const responses = {
    [JSON.stringify(expectedArguments)]: { status: 0, stdout: nativeJson },
  };

  const { result, calls, invocations } = runAdapter({
    args: ["run", "--cwd", repoRoot, "--", ...writeAuthority],
    input: task,
    responses,
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, nativeJson);
  assert.equal(result.stderr, "");
  assert.deepEqual(calls, [expectedArguments]);
  assert.equal(invocations[0].cwd, resolve(repoRoot));
  assert.equal(invocations[0].stdin, "");
  // the Plugin must not have injected --dangerously-skip-permissions
  assert.ok(!calls[0].includes("--dangerously-skip-permissions"), "Plugin must not add bypass");
});

test("concurrent orchestration recipe documents independent processes, caller-owned mapping, exact-id addressing, and no Plugin state", () => {
  const skill = readFileSync(join(pluginRoot, "skills", "invoke-claude", "SKILL.md"), "utf8");
  // heading
  assert.match(skill, /## Concurrent Independent Sessions \(orchestration\)/);
  // independent-process-per-invocation wording
  assert.match(skill, /independent native process/);
  // caller-owned mapping wording
  assert.match(skill, /caller holds the task-to-identifier mapping/);
  // exact-identifier addressing wording
  assert.match(skill, /exact supplied identifier/);
  // no-scheduler/session-database/memory-layer/shadow-association wording
  assert.match(skill, /no scheduler/);
  assert.match(skill, /session database/);
  assert.match(skill, /memory layer/);
  assert.match(skill, /shadow association/);
  // no-peer-channel wording
  assert.match(skill, /no peer-to-peer channel/);
  // verbatim per-session transport wording
  assert.match(skill, /verbatim as one positional argv value/);
  // no-coordination-policy wording
  assert.match(skill, /no file ownership.*locking.*worktree.*scheduling.*synthesis.*recursion policy/s);
  // independent-failure/no-substitution wording
  assert.match(skill, /never substituted for or attributed to another/);
});

test("concurrent sessions stay isolated with zero crossover and independent failure", () => {
  // Session A: foreground consultation that exits 0 with its own session_id
  const taskA = "consultation task for session A";
  const sessionIdA = "session-consult-A";
  const consultationNativeArgs = ["--permission-mode", "plan", "--allowed-tools", "Read", "Grep", "Glob"];
  const argsA = [...ownedForegroundArguments, "--session-id", sessionIdA, ...consultationNativeArgs, "--", taskA];
  const outputA = `{"type":"result","result":"consultation done","session_id":"${sessionIdA}"}\n`;

  const runA = runAdapter({
    args: ["run", "--cwd", repoRoot, "--session-id", sessionIdA, "--", ...consultationNativeArgs],
    input: taskA,
    responses: { [JSON.stringify(argsA)]: { status: 0, stdout: outputA } },
  });

  // Session B: background run that exits nonzero
  const taskB = "background task for session B";
  const bgIdB = "bg-session-B";
  const argsB = ["--bg", "--session-id", bgIdB, "--", taskB];
  const outputB = `{"id":"${bgIdB}","status":"failed","error":"background session failed"}\n`;

  const runB = runAdapter({
    args: ["run", "--cwd", repoRoot, "--background", "--session-id", bgIdB],
    input: taskB,
    responses: { [JSON.stringify(argsB)]: { status: 1, stdout: outputB } },
  });

  // each invocation's argv carries only its own task and identity
  assert.equal(runA.result.status, 0);
  assert.deepEqual(runA.calls, [argsA]);
  assert.ok(runA.calls[0].includes(sessionIdA), "Session A argv must carry its own id");
  assert.ok(!runA.calls[0].includes(bgIdB), "Session A argv must not carry Session B id");
  assert.ok(runA.calls[0].includes(taskA), "Session A argv must carry its own task");
  assert.ok(!runA.calls[0].includes(taskB), "Session A argv must not carry Session B task");

  assert.equal(runB.result.status, 1);
  assert.deepEqual(runB.calls, [argsB]);
  assert.ok(runB.calls[0].includes(bgIdB), "Session B argv must carry its own id");
  assert.ok(!runB.calls[0].includes(sessionIdA), "Session B argv must not carry Session A id");
  assert.ok(runB.calls[0].includes(taskB), "Session B argv must carry its own task");
  assert.ok(!runB.calls[0].includes(taskA), "Session B argv must not carry Session A task");

  // one outcome is not substituted for the other; no crossover appears in either result
  assert.ok(!runA.result.stdout.includes(bgIdB), "Session A output must not reference Session B id");
  assert.ok(!runB.result.stdout.includes(sessionIdA), "Session B output must not reference Session A id");
  assert.ok(!runA.result.stdout.includes(taskB), "Session A output must not reference Session B task");
  assert.ok(!runB.result.stdout.includes(taskA), "Session B output must not reference Session A task");

  // each native outcome is independently actionable
  assert.equal(runA.result.stdout, outputA);
  assert.equal(runB.result.stdout, outputB);
});
