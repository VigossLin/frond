---
name: litespec-adopt
description: 为存量老项目无痛接入 LiteSpec（自动扫描代码提炼模块事实库，不破坏现有文件）
disable-model-invocation: true
---

# 存量老项目接入（LiteSpec Adopt）

本技能以**零破坏、只增不乱改业务代码**为前提，扫描已有代码库并接入 **LiteSpec 零膨胀上下文体系**。

## 执行步骤

1. **只读摸底现有代码库（先看代码，绝不凭空瞎猜）**：
   - 检查根目录配置文件（`package.json`、`pyproject.toml`、`Cargo.toml`、`go.mod`、`Makefile`、`README.md` 及已有 `AGENTS.md`/`CLAUDE.md`）；
   - 浏览顶层源码与测试目录结构，识别真实的 2–6 个核心业务/技术模块与现有测试/构建命令。
2. **无破坏确定性落盘**：运行本技能目录内置脚本（`adopt` 模式绝不覆盖任何已有文件，且会自动识别现有合法根目录文件/目录写入白名单）：
   ```bash
   node <skill-dir>/scripts/scaffold.mjs . --mode adopt
   ```
3. **基于真实代码提炼活文档**：
   - 若已存在 `AGENTS.md` 或 `CLAUDE.md`：保留其中真实有价值的约束与命令，精炼整合进根目录 `AGENTS.md`（≤ 80 行，加入模块事实库索引与 LiteSpec 5 条规范）；若已有自定义 `CLAUDE.md`，合并其有效内容至 `AGENTS.md` 后改为 `@AGENTS.md` 桥接（征得用户确认，或无冲突时直接整合）；
   - 按 `<skill-dir>/assets/spec-template.md` 为每个真实模块编写 `docs/specs/<mod>.md`（每份 ≤ 80 行）：全部基于刚才实际读到的代码接口、依赖与测试命令，标注准确状态（`已投产`/`开发中`），不捏造不存在的接口；
   - 编写精简 `docs/architecture.md`（≤ 80 行）与 `GLOSSARY.md`（≤ 100 行，提炼代码里真实存在的领域词汇）。
4. **验收门禁**：
   - 运行 `node scripts/check_context.mjs`，若因老项目特有的根目录配置或合法文件报错，将其加入 `scripts/check_context.mjs` 顶部的 `PROJECT_EXTRA_ROOT_FILES` / `PROJECT_EXTRA_ROOT_DIRS`（绝不把真正的临时垃圾加入白名单，发现垃圾请向用户列出）；
   - 确认未改动任何现有业务源码且现有测试不受影响。

**完成标准**：`node scripts/check_context.mjs` 全绿，零业务代码被破坏，所有模块事实库均与当前代码真实状态一致。
