# AGENTS.md

`{{PROJECT_NAME}}`: <!-- FILL: 1-2 sentence project goal and core tech stack -->

## Progressive Context Index (Read Only the Module You Touch)

```text
[Global Source of Truth]
  GLOSSARY.md               -> Canonical domain terms & _Avoid_ synonyms
  docs/architecture.md      -> Module topology, seams & architectural invariants
  docs/adr/                 -> Hard-to-reverse trade-off decisions (created lazily)

[Living Module Fact-Bases (Current Truth Only; Update Whenever Code Changes It)]
{{MODULE_SPEC_INDEX}}

[Task Memory]
  tasks/BOARD.md            -> Single-screen board (Active <= 3; cold index in tasks/history.jsonl, never auto-loaded)
```

## LiteSpec Rules (Do Not Remove)

1. **Retrieve On Demand**: Read only `docs/specs/<mod>.md` for the module you modify (plus `GLOSSARY.md` / `docs/architecture.md` when needed); never bulk-read unrelated specs.
2. **Tiered Task Cards**: Small single-session edits need no card; multi-session or cross-module work uses one file in `tasks/active/<NNNN>-<slug>.md` (4 sections: Objective / Non-Goals / Acceptance Criteria / Current Snapshot & Next Step) listed on `tasks/BOARD.md` (`Active <= 3`). Overwrite the bottom snapshot on handoff.
3. **Scratchpad Quarantine**: Put all one-off demos, probes, and debug outputs exclusively in `scratch/` (`.gitignore`d) — never in root, `src/`, `scripts/`, or `docs/`.
4. **Living Specs = Current State Only**: Whenever code changes a module's responsibility, public interface, gotchas, or test command, update `docs/specs/<mod>.md` inline (no changelogs); record only hard-to-reverse trade-offs in `docs/adr/`.
5. **Verify & Wrap**: Run `node scripts/check_context.mjs` around edits; project test command: `<!-- FILL: exact test command, e.g. npm test / pytest -->`. After human acceptance, invoke `wrap` to clean `scratch/`, sync specs, hand off or close-and-delete cards, verify, and auto-commit.
