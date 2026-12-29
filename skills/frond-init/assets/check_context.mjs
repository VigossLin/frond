#!/usr/bin/env node
/**
 * frond deterministic context-budget, anti-pollution, watermark diff, and pre-edit hint guard.
 *
 * Usage:
 *   node scripts/check_context.mjs                    # Read-only verification gate
 *   node scripts/check_context.mjs --gc               # Purge scratch/ & common caches, then verify
 *   node scripts/check_context.mjs --diff             # Print incremental changes since last wrap (Git or folder hash)
 *   node scripts/check_context.mjs --gc --diff        # Purge scratch/ and print incremental diff (non-blocking)
 *   node scripts/check_context.mjs --mark-wrapped     # Verify all gates, then advance last-wrap watermark
 *   node scripts/check_context.mjs --allow-unfilled   # Skip unfilled <!-- FILL: ... --> check (zero-AI scaffold)
 *   node scripts/check_context.mjs --strict-root      # Enforce strict root file/dir whitelist
 *   node scripts/check_context.mjs --hook-pre-edit    # Zero-side-effect Claude Code PreToolUse spec hint hook
 *
 * Every failure prints a concrete remediation instruction for coding agents.
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const STATE_REL = "tasks/.frond-state.json";
const STATE_PATH = path.join(ROOT, "tasks", ".frond-state.json");

// Strict line budgets for hot context documents (anti-context-rot).
const EXACT_LINE_BUDGETS = {
  "AGENTS.md": 80,
  "CLAUDE.md": 10,
  "GLOSSARY.md": 100,
  "docs/architecture.md": 80,
};

const DIR_LINE_BUDGETS = [
  { dir: "docs/specs", limit: 80 },
  { dir: "docs/adr", limit: 50 },
];

const parsedMaxTasks = Number.parseInt(process.env.FROND_MAX_ACTIVE_TASKS || "3", 10);
const MAX_ACTIVE_TASKS = Number.isFinite(parsedMaxTasks) && parsedMaxTasks > 0 ? parsedMaxTasks : 3;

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
  ...PROJECT_EXTRA_ROOT_DIRS,
]);

const TEMP_NAME_RE =
  /^(?:demo|tmp|temp|debug|scratch|playground|probe|test_tmp)[._-]|(?:_bak|_old|_tmp|\.tmp|\.bak|\.orig)$/i;

const FROND_MANAGED_SKILLS = new Set(["wrap", "frond-init", "frond-adopt"]);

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

// Always skipped (ephemeral/gitignored or created lazily on first close).
const EPHEMERAL_PREFIXES = ["scratch/", "data/", "logs/", "tasks/history.jsonl", STATE_REL];

// Concrete files under these source/test roots are verified once the top-level directory exists.
// Directory-only references (ending with `/`) are deferred to STALE_SPEC_PATH for production specs.
const CODE_LAZY_ROOTS = new Set(["src", "lib", "app", "tests", "test"]);

const CACHE_DIR_NAMES = new Set([
  "__pycache__",
  ".pytest_cache",
  ".ruff_cache",
  ".mypy_cache",
]);

const HASH_MAX_BYTES = 512 * 1024;
const STALE_TASK_DAYS = 14;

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

function getModuleSpecs() {
  const specsDir = path.join(ROOT, "docs", "specs");
  if (!fs.existsSync(specsDir)) return [];
  const specs = [];
  for (const f of fs.readdirSync(specsDir).sort()) {
    if (!f.endsWith(".md")) continue;
    const full = path.join(specsDir, f);
    const text = fs.readFileSync(full, "utf8");
    const firstLine = text.replace(/\r\n/g, "\n").split("\n")[0] || "";
    const isProduction = /(?:Status|状态)\*\*\s*[:：]\s*`?(?:production|已投产)`?/i.test(text);
    const pathMatch = firstLine.match(/[（(]`([A-Za-z0-9_./-]+\/)`[)）]/);
    specs.push({
      file: f,
      specRel: `docs/specs/${f}`,
      codePrefix: pathMatch ? pathMatch[1] : null,
      isProduction,
    });
  }
  return specs;
}

function runGit(args) {
  try {
    return execFileSync("git", args, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

function isGitRepo() {
  return runGit(["rev-parse", "--is-inside-work-tree"]) === "true";
}

function getGitHead() {
  return runGit(["rev-parse", "HEAD"]);
}

function getGitBranch() {
  return runGit(["rev-parse", "--abbrev-ref", "HEAD"]);
}

function isValidGitCommit(sha) {
  if (!sha || !/^[0-9a-f]{7,40}$/i.test(sha)) return false;
  return runGit(["cat-file", "-e", `${sha}^{commit}`]) !== null;
}

function computeWorkspaceHashes() {
  const map = {};
  for (const full of walkFiles(ROOT, SCAN_SKIP_DIRS).sort()) {
    const rel = toPosix(path.relative(ROOT, full));
    if (rel === STATE_REL || rel === "CLAUDE.local.md") continue;
    try {
      const stat = fs.statSync(full);
      const hash = createHash("sha256");
      if (stat.size <= HASH_MAX_BYTES) {
        hash.update(fs.readFileSync(full));
      } else {
        hash.update(`${stat.size}:${Math.trunc(stat.mtimeMs)}`);
      }
      map[rel] = hash.digest("hex").slice(0, 12);
    } catch {
      // ignore transient unreadable files
    }
  }
  return map;
}

function loadWatermark() {
  if (!fs.existsSync(STATE_PATH)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function saveWatermark() {
  const inGit = isGitRepo();
  const gitHead = inGit ? getGitHead() : null;
  const files = computeWorkspaceHashes();
  const state = {
    version: 1,
    wrapped_at: new Date().toISOString(),
    git_head: gitHead,
    files,
  };
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  fs.writeFileSync(STATE_PATH, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  return { mode: gitHead ? "git+hash" : "hash", count: Object.keys(files).length };
}

function parsePorcelain(out) {
  const map = new Map();
  if (!out) return map;
  for (const raw of out.split(/\r?\n/)) {
    if (!raw || raw.length < 4) continue;
    const xy = raw.slice(0, 2);
    let filePart = raw.slice(3).trim();
    if (filePart.includes(" -> ")) filePart = filePart.split(" -> ").pop().trim();
    filePart = filePart.replace(/^"|"$/g, "");
    if (!filePart || filePart === STATE_REL || filePart.startsWith("scratch/")) continue;
    let status = "M";
    if (xy === "??" || xy.includes("A")) status = "A";
    else if (xy.includes("D")) status = "D";
    map.set(filePart, status);
  }
  return map;
}

function parseNameStatus(out) {
  const map = new Map();
  if (!out) return map;
  for (const raw of out.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const parts = raw.split("\t");
    if (parts.length < 2) continue;
    const code = parts[0][0];
    const rel = parts[parts.length - 1].trim();
    if (!rel || rel === STATE_REL || rel.startsWith("scratch/")) continue;
    map.set(rel, code === "R" || code === "C" ? "M" : code);
  }
  return map;
}

function diffHashMaps(prevFiles, currFiles) {
  const map = new Map();
  const keys = new Set([...Object.keys(prevFiles || {}), ...Object.keys(currFiles || {})]);
  for (const k of [...keys].sort()) {
    if (!(k in prevFiles)) map.set(k, "A");
    else if (!(k in currFiles)) map.set(k, "D");
    else if (prevFiles[k] !== currFiles[k]) map.set(k, "M");
  }
  return map;
}

function runDiff() {
  const inGit = isGitRepo();
  const branch = inGit ? getGitBranch() : null;
  const porcelainRaw = inGit ? runGit(["status", "--porcelain", "-uall"]) : null;
  const dirtyMap = inGit ? parsePorcelain(porcelainRaw) : new Map();
  const state = loadWatermark();

  let mode = "baseline";
  let sinceLabel = "no prior wrap watermark";
  let changes = new Map();

  if (inGit && state?.git_head && isValidGitCommit(state.git_head)) {
    mode = "git";
    sinceLabel = `${state.git_head.slice(0, 7)} (${state.wrapped_at || "unknown"})`;
    const committedRaw = runGit(["diff", "--name-status", `${state.git_head}..HEAD`]);
    changes = parseNameStatus(committedRaw);
    for (const [k, v] of dirtyMap.entries()) {
      changes.set(k, v);
    }
  } else if (state?.files && typeof state.files === "object") {
    mode = "hash";
    sinceLabel = state.wrapped_at || "last wrap";
    changes = diffHashMaps(state.files, computeWorkspaceHashes());
  } else if (inGit) {
    mode = "baseline";
    changes = dirtyMap;
  }

  const specs = getModuleSpecs();
  const affectedSpecs = new Set();
  for (const rel of changes.keys()) {
    for (const sp of specs) {
      if (rel === sp.specRel || (sp.codePrefix && rel.startsWith(sp.codePrefix))) {
        affectedSpecs.add(sp.specRel);
      }
    }
  }

  console.log(`FROND DIFF (mode=${mode}, since=${sinceLabel}):`);
  if (inGit) {
    console.log(`  Git: branch=${branch || "detached"} | uncommitted=${dirtyMap.size > 0 ? "yes" : "no"}`);
  } else {
    console.log("  Git: none (folder mode — no commit step needed)");
  }

  const sortedChanges = [...changes.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  if (sortedChanges.length === 0) {
    if (mode === "baseline") {
      console.log("  Changed files (0): first wrap baseline — audit existing module specs for drift.");
    } else {
      console.log("  Changed files (0): workspace matches last wrap watermark.");
    }
  } else {
    console.log(`  Changed files (${sortedChanges.length}):`);
    for (const [rel, st] of sortedChanges.slice(0, 60)) {
      console.log(`    ${st} ${rel}`);
    }
    if (sortedChanges.length > 60) {
      console.log(`    ... and ${sortedChanges.length - 60} more`);
    }
  }

  const specList =
    affectedSpecs.size > 0
      ? [...affectedSpecs].sort().join(", ")
      : mode === "baseline" && specs.length > 0
        ? specs.map((s) => s.specRel).join(", ")
        : "(none)";
  console.log(`  Affected module specs: ${specList}`);

  const activeDir = path.join(ROOT, "tasks", "active");
  const activeCards = fs.existsSync(activeDir)
    ? fs.readdirSync(activeDir).filter((f) => f.endsWith(".md")).sort()
    : [];
  if (activeCards.length === 0) {
    console.log("  Active task cards (0): (none)");
  } else {
    console.log(`  Active task cards (${activeCards.length}):`);
    for (const f of activeCards) {
      const full = path.join(activeDir, f);
      const ageDays = Math.floor((Date.now() - fs.statSync(full).mtimeMs) / 86400000);
      const flag = ageDays >= STALE_TASK_DAYS ? ` [STALE >${STALE_TASK_DAYS}d]` : "";
      console.log(`    tasks/active/${f} (updated ${ageDays}d ago)${flag}`);
    }
  }
}

function runHookPreEdit() {
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    if (!raw) process.exit(0);
    const payload = JSON.parse(raw);
    const filePath = payload?.tool_input?.file_path || payload?.tool_input?.path || "";
    if (!filePath || typeof filePath !== "string") process.exit(0);

    const abs = path.isAbsolute(filePath) ? path.resolve(filePath) : path.resolve(ROOT, filePath);
    const rel = toPosix(path.relative(ROOT, abs));
    if (!rel || rel.startsWith("..")) process.exit(0);

    const specs = getModuleSpecs()
      .filter((s) => s.codePrefix && rel.startsWith(s.codePrefix))
      .sort((a, b) => b.codePrefix.length - a.codePrefix.length);
    if (specs.length === 0) process.exit(0);

    const matched = specs[0];
    const sessionId = String(payload?.session_id || "default");
    const markerKey = createHash("sha256").update(`${ROOT}::${sessionId}`).digest("hex").slice(0, 16);
    const markerPath = path.join(os.tmpdir(), `frond-hint-${markerKey}.json`);

    let seen = [];
    if (fs.existsSync(markerPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(markerPath, "utf8"));
        if (Array.isArray(parsed)) seen = parsed;
      } catch {
        seen = [];
      }
    }
    if (seen.includes(matched.specRel)) process.exit(0);

    seen.push(matched.specRel);
    try {
      fs.writeFileSync(markerPath, JSON.stringify(seen), "utf8");
    } catch {
      // ignore tmp write errors
    }

    const out = {
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        additionalContext:
          `frond hint: Editing under \`${matched.codePrefix}\`. ` +
          `Make sure you have checked \`${matched.specRel}\` for module invariants, gotchas, and verification.`,
      },
    };
    process.stdout.write(`${JSON.stringify(out)}\n`);
  } catch {
    // Guaranteed zero side effects: never fail or block on hook errors.
  }
  process.exit(0);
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
      if (!entry.isDirectory() || !FROND_MANAGED_SKILLS.has(entry.name)) continue;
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

function checkTasksAndRootHygiene(errors, { strictRoot = false } = {}) {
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

  if (strictRoot) {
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

function shouldSkipPointer(ref) {
  if (/[<>*]|YYYY|NNNN/.test(ref)) return true;
  if (ref === "docs/adr/" || ref === "tasks/active/") return true;
  if (EPHEMERAL_PREFIXES.some((p) => ref === p || ref.startsWith(p))) return true;
  const topDir = ref.split("/")[0];
  if (CODE_LAZY_ROOTS.has(topDir)) {
    if (ref.endsWith("/")) return true;
    if (!fs.existsSync(path.join(ROOT, topDir))) return true;
  }
  return false;
}

function checkUnfilledSlots(errors) {
  const docsToCheck = [
    path.join(ROOT, "AGENTS.md"),
    path.join(ROOT, "CLAUDE.md"),
    path.join(ROOT, "GLOSSARY.md"),
    path.join(ROOT, "docs", "architecture.md"),
  ];
  for (const sub of ["docs/specs", "docs/adr", "tasks/active"]) {
    const dir = path.join(ROOT, sub);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith(".md")) docsToCheck.push(path.join(dir, f));
    }
  }
  for (const doc of docsToCheck) {
    if (!fs.existsSync(doc)) continue;
    const text = fs.readFileSync(doc, "utf8");
    const matches = text.match(/<!--\s*FILL:/g);
    if (matches && matches.length > 0) {
      const relDoc = toPosix(path.relative(ROOT, doc));
      errors.push(
        `[UNFILLED_SLOT] \`${relDoc}\` still has ${matches.length} unfilled \`<!-- FILL: ... -->\` slot(s). ` +
          "Replace all placeholders with real project facts (or pass `--allow-unfilled` for zero-AI scaffold checks)."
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

  const adrDir = path.join(ROOT, "docs", "adr");
  if (fs.existsSync(adrDir)) {
    for (const f of fs.readdirSync(adrDir)) {
      if (f.endsWith(".md")) docsToScan.push(path.join(adrDir, f));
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
      if (shouldSkipPointer(ref)) continue;
      const target = path.join(ROOT, ref.replace(/\/$/, ""));
      if (!fs.existsSync(target)) {
        errors.push(
          `[DEAD_POINTER] \`${relDoc}\` references \`${ref}\`, which does not exist. ` +
            "Fix the path or prune the stale pointer."
        );
      }
    }
  }

  for (const sp of getModuleSpecs()) {
    if (!agentsText.includes(sp.specRel)) {
      errors.push(
        `[ORPHAN_SPEC] \`${sp.specRel}\` is not indexed in \`AGENTS.md\`. ` +
          "Add it to the module index in `AGENTS.md` or remove the unused file."
      );
    }

    if (sp.isProduction && sp.codePrefix) {
      const declaredPath = sp.codePrefix.replace(/\/$/, "");
      const topDir = declaredPath.split("/")[0];
      if (fs.existsSync(path.join(ROOT, topDir)) && !fs.existsSync(path.join(ROOT, declaredPath))) {
        errors.push(
          `[STALE_SPEC_PATH] \`${sp.specRel}\` declares status=production for \`${declaredPath}/\`, which does not exist. ` +
            "Update the spec's code path/status or remove the obsolete module doc."
        );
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
    if (FROND_MANAGED_SKILLS.has(entry.name) && !fm.includes("disable-model-invocation: true")) {
      errors.push(`[SKILLS] \`.agents/skills/${entry.name}/SKILL.md\` should set \`disable-model-invocation: true\`.`);
    }
  }
}

function main() {
  const args = new Set(process.argv.slice(2));

  if (args.has("--hook-pre-edit")) {
    runHookPreEdit();
    return;
  }

  if (args.has("--gc")) {
    runGc();
  }

  if (args.has("--diff")) {
    runDiff();
    return;
  }

  const allowUnfilled = args.has("--allow-unfilled");
  const strictRoot = args.has("--strict-root");
  const markWrapped = args.has("--mark-wrapped");

  const errors = [];
  checkLineBudgets(errors);
  if (!allowUnfilled) {
    checkUnfilledSlots(errors);
  }
  checkTasksAndRootHygiene(errors, { strictRoot });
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

  if (markWrapped) {
    const info = saveWatermark();
    console.log(`FROND WATERMARK UPDATED (mode=${info.mode}, tracked=${info.count} files).`);
  }
}

main();
