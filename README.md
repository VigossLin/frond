# LiteSpec

面向 AI Coding Agent 的**零膨胀项目上下文、活模块事实库与一键收尾清理套件**。

借鉴 `OpenSpec` 的“活规格 + 临时变更分离”理念并结合 Anthropic / OpenAI 原生 `AGENTS.md` 规范做极致精简：**100% 纯 Git Markdown + 零依赖 Node 守卫脚本，无 SQLite、无本地后台服务，天生多设备 `git push/pull` 同步**，跨 Python / TypeScript / Go / Rust / Java 全栈通用。

---

## 核心解决什么问题？

1. **防上下文膨胀腐烂**：根 `AGENTS.md`（≤ 80 行）只做总纲与索引；每个模块维护 1 份活文档 `docs/specs/<mod>.md`（≤ 80 行），永远只记录“当前现状”；任务结项后往冷台账 `tasks/history.jsonl` 写 1 行带 `[NNNN]` Git 锚点的记录并**直接删除旧任务卡**（Git 永存历史）。
2. **严格渐进式披露**：改哪个模块就只读对应的 `docs/specs/<mod>.md`，不通读整仓。
3. **防临时 Demo 与测试垃圾污染**：所有一次性脚本、探针与调试输出强制隔离进 `.gitignore` 的 `scratch/`，由 `node scripts/check_context.mjs --gc` 一键清场。
4. **验收后零心智负担收尾**：平时正常用自然语言干活，验收后只敲一个 **`wrap`** 指令，自动清垃圾、同步事实库、交接或结项删卡、跑通校验与测试并自动 `git commit`。

---

## Quick Start（一键全局安装）

> 环境要求：本机已安装 **Node.js >= 20**。

### 1. 一键安装全部 3 个全局 Skill（推荐）

推送到 GitHub 后，在任意机器执行一句命令即可全局安装（支持 **Pi / Codex / Claude Code / Cursor / Gemini CLI / OpenCode** 等）：

```bash
# 从 GitHub 安装（把 <your-username> 替换为你的 GitHub 用户名）
npx skills add <your-username>/litespec -g
```

**本机上传前直接本地测试安装**：

```bash
npx skills add D:/Project/litespec -g
```

### 2. Pi 用户可选：挂载超短原生斜杠命令（`/litespec-init`、`/litespec-adopt`、`/wrap`）

通过 `npx skills add -g` 安装后，不同工具的调用方式如下：

| 场景 | Codex | Claude Code | Pi（默认） | Pi（装完下方 prompts 后） |
|---|---|---|---|---|
| 空白新项目初始化 | `$litespec-init` | `/litespec-init` | `/skill:litespec-init` | **`/litespec-init`** |
| 存量老项目接入 | `$litespec-adopt` | `/litespec-adopt` | `/skill:litespec-adopt` | **`/litespec-adopt`** |
| 验收后一键收尾提交 | `$wrap` | `/wrap` | `/skill:wrap` | **`/wrap`** |

如果你希望在 Pi 中直接敲短命令 `/litespec-init`、`/litespec-adopt`、`/wrap`（无需写 `/skill:`），额外执行一次：

```bash
# 本地直接执行（或上传后用 npx github:<your-username>/litespec pi-prompts）
node D:/Project/litespec/bin/litespec.mjs pi-prompts
```

*(安装完成后，在 T3 Code / Pi 中新开一个 Session 即可生效。)*

### 3. 脱离 AI 的纯确定性 CLI（可选）

如果只想先用脚本铺好机械底座（不调大模型）：

```bash
node D:/Project/litespec/bin/litespec.mjs init  <目标目录>   # 空白新项目
node D:/Project/litespec/bin/litespec.mjs adopt <目标目录>   # 存量老项目（不覆盖已有文件）
```

---

## 3 个内置指令说明

| 指令 | 适用场景 | 执行效果 |
|---|---|---|
| **`litespec-init`** | 空白 / 全新项目 | 运行内置确定性脚手架，结合你的一句话项目目标与技术栈，生成零占位符的 `AGENTS.md`、模块事实库骨架 `docs/specs/*.md`、`GLOSSARY.md`、`docs/architecture.md`、`.gitignore` 与项目级 `/wrap`，跑通 `node scripts/check_context.mjs` 并 `git init` |
| **`litespec-adopt`** | 存量老项目无痛接入 | 先只读扫描现有源码、构建配置与测试命令；以**零覆盖模式**落盘守卫脚本并自动将老项目合法根目录文件写入白名单；基于真实代码提炼首版 `docs/specs/*.md` 与精炼 `AGENTS.md`，绝不破坏业务代码 |
| **`wrap`** | 每次任务验收后收尾 | 单一零参数模式：清空 `scratch/` 与缓存 → 对照 `git diff` 精炼同步受影响的 `docs/specs/*.md` → 自动判断任务卡状态（未完更新底部快照；已验收则写 1 行带 `[NNNN]` 锚点的冷记录到 `tasks/history.jsonl` 并**删掉旧卡**）→ 跑通 `check_context.mjs` 与项目测试 → **全绿自动 `git commit`** |

---

## 目标项目落盘结构

```text
your-project/
├── AGENTS.md                       # 总纲 + 模块事实库索引 + LiteSpec 5 条规范（<= 80 行）
├── CLAUDE.md                       # 跨工具桥接（@AGENTS.md）
├── GLOSSARY.md                     # 统一领域词汇表与禁用同义词（<= 100 行）
├── docs/
│   ├── architecture.md             # 全局模块拓扑、Seam 总览与架构硬不变量（<= 80 行）
│   ├── specs/<module>.md           # 各模块活事实库（<= 80 行，永远只写当前现状）
│   └── adr/                        # 不可逆重大决策记录（按需创建，<= 50 行）
├── tasks/
│   ├── BOARD.md                    # 单屏工程看板（Active <= 3，滚动近 5 条完成）
│   ├── active/                     # 跨会话大任务的单文件卡（小改动免建卡，结项即删）
│   └── history.jsonl               # 冷历史台账（每结项任务 1 行 JSON，平时不读入上下文）
├── scratch/                        # 临时隔离区（.gitignore），一切一次性 Demo 只放这里
├── scripts/check_context.mjs       # 零依赖 Node 机械守卫（行数预算/死链/孤儿事实库/临时泄漏/+ --gc）
└── .agents/skills/wrap/ & .pi/prompts/wrap.md
```

---

## 本仓库二次开发与迭代

本仓库采用单一真相源管理：所有模板与脚手架逻辑维护在 `core/`，发布到 `skills/` 的三个自包含 Skill 由同步脚本一键生成。

```bash
# 1. 修改 core/ 下的模板或脚本后，同步到自包含 skills/
npm run sync

# 2. 跑完整端到端自测（绿地 init / 老项目 adopt / 临时泄漏红绿测试 / 同步一致性）
npm test
```
