# AGENTS.md

`linkshort`: minimal URL shortener service (runnable reference project showing a mature frond v0.3 repository).

## Principles, Taste & Boundaries

- Zero external runtime dependencies unless an ADR justifies one `[why: keep single-binary deployment trivial; 2026-12]`.
- Reject invalid or private-network URLs at the HTTP boundary; never block 302 redirects on analytics writes `[why: protect internal network & keep redirect latency <10ms; 2026-12]`.
- Threat boundary: single-tenant internal shortener — do not add OAuth/RBAC complexity unless product scope changes `[why: prevent over-engineering auth for internal tool; 2026-12]`.

## Progressive Context Index (Read Only What You Touch)

```text
[Global Context (Grow On Demand — Optional Until Needed)]
  docs/architecture.md      -> Module topology, seams & architectural invariants
  GLOSSARY.md               -> Canonical domain terms & _Avoid_ synonyms
  docs/adr/                 -> Hard-to-reverse trade-off decisions (0001)

[Module Specs (YAML `paths:` Frontmatter; Current Truth Only)]
  docs/specs/api.md         -> HTTP routing, SSRF guard & redirect invariants
  docs/specs/storage.md     -> ShortCode collision safety, UTC expiry & LinkStore seam

[Agent Memory & Workflows (100% Agent-Maintained)]
  tasks/active/             -> Active multi-session cards (<= 3 files; no manual board)
  tasks/inbox/              -> Parallel-safe capture notes (digested & deleted on `frond-prune`)
  tasks/history.jsonl       -> Closed task cold index (never auto-loaded)
  .agents/skills/frond-prune/  -> Incremental consolidation, pruning, rule-sync & closeout
  .agents/skills/frond-review/ -> Fresh-context read-only cross-review (local or cross-CLI)
```

## frond Meta-Rules (Keep This System Alive)

1. **Grow On Demand & Retrieve Narrowly**: Read only specs matching touched paths; add new specs or optional global docs only when real complexity emerges.
2. **Capture Taste, Boundaries & Traps with Provenance**: Record user taste, threat boundaries, or non-obvious traps with `[why: <reason>; YYYY-MM]` in `Principles, Taste & Boundaries` or `docs/specs/<mod>.md`. Keep personal habits in native memory / `CLAUDE.local.md`; in parallel sessions, drop notes into `tasks/inbox/<YYYYMMDD>-<slug>.md`.
3. **Prefer Code Guardrails Over Prose**: Promote repeatable traps into tests/linters first; keep specs focused on invariants, gotchas, and verification (never code mirrors).
4. **Tiered Task Cards & Scratchpad Quarantine**: Multi-session work uses 1 card in `tasks/active/<NNNN>-<slug>.md` (<= 3 active). Keep all disposable probes strictly in `scratch/` (`.gitignore`d).
5. **Verify, Cross-Review & Prune**: Test command: `node scripts/check_context.mjs`. Self-verify end-to-end; use `frond-review` for a skeptical fresh-context review; invoke `frond-prune` anytime (local, parallel, or cloud routine) to digest diffs/inbox, sync native rules, prune/audit, and verify.
