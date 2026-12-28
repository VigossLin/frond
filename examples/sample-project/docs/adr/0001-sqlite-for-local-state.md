# Use SQLite in WAL Mode for Single-Node Persistence

While traffic stays under 1M daily requests on a single node, we store **ShortLink** and **RedirectHit** state in local SQLite (WAL mode) instead of running a separate PostgreSQL cluster. This eliminates external operational overhead while the `LinkStore` seam preserves a clean swap path to Postgres later.

## Considered Options
- **PostgreSQL**: Stronger multi-writer concurrency, rejected for now to avoid unnecessary infrastructure and backup complexity.
