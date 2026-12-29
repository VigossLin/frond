# Module Spec: Api (`src/api/`)

## 1. Scope & Seam
- **Status**: `production`
- **Responsibility**: Expose HTTP endpoints for creating short links, serving 302 redirects, and health checks.
- **Key Seam**: HTTP handler layer depends strictly on the injected `LinkStore` seam (never imports SQLite directly).

## 2. Invariants & Principles (Not Obvious From Code)
- Reject `javascript:`, `data:`, and private-network SSRF targets; enforce max URL length of 2048 bytes.
- Never block `302` redirect responses on synchronous **RedirectHit** counter writes.

## 3. Known Gotchas & Traps
- Treat expired links identically to missing links (`404`) so redirect behavior does not leak historical link existence.

## 4. Verification
- `node scripts/check_context.mjs` (replace with your real test command in production repos)
