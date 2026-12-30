# Architecture & Module Topology

Maintains global module topology, seams, and hard invariants. Per-module interfaces and gotchas live in `docs/specs/<mod>.md`.

## Module Topology

| Module | Code Path | Core Seam | Living Spec | Status |
|---|---|---|---|---|
| `Api` | `src/api/` | HTTP Router + injected `LinkStore` | `docs/specs/api.md` | production |
| `Storage` | `src/storage/` | `LinkStore` interface (SQLite / in-memory fake) | `docs/specs/storage.md` | production |

## Hard Invariants
1. `src/api/` interacts with persistence strictly through the `LinkStore` seam, never importing database drivers directly.
2. Unit tests target `LinkStore` and HTTP handler interfaces with injected fakes (zero network or disk I/O).
3. Disposable probes live exclusively in `scratch/` and are purged on `frond-prune`.
