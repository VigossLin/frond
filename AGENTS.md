# AGENTS.md

`litespec` — A universal, pure-Git, zero-entropy project context and living module fact-base kit distributed via `npx skills@latest add VigossLin/litespec -g` (`litespec-init`, `litespec-adopt`, `wrap`).

## Source of Truth

- `core/`: Single source of truth for the scaffolder (`core/scaffold.mjs`) and bundled templates (`core/assets/*`).
- `skills/`: Self-contained skill folders discovered by `npx skills add`. Edit `skills/litespec-init/SKILL.md` and `skills/litespec-adopt/SKILL.md` directly; sync all bundled scripts/assets and `skills/wrap/SKILL.md` from `core/` via `npm run sync`. Never hand-edit synced copies.
- `bin/litespec.mjs`: Zero-dependency standalone CLI (`init` / `adopt`).
- `examples/sample-project/`: Runnable reference project (`scripts/check_context.mjs`, `CLAUDE.md`, and `.agents/skills/wrap/SKILL.md` stay synced via `npm run sync` and verified by `npm test`).
- `tests/smoke.test.mjs`: End-to-end verification (sync parity, greenfield init, brownfield adopt, temp-file red/green guard, `--gc`, and example validation).

## Maintainer Rules

1. Keep any temporary probes strictly inside `scratch/` (`.gitignore`d) and remove before committing.
2. After changing anything under `core/`, run `npm run sync`.
3. Run `npm test` (which includes `scripts/sync_skills.mjs --check`) before every commit.
