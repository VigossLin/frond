# 模块事实库：Api（`src/api/`）

## 1. 定位与当前状态
- **状态**：`已投产`
- **核心职责**：对外提供创建短链、302 跳转与基础健康检查 HTTP 接口。

## 2. 对外接口与 Seam
- `POST /api/links`：入参 `{ targetUrl, expiresAt? }`，校验合法 `http/https` URL 后返回 `201 { shortCode, shortUrl }`。
- `GET /:shortCode`：命中返回 `302 Location: <targetUrl>` 并异步记一次 **RedirectHit**；不存在或已过期返回 `404`。
- `GET /healthz`：返回 `200 { ok: true }`。

## 3. 关键约束与已知坑点
- 必须拦截 `javascript:`、`data:` 与内网 SSRF 地址；URL 长度上限 2048 字节。
- 跳转接口严禁等待计数落库完成才返回，防止写锁拖慢读延迟。

## 4. 上下游依赖
- **上游依赖**：`Storage`（经 `LinkStore` Seam 注入）。
- **下游调用方**：公网客户端与反向代理。

## 5. 一键验证命令
- `node scripts/check_context.mjs`（示例项目仅演示上下文守卫；实际项目在此填单元测试命令）
