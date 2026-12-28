# 模块事实库：Storage（`src/storage/`）

## 1. 定位与当前状态
- **状态**：`已投产`
- **核心职责**：生成无冲突的 **ShortCode** 并持久化 **ShortLink** 与 **RedirectHit** 聚合计数。

## 2. 对外接口与 Seam
- **Seam：`LinkStore`**：
  - `create(targetUrl, expiresAt) -> ShortLink`
  - `findByCode(shortCode) -> ShortLink | null`
  - `incrementHit(shortCode) -> void`
- **Adapters**：`SqliteLinkStore`（生产）、`MemoryLinkStore`（测试）。

## 3. 关键约束与已知坑点
- **ShortCode** 碰撞时最多重试 3 次，禁止覆盖已有短码映射。
- 所有过期时间统一使用 UTC ISO-8601 字符串，比较时按 UTC 毫秒时间戳对齐。

## 4. 上下游依赖
- **上游依赖**：本地单文件存储（见 `docs/adr/0001-sqlite-for-local-state.md`）。
- **下游调用方**：`Api` 模块。

## 5. 一键验证命令
- `node scripts/check_context.mjs`
