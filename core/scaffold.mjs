#!/usr/bin/env node
/**
 * Deterministic frond scaffolder (self-contained inside both `core/` and installed skills).
 *
 * Stamps out the ENTIRE standardized frond document & guard skeleton in EN or ZH,
 * so structure, headings, and rules stay 100% consistent regardless of which LLM fills slots.
 *
 * Usage:
 *   node scaffold.mjs [targetDir] [--mode init|adopt] [--lang en|zh] [--modules a,b,c] [--name my-app] [--force]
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
    return;
  }
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, "utf8");
  report.created.push(targetPath);
}

function ensureGitignoreEntries(targetRoot, report) {
  const gitignorePath = path.join(targetRoot, ".gitignore");
  const required = ["scratch/", "tasks/.frond-state.json"];
  if (!fs.existsSync(gitignorePath)) {
    const content =
      "# frond ephemeral scratchpad & local wrap watermark\nscratch/\ntasks/.frond-state.json\n";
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
    const block = `\n# frond ephemeral scratchpad & local wrap watermark\n${missing.join("\n")}\n`;
    fs.writeFileSync(gitignorePath, `${existing.replace(/\s*$/, "")}\n${block}`, "utf8");
    report.updated.push(gitignorePath);
  }
}

function ensureClaudePreEditHook(targetRoot, report) {
  const settingsPath = path.join(targetRoot, ".claude", "settings.json");
  const hookCommand = "node scripts/check_context.mjs --hook-pre-edit";
  const hookEntry = {
    matcher: "Edit|Write",
    hooks: [{ type: "command", command: hookCommand }],
  };

  if (!fs.existsSync(settingsPath)) {
    fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
    const fresh = { hooks: { PreToolUse: [hookEntry] } };
    fs.writeFileSync(settingsPath, `${JSON.stringify(fresh, null, 2)}\n`, "utf8");
    report.created.push(settingsPath);
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(settingsPath, "utf8"));
  } catch {
    report.skipped.push(settingsPath);
    return;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    report.skipped.push(settingsPath);
    return;
  }

  const serialized = JSON.stringify(parsed);
  if (serialized.includes("--hook-pre-edit")) {
    report.skipped.push(settingsPath);
    return;
  }

  if (!parsed.hooks || typeof parsed.hooks !== "object") parsed.hooks = {};
  if (!Array.isArray(parsed.hooks.PreToolUse)) parsed.hooks.PreToolUse = [];
  parsed.hooks.PreToolUse.push(hookEntry);
  fs.writeFileSync(settingsPath, `${JSON.stringify(parsed, null, 2)}\n`, "utf8");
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

export function runScaffold({
  targetDir = ".",
  mode = "init",
  lang = "en",
  modules = ["core"],
  projectName = "",
  force = false,
} = {}) {
  const targetRoot = path.resolve(targetDir);
  const assetsDir = resolveAssetsDir();
  const langDir = path.join(assetsDir, lang);
  if (!fs.existsSync(langDir)) {
    throw new Error(`Unsupported --lang "${lang}". Supported: en, zh`);
  }

  fs.mkdirSync(targetRoot, { recursive: true });

  const resolvedName = projectName.trim() || path.basename(targetRoot) || "my-project";
  const cleanModules = [...new Set(modules.map(sanitizeSlug).filter(Boolean))];
  if (cleanModules.length === 0) cleanModules.push("core");

  const report = {
    targetRoot,
    mode,
    lang,
    projectName: resolvedName,
    modules: cleanModules,
    created: [],
    updated: [],
    skipped: [],
    extraFiles: [],
    extraDirs: [],
  };

  if (mode === "adopt") {
    const detected = detectExtraRootEntries(targetRoot);
    report.extraFiles = detected.extraFiles;
    report.extraDirs = detected.extraDirs;
  }

  const readLang = (file) => fs.readFileSync(path.join(langDir, file), "utf8");
  const statusLabel = lang === "zh" ? "规划中" : "planned";
  const seamPlaceholder = lang === "zh" ? "<!-- FILL: 核心 Seam -->" : "<!-- FILL: core seam -->";
  const descPlaceholder = lang === "zh" ? "<!-- FILL: 一句话职责 -->" : "<!-- FILL: 1-line responsibility -->";

  const moduleSpecIndex = cleanModules
    .map((slug) => `  ${`docs/specs/${slug}.md`.padEnd(26)}-> ${toTitle(slug)}: ${descPlaceholder}`)
    .join("\n");

  const moduleArchRows = cleanModules
    .map(
      (slug) =>
        `| \`${toTitle(slug)}\` | \`src/${slug}/\` | ${seamPlaceholder} | \`docs/specs/${slug}.md\` | ${statusLabel} |`
    )
    .join("\n");

  const commonVars = {
    PROJECT_NAME: resolvedName,
    MODULE_SPEC_INDEX: moduleSpecIndex,
    MODULE_ARCH_ROWS: moduleArchRows,
  };

  // 1. Mechanical guard + wrap skill
  const rawChecker = fs.readFileSync(path.join(assetsDir, "check_context.mjs"), "utf8");
  const checkerContent = renderCheckContext(rawChecker, report.extraFiles, report.extraDirs);
  writeIfAllowed(path.join(targetRoot, "scripts", "check_context.mjs"), checkerContent, force, report);
  writeIfAllowed(
    path.join(targetRoot, ".agents", "skills", "wrap", "SKILL.md"),
    fs.readFileSync(path.join(assetsDir, "wrap-SKILL.md"), "utf8"),
    force,
    report
  );

  // 2. Deterministic locked document skeleton (EN or ZH)
  writeIfAllowed(
    path.join(targetRoot, "AGENTS.md"),
    renderTemplate(readLang("AGENTS.md"), commonVars),
    force,
    report
  );
  writeIfAllowed(path.join(targetRoot, "CLAUDE.md"), readLang("CLAUDE.md"), force, report);
  writeIfAllowed(
    path.join(targetRoot, "GLOSSARY.md"),
    renderTemplate(readLang("GLOSSARY.md"), commonVars),
    force,
    report
  );
  writeIfAllowed(
    path.join(targetRoot, "docs", "architecture.md"),
    renderTemplate(readLang("architecture.md"), commonVars),
    force,
    report
  );

  const specTpl = readLang("spec.md");
  for (const slug of cleanModules) {
    const specContent = renderTemplate(specTpl, {
      ...commonVars,
      MODULE_SLUG: slug,
      MODULE_TITLE: toTitle(slug),
    });
    writeIfAllowed(path.join(targetRoot, "docs", "specs", `${slug}.md`), specContent, force, report);
  }

  fs.mkdirSync(path.join(targetRoot, "tasks", "active"), { recursive: true });
  ensureGitignoreEntries(targetRoot, report);
  ensureClaudePreEditHook(targetRoot, report);

  return report;
}

function parseArgs(argv) {
  let targetDir = ".";
  let mode = "init";
  let lang = "en";
  let modules = ["core"];
  let projectName = "";
  let force = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--mode" && argv[i + 1]) {
      mode = argv[++i];
    } else if (arg === "--lang" && argv[i + 1]) {
      lang = argv[++i].toLowerCase();
    } else if (arg === "--modules" && argv[i + 1]) {
      modules = argv[++i].split(",").map((s) => s.trim()).filter(Boolean);
    } else if (arg === "--name" && argv[i + 1]) {
      projectName = argv[++i];
    } else if (arg === "--force") {
      force = true;
    } else if (!arg.startsWith("-")) {
      targetDir = arg;
    }
  }
  if (mode !== "init" && mode !== "adopt") {
    throw new Error(`Unsupported --mode "${mode}". Use "init" or "adopt".`);
  }
  if (lang !== "en" && lang !== "zh") {
    throw new Error(`Unsupported --lang "${lang}". Use "en" or "zh".`);
  }
  return { targetDir, mode, lang, modules, projectName, force };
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
  if (report.skipped.length) console.log(`  skipped (already exists): ${report.skipped.map(rel).join(", ")}`);
  if (report.extraFiles.length || report.extraDirs.length) {
    console.log(
      `  whitelisted existing root entries: files=[${report.extraFiles.join(", ")}] dirs=[${report.extraDirs.join(", ")}]`
    );
  }
}
