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
  <img src="https://img.shields.io/badge/Storage-Pure%20Git%20Markdown-f97316?style=flat-square&logo=git&logoColor=white" alt="Pure Git Markdown" />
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

- **跨会话、跨 Agent、跨设备记忆同步**：纯 Git Markdown 存储，单项目下任意会话、任意 Agent 与多台设备无缝共享和同步上下文，无本地数据库或后台服务负担。
- **渐进式披露，节省 Token**：如蕨叶（frond）般以纤细主脉 `AGENTS.md` 索引全局，每次任务仅按需展开相关模块的文档，避免一次性通读整仓。
- **任务追踪与一键归档清理**：记录进行中的任务状态，验收后一键清理临时文件、同步模块现状并将旧任务归档删卡，防止项目文档无限膨胀。
- **极致轻量与克制**：借鉴 OpenSpec 核心思想并做大幅精简，内置固定结构的中英文双语模板，不同模型初始化产出一致。
- **兼容主流生态，不绑架开发习惯**：原生适配 Codex、Claude Code、Antigravity、OpenCode、Cursor、Gemini CLI、Pi 等常见 Agent，平时照常自然语言开发。

---

## 30 秒快速上手

> [!NOTE]
> 环境要求：**Node.js >= 20**（跨 Windows / macOS / Linux，适用于 Python / TypeScript / Go / Rust / Java 等任意技术栈）。完整初始化后的仓库结构可直接查看 [`examples/sample-project/`](./examples/sample-project/)。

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
| 验收后一键收尾提交 | `/wrap` | `$wrap` | `/skill:wrap` |

</details>

### 第 2 步：在任意项目中初始化或接入

- **空白新项目**（默认英文模板；中文模板加 `--lang zh`）：
  ```text
  /frond-init            # 默认英文模板
  /frond-init --lang zh  # 中文模板
  ```
  Agent 会先简短确认项目目标、技术栈与首批模块，再由内置脚本落盘固定模板骨架、原地填充 `<!-- FILL: ... -->` 槽位，并跑通 `node scripts/check_context.mjs`。
- **存量老项目**（零覆盖、不改业务代码，自动扫描已有代码生成首版模块文档）：
  ```text
  /frond-adopt           # 默认英文（若老项目文档已是中文则自动沿用中文）
  /frond-adopt --lang zh # 显式指定中文模板
  ```
- **验收后一键收尾**（基于仓库实际状态扫描：单任务完成随时跑，或多个并行会话结束后一次性跑均可）：
  ```text
  /wrap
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

### 1. 任务做多了以后，旧文档会污染搜索与上下文
把已完成任务堆在 `archive/` 目录或不断追加长日志，几个月后全仓检索满屏过时噪音。`frond` 只保留最多 3 张活跃任务卡；结项时把有效结论合入对应模块文档，往冷台账 `tasks/history.jsonl` 写 1 行带 `[NNNN]` Git 锚点的记录，并**直接删除旧任务卡**（完整历史由 Git 永久保存，随时 `git log --grep="[0001]"` 溯源）。

### 2. 文档太长浪费 Token，不写文档模型又容易瞎猜
几百行的 `AGENTS.md` 每轮对话都在消耗注意力；完全不写规范模型又只能凭印象猜测。`frond` 采用两层渐进式披露：根 `AGENTS.md`（≤ 80 行）只放总览与索引，各模块在 `docs/specs/<mod>.md`（≤ 80 行）里只记录当前现状，改哪个模块就只读哪个模块。

### 3. 临时 Demo 与调试脚本容易散落全仓
Agent 写的一次性 `demo_test.py`、`tmp_probe.js` 常遗留在根目录和 `src/` 里误导后续会话。`frond` 约定临时文件全部放入 `.gitignore` 的 `scratch/`，由零依赖脚本 `node scripts/check_context.mjs` 检查行数预算、根目录整洁、死链（含活跃任务卡）、已投产模块的过期路径与临时文件泄漏，并支持 `--gc` 一键清理。

### 4. 让模型现场自由发挥容易“千人千面”
不同强弱的模型从零编写规范，结构五花八门且容易漏条款。`frond` 内置锁定的中英文双套标准模板，先由确定性脚本铺好完整骨架，模型仅在 `<!-- FILL: ... -->` 槽位里填写真实项目信息，保证产出高度稳定。

---

## 技能参考

全部 3 个技能均声明 **`disable-model-invocation: true`**——平时**零常驻上下文消耗**，仅在你显式调用时触发：

| 技能 | 适用场景 | 参数 | 做什么 |
|---|---|---|---|
| [`frond-init`](./skills/frond-init/SKILL.md) | 空白新项目初始化 | `[--lang en\|zh]` *（默认 `en`）* | 落盘固定模板骨架 + 仅原地填充业务槽位 + 跑通守卫检查 |
| [`frond-adopt`](./skills/frond-adopt/SKILL.md) | 存量老项目接入 | `[--lang en\|zh]` *（默认 `en` 或沿用原语言）* | 只读扫描代码 + 零覆盖落盘（自动识别老项目根目录白名单）+ 生成模块现状文档 |
| [`wrap`](./skills/wrap/SKILL.md) | 验收后一键收尾 | *（无参数，基于仓库状态）* | 扫描真实改动（单任务或并行多会话后一次性跑均可）：清 `scratch/`、同步变动模块文档、更新快照或归档删卡、跑通检查与测试后自动 `git commit` |

---

## 本地开发与自测

模板与脚手架逻辑统一维护在 `core/`，同步生成自包含的 `skills/` 与 [`examples/sample-project/`](./examples/sample-project/)：

```bash
npm run sync   # 修改 core/ 后同步全部技能与示例脚本
npm test       # 运行端到端测试（同步一致性 / EN·ZH 零 AI 初始化 / 老项目接入 / 守卫红绿 / 示例校验）
```

License: [MIT](./LICENSE)
