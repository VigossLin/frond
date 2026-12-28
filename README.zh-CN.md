<div align="center">

# LiteSpec

**面向 AI Coding Agent 的零膨胀项目上下文、活模块事实库与一键收尾套件。**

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
  <a href="#30-秒快速上手">快速上手</a> ·
  <a href="#如何指定语言---lang">语言指定</a> ·
  <a href="#为什么需要-litespec">设计动机</a> ·
  <a href="#安装后项目长什么样">完整示例</a> ·
  <a href="#技能参考">技能清单</a>
</p>

</div>

---

重型规格框架（Spec-Kit、BMAD、原版 OpenSpec）容易接管你的全部开发流程并堆积海量归档 Markdown；本地记忆服务（SQLite / 后台 Daemon）又会把项目记忆锁在单机环境、脱离 Git 难以多设备协同。

**LiteSpec** 保持极致克制：**100% 纯 Git 锁定双语模板 + 零依赖 Node 守卫脚本**。不绑架你的日常开发习惯，平时照常自然语言写代码；无论用强模型还是弱模型，产出结构 100% 稳定一致，且迭代上千个任务后上下文依然干净不腐烂。

---

## 30 秒快速上手

> [!NOTE]
> 环境要求：**Node.js >= 20**（跨 Windows / macOS / Linux，跨 Python / TypeScript / Go / Rust / Java 全栈通用）。

### 第 1 步：一键安装全部 3 个全局 Skill

遵循开放标准 **[Agent Skills (`agentskills.io`)](https://agentskills.io)**，一句命令统一适配 **Claude Code、Codex、OpenCode、Antigravity、Cursor、Gemini CLI、GitHub Copilot、Pi、Windsurf、Zed** 等全部主流 Coding Agent：

```bash
npx skills@latest add VigossLin/litespec -g
```

<details>
<summary><b>按指定 Agent 安装、更新或本地目录测试</b></summary>

```bash
# 仅安装到指定 Agent
npx skills@latest add VigossLin/litespec -g -a claude-code -a codex -a opencode -a antigravity -a cursor

# 后续更新已安装的技能
npx skills@latest update

# 从本地克隆目录安装测试
npx skills@latest add ./path/to/litespec -g
```

</details>

<details>
<summary><b>各主流 Coding Agent 的原生触发方式对照</b></summary>

所有工具运行同一套 `SKILL.md` 开放标准，仅命令前缀随各家原生习惯略有差异：

| 动作 | Claude Code / OpenCode / Antigravity / Cursor / Gemini CLI | Codex | Pi |
|---|---|---|---|
| 空白新项目初始化 | `/litespec-init` | `$litespec-init` | `/skill:litespec-init` |
| 存量老项目接入 | `/litespec-adopt` | `$litespec-adopt` | `/skill:litespec-adopt` |
| 验收后一键收尾提交 | `/wrap` | `$wrap` | `/skill:wrap` |

</details>

### 第 2 步：在任意项目中执行初始化或接入

- **空白新项目（纯初始化，直接敲命令即可）**：
  ```text
  /litespec-init            # 默认英文锁定模板
  /litespec-init --lang zh  # 中文锁定模板
  ```
  Agent 会简短确认 3 个信息（项目目标、技术栈、首批 2–5 个核心模块），先由确定性脚本落盘锁定模板骨架，再严格原地填充 `<!-- FILL: ... -->` 槽位并跑通 `node scripts/check_context.mjs`。
- **存量老项目（零覆盖，不碰业务代码）**：
  ```text
  /litespec-adopt           # 默认英文（若老项目文档已是中文则自动沿用中文）
  /litespec-adopt --lang zh # 显式指定中文锁定模板
  ```
- **每次任务验收完成后收尾**：
  ```text
  /wrap
  ```

---

## 如何指定语言（`--lang`）

LiteSpec 在单仓内内置了人工打磨、结构完全锁死的 **英文（`en`）** 与 **简体中文（`zh`）** 两套确定性模板——**不让 AI 自由发挥文档结构**，确保弱模型和强模型初始化出来的工程骨架完全一致。

| 命令写法 | 使用的锁定模板 | 具体行为 |
|---|---|---|
| `/litespec-init` | **英文（默认 `en`）** | 落盘英文锁定骨架；若未附带项目描述，会先用英文简短询问目标、技术栈与模块再填空 |
| `/litespec-init --lang zh` | **简体中文（`zh`）** | 落盘中文锁定骨架；用中文确认项目信息，并生成全套中文 `AGENTS.md`、`docs/specs/*.md`、`GLOSSARY.md` |
| `/litespec-init --lang en` | **英文（`en`）** | 显式强制使用英文模板（即使你平时用中文和 AI 对话） |
| `/litespec-adopt` | **默认英文** *（老项目已有中文文档时自动跟中文）* | 无损扫描代码；可加 `--lang zh` 或 `--lang en` 强制指定 |
| `/wrap` | **自动跟随仓库现有语言** | 无需传参，自动按当前仓库 `AGENTS.md` / `docs/specs/*.md` 的语言更新文档和写 Commit |

> [!TIP]
> **脱离 AI 的纯确定性 CLI**：不想调大模型也可以直接用命令行一键落盘整套锁定模板，刚生成完即可直接通过 `node scripts/check_context.mjs`：
> ```bash
> npx github:VigossLin/litespec init  <目标目录> --lang zh --modules api,storage --name linkshort
> npx github:VigossLin/litespec init  <目标目录> --lang en --modules api,storage --name linkshort
> npx github:VigossLin/litespec adopt <目标目录> --lang zh --modules core,worker
> ```

---

## 为什么需要 LiteSpec

### 1. 做完几百个任务后，历史文档把上下文和搜索全污染了
- **问题**：把已完成任务堆在 `archive/` 目录或不断追加长日志，几个月后 `grep`/`glob` 满屏过时噪音，Agent 注意力被严重稀释（Context Rot）。
- **解法**：**热区极简 + 冷账一行 + 结项删卡**。活跃任务卡最多 3 张，结项时把持久结论合入模块事实库，向冷文件 `tasks/history.jsonl` 写 1 行带 `git_tag: "[NNNN]"` 锚点的 JSON，**直接删除旧任务卡**（完整版本由 Git 永久保存，随时 `git log --grep="[0001]"` 溯源）。

### 2. 文档太厚每轮都烧 Token，不写文档模型又瞎猜
- **问题**：几百行的 `AGENTS.md` 拖慢每一轮推理；完全不写规范模型又靠预训练记忆胡乱发挥。
- **解法**：**严格两层渐进式披露**。根 `AGENTS.md`（≤ 80 行）只做压缩总图；每个模块维护 1 份活事实库 `docs/specs/<mod>.md`（≤ 80 行，**只写当前现状**）。改 `api` 只读 `docs/specs/api.md`，绝不碰无关模块。

### 3. 临时 Demo 与调试脚本散落全仓
- **问题**：Agent 顺手写的 `demo_test.py`、`tmp_probe.js`、`debug.csv` 散落根目录和 `src/`，过两周谁也不敢删。
- **解法**：**`scratch/` 临时隔离区（`.gitignore`）+ 机械拦截**。一切一次性探针只允许写进 `scratch/`；零依赖 `node scripts/check_context.mjs` 机械检查行数预算、根目录白名单、临时文件名泄漏、零死链与孤儿事实库，并支持 `--gc` 毫秒级清场。

### 4. 让大模型现场从零生成规范，必然“千人千面”
- **问题**：不同模型自由发挥写出来的 `AGENTS.md` 格式五花八门，经常漏掉关键规则或写超预算。
- **解法**：**确定性锁定骨架 + AI 仅原地填槽位**。先由 `scaffold.mjs` 原样落盘标准骨架与 5 条 LiteSpec 铁律，模型只被允许替换 `<!-- FILL: ... -->` 业务槽位，彻底保证跨模型一致性。

---

## 安装后项目长什么样

仓库内置了一份完整的示例项目 **[`examples/sample-project/`](./examples/sample-project/)**（一个已初始化并经历过 `[0001]` 结项、`[0002]` 进行中的短链服务），可直接点开查看或运行守卫脚本：

```bash
node examples/sample-project/scripts/check_context.mjs
```

```text
examples/sample-project/
├── AGENTS.md                           # 总纲 + 索引 + LiteSpec 5 条规范（<= 80 行）
├── CLAUDE.md                           # 跨工具桥接（@AGENTS.md）
├── GLOSSARY.md                         # 统一领域词汇表与禁用同义词
├── docs/
│   ├── architecture.md                 # 全局模块拓扑、Seam 与架构硬不变量
│   ├── specs/                          # ★ 模块活事实库（永远只写当前现状，每份 <= 80 行）
│   │   ├── api.md                      #   HTTP 路由、校验约束、依赖与测试命令
│   │   └── storage.md                  #   LinkStore Seam、适配器、坑点与测试命令
│   └── adr/
│       └── 0001-sqlite-for-local-state.md  # 不可逆架构权衡记录（<= 50 行）
├── tasks/
│   ├── BOARD.md                        # 单屏看板（Active <= 3，滚动近 5 条完成）
│   ├── active/
│   │   └── 0002-rate-limit.md          # 进行中的单文件任务卡（结项即删）
│   └── history.jsonl                   # 冷归档台账（每结项任务 1 行 JSON，平时不读）
├── scripts/
│   └── check_context.mjs               # 零依赖 Node 机械守卫（预算/白名单/死链/孤儿/临时泄漏/+ --gc）
├── .agents/skills/wrap/SKILL.md        # 项目内自带通用 wrap Skill（队友未装全局也能用）
└── .gitignore                          # 已写入 scratch/ 临时隔离区
```

<details>
<summary><b>查看演示：敲下 <code>/wrap</code> 后会自动发生什么？</b></summary>

1. 执行 `node scripts/check_context.mjs --gc`，清空 `scratch/` 与缓存；
2. 对照 `git diff`，仅在模块接口/约束/测试命令变化时精炼更新对应的 `docs/specs/<mod>.md`；
3. 自动判断任务卡状态：
   - **免建卡小改动** → 跳过任务卡；
   - **活跃卡未做完** → 覆盖更新底部“当前快照与下次第一步”；
   - **活跃卡已全过验收** → 往 `tasks/history.jsonl` 追加 1 行带 `git_tag: "[0002]"` 的 JSON、更新 `tasks/BOARD.md`（仅留近 5 条）、**删除 `tasks/active/0002-rate-limit.md`**；
4. 跑通 `node scripts/check_context.mjs` 与项目测试命令；
5. 全绿后自动执行 `git add -A && git commit -m "[0002] ..."` 并输出 Commit Hash 与收尾摘要（任一红灯则拒提交）。

</details>

---

## 技能参考

全部 3 个技能均声明 **`disable-model-invocation: true`**（仅由用户显式唤起，平时**零常驻上下文消耗**，绝不误触发）：

| 技能目录 | 适用场景 | 参数 | 核心机制 |
|---|---|---|---|
| [`skills/litespec-init`](./skills/litespec-init/SKILL.md) | 空白新项目初始化 | `[--lang en\|zh]` *（默认 `en`）* | 落盘锁定模板骨架 + 仅原地填充 `<!-- FILL: ... -->` 业务槽位 + 跑通守卫校验 |
| [`skills/litespec-adopt`](./skills/litespec-adopt/SKILL.md) | 存量老项目接入 | `[--lang en\|zh]` *（默认 `en` 或老项目原语言）* | 只读扫描代码 + 零覆盖落盘（自动识别老项目根目录白名单）+ 按真实代码填槽位 |
| [`skills/wrap`](./skills/wrap/SKILL.md) | 验收后一键收尾 | *（无参数，自动判断）* | 清 `scratch/`、同步活事实库、更新快照或冷归档删卡、过守卫与测试后全绿自动 `git commit` |

---

## 参与迭代与本地验证

所有锁定模板与脚手架逻辑统一维护在 `core/`（单一真相源），通过同步脚本生成自包含的 `skills/` 与示例项目机械文件：

```bash
# 修改 core/ 后同步全部自包含技能与示例校验脚本
npm run sync

# 运行端到端测试（同步一致性 / EN·ZH 零 AI 即过校验 / 老项目无损接入 / 示例项目验收）
npm test
```

License: [MIT](./LICENSE)
