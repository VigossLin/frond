---
paths:
  - "src/api/**"
status: production
---
# Module Spec: Api

## 1. Scope & Seam
- **Responsibility**: Expose HTTP endpoints for creating short links, serving 302 redirects, and health checks.
- **Key Seam**: HTTP handler layer depends strictly on the injected `LinkStore` seam (never imports SQLite directly).

## 2. Invariants & Boundaries (Not Obvious From Code)
- Reject `javascript:`, `data:`, and private-network SSRF targets; enforce max URL length of 2048 bytes `[why: block open-redirect XSS & internal SSRF; 2026-12]`.
- Never block `302` redirect responses on synchronous **RedirectHit** counter writes `[why: keep p99 redirect latency flat under DB lock contention; 2026-12]`.

## 3. Known Gotchas & Traps
- Treat expired links identically to missing links (`404`) so redirect behavior does not leak historical link existence `[why: avoid link-enumeration oracle; 2026-12]`.

## 4. Verification
- **Fast Check**: `node scripts/check_context.mjs` (replace with unit test command in production repos)
- **Self-Verify**: Start local HTTP server, POST a link and curl `GET /:shortCode` to verify 302 Location header and 404 on expired/private URLs.
