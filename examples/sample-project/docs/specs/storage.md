# Module Fact-Base: Storage (`src/storage/`)

## 1. Purpose & Current State
- **Status**: `production`
- **Responsibility**: Generate collision-free **ShortCode** values and persist **ShortLink** records and **RedirectHit** counts.

## 2. Public Interface & Seams
- **Seam `LinkStore`**:
  - `create(targetUrl, expiresAt) -> ShortLink`
  - `findByCode(shortCode) -> ShortLink | null`
  - `incrementHit(shortCode) -> void`
- **Adapters**: `SqliteLinkStore` (production), `MemoryLinkStore` (tests).

## 3. Constraints & Gotchas
- Retry up to 3 times on **ShortCode** collision; never silently overwrite an existing mapping.
- Store and compare all `expiresAt` timestamps strictly in UTC ISO-8601 / UTC epoch milliseconds.

## 4. Dependencies
- **Upstream**: Local single-file SQLite in WAL mode (see `docs/adr/0001-sqlite-for-local-state.md`).
- **Downstream Callers**: `Api` module.

## 5. Verification Command
- `node scripts/check_context.mjs`
