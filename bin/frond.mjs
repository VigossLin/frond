#!/usr/bin/env node
/**
 * frond standalone CLI (v0.3).
 *
 * Commands:
 *   frond init    [dir] [--lang en|zh] [--modules a,b] [--name proj] [--full] [--force]  (auto-detects new / adopt / upgrade)
 *   frond upgrade [dir] [--lang en|zh]                                                   (explicit in-place engine & skill upgrade)
 *   frond adopt   [dir] [--lang en|zh] [--modules a,b] [--name proj] [--full] [--force]  (backward-compatible alias)
 */

import path from "node:path";
import { runScaffold } from "../core/scaffold.mjs";

function printHelp() {
  console.log(`frond - Minimalist context & memory management kit for coding agents

Usage:
  frond init    [dir] [--lang en|zh] [--modules a,b] [--name proj] [--full] [--force]
  frond upgrade [dir] [--lang en|zh]
  frond adopt   [dir] [--lang en|zh] [--modules a,b] [--name proj] [--full] [--force]

Notes:
  - \`frond init\` auto-detects workspace state (new sprout / existing codebase / upgrade).
  - Pass \`--modules a,b\` or \`--full\` only when you want upfront module specs or optional docs.

Examples:
  frond init . --lang en
  frond init . --lang zh --modules api,storage --name linkshort
  frond upgrade .`);
}

const [cmd, ...rest] = process.argv.slice(2);

if (!cmd || cmd === "-h" || cmd === "--help") {
  printHelp();
  process.exit(0);
}

if (!["init", "adopt", "upgrade"].includes(cmd)) {
  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

let targetDir = ".";
let lang = "en";
let modules = [];
let projectName = "";
let full = false;
let force = false;

for (let i = 0; i < rest.length; i += 1) {
  const arg = rest[i];
  if (arg === "--lang" && i + 1 < rest.length) {
    lang = rest[++i].toLowerCase();
  } else if (arg === "--modules" && i + 1 < rest.length) {
    modules = rest[++i].split(",").map((s) => s.trim()).filter(Boolean);
  } else if (arg === "--name" && i + 1 < rest.length) {
    projectName = rest[++i];
  } else if (arg === "--full") {
    full = true;
  } else if (arg === "--force") {
    force = true;
  } else if (arg && !arg.startsWith("-")) {
    targetDir = arg;
  }
}

const resolvedMode = cmd === "init" ? "auto" : cmd;
const report = runScaffold({ targetDir, mode: resolvedMode, lang, modules, projectName, full, force });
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
