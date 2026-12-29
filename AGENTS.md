# AGENTS.md

`frond` — Minimalist, pure-Markdown context & memory management kit for coding agents (works with or without Git), distributed via `npx skills@latest add VigossLin/frond -g` (`frond-init`, `frond-adopt`, `wrap`).

## Source of Truth

- `core/`: Single source of truth for the scaffolder (`core/scaffold.mjs`) and bundled EN/ZH templates (`core/assets/*`).
- `skills/`: Self-contained skill folders discovered by `npx skills add`. Edit `skills/frond-init/SKILL.md` and `skills/frond-adopt/SKILL.md` directly; sync all bundled scripts/assets and `skills/wrap/SKILL.md` from `core/` via `npm run sync`. Never hand-edit synced copies.
- `bin/frond.mjs`: Zero-dependency standalone CLI (`init` / `adopt`).
- `examples/sample-project/`: Runnable reference project (`scripts/check_context.mjs`, `CLAUDE.md`, and `.agents/skills/wrap/SKILL.md` stay synced via `npm run sync` and verified by `npm test`).
- `tests/smoke.test.mjs`: End-to-end verification (sync parity, EN/ZH init/adopt, unfilled-slot & stale-path guards, Git & non-Git watermark `--diff`/`--mark-wrapped`, zero-side-effect `--hook-pre-edit`, `--gc`, and example validation).

## Maintainer Rules

1. Keep any temporary probes strictly inside `scratch/` (`.gitignore`d) and remove before committing.
2. After changing anything under `core/`, run `npm run sync`.
3. Run `npm test` (which includes `scripts/sync_skills.mjs --check`) before every commit.
