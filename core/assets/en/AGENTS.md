# AGENTS.md

`{{PROJECT_NAME}}`: <!-- FILL: 1-2 sentence project goal and core tech stack -->

## Principles & Preferences

- <!-- FILL: key product, design, or security principle an agent must never break -->
- <!-- FILL: coding or collaboration preference (e.g. concise comments, ask before risky schema changes) -->

## Progressive Context Index (Read Only the Module You Touch)

```text
[Global Source of Truth]
  GLOSSARY.md               -> Canonical domain terms & _Avoid_ synonyms
  docs/architecture.md      -> Module topology, seams & architectural invariants
  docs/adr/                 -> Hard-to-reverse trade-off decisions (created lazily)

[Module Specs (Current Truth Only: Invariants, Gotchas & Verification)]
{{MODULE_SPEC_INDEX}}

[Task Memory (100% Agent-Maintained)]
  tasks/active/             -> Active task cards (<= 3 files, one card per task; no manual board)
  tasks/history.jsonl       -> Closed task cold index (never auto-loaded)
```

## frond Rules (Do Not Remove)

1. **Retrieve On Demand**: Read only `docs/specs/<mod>.md` for the module you modify (plus `GLOSSARY.md` / `docs/architecture.md` when needed); never bulk-read unrelated specs.
2. **Capture Corrections Immediately**: Whenever the user corrects your approach, states a style/design preference, or you hit a non-obvious trap, immediately jot 1 concise bullet into `Principles & Preferences` (global) or `docs/specs/<mod>.md` (module) — never wait for `wrap`, so parallel or interrupted sessions never lose learnings.
3. **Tiered Task Cards**: Small single-session edits need no card; multi-session or cross-module work uses one file in `tasks/active/<NNNN>-<slug>.md` (4 sections: Objective / Non-Goals / Acceptance Criteria / Current Snapshot & Next Step; max 3 active cards). Overwrite the bottom snapshot on handoff.
4. **Scratchpad Quarantine**: Put all one-off demos, probes, and debug outputs exclusively in `scratch/` (`.gitignore`d) — never in root, `src/`, `scripts/`, or `docs/`.
5. **Living Specs = Truth, Not Code Mirrors**: Keep `docs/specs/<mod>.md` focused on boundaries, invariants, gotchas, and verification (never mirror raw function lists or write changelogs); record only hard-to-reverse trade-offs in `docs/adr/`.
6. **Verify & Wrap**: Project test command: `<!-- FILL: exact test command, e.g. npm test / pytest -->`. Run `node scripts/check_context.mjs` around edits; invoke `wrap` anytime (after one task, after multiple parallel sessions, or on a schedule) to digest all changes since the last wrap, deduplicate & prune memory, close finished cards, and verify.
