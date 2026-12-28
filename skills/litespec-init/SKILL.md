---
name: litespec-init
description: 用 LiteSpec 零膨胀上下文与模块事实库规范初始化空白新项目
disable-model-invocation: true
---

# 初始化空白新项目（LiteSpec Init）

本技能将当前空白/全新项目初始化为 **LiteSpec 零膨胀上下文体系**（`AGENTS.md` 索引 + `docs/specs/<mod>.md` 活事实库 + `tasks/` 冷热分离 + `scratch/` 临时隔离 + `/wrap` 一键收尾）。

## 执行步骤

1. **确认项目基本信息**：若用户未在消息中说明，用 1 次简短提问确认三件事：① 项目一句话目标；② 主要语言/技术栈；③ 首批 2–5 个核心模块名称。
2. **确定性落盘机械底座**：运行本技能目录内置脚本（解析相对本 `SKILL.md` 的路径）：
   ```bash
   node <skill-dir>/scripts/scaffold.mjs . --mode init
   ```
   该脚本会确定性写入 `scripts/check_context.mjs`、`CLAUDE.md`、`tasks/BOARD.md`、项目内 `.agents/skills/wrap/SKILL.md`、`.pi/prompts/wrap.md` 及 `.gitignore` 的 `scratch/` 规则。
3. **结合项目信息填实活文档（拒绝空占位符）**：
   - 补齐 `.gitignore` 中对应技术栈的常规忽略项（如 `node_modules/`、`.venv/`、`target/` 等）；
   - 按 `<skill-dir>/assets/spec-template.md` 为每个核心模块在 `docs/specs/<mod>.md` 创建精简事实库骨架（每份 ≤ 80 行，注明当前状态为 `规划中`）；
   - 编写 `GLOSSARY.md`（≤ 100 行，收录核心领域术语与 `_Avoid_` 禁用同义词，零实现细节）；
   - 编写 `docs/architecture.md`（≤ 80 行，全局模块拓扑、Seam 总览与架构硬不变量）；
   - 编写根目录 `AGENTS.md`（≤ 80 行）：项目概况、完整 `docs/specs/*.md` 模块事实库索引、5 条 LiteSpec 核心规范（检索按需加载、任务分级建卡、临时文件仅放 `scratch/`、事实库只写现状、验收后 `/wrap` 一键收尾自动提交）及项目测试命令。
4. **验证绿灯与初始化 Git**：
   - 运行 `node scripts/check_context.mjs --gc` 直至返回 `LITESPEC CONTEXT CHECK PASSED`；
   - 若当前目录尚非 Git 仓库，执行 `git init -b main`；汇报落盘清单，由用户决定是否立刻打初始 Commit。

**完成标准**：`node scripts/check_context.mjs` 全绿，所有核心模块均已在 `AGENTS.md` 索引并有对应 `docs/specs/<mod>.md`，无未填占位符。
