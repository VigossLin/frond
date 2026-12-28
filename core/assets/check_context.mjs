#!/usr/bin/env node
/**
 * frond deterministic context-budget, anti-pollution, and living-spec guard + GC.
 *
 * Usage:
 *   node scripts/check_context.mjs        # Read-only verification gate
 *   node scripts/check_context.mjs --gc   # Purge scratch/ & common caches, then verify
 *
 * Every failure prints a concrete remediation instruction for coding agents.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// Strict line budgets for hot context documents (anti-context-rot).
const EXACT_LINE_BUDGETS = {
  "AGENTS.md": 80,
  "CLAUDE.md": 10,
  "GLOSSARY.md": 100,
  "tasks/BOARD.md": 60,
  "docs/architecture.md": 80,
};

const DIR_LINE_BUDGETS = [
  { dir: "docs/specs", limit: 80 },
  { dir: "docs/adr", limit: 50 },
];

const MAX_ACTIVE_TASKS = 3;

// Project-specific extra root entries (populated automatically by `frond-adopt`).
const PROJECT_EXTRA_ROOT_FILES = [
  /* __EXTRA_ROOT_FILES__ */
];
const PROJECT_EXTRA_ROOT_DIRS = [
  /* __EXTRA_ROOT_DIRS__ */
];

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
  "Makefile",
  "Dockerfile",
  "docker-compose.yml",
  "docker-compose.yaml",
  "package.json",
  "package-lock.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "tsconfig.json",
  "jsconfig.json",
  "vite.config.ts",
  "vite.config.js",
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
  ...PROJECT_EXTRA_ROOT_FILES,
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
  ".cursor",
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
  ...PROJECT_EXTRA_ROOT_DIRS,
]);

const TEMP_NAME_RE =
  /^(?:demo|tmp|temp|debug|scratch|playground|test_tmp)[._-]|(?:_bak|_old|_tmp|\.tmp|\.bak)$/i;

const SCAN_SKIP_DIRS = new Set([
  ".git",
  ".venv",
  ".idea",
  ".vscode",
  ".pytest_cache",
  ".ruff_cache",
  ".mypy_cache",
  "__pycache__",
  "node_modules",
  "dist",
  "build",
  "target",
  "out",
  "coverage",
  "scratch",
  "data",
  "logs",
]);

const LAZY_PREFIXES = [
  "src/",
  "lib/",
  "app/",
  "tests/",
  "test/",
  "scratch/",
  "data/",
  "logs/",
  "tasks/history.jsonl",
  "docs/adr/",
];

const CACHE_DIR_NAMES = new Set([
  "__pycache__",
  ".pytest_cache",
  ".ruff_cache",
  ".mypy_cache",
]);

function toPosix(relPath) {
  return relPath.split(path.sep).join("/");
}

function walkFiles(dir, skipDirs, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (skipDirs.has(entry.name)) continue;
      walkFiles(path.join(dir, entry.name), skipDirs, results);
    } else if (entry.isFile()) {
      results.push(path.join(dir, entry.name));
    }
  }
  return results;
}

function removeCacheDirs(dir, removed) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (entry.name === ".git" || entry.name === ".venv" || entry.name === "node_modules") {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (CACHE_DIR_NAMES.has(entry.name)) {
      fs.rmSync(full, { recursive: true, force: true });
      removed.push(toPosix(path.relative(ROOT, full)));
    } else {
      removeCacheDirs(full, removed);
    }
  }
}

function runGc() {
  const removed = [];
  const scratchDir = path.join(ROOT, "scratch");
  if (fs.existsSync(scratchDir)) {
    for (const entry of fs.readdirSync(scratchDir)) {
      const target = path.join(scratchDir, entry);
      fs.rmSync(target, { recursive: true, force: true });
      removed.push(`scratch/${entry}`);
    }
    try {
      fs.rmdirSync(scratchDir);
    } catch {
      // ignore if non-empty or locked
    }
  }

  removeCacheDirs(ROOT, removed);

  if (removed.length > 0) {
    const preview = removed.slice(0, 10).join(", ");
    const suffix = removed.length > 10 ? " ..." : "";
    console.log(`GC CLEANED ${removed.length} item(s): ${preview}${suffix}`);
  } else {
    console.log("GC CLEAN: scratch/ and caches already empty.");
  }
}

function countLines(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  if (text.length === 0) return 0;
  return text.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n").length;
}

function checkLineBudgets(errors) {
  for (const [rel, limit] of Object.entries(EXACT_LINE_BUDGETS)) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) {
      errors.push(`[MISSING_CORE] Required context file \`${rel}\` is missing.`);
      continue;
    }
    const lines = countLines(full);
    if (lines > limit) {
      errors.push(
        `[CONTEXT_BUDGET] \`${rel}\` has ${lines} lines (limit ${limit}). ` +
          "Compress/distill stale prose so hot context stays lean."
      );
    }
  }

  for (const { dir, limit } of DIR_LINE_BUDGETS) {
    const fullDir = path.join(ROOT, dir);
    if (!fs.existsSync(fullDir)) continue;
    for (const entry of fs.readdirSync(fullDir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
      const full = path.join(fullDir, entry.name);
      const rel = `${dir}/${entry.name}`;
      const lines = countLines(full);
      if (lines > limit) {
        errors.push(
          `[CONTEXT_BUDGET] \`${rel}\` has ${lines} lines (limit ${limit}). ` +
            "Compact this living doc so per-module context stays tight."
        );
      }
    }
  }

  const skillsDir = path.join(ROOT, ".agents", "skills");
  if (fs.existsSync(skillsDir)) {
    for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const skillFile = path.join(skillsDir, entry.name, "SKILL.md");
      if (!fs.existsSync(skillFile)) continue;
      const lines = countLines(skillFile);
      if (lines > 45) {
        errors.push(
          `[CONTEXT_BUDGET] \`.agents/skills/${entry.name}/SKILL.md\` has ${lines} lines (limit 45).`
        );
      }
    }
  }
}

function checkTasksAndRootHygiene(errors) {
  const activeDir = path.join(ROOT, "tasks", "active");
  if (fs.existsSync(activeDir)) {
    const cards = fs.readdirSync(activeDir).filter((f) => f.endsWith(".md"));
    if (cards.length > MAX_ACTIVE_TASKS) {
      errors.push(
        `[TASK_BLOAT] \`tasks/active/\` has ${cards.length} cards (limit ${MAX_ACTIVE_TASKS}). ` +
          "Run `/wrap` to distill completed cards to `tasks/history.jsonl` and delete them."
      );
    }
  }

  const archiveDir = path.join(ROOT, "tasks", "archive");
  if (fs.existsSync(archiveDir)) {
    const archivedMds = walkFiles(archiveDir, new Set()).filter((f) => f.endsWith(".md"));
    if (archivedMds.length > 0) {
      errors.push(
        "[TASK_BLOAT] Found Markdown files under `tasks/archive/`. " +
          "Distill closed tasks to `tasks/history.jsonl` and delete old cards (Git keeps full history)."
      );
    }
  }

  for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!DEFAULT_ROOT_DIRS.has(entry.name)) {
        errors.push(
          `[ROOT_POLLUTION] Unexpected root directory \`${entry.name}/\`. ` +
            "Move throwaway experiments to `scratch/` or add legitimate project dirs to `PROJECT_EXTRA_ROOT_DIRS` in `scripts/check_context.mjs`."
        );
      }
    } else if (entry.isFile()) {
      if (!DEFAULT_ROOT_FILES.has(entry.name)) {
        errors.push(
          `[ROOT_POLLUTION] Unexpected root file \`${entry.name}\`. ` +
            "Move temporary demos/scripts to `scratch/` or add legitimate root configs to `PROJECT_EXTRA_ROOT_FILES` in `scripts/check_context.mjs`."
        );
      }
    }
  }

  for (const file of walkFiles(ROOT, SCAN_SKIP_DIRS)) {
    const name = path.basename(file);
    if (TEMP_NAME_RE.test(name)) {
      const rel = toPosix(path.relative(ROOT, file));
      errors.push(
        `[TEMP_LEAK] Temporary/demo filename \`${rel}\` found outside \`scratch/\`. ` +
          "Move throwaway demos into `scratch/` or delete them; run `node scripts/check_context.mjs --gc`."
      );
    }
  }
}

function checkPointersAndSpecs(errors) {
  const docsToScan = [
    path.join(ROOT, "AGENTS.md"),
    path.join(ROOT, "CLAUDE.md"),
    path.join(ROOT, "docs", "architecture.md"),
  ];

  const specsDir = path.join(ROOT, "docs", "specs");
  if (fs.existsSync(specsDir)) {
    for (const f of fs.readdirSync(specsDir)) {
      if (f.endsWith(".md")) docsToScan.push(path.join(specsDir, f));
    }
  }

  const activeTasksDir = path.join(ROOT, "tasks", "active");
  if (fs.existsSync(activeTasksDir)) {
    for (const f of fs.readdirSync(activeTasksDir)) {
      if (f.endsWith(".md")) docsToScan.push(path.join(activeTasksDir, f));
    }
  }

  const skillsDir = path.join(ROOT, ".agents", "skills");
  if (fs.existsSync(skillsDir)) {
    for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const sf = path.join(skillsDir, entry.name, "SKILL.md");
        if (fs.existsSync(sf)) docsToScan.push(sf);
      }
    }
  }

  const agentsPath = path.join(ROOT, "AGENTS.md");
  const agentsText = fs.existsSync(agentsPath) ? fs.readFileSync(agentsPath, "utf8") : "";

  const pathRe =
    /`((?:[A-Za-z0-9_.-]+\/)+[A-Za-z0-9_.-]+\.(?:md|mjs|js|ts|tsx|jsx|py|go|rs|java|json|jsonl|toml|ya?ml|sh)|(?:\.agents|\.pi|\.claude|docs|tasks|scripts|src|lib|app|tests|test|scratch|config|configs|bin|core|skills|examples)\/[A-Za-z0-9_./-]*|(?:AGENTS|CLAUDE|GLOSSARY|README)\.md)`/g;

  for (const doc of docsToScan) {
    if (!fs.existsSync(doc)) continue;
    const text = fs.readFileSync(doc, "utf8");
    const relDoc = toPosix(path.relative(ROOT, doc));
    for (const match of text.matchAll(pathRe)) {
      const ref = match[1];
      if (/[<>*]|YYYY|NNNN/.test(ref)) continue;
      if (LAZY_PREFIXES.some((p) => ref === p || ref.startsWith(p))) continue;
      const target = path.join(ROOT, ref.replace(/\/$/, ""));
      if (!fs.existsSync(target)) {
        errors.push(
          `[DEAD_POINTER] \`${relDoc}\` references \`${ref}\`, which does not exist. ` +
            "Fix the path or prune the stale pointer."
        );
      }
    }
  }

  if (fs.existsSync(specsDir)) {
    for (const f of fs.readdirSync(specsDir)) {
      if (!f.endsWith(".md")) continue;
      const rel = `docs/specs/${f}`;
      if (!agentsText.includes(rel)) {
        errors.push(
          `[ORPHAN_SPEC] \`${rel}\` is not indexed in \`AGENTS.md\`. ` +
            "Add it to the module index in `AGENTS.md` or remove the unused file."
        );
      }

      // Bidirectional spec-to-code existence check: when a spec declares production/implemented status
      // and its H1 header names a code path like (`src/api/`), verify that path exists once `src/` exists.
      const specText = fs.readFileSync(path.join(specsDir, f), "utf8");
      const firstLine = specText.replace(/\r\n/g, "\n").split("\n")[0] || "";
      const isProduction = /(?:Status|状态)\*\*:\s*`?(?:production|已投产)`?/i.test(specText);
      const pathMatch = firstLine.match(/\(`([A-Za-z0-9_./-]+\/)`\)/);
      if (isProduction && pathMatch) {
        const declaredPath = pathMatch[1].replace(/\/$/, "");
        const topDir = declaredPath.split("/")[0];
        if (fs.existsSync(path.join(ROOT, topDir)) && !fs.existsSync(path.join(ROOT, declaredPath))) {
          errors.push(
            `[STALE_SPEC_PATH] \`${rel}\` declares status=production for \`${declaredPath}/\`, which does not exist. ` +
              "Update the spec's code path/status or remove the obsolete module doc."
          );
        }
      }
    }
  }
}

function checkSkillsSync(errors) {
  const skillsDir = path.join(ROOT, ".agents", "skills");
  if (!fs.existsSync(skillsDir)) return;

  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillFile = path.join(skillsDir, entry.name, "SKILL.md");
    if (!fs.existsSync(skillFile)) continue;
    const text = fs.readFileSync(skillFile, "utf8").replace(/\r\n/g, "\n");
    if (!text.startsWith("---\n")) {
      errors.push(`[SKILLS] \`.agents/skills/${entry.name}/SKILL.md\` missing YAML frontmatter.`);
      continue;
    }
    const fm = text.split("---", 3)[1] || "";
    if (!fm.includes(`name: ${entry.name}`)) {
      errors.push(`[SKILLS] \`.agents/skills/${entry.name}/SKILL.md\` frontmatter \`name\` must match \`${entry.name}\`.`);
    }
    if (!fm.includes("description:")) {
      errors.push(`[SKILLS] \`.agents/skills/${entry.name}/SKILL.md\` missing \`description\`.`);
    }
    if (!fm.includes("disable-model-invocation: true")) {
      errors.push(`[SKILLS] \`.agents/skills/${entry.name}/SKILL.md\` should set \`disable-model-invocation: true\`.`);
    }
  }
}

function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has("--gc")) {
    runGc();
  }

  const errors = [];
  checkLineBudgets(errors);
  checkTasksAndRootHygiene(errors);
  checkPointersAndSpecs(errors);
  checkSkillsSync(errors);

  if (errors.length > 0) {
    console.error("FROND CONTEXT CHECK FAILED:");
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log("FROND CONTEXT CHECK PASSED: budgets, root hygiene, specs index, pointers, and skills OK.");
}

main();
