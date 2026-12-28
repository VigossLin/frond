# LiteSpec

[English](./README.md) | **简体中文**

**面向 AI Coding Agent 的零膨胀项目上下文、活模块事实库与一键收尾套件。**

重型规格框架（Spec-Kit、BMAD、原版 OpenSpec）容易接管你的全部开发流程并堆积海量归档 Markdown；本地记忆服务（SQLite / 后台 Daemon）又会把项目记忆锁在单机环境、脱离 Git 难以多设备协同。

**LiteSpec** 走了最克制的路线：**100% 纯 Git Markdown + 零依赖 Node 守卫脚本**。不绑架你的开发习惯，平时照常自然语言干活；用极简活文档保证 Agent 按模块精准加载上下文，就算迭代上千个任务依然干净不腐烂。

---

## 30 秒快速上手（Quick Start）

> 环境要求：本机已安装 **Node.js >= 20**（跨 Windows / macOS / Linux，跨 Python / TypeScript / Go / Rust / Java 全栈通用）。

### 第 1 步：一键安装全部 3 个全局 Skill

遵循开放标准 **[Agent Skills (`agentskills.io`)](https://agentskills.io)**，一句命令统一适配 **Claude Code、Codex、OpenCode、Antigravity、Cursor、Gemini CLI、GitHub Copilot、Pi、Windsurf、Zed** 等所有主流 Coding Agent：

```bash
npx skills@latest add VigossLin/litespec -g
```

<details>
<summary><b>按指定 Agent 安装、更新与本地测试</b></summary>

按指定 Agent 安装（可选）：

```bash
npx skills@latest add VigossLin/litespec -g -a claude-code -a codex -a opencode -a antigravity -a cursor
```

更新已安装的技能：

```bash
npx skills@latest update
```

从本地克隆目录安装测试：

```bash
npx skills@latest add ./path/to/litespec -g
```

</details>

<details>
<summary><b>各主流 Agent 的原生调用方式对照</b></summary>

不同 Agent 遵循同一套 `SKILL.md` 开放标准，仅触发前缀随各家原生习惯略有差异：

| 动作 | Claude Code / OpenCode / Antigravity / Cursor / Gemini CLI | Codex | Pi |
|---|---|---|---|
| 空白新项目初始化 | `/litespec-init` | `$litespec-init` | `/skill:litespec-init` |
| 存量老项目接入 | `/litespec-adopt` | `$litespec-adopt` | `/skill:litespec-adopt` |
| 验收后一键收尾提交 | `/wrap` | `$wrap` | `/skill:wrap` |

**锁定中英双语确定性模板（拒绝模型自由发挥）**：LiteSpec 内置严格锁定的英文（`--lang en`）与中文（`--lang zh`）双套标准骨架模板。执行 `litespec-init` / `litespec-adopt` 时，先由确定性脚本 `scaffold.mjs` 原样落盘固定结构的 `AGENTS.md`、`GLOSSARY.md`、`docs/architecture.md`、`docs/specs/<mod>.md`、`tasks/BOARD.md` 与 `scripts/check_context.mjs`（**即使完全不调大模型也直接通过守卫校验**）；Agent 仅被允许原地填充 `<!-- FILL: ... -->` 业务槽位、严禁改写章节结构或删改 LiteSpec 规范，确保弱模型与强模型产出完全一致。

</details>

<details>
<summary><b>脱离 AI 的纯确定性 CLI（可选）</b></summary>

```bash
# 纯脚本一键落盘锁定骨架，零 AI 即可直接通过 check_context.mjs
npx github:VigossLin/litespec init  <目标目录> --lang zh --modules api,storage --name linkshort
npx github:VigossLin/litespec adopt <目标目录> --lang zh --modules data,engine
```

</details>

### 第 2 步：在任意项目中启动

- **空白新项目**：新开 Agent 会话，输入 `/litespec-init 做一个短链服务，TypeScript + SQLite，分 api 和 storage 两个模块`
- **存量老项目**：进入已有仓库新开会话，输入 `/litespec-adopt`（只读扫代码生成首版事实库，绝不覆写业务文件）
- **日常开发收尾**：平时直接说人话写代码；验收满意后敲一个 **`/wrap`**，清垃圾、同步事实库、结项删旧卡并全绿自动提交。

---

## 为什么需要 LiteSpec（4 个高频失控点 → 精确解法）

### #1：做完几百个任务后，历史文档把上下文和搜索全污染了
- **问题**：把已完成任务堆在 `archive/` 目录或不断往长文档里追加日志，几个月后 `grep`/`glob` 满屏过时噪音，Agent 注意力被严重稀释（Context Rot）。
- **解法**：**热区极简 + 冷账一行 + 结项删卡**。活跃任务卡最多 3 张，验收结项时把持久结论浓缩进模块事实库，向冷文件 `tasks/history.jsonl` 写 1 行带 `[NNNN]` Git 锚点的 JSON，**直接删除旧任务卡**（完整版本由 Git 历史永久保存，随时 `git log --grep="[0001]"` 溯源）。

### #2：文档太厚一口气全读太费钱，不写文档模型又瞎猜
- **问题**：把整个系统写进一份几百行的 `AGENTS.md` 会拖慢每一轮推理；完全不写规范模型又按预训练记忆胡乱发挥。
- **解法**：**两层渐进式披露**。根 `AGENTS.md`（≤ 80 行）只放总纲与索引；每个模块独立维护 1 份活事实库 `docs/specs/<mod>.md`（≤ 80 行，永远只写“当前现状”）。改 `api` 模块只读 `docs/specs/api.md`，绝不碰其他模块。

### #3：Agent 顺手写的一堆临时 Demo 和调试脚本散落全仓
- **问题**：`demo_test.py`、`tmp_probe.js`、`debug.csv` 散落在根目录和 `src/`，过两周谁也不敢删，还会误导后续会话。
- **解法**：**`scratch/` 临时隔离区（`.gitignore`）+ 机械拦截**。一切一次性探针只允许写进 `scratch/`；零依赖脚本 `node scripts/check_context.mjs` 机械检查根目录白名单、临时文件名泄漏、文档行数预算、死链与孤儿事实库，并支持 `--gc` 一键清场。

### #4：每次验收收尾都要提醒 AI 一大堆琐事
- **问题**：每次做完活都要重复嘱咐“清临时文件、更新文档、更新任务板、跑检查、写 commit”。
- **解法**：**单一无参数 `wrap`**。不用记任何子模式，自动判断当前是小改动、未完交接还是验收结项，清场 + 同步事实库 + 守卫与测试全绿后**直接自动 `git commit`**。

---

## 安装后项目长什么样？（完整可运行示例）

仓库内置了一份完整的示例项目 **[`examples/sample-project/`](./examples/sample-project/)**（一个已初始化并经历过 `[0001]` 结项、`[0002]` 进行中的短链服务），可直接点开查看或运行校验脚本：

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
<summary><b>查看示例：敲下 <code>/wrap</code> 后会自动发生什么？</b></summary>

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

## 技能参考（Skill Reference）

全部 3 个技能均声明 **`disable-model-invocation: true`**（仅由用户显式唤起，平时**零常驻上下文消耗**，绝不误触发）：

| 技能目录 | 定位 | 核心机制 |
|---|---|---|
| [`skills/litespec-init`](./skills/litespec-init/SKILL.md) | 空白新项目初始化 | 运行内置确定性脚手架 + 按你的对话语言与技术栈生成零占位符的 `AGENTS.md`、模块事实库与 `GLOSSARY.md` |
| [`skills/litespec-adopt`](./skills/litespec-adopt/SKILL.md) | 存量老项目接入 | 先只读扫描代码，以零覆盖模式落盘守卫并自动把现有根目录合法文件加入白名单，按真实代码生成首版 `docs/specs/` |
| [`skills/wrap`](./skills/wrap/SKILL.md) | 验收后一键收尾 | 零参数自动清场、同步活事实库、更新快照或冷归档删卡、过守卫与测试后自动 `git commit` |

---

## 参与迭代与本地验证

所有模板与脚手架逻辑统一维护在 `core/`（单一真相源），通过同步脚本生成自包含的 `skills/` 与示例项目机械文件：

```bash
# 修改 core/ 后同步全部自包含技能与示例校验脚本
npm run sync

# 运行端到端测试（同步一致性 / 绿地初始化 / 老项目无损接入 / 示例项目守卫验收）
npm test
```

License: [MIT](./LICENSE)
