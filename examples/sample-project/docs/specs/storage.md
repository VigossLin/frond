---
paths:
  - "src/storage/**"
status: production
---
# Module Spec: Storage

## 1. Scope & Seam
- **Responsibility**: Generate collision-free **ShortCode** values and persist **ShortLink** records and **RedirectHit** counts.
- **Key Seam**: `LinkStore` interface (`SqliteLinkStore` in production via WAL mode — see `docs/adr/0001-sqlite-for-local-state.md`; `MemoryLinkStore` in unit tests).

## 2. Invariants & Boundaries (Not Obvious From Code)
- Retry up to 3 times on **ShortCode** collision; never silently overwrite an existing mapping `[why: short links are immutable once issued; 2026-12]`.
- Store and compare all `expiresAt` timestamps strictly in UTC ISO-8601 / UTC epoch milliseconds `[why: avoid DST/local-TZ expiry drift; 2026-12]`.

## 3. Known Gotchas & Traps
- SQLite WAL mode requires single-node deployment; do not assume multi-writer cluster safety without revisiting `docs/adr/0001-sqlite-for-local-state.md` `[why: WAL file locks break on network shares; 2026-12]`.

## 4. Verification
- **Fast Check**: `node scripts/check_context.mjs`
- **Self-Verify**: Exercise `SqliteLinkStore` against a temporary DB file in `scratch/` covering collision retry and UTC expiry boundary.
