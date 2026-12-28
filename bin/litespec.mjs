#!/usr/bin/env node
/**
 * LiteSpec standalone CLI.
 *
 * Commands:
 *   litespec init [dir] [--force]    Scaffold LiteSpec deterministic files in a new project
 *   litespec adopt [dir] [--force]   Non-destructively scaffold LiteSpec into an existing project
 */

import path from "node:path";
import { runScaffold } from "../core/scaffold.mjs";

function printHelp() {
  console.log(`litespec - Zero-entropy context & living module fact-base kit

Usage:
  litespec init [dir] [--force]    Scaffold deterministic LiteSpec files in a new repo
  litespec adopt [dir] [--force]   Non-destructively scaffold LiteSpec into an existing repo`);
}

const [cmd, ...rest] = process.argv.slice(2);
const force = rest.includes("--force");
const targetDir = rest.find((a) => !a.startsWith("-")) || ".";

if (!cmd || cmd === "-h" || cmd === "--help") {
  printHelp();
  process.exit(0);
}

if (cmd === "init" || cmd === "adopt") {
  const report = runScaffold({ targetDir, mode: cmd, force });
  const rel = (p) => path.relative(report.targetRoot, p).split(path.sep).join("/");
  console.log(`LiteSpec scaffold complete (mode=${report.mode}) at ${report.targetRoot}`);
  if (report.created.length) console.log(`  created: ${report.created.map(rel).join(", ")}`);
  if (report.updated.length) console.log(`  updated: ${report.updated.map(rel).join(", ")}`);
  if (report.skipped.length) console.log(`  skipped: ${report.skipped.map(rel).join(", ")}`);
  if (report.extraFiles.length || report.extraDirs.length) {
    console.log(
      `  whitelisted existing root entries: files=[${report.extraFiles.join(", ")}] dirs=[${report.extraDirs.join(", ")}]`
    );
  }
} else {
  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}
