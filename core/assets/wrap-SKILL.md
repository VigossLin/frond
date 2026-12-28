---
name: wrap
description: 任务验收后一键收尾：清临时垃圾、同步模块事实库、更新/冷归档删任务卡、跑通守卫并自动 git commit
disable-model-invocation: true
---

# 一键收尾、清理与自动提交（/wrap）

任务验收完成后执行本流程（零子模式参数，自动根据当前仓库状态执行最恰当的收尾动作）：

1. **清扫临时区与盘点改动**：若存在 `scripts/check_context.mjs`，运行 `node scripts/check_context.mjs --gc` 清空 `scratch/` 与缓存（否则手动检查并清理 `scratch/`）；查看 `git status --short` 与 `git diff --stat`。
2. **同步模块事实库（Living Specs）**：对照本次 `git diff`，仅当代码改动影响了某模块的职责、对外接口、约束坑点或测试命令时，精炼更新对应的 `docs/specs/<mod>.md`（只写当前现状，顺手删掉过时描述）；若涉及跨模块 Seam、领域术语或不可逆重大取舍，同步更新 `docs/architecture.md`、`GLOSSARY.md` 或 `docs/adr/`。无变动则跳过。
3. **自动处理活跃任务卡**：
   - 无对应活跃卡（免建卡小改动）→ 跳过；
   - 活跃卡仍有未完成验收项 → 仅勾选已有真实命令验证的条目，覆盖更新底部“当前快照与下次第一步”；
   - 活跃卡全部验收项均已通过真实验证 → **自动结项回收**：
     1. 向 `tasks/history.jsonl` 追加 1 行 compact JSON（必含 `id`, `git_tag`: `"[NNNN]"`, `closed_at`, `title`, `modules`, `summary`，便于直接 `git log --grep="[NNNN]"` 溯源）；
     2. 更新 `tasks/BOARD.md`：移出 `Active`，写入 `Recently Completed` 并裁剪至最多保留最新 5 条；
     3. **删除该已结项的 `tasks/active/NNNN-*.md`**（完整记录由 Git 历史永久保存）。
4. **顺手熵减检查**：若发现任何热文档逼近或超出 `scripts/check_context.mjs` 行数预算，直接现场压缩冗余表述。
5. **最终门禁与自动提交**：运行 `node scripts/check_context.mjs`（如存在）以及当前项目在 `AGENTS.md` / `docs/specs/` 声明的测试命令。
   - **全部绿灯且存在待提交改动**：自动执行 `git add -A && git commit -m "<[NNNN] 或 [chore]> <简洁变更摘要>"`（确保提交信息带 `[NNNN]` 与 `tasks/history.jsonl` 精确对应），向用户汇报 Commit Hash、本次更新的事实库及清理摘要；
   - **任一校验红灯**：立即停止提交并汇报失败原因，修复至全绿后再提交。

**完成标准**：`scratch/` 已清空、受影响事实库已同步、任务卡已正确交接或冷归档删卡、守卫与测试全绿且已完成原子化 `git commit`。
