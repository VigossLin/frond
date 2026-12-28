# 工程任务看板

> 单屏看板（硬上限 <= 60 行），规则见 `AGENTS.md`。

## Active（同时 <= 3）

- `[0002]` [为创建短链接口增加按 IP 令牌桶限流](./active/0002-rate-limit.md) — `status: in-progress`

## Queued（近期高优队列）

- `[0003]` 支持自定义别名短码与黑名单保留词校验

## Blocked

- （暂无）

## Recently Completed（滚动窗口，最多保留近 5 条；完整冷记录见 `tasks/history.jsonl` 并按 `[NNNN]` 检索 `git log`）

- `[0001]` 完成 `Api` 与 `Storage` 核心短链创建、302 跳转及单元测试（2026-12-20）
