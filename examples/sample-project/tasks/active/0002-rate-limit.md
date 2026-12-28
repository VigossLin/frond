# [0002] 为创建短链接口增加按 IP 令牌桶限流

- **Status**: `in-progress`
- **Scope Module**: `api`
- **Created**: 2026-12-26
- **Read Only What You Need**: `docs/specs/api.md`, `GLOSSARY.md`

## 目标（Objective）
为 `POST /api/links` 增加可配置的按 IP 内存令牌桶限流（默认 30 req/min），超限时返回 `429` 与 `Retry-After` 响应头，防止恶意刷爆存储。

## 非目标（Non-Goals）
- 不引入 Redis 分布式限流（单节点内存实现即可）。
- 不对 `GET /:shortCode` 跳转接口做严格限流。

## 验收标准（Acceptance Criteria）
- [x] 实现无外部依赖的令牌桶中间件并注入测试时钟。
- [ ] 补齐边界单测（突发放行、超限 429、时间推进后恢复）并通过全部测试。
- [ ] 同步更新 `docs/specs/api.md` 补充限流错误码与配置约束，并跑通 `/wrap`。

## 当前快照与下次第一步（覆盖更新，不无限追加日记）
- **最近更新**：2026-12-27
- **已完成与验证输出**：已完成令牌桶核心函数，基础放行测试通过。
- **下次会话第一步**：补写 `Retry-After` 头与时钟恢复单测，同步更新 `docs/specs/api.md` 后执行 `/wrap` 自动结项并提交。
- **阻塞项**：无。
