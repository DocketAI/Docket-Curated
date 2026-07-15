import { spawnSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { isAbsolute } from "node:path";

const NODE_FLOOR = [24, 11, 0];
const CLAUDE_FLOOR = [2, 1, 207];
const RESERVED_NATIVE_OPTIONS = new Set([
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
]);

const failInput = (message) => {
  process.stderr.write(`claude-adapter: ${message}\n`);
  process.exitCode = 2;
};

const validateCwd = (cwd) => {
  if (!isAbsolute(cwd)) {
    failInput("--cwd must be an absolute directory path");
    return false;
  }

  try {
    if (!statSync(cwd).isDirectory()) {
      failInput("--cwd must name an existing directory");
      return false;
    }
  } catch {
    failInput("--cwd must name an existing directory");
    return false;
  }

  return true;
};

const parseCheckArguments = (args) => {
  let cwd = process.cwd();
  if (args.length !== 0) {
    if (args.length !== 2 || args[0] !== "--cwd" || !args[1]) {
      failInput("expected check [--cwd <absolute-path>]");
      return null;
    }
    cwd = args[1];
  }

  return validateCwd(cwd) ? cwd : null;
};

const failCombination = (left, right) => {
  failInput(`${left} cannot be combined with ${right}`);
  return null;
};

const parseRunArguments = (args) => {
  if (args.length < 2 || args[0] !== "--cwd" || !args[1]) {
    failInput(
      "expected run --cwd <absolute-path> [--resume <id> | --session-id <uuid>] [--ephemeral] [-- <native-options...>]",
    );
    return null;
  }

  const cwd = args[1];
  if (!validateCwd(cwd)) return null;

  let ephemeral = false;
  let background = false;
  let resume = null;
  let sessionId = null;
  let nativeOptions = [];

  for (let index = 2; index < args.length; index += 1) {
    const option = args[index];
    if (option === "--") {
      nativeOptions = args.slice(index + 1);
      if (nativeOptions.length === 0 || nativeOptions.includes("--")) {
        failInput("native option delimiter must be followed by native options");
        return null;
      }
      break;
    }
    if (option === "--ephemeral") {
      if (ephemeral) {
        failInput("duplicate adapter option: --ephemeral");
        return null;
      }
      ephemeral = true;
      continue;
    }
    if (option === "--background") {
      if (background) {
        failInput("duplicate adapter option: --background");
        return null;
      }
      background = true;
      continue;
    }
    if (option === "--resume" || option === "--session-id") {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) {
        failInput(`${option} requires a value`);
        return null;
      }
      if (option === "--resume") {
        if (resume !== null) {
          failInput("duplicate adapter option: --resume");
          return null;
        }
        resume = value;
      } else {
        if (sessionId !== null) {
          failInput("duplicate adapter option: --session-id");
          return null;
        }
        sessionId = value;
      }
      index += 1;
      continue;
    }
    failInput(`unknown run option: ${option}`);
    return null;
  }

  if (resume !== null && sessionId !== null) {
    return failCombination("--resume", "--session-id");
  }
  if (ephemeral && background) {
    return failCombination("--ephemeral", "--background");
  }
  if (ephemeral && resume !== null) {
    return failCombination("--ephemeral", "--resume");
  }

  for (const option of nativeOptions) {
    const name = option.startsWith("--") ? option.split("=", 1)[0] : option;
    if (RESERVED_NATIVE_OPTIONS.has(name) || /^-r(?:=)?.+/.test(option)) {
      failInput(`native option conflicts with Plugin invariants: ${option}`);
      return null;
    }
  }

  return { cwd, ephemeral, background, resume, sessionId, nativeOptions };
};

const parseStatusArguments = (args) => {
  if (args.length !== 3 || args[0] !== "--cwd" || !args[1] || !args[2]) {
    failInput("expected status --cwd <absolute-path> <id>");
    return null;
  }
  const cwd = args[1];
  const id = args[2];
  if (!validateCwd(cwd)) return null;
  return { cwd, id };
};

const parseVersion = (value) => {
  const match = value.match(/\b(\d+)\.(\d+)\.(\d+)\b/);
  return match ? match.slice(1).map(Number) : null;
};

const meetsFloor = (version, floor) => {
  for (let index = 0; index < floor.length; index += 1) {
    if (version[index] > floor[index]) return true;
    if (version[index] < floor[index]) return false;
  }
  return true;
};

const commandText = (args) => `claude ${args.join(" ")}`;

const optionPattern = (option) => {
  const escaped = option.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(
    `^\\s*(?:(?:-\\w|--[\\w-]+),\\s*)*${escaped}(?=\\s|,|<|$)`,
  );
};

const optionAvailable = (help, option) =>
  help.split("\n").some((line) => optionPattern(option).test(line));

const optionHasChoice = (help, option, choice) => {
  const lines = help.split("\n");
  const start = lines.findIndex((candidate) => optionPattern(option).test(candidate));
  if (start === -1) return false;
  const section = [lines[start]];
  for (let index = start + 1; index < lines.length; index += 1) {
    if (/^\s*-{1,2}\S/.test(lines[index])) break;
    section.push(lines[index]);
  }
  return Boolean(
    new RegExp(`(?:^|[\\s,"'])${choice}(?:$|[\\s,"'])`).test(
      section.join("\n"),
    ),
  );
};

const invokeClaude = (args, cwd) =>
  spawnSync("claude", args, {
    cwd,
    env: process.env,
    encoding: "utf8",
    shell: false,
    timeout: 15_000,
  });

const nativeError = (result, args) =>
  result.stderr?.trim() ||
  result.stdout?.trim() ||
  result.error?.message?.trim() ||
  `${commandText(args)} returned no usable output`;

const makeRecord = ({
  status,
  stage,
  claudeVersion = null,
  authenticated = null,
  missingCapabilities = [],
  nativeError: error = null,
  nextSteps = [],
}) => ({
  status,
  stage,
  claudeVersion,
  authenticated,
  missingCapabilities,
  nativeError: error,
  nextSteps,
});

const emit = (record, exitCode) => {
  process.stdout.write(`${JSON.stringify(record)}\n`);
  process.exitCode = exitCode;
};

const unusable = (stage, claudeVersion, result, args) =>
  makeRecord({
    status: "unusable",
    stage,
    claudeVersion,
    nativeError: nativeError(result, args),
    nextSteps: [
      `Run ${commandText(args)} and repair the reported Claude Code error.`,
    ],
  });

const runCheck = (cwd) => {
  const nodeVersion = parseVersion(process.versions.node);
  if (!nodeVersion || !meetsFloor(nodeVersion, NODE_FLOOR)) {
    return emit(
      makeRecord({
        status: "unsupported",
        stage: "node-runtime",
        nextSteps: ["Use Node.js 24.11.0 or newer."],
      }),
      1,
    );
  }

  const versionArgs = ["--version"];
  const versionResult = invokeClaude(versionArgs, cwd);
  if (versionResult.error?.code === "ENOENT") {
    return emit(
      makeRecord({
        status: "missing",
        stage: "claude-binary",
        nextSteps: [
          "Install Claude Code: https://code.claude.com/docs/en/setup",
        ],
      }),
      1,
    );
  }
  if (versionResult.error || versionResult.status !== 0) {
    return emit(unusable("claude-version", null, versionResult, versionArgs), 1);
  }

  const claudeVersionParts = parseVersion(
    `${versionResult.stdout ?? ""}\n${versionResult.stderr ?? ""}`,
  );
  if (!claudeVersionParts) {
    return emit(unusable("claude-version", null, versionResult, versionArgs), 1);
  }
  const claudeVersion = claudeVersionParts.join(".");
  if (!meetsFloor(claudeVersionParts, CLAUDE_FLOOR)) {
    return emit(
      makeRecord({
        status: "unsupported",
        stage: "claude-version",
        claudeVersion,
        nextSteps: [
          "Upgrade Claude Code to 2.1.207 or newer: claude update",
        ],
      }),
      1,
    );
  }

  const helpProbes = [
    ["--help"],
    ["agents", "--help"],
    ["auth", "status", "--help"],
    ["logs", "--help"],
    ["attach", "--help"],
    ["stop", "--help"],
  ];
  const help = [];
  for (const args of helpProbes) {
    const result = invokeClaude(args, cwd);
    if (result.error || result.status !== 0 || !result.stdout?.trim()) {
      return emit(unusable("capabilities", claudeVersion, result, args), 1);
    }
    help.push(result.stdout);
  }

  const [rootHelp, agentsHelp, authHelp, logsHelp, attachHelp, stopHelp] = help;
  const capabilities = [
    ["--print", optionAvailable(rootHelp, "--print")],
    [
      "--input-format text",
      optionHasChoice(rootHelp, "--input-format", "text"),
    ],
    [
      "--output-format json",
      optionHasChoice(rootHelp, "--output-format", "json"),
    ],
    ["--resume", optionAvailable(rootHelp, "--resume")],
    ["--session-id", optionAvailable(rootHelp, "--session-id")],
    ["--bg", optionAvailable(rootHelp, "--bg")],
    ["--permission-mode", optionAvailable(rootHelp, "--permission-mode")],
    ["--allowed-tools", optionAvailable(rootHelp, "--allowed-tools")],
    ["--disallowed-tools", optionAvailable(rootHelp, "--disallowed-tools")],
    [
      "agents --json --all --cwd",
      ["--json", "--all", "--cwd"].every((option) =>
        optionAvailable(agentsHelp, option),
      ),
    ],
    [
      "auth status --json",
      optionAvailable(authHelp, "--json"),
    ],
    ["logs", /Usage: claude logs <id>/.test(logsHelp)],
    ["attach", /Usage: claude attach <id>/.test(attachHelp)],
    ["stop", /Usage: claude stop <id>/.test(stopHelp)],
  ];
  const missingCapabilities = capabilities
    .filter(([, available]) => !available)
    .map(([label]) => label);
  if (missingCapabilities.length > 0) {
    return emit(
      makeRecord({
        status: "unsupported",
        stage: "capabilities",
        claudeVersion,
        missingCapabilities,
        nextSteps: ["Upgrade Claude Code and rerun readiness: claude update"],
      }),
      1,
    );
  }

  const authArgs = ["auth", "status", "--json"];
  const authResult = invokeClaude(authArgs, cwd);
  let authStatus;
  try {
    authStatus = JSON.parse(authResult.stdout ?? "");
  } catch {
    return emit(
      unusable("authentication-command", claudeVersion, authResult, authArgs),
      1,
    );
  }
  if (
    authResult.error ||
    typeof authStatus !== "object" ||
    authStatus === null ||
    typeof authStatus.loggedIn !== "boolean"
  ) {
    return emit(
      unusable("authentication-command", claudeVersion, authResult, authArgs),
      1,
    );
  }
  if (authStatus.loggedIn === false && [0, 1].includes(authResult.status)) {
    return emit(
      makeRecord({
        status: "unauthenticated",
        stage: "authentication-state",
        claudeVersion,
        authenticated: false,
        nextSteps: ["claude auth login"],
      }),
      1,
    );
  }
  if (authStatus.loggedIn !== true || authResult.status !== 0) {
    return emit(
      unusable("authentication-command", claudeVersion, authResult, authArgs),
      1,
    );
  }

  return emit(
    makeRecord({
      status: "ready",
      stage: "ready",
      claudeVersion,
      authenticated: true,
    }),
    0,
  );
};

const readTask = () => {
  let task;
  try {
    task = readFileSync(0, "utf8");
  } catch (error) {
    failInput(`unable to read task from stdin: ${error.message}`);
    return null;
  }
  if (!task.trim()) {
    failInput("delegated task on stdin must not be empty");
    return null;
  }
  if (task.includes("\0")) {
    failInput("delegated task on stdin must not contain NUL");
    return null;
  }
  return task;
};

const spawnInherited = (nativeArguments, cwd, stdin = "ignore") => {
  let result;
  try {
    result = spawnSync("claude", nativeArguments, {
      cwd,
      env: process.env,
      shell: false,
      stdio: [stdin, "inherit", "inherit"],
    });
  } catch (error) {
    process.stderr.write(`claude-adapter: unable to start claude: ${error.message}\n`);
    process.exitCode = 1;
    return;
  }

  if (result.error) {
    process.stderr.write(
      `claude-adapter: unable to start claude: ${result.error.message}\n`,
    );
    process.exitCode = 1;
    return;
  }
  if (typeof result.status === "number") {
    process.exitCode = result.status;
    return;
  }
  process.stderr.write(
    `claude-adapter: claude terminated by signal ${result.signal ?? "unknown"}\n`,
  );
  process.exitCode = 1;
};

const runForeground = ({ cwd, ephemeral, resume, sessionId, nativeOptions }) => {
  const task = readTask();
  if (task === null) return;

  const identityFlag = resume !== null
    ? ["--resume", resume]
    : sessionId !== null
      ? ["--session-id", sessionId]
      : [];

  const nativeArguments = [
    "-p",
    "--input-format",
    "text",
    "--output-format",
    "json",
    ...identityFlag,
    ...(ephemeral ? ["--no-session-persistence"] : []),
    ...nativeOptions,
    "--",
    task,
  ];

  spawnInherited(nativeArguments, cwd);
};

const runBackground = ({ cwd, resume, sessionId, nativeOptions }) => {
  const task = readTask();
  if (task === null) return;

  const identityFlag = resume !== null
    ? ["--resume", resume]
    : sessionId !== null
      ? ["--session-id", sessionId]
      : [];

  const nativeArguments = ["--bg", ...identityFlag, ...nativeOptions, "--", task];
  spawnInherited(nativeArguments, cwd);
};

const runStatus = ({ cwd, id }) => {
  const agentsArgs = ["agents", "--json", "--all", "--cwd", cwd];
  const result = invokeClaude(agentsArgs, cwd);

  if (result.error || result.status !== 0) {
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    if (!result.stdout && !result.stderr) {
      process.stderr.write(`claude-adapter: ${nativeError(result, agentsArgs)}\n`);
    }
    process.exitCode = 1;
    return;
  }

  let entries;
  try {
    entries = JSON.parse(result.stdout ?? "");
    if (!Array.isArray(entries)) throw new Error("not an array");
  } catch {
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    if (!result.stdout && !result.stderr) {
      process.stderr.write("claude-adapter: claude agents returned no usable output\n");
    }
    process.exitCode = 1;
    return;
  }

  const entry = entries.find((e) => e && e.id === id);
  if (entry !== undefined) {
    process.stdout.write(`${JSON.stringify(entry)}\n`);
    process.exitCode = 0;
    return;
  }

  process.stdout.write(`${JSON.stringify({ status: "not-found", ref: id })}\n`);
  process.exitCode = 1;
};

const runAgents = (args) => {
  if (args.length === 0) {
    failInput("expected agents [--cwd <absolute-path> | logs|attach|stop <id>]");
    return;
  }
  if (args[0] === "--cwd") {
    if (args.length !== 2 || !args[1]) {
      failInput("expected agents --cwd <absolute-path>");
      return;
    }
    const cwd = args[1];
    if (!validateCwd(cwd)) return;
    spawnInherited(["agents", "--cwd", cwd], cwd, "inherit");
    return;
  }
  // logs/attach/stop are stateless native pass-throughs: the lifecycle protocol
  // (confirm state, terminal no-op, post-stop verify, not-found) lives in the skill,
  // which composes `status` with these. Only attach is interactive (inherits stdin).
  const [subcommand, ...rest] = args;
  if (subcommand === "logs" || subcommand === "attach" || subcommand === "stop") {
    if (rest.length !== 1 || !rest[0] || rest[0].startsWith("--")) {
      failInput(`expected agents ${subcommand} <id>`);
      return;
    }
    spawnInherited([subcommand, rest[0]], process.cwd(), subcommand === "attach" ? "inherit" : "ignore");
    return;
  }
  failInput(`unknown agents sub-command: ${subcommand}`);
};

const [command, ...args] = process.argv.slice(2);
if (command === "check") {
  const cwd = parseCheckArguments(args);
  if (cwd !== null) runCheck(cwd);
} else if (command === "run") {
  const options = parseRunArguments(args);
  if (options !== null) {
    if (options.background) runBackground(options);
    else runForeground(options);
  }
} else if (command === "status") {
  const options = parseStatusArguments(args);
  if (options !== null) runStatus(options);
} else if (command === "agents") {
  runAgents(args);
} else if (command === undefined) {
  failInput("expected command: check, run, status, or agents");
} else {
  failInput(`unknown command: ${command}`);
}
