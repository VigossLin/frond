#!/usr/bin/env node
/**
 * LiteSpec standalone CLI.
 *
 * Commands:
 *   litespec init  [dir] [--lang en|zh] [--modules a,b] [--name proj] [--force]
 *   litespec adopt [dir] [--lang en|zh] [--modules a,b] [--name proj] [--force]
 */

import path from "node:path";
import { runScaffold } from "../core/scaffold.mjs";

function printHelp() {
  console.log(`litespec - Deterministic zero-entropy context & living module fact-base kit

Usage:
  litespec init  [dir] [--lang en|zh] [--modules a,b] [--name proj] [--force]
  litespec adopt [dir] [--lang en|zh] [--modules a,b] [--name proj] [--force]

Examples:
  litespec init . --lang en --modules api,storage --name linkshort
  litespec adopt . --lang zh --modules data,engine`);
}

const [cmd, ...rest] = process.argv.slice(2);

if (!cmd || cmd === "-h" || cmd === "--help") {
  printHelp();
  process.exit(0);
}

if (cmd !== "init" && cmd !== "adopt") {
  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}

let targetDir = ".";
let lang = "en";
let modules = ["core"];
let projectName = "";
let force = false;

for (let i = 0; i < rest.length; i += 1) {
  const arg = rest[i];
  if (arg === "--lang" && rest[i + 1]) {
    lang = rest[++i].toLowerCase();
  } else if (arg === "--modules" && rest[i + 1]) {
    modules = rest[++i].split(",").map((s) => s.trim()).filter(Boolean);
  } else if (arg === "--name" && rest[i + 1]) {
    projectName = rest[++i];
  } else if (arg === "--force") {
    force = true;
  } else if (!arg.startsWith("-")) {
    targetDir = arg;
  }
}

const report = runScaffold({ targetDir, mode: cmd, lang, modules, projectName, force });
const rel = (p) => path.relative(report.targetRoot, p).split(path.sep).join("/");
console.log(
  `LiteSpec scaffold complete (mode=${report.mode}, lang=${report.lang}, modules=[${report.modules.join(", ")}]) at ${report.targetRoot}`
);
if (report.created.length) console.log(`  created: ${report.created.map(rel).join(", ")}`);
if (report.updated.length) console.log(`  updated: ${report.updated.map(rel).join(", ")}`);
if (report.skipped.length) console.log(`  skipped: ${report.skipped.map(rel).join(", ")}`);
if (report.extraFiles.length || report.extraDirs.length) {
  console.log(
    `  whitelisted existing root entries: files=[${report.extraFiles.join(", ")}] dirs=[${report.extraDirs.join(", ")}]`
  );
}
