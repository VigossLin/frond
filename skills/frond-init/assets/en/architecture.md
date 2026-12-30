# Architecture & Module Topology

Maintains global module topology, seams, and hard invariants. Per-module invariants, gotchas, and verification live in `docs/specs/<mod>.md`.

## Module Topology

| Module | Code Path | Core Seam | Living Spec | Status |
|---|---|---|---|---|
{{MODULE_ARCH_ROWS}}

## Hard Invariants
1. <!-- FILL: primary dependency direction / isolation rule -->
2. Unit tests target public module interfaces with injected fakes where I/O crosses a seam.
3. Disposable demos and probes live exclusively in `scratch/` and are purged on `frond-prune`.
