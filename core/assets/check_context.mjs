#!/usr/bin/env node
/**
 * frond v0.3 deterministic context-budget, anti-pollution, dual-layer watermark diff,
 * native path-scoped rule sync, cross-reviewer detector, and legacy pre-edit hint guard.
 *
 * Usage:
 *   node scripts/check_context.mjs                        # Read-only verification gate
 *   node scripts/check_context.mjs --gc [--gc-all]        # Safe scratch/ & cache GC (60m grace; --gc-all wipes all)
 *   node scripts/check_context.mjs --diff                 # Incremental diff (local state, Git trailer, or folder hash)
 *   node scripts/check_context.mjs --gc --diff            # Safe GC + incremental diff + audit/growth signals
 *   node scripts/check_context.mjs --sync-rules           # Sync YAML `paths:` specs to native .claude/rules/ (& .cursor/rules/)
 *   node scripts/check_context.mjs --mark-pruned          # Sync rules, verify gates, and advance watermark (alias: --mark-wrapped)
 *   node scripts/check_context.mjs --mark-pruned --mark-audited   # Also reset deep reset-audit counters
 *   node scripts/check_context.mjs --detect-reviewers     # Detect installed headless cross-review CLIs (codex/claude/gemini/agy)
 *   node scripts/check_context.mjs --allow-unfilled       # Skip unfilled <!-- FILL: ... --> check
 *   node scripts/check_context.mjs --strict-root          # Enforce strict root file/dir whitelist
 *   node scripts/check_context.mjs --hook-pre-edit        # Legacy v0.2 zero-side-effect Claude Code PreToolUse hook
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

// Required core docs (minimal Day-0 sprout requires ONLY AGENTS.md + CLAUDE.md).
const REQUIRED_LINE_BUDGETS = {
  "AGENTS.md": 80,
  "CLAUDE.md": 10,
};

// Optional global docs: governed strictly when present, zero error when absent.
const OPTIONAL_LINE_BUDGETS = {
  "GLOSSARY.md": 100,
  "docs/architecture.md": 80,
  "docs/principles.md": 80,
};

const DIR_LINE_BUDGETS = [
  { dir: "docs/specs", limit: 80 },
  { dir: "docs/adr", limit: 50 },
];

const parsedMaxTasks = Number.parseInt(process.env.FROND_MAX_ACTIVE_TASKS || "3", 10);
const MAX_ACTIVE_TASKS = Number.isFinite(parsedMaxTasks) && parsedMaxTasks > 0 ? parsedMaxTasks : 3;

const parsedAuditDays = Number.parseInt(process.env.FROND_AUDIT_DAYS || "30", 10);
const AUDIT_MAX_DAYS = Number.isFinite(parsedAuditDays) && parsedAuditDays > 0 ? parsedAuditDays : 30;

const parsedAuditWraps = Number.parseInt(process.env.FROND_AUDIT_WRAPS || "15", 10);
const AUDIT_MAX_WRAPS = Number.isFinite(parsedAuditWraps) && parsedAuditWraps > 0 ? parsedAuditWraps : 15;

const parsedGcGrace = Number.parseInt(process.env.FROND_GC_GRACE_MINS || "60", 10);
const GC_GRACE_MINS = Number.isFinite(parsedGcGrace) && parsedGcGrace >= 0 ? parsedGcGrace : 60;

// Project-specific extra root entries (populated automatically by `frond-init` adopt/upgrade).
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

const FROND_MANAGED_SKILLS = new Set(["frond-prune", "frond-init", "frond-review", "wrap"]);
const MANAGED_SKILL_LINE_LIMIT = 60;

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

const EPHEMERAL_PREFIXES = [
  "scratch/",
  "data/",
  "logs/",
  "tasks/history.jsonl",
  "tasks/inbox/",
  "tasks/inbox",
  STATE_REL,
  "CLAUDE.local.md",
];

// Optional global docs referenced in the AGENTS.md index are allowed not to exist until grown.
const OPTIONAL_GLOBAL_REFS = new Set([
  "GLOSSARY.md",
  "docs/architecture.md",
  "docs/principles.md",
  "docs/adr/",
  "tasks/active/",
  "tasks/inbox/",
]);

const CODE_LAZY_ROOTS = new Set([
  "src",
  "lib",
  "app",
  "apps",
  "packages",
  "cmd",
  "internal",
  "pkg",
  "server",
  "web",
  "api",
  "tests",
  "test",
  "__tests__",
]);

const CACHE_DIR_NAMES = new Set([
  "__pycache__",
  ".pytest_cache",
  ".ruff_cache",
  ".mypy_cache",
]);

const NEGATIVE_PROSE_RE =
  /(?:\b(?:never|avoid|do not|don't|forbid|forbidden|deprecated|instead of)\b|禁止|严禁|不要|避免|勿再|弃用)/i;

const HASH_MAX_BYTES = 512 * 1024;
const STALE_TASK_DAYS = 14;
const AUDIT_BUDGET_RATIO = 0.75;

const KNOWN_REVIEWER_CLIS = [
  {
    name: "codex",
    vendor: "openai",
    command: 'codex exec -s read-only --skip-git-repo-check --ephemeral "<short-prompt>"',
  },
  {
    name: "claude",
    vendor: "anthropic",
    command: 'claude -p "<short-prompt>" --permission-mode plan --no-session-persistence',
  },
  {
    name: "gemini",
    vendor: "google",
    command: 'gemini -p "<short-prompt>" --approval-mode plan',
  },
  {
    name: "agy",
    vendor: "antigravity",
    command: 'agy -p "<short-prompt>" --mode plan --disable-slash-commands',
  },
];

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

function stripQuotes(s) {
  const t = s.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1).trim();
  }
  return t;
}

function parseFrontmatter(text) {
  const normalized = text.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) return null;
  const endIdx = normalized.indexOf("\n---", 4);
  if (endIdx === -1) return null;
  const block = normalized.slice(4, endIdx);
  const lines = block.split("\n");
  const result = { paths: [], status: null };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    if (/^status\s*:/i.test(trimmed)) {
      const val = stripQuotes(trimmed.slice(trimmed.indexOf(":") + 1));
      if (val) result.status = val;
      continue;
    }

    if (/^paths\s*:/i.test(trimmed)) {
      const rest = trimmed.slice(trimmed.indexOf(":") + 1).trim();
      if (rest.startsWith("[") && rest.endsWith("]")) {
        const inner = rest.slice(1, -1);
        for (const item of inner.split(",")) {
          const clean = stripQuotes(item);
          if (clean) result.paths.push(clean);
        }
      } else if (rest) {
        const clean = stripQuotes(rest);
        if (clean) result.paths.push(clean);
      } else {
        while (i + 1 < lines.length && /^\s*-\s+/.test(lines[i + 1])) {
          i += 1;
          const item = stripQuotes(lines[i].replace(/^\s*-\s+/, ""));
          if (item) result.paths.push(item);
        }
      }
    }
  }
  return result;
}

function normalizeGlob(pattern) {
  let p = toPosix(pattern.trim()).replace(/^\.\//, "");
  if (p.endsWith("/")) p = `${p}**`;
  return p;
}

function globToRegExp(pattern) {
  const norm = normalizeGlob(pattern);
  let out = "^";
  for (let i = 0; i < norm.length; i += 1) {
    const ch = norm[i];
    if (ch === "*") {
      if (norm[i + 1] === "*") {
        if (norm[i + 2] === "/") {
          out += "(?:.*/)?";
          i += 2;
        } else {
          out += ".*";
          i += 1;
        }
      } else {
        out += "[^/]*";
      }
    } else if (ch === "?") {
      out += "[^/]";
    } else if (ch === "{") {
      const closeIdx = norm.indexOf("}", i + 1);
      if (closeIdx !== -1) {
        const alts = norm
          .slice(i + 1, closeIdx)
          .split(",")
          .map((s) => s.replace(/[.+^${}()|[\]\\]/g, "\\$&"));
        out += `(?:${alts.join("|")})`;
        i = closeIdx;
      } else {
        out += "\\{";
      }
    } else if (/[.+^$()|[\]\\}]/.test(ch)) {
      out += `\\${ch}`;
    } else {
      out += ch;
    }
  }
  out += "$";
  return new RegExp(out);
}

function matchesAnyGlob(relPath, patterns) {
  const cleanRel = toPosix(relPath).replace(/^\.\//, "");
  for (const pat of patterns) {
    if (!pat) continue;
    const norm = normalizeGlob(pat);
    if (norm.endsWith("/**")) {
      const base = norm.slice(0, -3);
      if (cleanRel === base || cleanRel.startsWith(`${base}/`)) return true;
    }
    if (globToRegExp(norm).test(cleanRel)) return true;
  }
  return false;
}

function staticPrefixFromGlob(pattern) {
  const norm = normalizeGlob(pattern);
  const parts = norm.split("/");
  const staticParts = [];
  for (const part of parts) {
    if (!part || /[*?[\]{}]/.test(part)) break;
    staticParts.push(part);
  }
  return staticParts.length > 0 ? staticParts.join("/") : null;
}

function getModuleSpecs() {
  const specsDir = path.join(ROOT, "docs", "specs");
  if (!fs.existsSync(specsDir)) return [];
  const specs = [];
  for (const f of fs.readdirSync(specsDir).sort()) {
    if (!f.endsWith(".md")) continue;
    const full = path.join(specsDir, f);
    const text = fs.readFileSync(full, "utf8");
    const slug = f.replace(/\.md$/, "");
    const fm = parseFrontmatter(text);

    let paths = [];
    let isProduction = false;
    let codePrefix = null;

    if (fm && fm.paths.length > 0) {
      paths = fm.paths.map(normalizeGlob);
      const firstStatic = staticPrefixFromGlob(paths[0]);
      codePrefix = firstStatic ? `${firstStatic}/` : null;
      if (fm.status) {
        isProduction = /^(?:production|已投产)$/i.test(fm.status);
      } else {
        isProduction = /(?:Status|状态)\*\*\s*[:：]\s*`?(?:production|已投产)`?/i.test(text);
      }
    } else {
      // Backward-compatible v0.2 fallback: first-line `(`src/mod/`)`
      const firstLine = text.replace(/\r\n/g, "\n").split("\n")[0] || "";
      const pathMatch = firstLine.match(/[（(]`([A-Za-z0-9_./-]+\/)`[)）]/);
      codePrefix = pathMatch ? pathMatch[1] : null;
      if (codePrefix) paths = [`${codePrefix}**`];
      isProduction = /(?:Status|状态)\*\*\s*[:：]\s*`?(?:production|已投产)`?/i.test(text);
    }

    specs.push({
      file: f,
      slug,
      specRel: `docs/specs/${f}`,
      paths,
      codePrefix,
      isProduction,
      hasFrontmatter: Boolean(fm && fm.paths.length > 0),
    });
  }
  return specs;
}

function syncNativeRules({ quiet = false } = {}) {
  const specs = getModuleSpecs().filter((s) => s.paths.length > 0);
  const claudeRulesDir = path.join(ROOT, ".claude", "rules");
  const cursorDir = path.join(ROOT, ".cursor");
  const cursorRulesDir = path.join(cursorDir, "rules");

  const activeClaude = new Set();
  const activeCursor = new Set();
  let written = 0;
  let removed = 0;

  if (specs.length > 0) {
    fs.mkdirSync(claudeRulesDir, { recursive: true });
    for (const sp of specs) {
      const fileName = `frond-${sp.slug}.md`;
      activeClaude.add(fileName);
      const target = path.join(claudeRulesDir, fileName);
      const pathLines = sp.paths.map((p) => `  - ${JSON.stringify(p)}`).join("\n");
      const content = [
        "---",
        "paths:",
        pathLines,
        "---",
        `<!-- Managed by frond (\`node scripts/check_context.mjs --sync-rules\`). Edit \`${sp.specRel}\` instead. -->`,
        `Before modifying files matching these paths, read \`${sp.specRel}\` for module invariants, threat boundaries, gotchas, and verification steps.`,
        "",
      ].join("\n");
      if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== content) {
        fs.writeFileSync(target, content, "utf8");
        written += 1;
      }

      if (fs.existsSync(cursorDir)) {
        fs.mkdirSync(cursorRulesDir, { recursive: true });
        const mdcName = `frond-${sp.slug}.mdc`;
        activeCursor.add(mdcName);
        const mdcTarget = path.join(cursorRulesDir, mdcName);
        const mdcContent = [
          "---",
          `description: "frond module spec for ${sp.slug}"`,
          `globs: ${JSON.stringify(sp.paths.join(","))}`,
          "alwaysApply: false",
          "---",
          `Before modifying files matching these paths, read \`${sp.specRel}\` for module invariants, threat boundaries, gotchas, and verification steps.`,
          "",
        ].join("\n");
        if (!fs.existsSync(mdcTarget) || fs.readFileSync(mdcTarget, "utf8") !== mdcContent) {
          fs.writeFileSync(mdcTarget, mdcContent, "utf8");
          written += 1;
        }
      }
    }
  }

  // Prune stale frond-*.md / frond-*.mdc rule bridges whose spec was removed.
  if (fs.existsSync(claudeRulesDir)) {
    for (const f of fs.readdirSync(claudeRulesDir)) {
      if (f.startsWith("frond-") && f.endsWith(".md") && !activeClaude.has(f)) {
        fs.unlinkSync(path.join(claudeRulesDir, f));
        removed += 1;
      }
    }
  }
  if (fs.existsSync(cursorRulesDir)) {
    for (const f of fs.readdirSync(cursorRulesDir)) {
      if (f.startsWith("frond-") && f.endsWith(".mdc") && !activeCursor.has(f)) {
        fs.unlinkSync(path.join(cursorRulesDir, f));
        removed += 1;
      }
    }
  }

  if (!quiet) {
    console.log(`FROND RULES SYNCED: specs=${specs.length}, written=${written}, pruned=${removed}.`);
  }
  return { specs: specs.length, written, removed };
}

function runGit(args, { trim = true } = {}) {
  try {
    const out = execFileSync("git", args, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return trim ? out.trim() : out.replace(/[\r\n]+$/, "");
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

function isGitAncestor(ancestor, descendant = "HEAD") {
  if (!isValidGitCommit(ancestor)) return false;
  return runGit(["merge-base", "--is-ancestor", ancestor, descendant]) !== null;
}

function findLastGitWrapTrailer() {
  const out = runGit([
    "log",
    "-1",
    "--fixed-strings",
    "--grep=Frond-Prune: true",
    "--grep=Frond-Wrap: true",
    "--format=%H|%cI",
  ]);
  if (!out || !out.includes("|")) return null;
  const [sha, date] = out.split("|");
  return isValidGitCommit(sha) ? { sha, date } : null;
}

function findGitAuditBaseline() {
  const auditOut = runGit(["log", "-1", "--fixed-strings", "--grep=Frond-Audit: true", "--format=%H|%cI"]);
  if (auditOut && auditOut.includes("|")) {
    const [sha, date] = auditOut.split("|");
    if (isValidGitCommit(sha)) {
      const countRaw = runGit([
        "rev-list",
        "--count",
        "--fixed-strings",
        "--grep=Frond-Prune: true",
        "--grep=Frond-Wrap: true",
        `${sha}..HEAD`,
      ]);
      return { date, wrapsSince: Number.parseInt(countRaw || "0", 10) || 0 };
    }
  }
  const allWraps = runGit([
    "log",
    "--fixed-strings",
    "--grep=Frond-Prune: true",
    "--grep=Frond-Wrap: true",
    "--format=%cI",
  ]);
  if (!allWraps) return null;
  const dates = allWraps.split(/\r?\n/).filter(Boolean);
  if (dates.length === 0) return null;
  return { date: dates[dates.length - 1], wrapsSince: dates.length };
}

function snapshotHotDocLines() {
  const map = {};
  for (const [rel] of [...Object.entries(REQUIRED_LINE_BUDGETS), ...Object.entries(OPTIONAL_LINE_BUDGETS)]) {
    const full = path.join(ROOT, rel);
    if (fs.existsSync(full)) map[rel] = countLines(full);
  }
  for (const sp of getModuleSpecs()) {
    const full = path.join(ROOT, sp.specRel);
    if (fs.existsSync(full)) map[sp.specRel] = countLines(full);
  }
  return map;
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

function saveWatermark({ markAudited = false } = {}) {
  const prev = loadWatermark();
  const inGit = isGitRepo();
  const gitHead = inGit ? getGitHead() : null;
  const files = computeWorkspaceHashes();
  const now = new Date().toISOString();
  const prevWraps = Number.isFinite(prev?.wraps_since_audit) ? prev.wraps_since_audit : 0;
  const lastAuditAt = markAudited ? now : prev?.last_audit_at || prev?.wrapped_at || now;
  const wrapsSinceAudit = markAudited ? 0 : prev ? prevWraps + 1 : 0;
  const auditedLines = markAudited ? snapshotHotDocLines() : prev?.audited_lines || {};

  const state = {
    version: 2,
    wrapped_at: now,
    git_head: gitHead,
    wraps_since_audit: wrapsSinceAudit,
    last_audit_at: lastAuditAt,
    audited_lines: auditedLines,
    files,
  };
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  fs.writeFileSync(STATE_PATH, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  return { mode: gitHead ? "git+hash" : "hash", count: Object.keys(files).length, wrapsSinceAudit };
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

function computeAuditSignals(state, gitAuditInfo) {
  const reasons = [];
  const wrapsSince = Number.isFinite(state?.wraps_since_audit)
    ? state.wraps_since_audit
    : gitAuditInfo?.wrapsSince || 0;
  if (wrapsSince >= AUDIT_MAX_WRAPS) {
    reasons.push(`${wrapsSince} wraps since last audit (threshold ${AUDIT_MAX_WRAPS})`);
  }

  const refDateStr = state?.last_audit_at || state?.wrapped_at || gitAuditInfo?.date || null;
  if (refDateStr) {
    const ms = Date.parse(refDateStr);
    if (Number.isFinite(ms)) {
      const ageDays = Math.floor((Date.now() - ms) / 86400000);
      if (ageDays >= AUDIT_MAX_DAYS) {
        reasons.push(`${ageDays}d since last audit (threshold ${AUDIT_MAX_DAYS}d)`);
      }
    }
  }

  const auditedLines = state?.audited_lines && typeof state.audited_lines === "object" ? state.audited_lines : {};
  const checkDocRatio = (rel, limit) => {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) return;
    const lines = countLines(full);
    const softThreshold = Math.ceil(limit * AUDIT_BUDGET_RATIO);
    const hardThreshold = Math.ceil(limit * 0.9);
    if (lines < softThreshold) return;
    const prevAudited = auditedLines[rel];
    if (Number.isFinite(prevAudited) && lines <= prevAudited && lines < hardThreshold) return;
    reasons.push(`${rel} at ${lines}/${limit} lines (>=75%)`);
  };

  for (const [rel, limit] of [...Object.entries(REQUIRED_LINE_BUDGETS), ...Object.entries(OPTIONAL_LINE_BUDGETS)]) {
    checkDocRatio(rel, limit);
  }
  for (const sp of getModuleSpecs()) {
    checkDocRatio(sp.specRel, 80);
  }

  return reasons;
}

const MODULE_GROWTH_ROOTS = ["src", "packages", "apps", "app", "lib", "core", "cmd", "internal", "pkg", "server", "web", "api"];
const SOURCE_FILE_RE = /\.(?:[cm]?[jt]sx?|py|go|rs|java|kt|rb|php|cs|cpp|cc|c|h|hpp|swift|scala|vue|svelte)$/i;

function detectGrowthHints(specs, changes) {
  const hints = [];
  const agentsPath = path.join(ROOT, "AGENTS.md");
  const candidateModules = [];
  let hasAnyCodeFile = false;

  for (const codeRoot of MODULE_GROWTH_ROOTS) {
    const dir = path.join(ROOT, codeRoot);
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      if (entry.isDirectory()) {
        candidateModules.push(`${codeRoot}/${entry.name}`);
      } else if (entry.isFile() && SOURCE_FILE_RE.test(entry.name)) {
        hasAnyCodeFile = true;
      }
    }
  }
  if (!hasAnyCodeFile) {
    for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
      if (entry.isFile() && SOURCE_FILE_RE.test(entry.name)) {
        hasAnyCodeFile = true;
        break;
      }
    }
  }

  if (fs.existsSync(agentsPath)) {
    const text = fs.readFileSync(agentsPath, "utf8");
    const isTbd = /\(TBD|待首轮开发后自动补齐|auto-fill 1-sentence goal/i.test(text);
    if (isTbd && (candidateModules.length > 0 || hasAnyCodeFile || (changes && changes.size > 0))) {
      hints.push("AGENTS.md project summary is still TBD — auto-fill 1-sentence goal & stack.");
    }
  }

  if (specs.length === 0 && candidateModules.length >= 2) {
    hints.push(
      `Detected ${candidateModules.length} code modules without specs (${candidateModules.slice(0, 6).join(", ")}) — propose creating docs/specs/<mod>.md on demand.`
    );
  }
  return hints;
}

function runDiff() {
  const inGit = isGitRepo();
  const branch = inGit ? getGitBranch() : null;
  const porcelainRaw = inGit ? runGit(["status", "--porcelain", "-uall"], { trim: false }) : null;
  const dirtyMap = inGit ? parsePorcelain(porcelainRaw) : new Map();
  const state = loadWatermark();
  const trailerInfo = inGit ? findLastGitWrapTrailer() : null;
  const gitAuditInfo = inGit ? findGitAuditBaseline() : null;

  let mode = "baseline";
  let sinceLabel = "no prior wrap watermark";
  let changes = new Map();

  if (inGit) {
    let baseSha = null;
    const localValidAncestor = Boolean(state?.git_head && isGitAncestor(state.git_head));
    const trailerValidAncestor = Boolean(trailerInfo && isGitAncestor(trailerInfo.sha));

    if (localValidAncestor && trailerValidAncestor) {
      if (state.git_head !== trailerInfo.sha && isGitAncestor(state.git_head, trailerInfo.sha)) {
        mode = "git-trailer";
        baseSha = trailerInfo.sha;
        sinceLabel = `${baseSha.slice(0, 7)} (${trailerInfo.date || "newer Frond-Wrap trailer"})`;
      } else {
        mode = "git";
        baseSha = state.git_head;
        sinceLabel = `${baseSha.slice(0, 7)} (${state.wrapped_at || "local watermark"})`;
      }
    } else if (localValidAncestor) {
      mode = "git";
      baseSha = state.git_head;
      sinceLabel = `${baseSha.slice(0, 7)} (${state.wrapped_at || "local watermark"})`;
    } else if (trailerValidAncestor) {
      mode = "git-trailer";
      baseSha = trailerInfo.sha;
      sinceLabel = `${baseSha.slice(0, 7)} (${trailerInfo.date || "Frond-Wrap trailer"})`;
    } else if (state?.git_head && isValidGitCommit(state.git_head)) {
      const mergeBase = runGit(["merge-base", state.git_head, "HEAD"]);
      if (mergeBase && isValidGitCommit(mergeBase)) {
        mode = "git-merge-base";
        baseSha = mergeBase;
        sinceLabel = `${baseSha.slice(0, 7)} (branch merge-base from diverged local watermark)`;
      }
    }

    if (baseSha) {
      const committedRaw = runGit(["diff", "--name-status", `${baseSha}..HEAD`]);
      changes = parseNameStatus(committedRaw);
      for (const [k, v] of dirtyMap.entries()) {
        changes.set(k, v);
      }
    } else if (state?.files && typeof state.files === "object") {
      mode = "hash";
      sinceLabel = state.wrapped_at || "last wrap";
      changes = diffHashMaps(state.files, computeWorkspaceHashes());
    } else {
      mode = "baseline";
      changes = dirtyMap;
    }
  } else if (state?.files && typeof state.files === "object") {
    mode = "hash";
    sinceLabel = state.wrapped_at || "last wrap";
    changes = diffHashMaps(state.files, computeWorkspaceHashes());
  }

  const specs = getModuleSpecs();
  const affectedSpecs = new Set();
  for (const rel of changes.keys()) {
    for (const sp of specs) {
      if (rel === sp.specRel || (sp.paths.length > 0 && matchesAnyGlob(rel, sp.paths))) {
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

  // Pending parallel-safe inbox notes
  const inboxDir = path.join(ROOT, "tasks", "inbox");
  const inboxNotes = fs.existsSync(inboxDir)
    ? fs.readdirSync(inboxDir).filter((f) => f.endsWith(".md")).sort()
    : [];
  if (inboxNotes.length === 0) {
    console.log("  Pending inbox notes (0): (none)");
  } else {
    console.log(`  Pending inbox notes (${inboxNotes.length}):`);
    for (const f of inboxNotes) {
      console.log(`    tasks/inbox/${f}`);
    }
  }

  // Active task cards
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

  // Audit status (triggers deep Reset-Audit inside /wrap automatically)
  const auditReasons = computeAuditSignals(state, gitAuditInfo);
  if (auditReasons.length > 0) {
    console.log(
      `  Audit status: AUDIT DUE (${auditReasons.join("; ")}) — include a Reset-Audit table (Retire / Promote-to-Test / Keep) for user approval.`
    );
  } else {
    console.log("  Audit status: OK (light wrap hygiene only)");
  }

  // Progressive growth hints
  for (const hint of detectGrowthHints(specs, changes)) {
    console.log(`  Growth hint: ${hint}`);
  }
}

function findExecutableInPath(cmdName) {
  const pathEnv = process.env.PATH || "";
  const dirs = pathEnv.split(path.delimiter).filter(Boolean);
  const isWin = process.platform === "win32";
  const exts = isWin
    ? (process.env.PATHEXT || ".EXE;.CMD;.BAT;.COM")
        .split(";")
        .map((e) => e.toLowerCase())
        .filter(Boolean)
    : [""];

  for (const dir of dirs) {
    for (const ext of exts) {
      const candidate = path.join(dir, `${cmdName}${ext}`);
      try {
        const stat = fs.statSync(candidate);
        if (stat.isFile()) {
          if (isWin || (stat.mode & 0o111) !== 0) return candidate;
        }
      } catch {
        // continue
      }
    }
  }
  return null;
}

function runDetectReviewers() {
  const found = [];
  for (const cli of KNOWN_REVIEWER_CLIS) {
    const resolved = findExecutableInPath(cli.name);
    if (resolved) {
      found.push({ ...cli, path: resolved });
    }
  }
  if (found.length === 0) {
    console.log("FROND REVIEWERS DETECTED (0): none installed in PATH (use default fresh read-only subagent).");
    return;
  }
  console.log(`FROND REVIEWERS DETECTED (${found.length}):`);
  for (const item of found) {
    console.log(`  - ${item.name} (${item.vendor}): ${item.command}`);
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
      .filter((s) => s.paths.length > 0 && matchesAnyGlob(rel, s.paths))
      .sort((a, b) => (b.codePrefix?.length || 0) - (a.codePrefix?.length || 0));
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

    const scopeLabel = matched.codePrefix || matched.paths[0];
    const out = {
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        additionalContext:
          `frond hint: Editing under \`${scopeLabel}\`. ` +
          `Make sure you have checked \`${matched.specRel}\` for module invariants, gotchas, and verification.`,
      },
    };
    process.stdout.write(`${JSON.stringify(out)}\n`);
  } catch {
    // Guaranteed zero side effects: never fail or block on hook errors.
  }
  process.exit(0);
}

function newestMtimeMs(targetPath) {
  const stat = fs.statSync(targetPath);
  let newest = stat.mtimeMs;
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
      const childNewest = newestMtimeMs(path.join(targetPath, entry.name));
      if (childNewest > newest) newest = childNewest;
    }
  }
  return newest;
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

function runGc({ gcAll = false } = {}) {
  const removed = [];
  const preserved = [];
  const graceMs = gcAll ? 0 : GC_GRACE_MINS * 60 * 1000;
  const now = Date.now();

  const scratchDir = path.join(ROOT, "scratch");
  if (fs.existsSync(scratchDir)) {
    for (const entry of fs.readdirSync(scratchDir)) {
      const target = path.join(scratchDir, entry);
      if (graceMs > 0) {
        try {
          const ageMs = now - newestMtimeMs(target);
          if (ageMs < graceMs) {
            preserved.push(`scratch/${entry}`);
            continue;
          }
        } catch {
          // if unreadable, skip safely
          continue;
        }
      }
      fs.rmSync(target, { recursive: true, force: true });
      removed.push(`scratch/${entry}`);
    }
    if (preserved.length === 0) {
      try {
        fs.rmdirSync(scratchDir);
      } catch {
        // ignore if non-empty or locked
      }
    }
  }

  removeCacheDirs(ROOT, removed);

  if (removed.length > 0) {
    const preview = removed.slice(0, 10).join(", ");
    const suffix = removed.length > 10 ? " ..." : "";
    console.log(`GC CLEANED ${removed.length} item(s): ${preview}${suffix}`);
  } else {
    console.log("GC CLEAN: no stale scratch/ or cache items to remove.");
  }
  if (preserved.length > 0) {
    console.log(
      `GC PRESERVED ${preserved.length} active scratch item(s) (<${GC_GRACE_MINS}m old; pass --gc-all to force wipe): ${preserved.slice(0, 5).join(", ")}`
    );
  }
}

function countLines(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  if (text.length === 0) return 0;
  return text.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n").length;
}

function checkLineBudgets(errors) {
  for (const [rel, limit] of Object.entries(REQUIRED_LINE_BUDGETS)) {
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

  for (const [rel, limit] of Object.entries(OPTIONAL_LINE_BUDGETS)) {
    const full = path.join(ROOT, rel);
    if (!fs.existsSync(full)) continue;
    const lines = countLines(full);
    if (lines > limit) {
      errors.push(
        `[CONTEXT_BUDGET] \`${rel}\` has ${lines} lines (limit ${limit}). ` +
          "Compact this optional context doc to stay within budget."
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
      if (lines > MANAGED_SKILL_LINE_LIMIT) {
        errors.push(
          `[CONTEXT_BUDGET] \`.agents/skills/${entry.name}/SKILL.md\` has ${lines} lines (limit ${MANAGED_SKILL_LINE_LIMIT}).`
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
          "Run `/frond-prune` to distill completed cards to `tasks/history.jsonl` and delete them."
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
          "Move throwaway demos into `scratch/` or delete them; run `node scripts/check_context.mjs --gc --gc-all`."
      );
    }
  }
}

function shouldSkipPointer(ref) {
  if (/[<>*]|YYYY|NNNN/.test(ref)) return true;
  if (OPTIONAL_GLOBAL_REFS.has(ref)) return true;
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
    path.join(ROOT, "docs", "principles.md"),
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
    path.join(ROOT, "docs", "principles.md"),
  ];

  for (const sub of ["docs/specs", "docs/adr", "tasks/active"]) {
    const dir = path.join(ROOT, sub);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith(".md")) docsToScan.push(path.join(dir, f));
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
    /`((?:[A-Za-z0-9_.-]+\/)+[A-Za-z0-9_.-]+\.(?:md|mjs|js|ts|tsx|jsx|py|go|rs|java|json|jsonl|toml|ya?ml|sh)|(?:\.agents|\.pi|\.claude|\.cursor|docs|tasks|scripts|src|lib|app|apps|packages|cmd|internal|pkg|server|web|api|tests|test|scratch|config|configs|bin|core|skills|examples)\/[A-Za-z0-9_./-]*|(?:AGENTS|CLAUDE|GLOSSARY|README)\.md)`/g;

  for (const doc of docsToScan) {
    if (!fs.existsSync(doc)) continue;
    const text = fs.readFileSync(doc, "utf8").replace(/\r\n/g, "\n");
    const relDoc = toPosix(path.relative(ROOT, doc));
    for (const line of text.split("\n")) {
      // Skip explicit negative/prohibition prose (e.g. "Never import `src/old/foo.ts`"),
      // stripping `[why: ...]` provenance first so `[why: avoid ...]` never masks real dead links.
      const proseOutsideTicks = line.replace(/\[why:[^\]]*\]/gi, "").replace(/`[^`]*`/g, "");
      if (NEGATIVE_PROSE_RE.test(proseOutsideTicks)) continue;

      for (const match of line.matchAll(pathRe)) {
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
  }

  for (const sp of getModuleSpecs()) {
    if (!agentsText.includes(sp.specRel)) {
      errors.push(
        `[ORPHAN_SPEC] \`${sp.specRel}\` is not indexed in \`AGENTS.md\`. ` +
          "Add it to the module index in `AGENTS.md` or remove the unused file."
      );
    }

    if (sp.isProduction && sp.paths.length > 0) {
      for (const pat of sp.paths) {
        const staticPrefix = staticPrefixFromGlob(pat);
        if (!staticPrefix) continue;
        const topDir = staticPrefix.split("/")[0];
        if (fs.existsSync(path.join(ROOT, topDir)) && !fs.existsSync(path.join(ROOT, staticPrefix))) {
          errors.push(
            `[STALE_SPEC_PATH] \`${sp.specRel}\` declares status=production for \`${staticPrefix}/\`, which does not exist. ` +
              "Update the spec's `paths:` frontmatter/status or remove the obsolete module doc."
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

  if (args.has("--detect-reviewers")) {
    runDetectReviewers();
    return;
  }

  if (args.has("--sync-rules")) {
    syncNativeRules();
  }

  if (args.has("--gc") || args.has("--gc-all")) {
    runGc({ gcAll: args.has("--gc-all") });
  }

  if (args.has("--diff")) {
    runDiff();
    return;
  }

  const allowUnfilled = args.has("--allow-unfilled");
  const strictRoot = args.has("--strict-root");
  const markWrapped = args.has("--mark-pruned") || args.has("--mark-wrapped");
  const markAudited = args.has("--mark-audited");

  if (markWrapped && !args.has("--sync-rules")) {
    syncNativeRules({ quiet: true });
  }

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
    const info = saveWatermark({ markAudited });
    console.log(
      `FROND WATERMARK UPDATED (mode=${info.mode}, tracked=${info.count} files, wraps_since_audit=${info.wrapsSinceAudit}).`
    );
  }
}

main();
