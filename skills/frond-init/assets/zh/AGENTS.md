# AGENTS.md

`{{PROJECT_NAME}}`：{{PROJECT_SUMMARY}}

## 项目原则、品味与边界
{{INITIAL_PRINCIPLES}}
## 渐进式上下文索引（仅按触及路径按需读取）

```text
[全局上下文（按需生长，小型项目无需硬建）]
  docs/architecture.md      -> 模块拓扑、核心边界（Seam）与架构硬不变量（可选）
  docs/principles.md        -> 产品品味、设计原则与安全威胁模型扩展页（可选）
  GLOSSARY.md               -> 统一领域术语与禁用同义词（可选）
  docs/adr/                 -> 重大不可逆决策记录（按需懒创建）

[模块规范（顶部 YAML `paths:` + `status:` 标签；只写当前真相）]
{{MODULE_SPEC_INDEX}}

[Agent 记忆与工作流（完全由 Agent 自动维护）]
  tasks/active/             -> 跨会话任务卡（最多 3 张，一任务一卡，无人工看板）
  tasks/inbox/              -> 多 Agent 并行安全暂存便签（`frond-prune` 时统一合并并删除）
  tasks/history.jsonl       -> 已结项冷台账（平时不读）
  .agents/skills/frond-prune/  -> 增量消化、轻/重断舍离、规则同步与收尾
  .agents/skills/frond-review/ -> 空记忆只读交叉审核（本机分身或跨 CLI）
```

## frond 元规则（让记忆体系保持活性）

1. **按需生长并即时同步规则**：极简起步——首轮开发明确目标与技术栈后自动补齐顶部简介；仅当项目真实长出独立模块或复杂度时再新建 `docs/specs/<mod>.md` 或可选全局文档。模块规范必须含顶部 YAML frontmatter（`paths:` 支持 Monorepo 多路径通配 + `status: 规划中|已投产`，模块上线后切换为 `已投产`）及快速检查与端到端自检；新增规范须登记到上方索引并立即执行 `node scripts/check_context.mjs --sync-rules`。平时只读与触及路径匹配的规范。
2. **品味、边界与坑点带「来历」落盘**：当用户否决某方案、表达产品/体验品味、划定“无需过度防御”的安全边界，或踩到代码看不出的坑时，记录 1 条极简规则并附 `[why: 触发原因/风险; YYYY-MM]` 至「项目原则、品味与边界」或对应模块规范。个人习惯不入 Git（原生记忆或 `CLAUDE.local.md`）；多 Agent 并行时写入 `tasks/inbox/<YYYYMMDD>-<slug>.md` 避免冲突。
3. **规则优先下沉为代码门禁**：记录新坑前先问一句：能否用自动化测试、类型检查或脚本永久兜底？能写进代码的绝不堆进文档；模块规范只写代码看不出来的边界、红线、坑点与验证方式（绝不抄函数清单）。
4. **任务分级建卡与草稿隔离**：小改动不建卡；跨会话/跨模块任务在 `tasks/active/<NNNN>-<slug>.md` 建单卡（目标 / 非目标 / 验收标准 / 当前快照与下次第一步；上限 3 张）。一切一次性 Demo、探针与临时产出严格放入 `scratch/`（已 `.gitignore`）。
5. **自检验收、交叉审核与修剪整理**：项目测试命令：{{TEST_COMMAND_LINE}}。交差前先跑快检并像真实用户一样端到端自检；重要方案或改动可用 `frond-review` 做空记忆把关；随时（本地、并发或云端定时）调用 `frond-prune` 消化增量与便签、同步原生路径规则、做轻/重断舍离并验收。
