<div align="center">
<img src="./assets/logo.svg" width="88" height="88" alt="frond logo" />

# frond

**面向 Coding Agent 的轻量项目上下文管理方案**

<p>
  <a href="./README.md"><img src="https://img.shields.io/badge/Language-English-6e7781?style=for-the-badge" alt="English" /></a>
  <a href="./README.zh-CN.md"><img src="https://img.shields.io/badge/语言-简体中文-0969da?style=for-the-badge" alt="简体中文" /></a>
</p>
<p>
  <img src="https://img.shields.io/badge/Standard-Agent%20Skills-111827?style=flat-square" alt="Agent Skills" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/Dependencies-0-0ea5e9?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Storage-Pure%20Markdown-f97316?style=flat-square" alt="Pure Markdown" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT" /></a>
</p>
</div>

## 核心特点

- **极简轻量**：纯 Markdown 存储、零依赖，只有 3 个按需调用的命令，平时零上下文占用。
- **多 Agent 适配**：遵循开放 Agent Skills 标准，适配 Claude Code、Codex、Antigravity、Cursor、OpenCode、Gemini CLI 与 Pi。
- **本地与云端均可用**：无论无 Git 普通文件夹、本地多会话并行，还是云端定时任务都能无缝衔接。
- **自然生长、持续精简**：文档只在需要时按需长出，每条规则自带原因，定期清理过时内容。

## 快速上手

环境要求：**Node.js >= 20**（Windows / macOS / Linux，任意技术栈）。完整成熟项目范例见 [`examples/sample-project/`](./examples/sample-project/)。

```bash
npx skills@latest add VigossLin/frond -g
```

<details>
<summary><b>按指定 Agent 安装、更新与触发前缀</b></summary>

```bash
npx skills@latest add VigossLin/frond -g -a claude-code -a codex -a antigravity -a cursor -a opencode
npx skills@latest update
```

触发前缀：`/frond-init`（Claude Code / Antigravity / Cursor / OpenCode / Gemini CLI）· `$frond-init`（Codex）· `/skill:frond-init`（Pi）；`frond-review` 与 `frond-prune` 同理。

</details>

## 常见问题与解法

### #1：刚开新项目，不知道该怎么制定项目规范

项目刚起步时，往往不知道该先写哪些规范给 AI；而接手已有代码库时，又希望在不改动业务代码的前提下让 AI 快速摸清项目脉络。

**解法**：直接跑一遍 **`/frond-init`**（中文模板加 `--lang zh`）。0 提问自动识别当前目录：新项目建好极简起步骨架，老项目只读扫描无损接入，旧版 `frond` 原地升级并保留全部记忆。剩下的项目规范、偏好与模块说明，会在后续对话中自己慢慢长出来。

### #2：换个对话、换台电脑或换个 AI，又得重讲一遍背景

昨天刚纠正过 AI 的偏好和避坑点，今天开个新会话、换台设备，或同时开多个 Agent 并行干活，AI 又忘了，甚至并发改同一份文档互相打架。

**解法**：所有记忆以纯 Markdown 存在仓库里，模块注意事项随当前触及的文件自动生效，多会话笔记自动隔离不冲突。做完一轮任务或并行会话后，随时跑 **`/frond-prune`** 即可汇总本地、并发或云端的全部变动，并安全清理过期的临时草稿。

### #3：规则文件越积越厚，AI 越来越慢，却谁也不敢删

每次踩坑都往 `AGENTS.md` / `CLAUDE.md` 追加一条，几个月后膨胀到几百行、前后矛盾，但因为忘了当初为什么加，谁都不敢删。

**解法**：每条规则附一句简短来历，能写成自动测试的坑优先沉淀进代码而非文档。每次 **`/frond-prune`** 都会顺手清理矛盾旧规；达到一定周期或篇幅后（或随时跑 **`/frond-prune --audit`**），会自动列出「淘汰 / 转测试 / 保留」清单，由你确认瘦身。

### #4：聊了半小时的 AI 当局者迷，自己审自己查不出盲区

同一个 AI 刚写完方案或代码，带着思维惯性很难挑出真正的问题，往往顺着原思路敷衍过关。

**解法**：跑 **`/frond-review`**（也可指定文件如 `/frond-review docs/plan.md`，或在交代任务时约好“完工测试后跑 `/frond-review`”），拉起一个不看聊天记录、只读不改文件的空记忆评审员直接挑刺。想请电脑里另一家 AI 交叉审查，直接跑 **`/frond-review --cross`**，自动探测本机已装的 `codex` / `claude` / `gemini` / `agy`，无需额外配置。

## 命令速查

| 命令 | 适用场景 |
|---|---|
| [`/frond-init`](./skills/frond-init/SKILL.md) `[--lang en\|zh]` | 新项目极简起步、老项目只读接入或旧版原地升级 |
| [`/frond-review`](./skills/frond-review/SKILL.md) `[--cross\|<agent>] [目标]` | 对改动或方案做空记忆只读交叉审核（本机分身或跨 CLI） |
| [`/frond-prune`](./skills/frond-prune/SKILL.md) `[--audit] [--no-commit] [--gc-all]` | 汇总变动、同步规则、清理草稿与过时规则瘦身 |

<details>
<summary><b>脱离 AI 的命令行工具与本地开发测试</b></summary>

```bash
npx github:VigossLin/frond init <目标目录> --lang zh [--modules api,storage] [--name my-app]
npx github:VigossLin/frond upgrade <目标目录>
npm run sync && npm test
```

</details>

License: [MIT](./LICENSE)
