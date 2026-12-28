# AGENTS.md

`{{PROJECT_NAME}}`：<!-- FILL: 1-2 句话写清项目核心目标与主要技术栈 -->

## 渐进式上下文索引（仅按当前任务模块按需读取，不通读无关文档）

```text
[全局真相源]
  GLOSSARY.md               -> 统一领域术语与禁用同义词
  docs/architecture.md      -> 模块拓扑、Seam 总览与架构硬不变量
  docs/adr/                 -> 重大不可逆决策记录（按需懒创建）

[模块事实库（Living Specs：永远只记录当前现状，有变动必同步更新）]
{{MODULE_SPEC_INDEX}}

[工程任务记忆]
  tasks/BOARD.md            -> 单屏工程看板（Active<=3；冷历史在 tasks/history.jsonl，平时不读）
```

## LiteSpec 规范（请勿删改框架结构）

1. **检索优先、按需加载**：改哪个模块就只读对应 `docs/specs/<mod>.md`（及必要时的 `GLOSSARY.md` / `docs/architecture.md`），不通读无关模块文档。
2. **任务分级建卡**：小改动直接干活不建卡；跨会话或跨模块任务在 `tasks/active/<NNNN>-<slug>.md` 建单卡（仅 4 段：目标 / 非目标 / 验收标准 / 当前快照与下次第一步）并在 `tasks/BOARD.md` 挂号（`Active ≤ 3`）；未结项时覆盖更新底部快照，不无限追加日记。
3. **临时文件隔离**：一切一次性 Demo、探针脚本与调试输出**只允许写入 `scratch/`**（已 `.gitignore`），严禁散落到根目录、`src/`、`scripts/` 或 `docs/`。
4. **活文档同步（事实库只写现状）**：代码改动影响某模块职责、对外接口、约束坑点或测试命令时，同步更新 `docs/specs/<mod>.md`（只记当前真相，不写变更日记）；仅不可逆重大权衡写入 `docs/adr/`。
5. **校验与一键收尾**：改动前后可跑 `node scripts/check_context.mjs`；项目测试命令：`<!-- FILL: 实际测试命令，如 npm test / pytest -->`。任务验收完成后调用 **`wrap`** 一键清 `scratch/`、同步事实库、更新快照或冷归档删卡并全绿自动 `git commit`。
