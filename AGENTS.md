# AGENTS.md

`frond` — Minimalist, pure-Markdown context & memory management kit for coding agents (local, parallel, or cloud), distributed via `npx skills@latest add VigossLin/frond -g` (`frond-init`, `frond-prune`, `frond-review`).

## Source of Truth

- `core/`: Single source of truth for the auto-detecting scaffolder (`core/scaffold.mjs`) and bundled EN/ZH templates + skills (`core/assets/*`).
- `skills/`: Self-contained skill folders discovered by `npx skills add`. Edit `skills/frond-init/SKILL.md` directly; sync all bundled scripts/assets and `skills/frond-prune/SKILL.md` + `skills/frond-review/SKILL.md` from `core/` via `npm run sync`. Never hand-edit synced copies.
- `bin/frond.mjs`: Zero-dependency standalone CLI (`init` / `upgrade`, plus backward-compatible `adopt` alias).
- `examples/sample-project/`: Runnable v0.3 reference project (`scripts/check_context.mjs`, `CLAUDE.md`, `.agents/skills/frond-prune/SKILL.md`, and `.agents/skills/frond-review/SKILL.md` stay synced via `npm run sync` and verified by `npm test`).
- `tests/smoke.test.mjs`: End-to-end verification (sync parity, unified auto-detecting `init`/`adopt`/`upgrade`, YAML `paths:` native rules sync, dual-layer local & stateless Git-trailer watermarks, concurrency-safe `--gc`, audit-due triggers, `--detect-reviewers`, and example validation).

## Maintainer Rules

1. Keep any temporary probes strictly inside `scratch/` (`.gitignore`d) and remove before committing.
2. After changing anything under `core/`, run `npm run sync`.
3. Run `npm test` (which includes `scripts/sync_skills.mjs --check`) before every commit.
