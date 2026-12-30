# AGENTS.md

`{{PROJECT_NAME}}`: {{PROJECT_SUMMARY}}

## Principles, Taste & Boundaries
{{INITIAL_PRINCIPLES}}
## Progressive Context Index (Read Only What You Touch)

```text
[Global Context (Grow On Demand — Optional Until Needed)]
  docs/architecture.md      -> Module topology, seams & architectural invariants (optional)
  docs/principles.md        -> Extended product/design/threat model if this file grows full (optional)
  GLOSSARY.md               -> Canonical domain terms & _Avoid_ synonyms (optional)
  docs/adr/                 -> Hard-to-reverse trade-off decisions (created lazily)

[Module Specs (YAML `paths:` + `status:` Frontmatter; Current Truth Only)]
{{MODULE_SPEC_INDEX}}

[Agent Memory & Workflows (100% Agent-Maintained)]
  tasks/active/             -> Active multi-session cards (<= 3 files; no manual board)
  tasks/inbox/              -> Parallel-safe capture notes (digested & deleted on `frond-prune`)
  tasks/history.jsonl       -> Closed task cold index (never auto-loaded)
  .agents/skills/frond-prune/  -> Incremental consolidation, pruning, rule-sync & closeout
  .agents/skills/frond-review/ -> Fresh-context read-only cross-review (local or cross-CLI)
```

## frond Meta-Rules (Keep This System Alive)

1. **Grow On Demand & Sync Native Rules**: Start minimal — auto-fill the project summary above once goal & stack settle. Only add `docs/specs/<mod>.md` or optional global docs when real modules/complexity emerge. Every module spec must start with YAML frontmatter (`paths:` supporting multi-path globs + `status: planned|production`, flipped to `production` once shipped) and include Fast Check + Self-Verify; register new specs in `[Module Specs]` above and run `node scripts/check_context.mjs --sync-rules` immediately. Read only specs matching touched paths.
2. **Capture Taste, Boundaries & Traps with Provenance**: When the user rejects an approach, states product/design taste, clarifies what does *not* need over-defense (threat boundary), or you hit a non-obvious trap, record 1 concise bullet with `[why: <trigger/risk>; YYYY-MM]` in `Principles, Taste & Boundaries` or `docs/specs/<mod>.md`. Keep personal habits out of Git (native memory or `CLAUDE.local.md`). In parallel/multi-agent sessions, write to `tasks/inbox/<YYYYMMDD>-<slug>.md` to avoid merge conflicts.
3. **Prefer Code Guardrails Over Prose**: Before documenting a new bug/trap, ask if a test, type check, or script can enforce it permanently; keep specs focused on what code cannot express (seams, invariants, gotchas, verification — never code mirrors).
4. **Tiered Task Cards & Scratchpad Quarantine**: Small edits need no card; multi-session/cross-module work uses 1 card in `tasks/active/<NNNN>-<slug>.md` (Objective / Non-Goals / Acceptance Criteria / Current Snapshot & Next Step; <= 3 active). Put all disposable demos/probes strictly in `scratch/` (`.gitignore`d).
5. **Verify, Cross-Review & Prune**: Test command: {{TEST_COMMAND_LINE}}. Run fast checks and self-verify end-to-end like a real user before handing off. Use `frond-review` for a skeptical fresh-context review on important plans or changes; invoke `frond-prune` anytime (local, parallel, or cloud routine) to digest diffs/inbox, sync native rules, prune/audit stale rules, close cards, and verify.
