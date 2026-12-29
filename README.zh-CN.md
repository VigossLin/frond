<div align="center">

<img src="./assets/logo.svg" width="96" height="96" alt="frond logo" />

# frond

**面向 Coding Agent 的极简上下文 / 记忆管理方案**

<p>
  <a href="./README.md"><img src="https://img.shields.io/badge/Language-English-6e7781?style=for-the-badge" alt="English" /></a>
  <a href="./README.zh-CN.md"><img src="https://img.shields.io/badge/语言-简体中文-0969da?style=for-the-badge" alt="简体中文" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Standard-Agent%20Skills-111827?style=flat-square" alt="Agent Skills Standard" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/Dependencies-0-0ea5e9?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Storage-Pure%20Markdown-f97316?style=flat-square" alt="Pure Markdown" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" /></a>
</p>

<p>
  <a href="#核心功能与特性">核心特性</a> ·
  <a href="#30-秒快速上手">快速上手</a> ·
  <a href="#为什么需要-frond">设计动机</a> ·
  <a href="#技能参考">技能清单</a>
</p>

</div>

---

## 核心功能与特性

- **跨会话、跨 Agent、跨设备记忆**：纯 Markdown 存在项目目录内，放进 Git 即自动同步给任意 Agent、团队与设备，脱离 Git 在普通文件夹里同样完整可用，无本地数据库或后台服务负担。
- **完整四步防腐烂记忆闭环**：启动加载纤细索引（`AGENTS.md` ≤ 80 行）→ 对话中即时落盘用户纠偏、偏好与踩坑 → 水位线驱动的 `/wrap` 随时消化上次整理以来的全部变动、提炼经验并主动删减矛盾旧规。
- **渐进式披露 + 零副作用编辑前提醒**：如蕨叶（frond）般以主脉索引全局，模块文档 `docs/specs/<mod>.md` 只写代码看不出来的原则、坑点与验证方式；默认静默配置零副作用的 Claude Code 编辑前提醒钩子（`.claude/settings.json`，永不拦截、每会话每模块仅提示 1 次）。
- **完全由 Agent 维护的任务记忆（无人工看板）**：跨会话任务以独立卡片存于 `tasks/active/`（最多 3 张，多会话并行零撞车）；结项时 `/wrap` 写 1 行冷摘要到 `tasks/history.jsonl` 并删卡。
- **兼容主流生态，不绑架开发习惯**：原生适配 Claude Code、Codex、Antigravity、OpenCode、Cursor、Gemini CLI、Pi 等常见 Agent，平时照常自然语言开发。

---

## 30 秒快速上手

> [!NOTE]
> 环境要求：**Node.js >= 20**（跨 Windows / macOS / Linux，适用于 Python / TypeScript / Go / Rust / Java 等任意技术栈）。完整初始化后的目录结构可直接查看 [`examples/sample-project/`](./examples/sample-project/)。

### 第 1 步：一键安装全部 3 个全局 Skill

遵循开放标准 **[Agent Skills (`agentskills.io`)](https://agentskills.io)**，一句命令全局安装：

```bash
npx skills@latest add VigossLin/frond -g
```

<details>
<summary><b>按指定 Agent 安装、更新或本地目录测试</b></summary>

```bash
# 仅安装到指定 Agent
npx skills@latest add VigossLin/frond -g -a claude-code -a codex -a opencode -a antigravity -a cursor

# 后续更新已安装的技能
npx skills@latest update

# 从本地克隆目录安装测试
npx skills@latest add ./path/to/frond -g
```

</details>

<details>
<summary><b>各主流 Coding Agent 的原生触发方式对照</b></summary>

所有工具运行同一套 `SKILL.md` 标准，仅触发前缀随各家原生习惯略有差异：

| 动作 | Claude Code / OpenCode / Antigravity / Cursor / Gemini CLI | Codex | Pi |
|---|---|---|---|
| 空白新项目初始化 | `/frond-init` | `$frond-init` | `/skill:frond-init` |
| 存量老项目接入 | `/frond-adopt` | `$frond-adopt` | `/skill:frond-adopt` |
| 记忆整理、清理与收尾 | `/wrap` | `$wrap` | `/skill:wrap` |

</details>

### 第 2 步：在任意项目中初始化或接入

- **空白新项目**（默认英文模板；中文模板加 `--lang zh`）：
  ```text
  /frond-init            # 默认英文模板
  /frond-init --lang zh  # 中文模板
  ```
  Agent 会先简短确认项目目标、技术栈与首批模块，再由内置脚本落盘固定模板骨架与零副作用提醒钩子、原地填充 `<!-- FILL: ... -->` 槽位，并跑通 `node scripts/check_context.mjs --mark-wrapped`。
- **存量老项目**（零覆盖、不改业务代码，自动扫描已有代码生成高信号模块文档）：
  ```text
  /frond-adopt           # 默认英文（若老项目文档已是中文则自动沿用中文）
  /frond-adopt --lang zh # 显式指定中文模板
  ```
- **随时整理记忆与收尾**（单任务完成、多个并行会话结束后一次性跑，或挂定时任务跑均可；加 `--no-commit` 可跳过 Git 提交）：
  ```text
  /wrap
  /wrap --no-commit
  ```

<details>
<summary><b>脱离 AI 的纯命令行初始化（可选）</b></summary>

```bash
npx github:VigossLin/frond init  <目标目录> --lang zh --modules api,storage --name my-app
npx github:VigossLin/frond adopt <目标目录> --lang zh --modules core,worker
```

</details>

---

## 为什么需要 frond

### 1. 没有水位线与主动瘦身，记忆会越攒越脏、互相打架
把旧任务堆进 `archive/` 或只增不删地记笔记，很快就会污染检索、充满过时矛盾规则。`frond` 在平时对话里随时将纠偏与偏好即时落盘，并用极轻的本地水位线（`tasks/.frond-state.json`，有 Git 结合提交历史，无 Git 靠纯文件指纹）记住上次整理状态——无论隔了多久、中间提交了多少次，跑一次 `/wrap` 就能零遗漏消化全部变动、消除矛盾并归档删卡。

### 2. 照抄代码摘要浪费 Token，只写“代码看不出来的真相”才提分
几百行的 `AGENTS.md` 或自动抄出来的函数清单每轮都在稀释模型注意力。`frond` 采用两层渐进式披露：根 `AGENTS.md`（≤ 80 行）放项目原则、个人偏好与索引，各模块 `docs/specs/<mod>.md`（≤ 80 行）只记录边界、红线、已知坑点与验证方式，改哪个模块就按需展开哪个模块。

### 3. 临时 Demo、未填占位符与死链容易悄悄污染目录
Agent 写的一次性 `demo_test.py`、`probe_api.js` 常遗留在项目里误导后续会话。`frond` 将临时文件隔离在 `.gitignore` 的 `scratch/`，由零依赖脚本 `node scripts/check_context.mjs` 守卫行数预算、未填槽位、死链（含具体源码与 ADR 路径）、已投产模块的过期路径与临时文件泄漏，并支持 `--gc` 清理与零副作用编辑前提醒。

### 4. 让模型现场自由发挥容易“千人千面”
不同强弱的模型从零编写规范，结构五花八门且容易漏条款。`frond` 内置锁定的中英文双套标准模板，先由确定性脚本铺好完整骨架，模型仅在 `<!-- FILL: ... -->` 槽位里填写真实项目信息，保证产出高度稳定。

---

## 技能参考

全部 3 个技能均声明 **`disable-model-invocation: true`**——平时**零常驻上下文消耗**，仅在你显式调用时触发：

| 技能 | 适用场景 | 参数 | 做什么 |
|---|---|---|---|
| [`frond-init`](./skills/frond-init/SKILL.md) | 空白新项目初始化 | `[--lang en\|zh]` *（默认 `en`）* | 落盘固定模板骨架与零副作用提醒钩子 + 原地填充槽位 + 初始化水位线并过守卫 |
| [`frond-adopt`](./skills/frond-adopt/SKILL.md) | 存量老项目接入 | `[--lang en\|zh]` *（默认 `en` 或沿用原语言）* | 只读扫描代码 + 零覆盖落盘 + 生成高信号模块规范（原则/坑点/验证） |
| [`wrap`](./skills/wrap/SKILL.md) | 随时记忆整理与收尾 | `[--no-commit]` | 水位线驱动（脱 Git 可用，单/多并行会话或定时均可）：清 `scratch/`、算上次整理以来的全部增量、提炼并主动裁剪矛盾记忆、核对 `tasks/active/` 删卡归档、过门禁推进水位线并自适应收尾 |

---

## 本地开发与自测

模板与脚手架逻辑统一维护在 `core/`，同步生成自包含的 `skills/` 与 [`examples/sample-project/`](./examples/sample-project/)：

```bash
npm run sync   # 修改 core/ 后同步全部技能与示例脚本
npm test       # 运行端到端测试（同步一致性 / EN·ZH 初始化与接入 / 守卫红绿 / Git 与无 Git 水位线 / 编辑前提醒钩子 / 示例校验）
```

License: [MIT](./LICENSE)
