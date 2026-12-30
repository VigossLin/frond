#!/usr/bin/env node
/**
 * Deterministic frond v0.3 scaffolder (self-contained inside both `core/` and installed skills).
 *
 * Automatically detects workspace state (`auto` default):
 *   - `init`    : Blank or minimal boilerplate workspace -> Day-0 minimalist sprout (zero questions!)
 *   - `adopt`   : Existing codebase with real code -> Non-destructive adoption + root auto-whitelist
 *   - `upgrade` : Already initialized with frond -> Safe in-place upgrade preserving user docs & root whitelists
 *
 * Usage:
 *   node scaffold.mjs [targetDir] [--mode auto|init|adopt|upgrade] [--lang en|zh] [--modules a,b] [--name my-app] [--full] [--force]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveAssetsDir() {
  const candidates = [
    path.resolve(__dirname, "assets"),
    path.resolve(__dirname, "..", "assets"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "check_context.mjs"))) {
      return dir;
    }
  }
  throw new Error(`Unable to locate frond assets directory relative to ${__dirname}`);
}

const DEFAULT_ROOT_FILES = new Set([
  ".gitignore",
  ".gitattributes",
  ".editorconfig",
  ".env",
  ".env.local",
  ".env.example",
  ".nvmrc",
  ".node-version",
  ".python-version",
  ".prettierrc",
  ".prettierrc.json",
  ".eslintrc.json",
  "eslint.config.js",
  "eslint.config.mjs",
  "biome.json",
  "AGENTS.md",
  "CLAUDE.md",
  "CLAUDE.local.md",
  "GLOSSARY.md",
  "README.md",
  "README.zh-CN.md",
  "LICENSE",
  "CHANGELOG.md",
  "CONTRIBUTING.md",
  "SECURITY.md",
  "Makefile",
  "justfile",
  "Dockerfile",
  ".dockerignore",
  "docker-compose.yml",
  "docker-compose.yaml",
  "package.json",
  "package-lock.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "turbo.json",
  "nx.json",
  "tsconfig.json",
  "jsconfig.json",
  "vite.config.ts",
  "vite.config.js",
  "vitest.config.ts",
  "vitest.config.js",
  "next.config.ts",
  "next.config.mjs",
  "next.config.js",
  "pyproject.toml",
  "uv.lock",
  "poetry.lock",
  "requirements.txt",
  "Cargo.toml",
  "Cargo.lock",
  "go.mod",
  "go.sum",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "settings.gradle",
  "CMakeLists.txt",
  ".tool-versions",
  "mise.toml",
  ".mise.toml",
]);

const DEFAULT_ROOT_DIRS = new Set([
  ".git",
  ".github",
  ".gitlab",
  ".idea",
  ".vscode",
  ".venv",
  ".agents",
  ".pi",
  ".claude",
  ".codex",
  ".cursor",
  ".opencode",
  ".gemini",
  ".pytest_cache",
  ".ruff_cache",
  ".mypy_cache",
  "node_modules",
  "dist",
  "build",
  "out",
  "target",
  "coverage",
  "bin",
  "cmd",
  "pkg",
  "internal",
  "src",
  "lib",
  "core",
  "app",
  "apps",
  "packages",
  "web",
  "server",
  "api",
  "tests",
  "test",
  "__tests__",
  "docs",
  "scripts",
  "tasks",
  "scratch",
  "config",
  "configs",
  "assets",
  "public",
  "templates",
  "skills",
  "data",
  "logs",
]);

const BARE_BOILERPLATE_FILES = new Set([
  ".gitignore",
  ".gitattributes",
  ".editorconfig",
  ".DS_Store",
  "LICENSE",
  "LICENSE.md",
  "README",
  "README.md",
  "README.zh-CN.md",
  ".nvmrc",
  ".node-version",
  ".python-version",
  "package.json",
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "tsconfig.json",
  "jsconfig.json",
  "pyproject.toml",
  "uv.lock",
  "poetry.lock",
  "requirements.txt",
  "Cargo.toml",
  "Cargo.lock",
  "go.mod",
  "go.sum",
]);

const BARE_BOILERPLATE_DIRS = new Set([
  ".git",
  ".github",
  ".gitlab",
  ".idea",
  ".vscode",
  ".claude",
  ".codex",
  ".cursor",
  ".gemini",
  ".opencode",
  ".agents",
  "node_modules",
  ".venv",
]);

const SOURCE_FILE_RE = /\.(?:[cm]?[jt]sx?|py|go|rs|java|kt|rb|php|cs|cpp|cc|c|h|hpp|swift|scala|vue|svelte)$/i;

const TEMP_NAME_RE =
  /^(?:demo|tmp|temp|debug|scratch|playground|probe|test_tmp)[._-]|(?:_bak|_old|_tmp|\.tmp|\.bak|\.orig)$/i;

function sanitizeSlug(raw) {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toTitle(slug) {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join("");
}

function renderTemplate(template, vars) {
  let out = template;
  for (const [key, val] of Object.entries(vars)) {
    out = out.replaceAll(`{{${key}}}`, val);
  }
  return out;
}

function writeIfAllowed(targetPath, content, force, report) {
  if (fs.existsSync(targetPath) && !force) {
    report.skipped.push(targetPath);
    return false;
  }
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const existed = fs.existsSync(targetPath);
  fs.writeFileSync(targetPath, content, "utf8");
  if (existed) report.updated.push(targetPath);
  else report.created.push(targetPath);
  return true;
}

function hasSourceFilesUnder(dir, maxDepth = 3) {
  if (!fs.existsSync(dir) || maxDepth < 0) return false;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === ".venv") continue;
    const full = path.join(dir, entry.name);
    if (entry.isFile() && SOURCE_FILE_RE.test(entry.name)) return true;
    if (entry.isDirectory() && hasSourceFilesUnder(full, maxDepth - 1)) return true;
  }
  return false;
}

export function detectWorkspaceMode(targetRoot) {
  if (!fs.existsSync(targetRoot)) return "init";

  // 1. Already using frond?
  const checkerPath = path.join(targetRoot, "scripts", "check_context.mjs");
  if (fs.existsSync(checkerPath)) {
    const checkerText = fs.readFileSync(checkerPath, "utf8");
    if (checkerText.includes("FROND CONTEXT CHECK")) return "upgrade";
  }
  const agentsPath = path.join(targetRoot, "AGENTS.md");
  if (fs.existsSync(agentsPath)) {
    const agentsText = fs.readFileSync(agentsPath, "utf8");
    if (/frond (?:Rules|Meta-Rules|规范|元规则)/i.test(agentsText)) return "upgrade";
  }

  // 2. Empty or bare boilerplate only?
  const entries = fs.readdirSync(targetRoot, { withFileTypes: true });
  if (entries.length === 0) return "init";

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (BARE_BOILERPLATE_DIRS.has(entry.name)) continue;
      if (hasSourceFilesUnder(path.join(targetRoot, entry.name), 3)) return "adopt";
      // Any non-empty non-boilerplate directory indicates an existing project
      try {
        if (fs.readdirSync(path.join(targetRoot, entry.name)).length > 0) return "adopt";
      } catch {
        // ignore
      }
    } else if (entry.isFile()) {
      if (SOURCE_FILE_RE.test(entry.name)) return "adopt";
      if (!BARE_BOILERPLATE_FILES.has(entry.name) && !entry.name.startsWith(".")) return "adopt";
    }
  }
  return "init";
}

function extractExistingExtraWhitelists(checkerPath) {
  const extraFiles = new Set();
  const extraDirs = new Set();
  if (!fs.existsSync(checkerPath)) return { extraFiles: [], extraDirs: [] };
  const text = fs.readFileSync(checkerPath, "utf8");
  const parseArr = (constName, targetSet) => {
    const re = new RegExp(`const\\s+${constName}\\s*=\\s*\\[([\\s\\S]*?)\\];`);
    const match = text.match(re);
    if (!match) return;
    for (const m of match[1].matchAll(/"([^"]+)"|'([^']+)'/g)) {
      const val = m[1] || m[2];
      if (val) targetSet.add(val);
    }
  };
  parseArr("PROJECT_EXTRA_ROOT_FILES", extraFiles);
  parseArr("PROJECT_EXTRA_ROOT_DIRS", extraDirs);
  return { extraFiles: [...extraFiles].sort(), extraDirs: [...extraDirs].sort() };
}

function ensureGitignoreEntries(targetRoot, report) {
  const gitignorePath = path.join(targetRoot, ".gitignore");
  const required = ["scratch/", "tasks/.frond-state.json", "CLAUDE.local.md"];
  if (!fs.existsSync(gitignorePath)) {
    const content =
      "# frond ephemeral scratchpad, local watermark & personal overrides\nscratch/\ntasks/.frond-state.json\nCLAUDE.local.md\n";
    fs.writeFileSync(gitignorePath, content, "utf8");
    report.created.push(gitignorePath);
    return;
  }
  const existing = fs.readFileSync(gitignorePath, "utf8");
  const lines = new Set(
    existing
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((line) => line.trim())
  );
  const missing = required.filter((entry) => !lines.has(entry) && !lines.has(entry.replace(/\/$/, "")));
  if (missing.length > 0) {
    const block = `\n# frond ephemeral scratchpad, local watermark & personal overrides\n${missing.join("\n")}\n`;
    fs.writeFileSync(gitignorePath, `${existing.replace(/\s*$/, "")}\n${block}`, "utf8");
    report.updated.push(gitignorePath);
  }
}

function pruneLegacyPreEditHook(targetRoot, report) {
  const settingsPath = path.join(targetRoot, ".claude", "settings.json");
  if (!fs.existsSync(settingsPath)) return;
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(settingsPath, "utf8"));
  } catch {
    return;
  }
  const pre = parsed?.hooks?.PreToolUse;
  if (!Array.isArray(pre)) return;
  const filtered = pre.filter((entry) => !JSON.stringify(entry).includes("--hook-pre-edit"));
  if (filtered.length === pre.length) return;

  if (filtered.length > 0) {
    parsed.hooks.PreToolUse = filtered;
  } else {
    delete parsed.hooks.PreToolUse;
    if (Object.keys(parsed.hooks).length === 0) delete parsed.hooks;
  }
  if (Object.keys(parsed).length === 0) {
    fs.unlinkSync(settingsPath);
  } else {
    fs.writeFileSync(settingsPath, `${JSON.stringify(parsed, null, 2)}\n`, "utf8");
  }
  report.updated.push(settingsPath);
}

function detectExtraRootEntries(targetRoot) {
  const extraFiles = [];
  const extraDirs = [];
  if (!fs.existsSync(targetRoot)) return { extraFiles, extraDirs };

  for (const entry of fs.readdirSync(targetRoot, { withFileTypes: true })) {
    if (TEMP_NAME_RE.test(entry.name)) continue;
    if (entry.isDirectory()) {
      if (!DEFAULT_ROOT_DIRS.has(entry.name)) extraDirs.push(entry.name);
    } else if (entry.isFile()) {
      if (!DEFAULT_ROOT_FILES.has(entry.name)) extraFiles.push(entry.name);
    }
  }
  extraFiles.sort();
  extraDirs.sort();
  return { extraFiles, extraDirs };
}

function renderCheckContext(rawScript, extraFiles, extraDirs) {
  const formatList = (items) =>
    items.length === 0 ? "" : `\n${items.map((x) => `  ${JSON.stringify(x)},`).join("\n")}\n`;
  return rawScript
    .replace("/* __EXTRA_ROOT_FILES__ */", formatList(extraFiles))
    .replace("/* __EXTRA_ROOT_DIRS__ */", formatList(extraDirs));
}

function syncRulesForNewSpecs(targetRoot, slugs, report) {
  if (slugs.length === 0) return;
  const claudeRulesDir = path.join(targetRoot, ".claude", "rules");
  const cursorDir = path.join(targetRoot, ".cursor");
  const cursorRulesDir = path.join(cursorDir, "rules");

  fs.mkdirSync(claudeRulesDir, { recursive: true });
  for (const slug of slugs) {
    const glob = `src/${slug}/**`;
    const claudeTarget = path.join(claudeRulesDir, `frond-${slug}.md`);
    const claudeContent = [
      "---",
      "paths:",
      `  - ${JSON.stringify(glob)}`,
      "---",
      `<!-- Managed by frond (\`node scripts/check_context.mjs --sync-rules\`). Edit \`docs/specs/${slug}.md\` instead. -->`,
      `Before modifying files matching these paths, read \`docs/specs/${slug}.md\` for module invariants, threat boundaries, gotchas, and verification steps.`,
      "",
    ].join("\n");
    writeIfAllowed(claudeTarget, claudeContent, true, report);

    if (fs.existsSync(cursorDir)) {
      fs.mkdirSync(cursorRulesDir, { recursive: true });
      const cursorTarget = path.join(cursorRulesDir, `frond-${slug}.mdc`);
      const cursorContent = [
        "---",
        `description: "frond module spec for ${slug}"`,
        `globs: ${JSON.stringify(glob)}`,
        "alwaysApply: false",
        "---",
        `Before modifying files matching these paths, read \`docs/specs/${slug}.md\` for module invariants, threat boundaries, gotchas, and verification steps.`,
        "",
      ].join("\n");
      writeIfAllowed(cursorTarget, cursorContent, true, report);
    }
  }
}

export function runScaffold({
  targetDir = ".",
  mode = "auto",
  lang = "en",
  modules = [],
  projectName = "",
  full = false,
  force = false,
} = {}) {
  const targetRoot = path.resolve(targetDir);
  const assetsDir = resolveAssetsDir();
  const langDir = path.join(assetsDir, lang);
  if (!fs.existsSync(langDir)) {
    throw new Error(`Unsupported --lang "${lang}". Supported: en, zh`);
  }

  fs.mkdirSync(targetRoot, { recursive: true });

  const resolvedMode = mode === "auto" ? detectWorkspaceMode(targetRoot) : mode;
  const resolvedName = projectName.trim() || path.basename(targetRoot) || "my-project";
  const cleanModules = [...new Set((modules || []).map(sanitizeSlug).filter(Boolean))];

  const report = {
    targetRoot,
    requestedMode: mode,
    mode: resolvedMode,
    lang,
    projectName: resolvedName,
    modules: cleanModules,
    created: [],
    updated: [],
    skipped: [],
    extraFiles: [],
    extraDirs: [],
  };

  const checkerTarget = path.join(targetRoot, "scripts", "check_context.mjs");

  if (resolvedMode === "adopt" || resolvedMode === "upgrade") {
    const existingWl = extractExistingExtraWhitelists(checkerTarget);
    const detected = resolvedMode === "adopt" ? detectExtraRootEntries(targetRoot) : { extraFiles: [], extraDirs: [] };
    report.extraFiles = [...new Set([...existingWl.extraFiles, ...detected.extraFiles])].sort();
    report.extraDirs = [...new Set([...existingWl.extraDirs, ...detected.extraDirs])].sort();
  }

  const readLang = (file) => fs.readFileSync(path.join(langDir, file), "utf8");
  const isUpgrade = resolvedMode === "upgrade";

  // 1. Deterministic engine + managed project skills (always updated in upgrade mode)
  const rawChecker = fs.readFileSync(path.join(assetsDir, "check_context.mjs"), "utf8");
  const checkerContent = renderCheckContext(rawChecker, report.extraFiles, report.extraDirs);
  writeIfAllowed(checkerTarget, checkerContent, force || isUpgrade, report);

  writeIfAllowed(
    path.join(targetRoot, ".agents", "skills", "frond-prune", "SKILL.md"),
    fs.readFileSync(path.join(assetsDir, "frond-prune-SKILL.md"), "utf8"),
    force || isUpgrade,
    report
  );
  writeIfAllowed(
    path.join(targetRoot, ".agents", "skills", "frond-review", "SKILL.md"),
    fs.readFileSync(path.join(assetsDir, "frond-review-SKILL.md"), "utf8"),
    force || isUpgrade,
    report
  );

  // 2. Context skeleton (upgrade preserves ALL user-authored context docs untouched)
  const isDayZeroSprout = resolvedMode === "init" && cleanModules.length === 0 && !full;

  const projectSummary = isDayZeroSprout
    ? lang === "zh"
      ? "(待首轮开发后自动补齐项目目标与核心技术栈)"
      : "(TBD — auto-fill 1-sentence goal & stack during first working turn)"
    : lang === "zh"
      ? "<!-- FILL: 1-2 句话写清项目核心目标与主要技术栈 -->"
      : "<!-- FILL: 1-2 sentence project goal and core tech stack -->";

  const initialPrinciples = isDayZeroSprout
    ? lang === "zh"
      ? "\n<!-- 留空起步：在真实协作中捕捉产品品味、设计取舍与“无需过度防御”的安全边界，每条附 [why: 原因; YYYY-MM] -->\n"
      : "\n<!-- Starts lean: capture product taste, design principles & threat boundaries as they emerge, each with [why: reason; YYYY-MM] -->\n"
    : lang === "zh"
      ? "\n- <!-- FILL: 核心产品品味、设计原则或安全边界 [why: 原因; YYYY-MM] -->\n"
      : "\n- <!-- FILL: key product taste, design principle, or threat boundary [why: reason; YYYY-MM] -->\n";

  const testCommandLine = isDayZeroSprout
    ? lang === "zh"
      ? "`node scripts/check_context.mjs`（随项目建立测试后更新）"
      : "`node scripts/check_context.mjs` (update once project tests exist)"
    : lang === "zh"
      ? "`<!-- FILL: 实际测试命令，如 npm test / pytest -->`"
      : "`<!-- FILL: exact test command, e.g. npm test / pytest -->`";

  const descPlaceholder = lang === "zh" ? "<!-- FILL: 一句话职责 -->" : "<!-- FILL: 1-line responsibility -->";
  const seamPlaceholder = lang === "zh" ? "<!-- FILL: 核心 Seam -->" : "<!-- FILL: core seam -->";
  const statusLabel = lang === "zh" ? "规划中" : "planned";

  const moduleSpecIndex =
    cleanModules.length > 0
      ? cleanModules
          .map((slug) => `  ${`docs/specs/${slug}.md`.padEnd(26)}-> ${toTitle(slug)}: ${descPlaceholder}`)
          .join("\n")
      : lang === "zh"
        ? "  (暂无模块分册 —— 随项目长出独立模块后按需创建 docs/specs/<mod>.md)"
        : "  (none yet — create docs/specs/<mod>.md on demand as real modules emerge)";

  const moduleArchRows = cleanModules
    .map(
      (slug) =>
        `| \`${toTitle(slug)}\` | \`src/${slug}/\` | ${seamPlaceholder} | \`docs/specs/${slug}.md\` | ${statusLabel} |`
    )
    .join("\n");

  const commonVars = {
    PROJECT_NAME: resolvedName,
    PROJECT_SUMMARY: projectSummary,
    INITIAL_PRINCIPLES: initialPrinciples,
    TEST_COMMAND_LINE: testCommandLine,
    MODULE_SPEC_INDEX: moduleSpecIndex,
    MODULE_ARCH_ROWS: moduleArchRows,
  };

  if (!isUpgrade) {
    writeIfAllowed(
      path.join(targetRoot, "AGENTS.md"),
      renderTemplate(readLang("AGENTS.md"), commonVars),
      force,
      report
    );
    writeIfAllowed(path.join(targetRoot, "CLAUDE.md"), readLang("CLAUDE.md"), force, report);

    // Optional global docs: ONLY create when --full is explicitly requested (or architecture when >=2 modules)
    if (full) {
      writeIfAllowed(
        path.join(targetRoot, "GLOSSARY.md"),
        renderTemplate(readLang("GLOSSARY.md"), commonVars),
        force,
        report
      );
    }
    if (full || cleanModules.length >= 2) {
      writeIfAllowed(
        path.join(targetRoot, "docs", "architecture.md"),
        renderTemplate(readLang("architecture.md"), commonVars),
        force,
        report
      );
    }

    if (cleanModules.length > 0) {
      const specTpl = readLang("spec.md");
      for (const slug of cleanModules) {
        const specContent = renderTemplate(specTpl, {
          ...commonVars,
          MODULE_SLUG: slug,
          MODULE_TITLE: toTitle(slug),
        });
        writeIfAllowed(path.join(targetRoot, "docs", "specs", `${slug}.md`), specContent, force, report);
      }
      syncRulesForNewSpecs(targetRoot, cleanModules, report);
    }
  } else {
    // On upgrade, ensure CLAUDE.md exists if missing, never overwriting existing docs,
    // remove legacy --hook-pre-edit from .claude/settings.json, and migrate old .agents/skills/wrap/ -> frond-prune/.
    writeIfAllowed(path.join(targetRoot, "CLAUDE.md"), readLang("CLAUDE.md"), false, report);
    pruneLegacyPreEditHook(targetRoot, report);
    const legacyWrapDir = path.join(targetRoot, ".agents", "skills", "wrap");
    if (fs.existsSync(legacyWrapDir)) {
      fs.rmSync(legacyWrapDir, { recursive: true, force: true });
      report.updated.push(legacyWrapDir);
    }
  }

  fs.mkdirSync(path.join(targetRoot, "tasks", "active"), { recursive: true });
  ensureGitignoreEntries(targetRoot, report);

  return report;
}

function parseArgs(argv) {
  let targetDir = ".";
  let mode = "auto";
  let lang = "en";
  let modules = [];
  let projectName = "";
  let full = false;
  let force = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--mode" && i + 1 < argv.length) {
      mode = argv[++i];
    } else if (arg === "--lang" && i + 1 < argv.length) {
      lang = argv[++i].toLowerCase();
    } else if (arg === "--modules" && i + 1 < argv.length) {
      modules = argv[++i].split(",").map((s) => s.trim()).filter(Boolean);
    } else if (arg === "--name" && i + 1 < argv.length) {
      projectName = argv[++i];
    } else if (arg === "--full") {
      full = true;
    } else if (arg === "--force") {
      force = true;
    } else if (arg && !arg.startsWith("-")) {
      targetDir = arg;
    }
  }
  if (!["auto", "init", "adopt", "upgrade"].includes(mode)) {
    throw new Error(`Unsupported --mode "${mode}". Use "auto", "init", "adopt", or "upgrade".`);
  }
  if (lang !== "en" && lang !== "zh") {
    throw new Error(`Unsupported --lang "${lang}". Use "en" or "zh".`);
  }
  return { targetDir, mode, lang, modules, projectName, full, force };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const opts = parseArgs(process.argv.slice(2));
  const report = runScaffold(opts);
  const rel = (p) => path.relative(report.targetRoot, p).split(path.sep).join("/");
  console.log(
    `frond scaffold complete (mode=${report.mode}, lang=${report.lang}, modules=[${report.modules.join(", ")}]) at ${report.targetRoot}`
  );
  if (report.created.length) console.log(`  created: ${report.created.map(rel).join(", ")}`);
  if (report.updated.length) console.log(`  updated: ${report.updated.map(rel).join(", ")}`);
  if (report.skipped.length) console.log(`  skipped (preserved): ${report.skipped.map(rel).join(", ")}`);
  if (report.extraFiles.length || report.extraDirs.length) {
    console.log(
      `  whitelisted existing root entries: files=[${report.extraFiles.join(", ")}] dirs=[${report.extraDirs.join(", ")}]`
    );
  }
}
