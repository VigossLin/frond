# AGENTS.md

`linkshort`：极简短链服务（示例项目，用于展示 LiteSpec 初始化后的真实仓库形态）。

## 渐进式上下文索引（仅按当前任务模块按需读取）

```text
[全局真相源]
  GLOSSARY.md               -> 统一领域术语与禁用同义词
  docs/architecture.md      -> 模块拓扑、Seam 总览与架构硬不变量
  docs/adr/                 -> 重大不可逆决策记录（0001）

[模块事实库（Living Specs：只记录当前现状，有变动必同步更新）]
  docs/specs/api.md         -> HTTP 路由、参数校验与错误码现状
  docs/specs/storage.md     -> 短码生成、持久化与缓存现状

[工程任务记忆]
  tasks/BOARD.md            -> 单屏工程看板（Active<=3；冷历史在 tasks/history.jsonl，平时不读）
```

## 项目级上下文与防膨胀规范（LiteSpec）

1. **检索优先、按需加载**：改哪个模块就只读对应 `docs/specs/<mod>.md`（及必要时的 `GLOSSARY.md` / `docs/architecture.md`），不通读无关文档。
2. **任务分级建卡**：小改动直接干活不建卡；跨会话或跨模块任务在 `tasks/active/<NNNN>-<slug>.md` 建单卡并在 `tasks/BOARD.md` 挂号（`Active ≤ 3`），未结项时覆盖更新底部快照。
3. **临时文件隔离**：所有一次性 Demo、探针脚本与调试产出**只允许写入 `scratch/`**（已 `.gitignore`），禁止散落到根目录、`src/`、`scripts/` 或 `docs/`。
4. **活文档同步**：改动模块职责、对外接口、坑点或测试命令时，同步更新 `docs/specs/<mod>.md`（只写现状）；不可逆重大权衡记入 `docs/adr/`。
5. **校验与一键收尾**：改动前后可跑 `node scripts/check_context.mjs`；验收完成后敲 **`/wrap`** 一键清 `scratch/`、同步事实库、更新快照或冷归档删卡并自动 `git commit`。
