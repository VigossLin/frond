#!/usr/bin/env node
/**
 * LiteSpec standalone CLI.
 *
 * Commands:
 *   litespec init [dir] [--force]    Scaffold LiteSpec deterministic files in a new project
 *   litespec adopt [dir] [--force]   Non-destructively scaffold LiteSpec into an existing project
 *   litespec pi-prompts [--force]    Install bare /litespec-init, /litespec-adopt, /wrap into ~/.pi/agent/prompts/
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { runScaffold } from "../core/scaffold.mjs";

const PI_PROMPTS = {
  "litespec-init.md": `---
description: 用 LiteSpec 零膨胀规范初始化空白新项目（生成 AGENTS.md、模块事实库与 /wrap）
argument-hint: "[项目简介与技术栈]"
---
请完整读取并严格执行全局 Skill \`~/.agents/skills/litespec-init/SKILL.md\` 中的全部步骤。
用户项目说明：\${@:-（未提供，请先简短询问项目目标、技术栈与核心模块）}
`,
  "litespec-adopt.md": `---
description: 为存量老项目无痛接入 LiteSpec（自动扫描代码生成模块事实库，不破坏现有文件）
argument-hint: "[关注模块或补充说明]"
---
请完整读取并严格执行全局 Skill \`~/.agents/skills/litespec-adopt/SKILL.md\` 中的全部步骤。
用户补充说明：\${@:-（无，自动扫描当前代码库并生成首版模块事实库）}
`,
  "wrap.md": `---
description: 任务验收后一键收尾：清 scratch/、同步模块事实库、交接或冷归档删卡、全绿自动 git commit
argument-hint: "[可选备注]"
---
请完整读取并严格执行 \`~/.agents/skills/wrap/SKILL.md\`（若项目内存在 \`.agents/skills/wrap/SKILL.md\` 则优先读取项目版）中的全部步骤。
用户补充备注：\${@:-（无）}
`,
};

function installPiPrompts(force) {
  const dir = path.join(os.homedir(), ".pi", "agent", "prompts");
  fs.mkdirSync(dir, { recursive: true });
  const created = [];
  const skipped = [];
  for (const [name, body] of Object.entries(PI_PROMPTS)) {
    const target = path.join(dir, name);
    if (fs.existsSync(target) && !force) {
      skipped.push(target);
      continue;
    }
    fs.writeFileSync(target, body, "utf8");
    created.push(target);
  }
  console.log(`Pi global prompts target: ${dir}`);
  if (created.length) console.log(`  installed: ${created.map((p) => path.basename(p)).join(", ")}`);
  if (skipped.length) console.log(`  skipped (use --force to overwrite): ${skipped.map((p) => path.basename(p)).join(", ")}`);
}

function printHelp() {
  console.log(`litespec - Zero-entropy context & living module fact-base kit

Usage:
  litespec init [dir] [--force]    Scaffold deterministic LiteSpec files in a new repo
  litespec adopt [dir] [--force]   Non-destructively scaffold LiteSpec into an existing repo
  litespec pi-prompts [--force]    Install bare /litespec-init, /litespec-adopt, /wrap for Pi CLI`);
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
} else if (cmd === "pi-prompts") {
  installPiPrompts(force);
} else {
  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exit(1);
}
