# Module Spec: Storage (`src/storage/`)

## 1. Scope & Seam
- **Status**: `production`
- **Responsibility**: Generate collision-free **ShortCode** values and persist **ShortLink** records and **RedirectHit** counts.
- **Key Seam**: `LinkStore` interface (`SqliteLinkStore` in production via WAL mode — see `docs/adr/0001-sqlite-for-local-state.md`; `MemoryLinkStore` in unit tests).

## 2. Invariants & Principles (Not Obvious From Code)
- Retry up to 3 times on **ShortCode** collision; never silently overwrite an existing mapping.
- Store and compare all `expiresAt` timestamps strictly in UTC ISO-8601 / UTC epoch milliseconds.

## 3. Known Gotchas & Traps
- SQLite WAL mode requires single-node deployment; do not assume multi-writer cluster safety without revisiting `docs/adr/0001-sqlite-for-local-state.md`.

## 4. Verification
- `node scripts/check_context.mjs`
