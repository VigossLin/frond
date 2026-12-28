# Module Fact-Base: Api (`src/api/`)

## 1. Purpose & Current State
- **Status**: `production`
- **Responsibility**: Expose HTTP endpoints for creating short links, serving 302 redirects, and health checks.

## 2. Public Interface & Seams
- `POST /api/links`: Accepts `{ targetUrl, expiresAt? }`, validates `http/https` URL, returns `201 { shortCode, shortUrl }`.
- `GET /:shortCode`: Returns `302 Location: <targetUrl>` and records a **RedirectHit** asynchronously; returns `404` when missing or expired.
- `GET /healthz`: Returns `200 { ok: true }`.

## 3. Constraints & Gotchas
- Reject `javascript:`, `data:`, and private-network SSRF targets; enforce max URL length of 2048 bytes.
- Never block `302` redirect responses on synchronous hit-counter writes.

## 4. Dependencies
- **Upstream**: `Storage` (injected via `LinkStore` seam).
- **Downstream Callers**: Public clients and reverse proxy.

## 5. Verification Command
- `node scripts/check_context.mjs` (replace with your real test command in production repos)
