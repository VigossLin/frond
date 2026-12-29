# AGENTS.md

`linkshort`: minimal URL shortener service (runnable reference project showing an initialized frond v0.2 repository).

## Principles & Preferences

- Keep external runtime dependencies at zero unless an ADR justifies adding one.
- Reject invalid or private-network URLs at the HTTP boundary; never block 302 redirects on analytics writes.
- Prefer concise, boundary-focused tests using injected fakes over mocking internal implementation details.

## Progressive Context Index (Read Only the Module You Touch)

```text
[Global Source of Truth]
  GLOSSARY.md               -> Canonical domain terms & _Avoid_ synonyms
  docs/architecture.md      -> Module topology, seams & architectural invariants
  docs/adr/                 -> Hard-to-reverse trade-off decisions (0001)

[Module Specs (Current Truth Only: Invariants, Gotchas & Verification)]
  docs/specs/api.md         -> HTTP routing, SSRF guard & redirect invariants
  docs/specs/storage.md     -> ShortCode collision safety, UTC expiry & LinkStore seam

[Task Memory (100% Agent-Maintained)]
  tasks/active/             -> Active task cards (<= 3 files, one card per task; no manual board)
  tasks/history.jsonl       -> Closed task cold index (never auto-loaded)
```

## frond Rules

1. **Retrieve On Demand**: Read only `docs/specs/<mod>.md` for the module you modify (plus `GLOSSARY.md` / `docs/architecture.md` when needed); never bulk-read unrelated specs.
2. **Capture Corrections Immediately**: Whenever the user corrects your approach, states a style/design preference, or you hit a non-obvious trap, immediately jot 1 concise bullet into `Principles & Preferences` or `docs/specs/<mod>.md`.
3. **Tiered Task Cards**: Small single-session edits need no card; multi-session or cross-module work uses one file in `tasks/active/<NNNN>-<slug>.md` (max 3 active cards). Overwrite the bottom snapshot on handoff.
4. **Scratchpad Quarantine**: Put all one-off demos, probes, and debug artifacts exclusively in `scratch/` (`.gitignore`d) — never in root, `src/`, `scripts/`, or `docs/`.
5. **Living Specs = Truth, Not Code Mirrors**: Keep `docs/specs/<mod>.md` focused on boundaries, invariants, gotchas, and verification (no raw function lists or changelogs); record only hard-to-reverse trade-offs in `docs/adr/`.
6. **Verify & Wrap**: Project test command: `node scripts/check_context.mjs`. Run around edits; invoke `wrap` anytime (single task, parallel sessions, or scheduled routine) to digest changes since the last wrap, deduplicate & prune memory, reconcile cards, and verify.
