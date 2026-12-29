---
name: frond-adopt
description: Non-destructively adopt frond locked templates (--lang en default, --lang zh for Chinese) into an existing codebase.
disable-model-invocation: true
---

# Adopt frond into an Existing Project (`frond-adopt`)

Onboard an existing repository into **frond** with **zero edits to existing business code**, zero clobbering of existing files, and locked template consistency.

**Anti-Drift Principle**: Stamp out the locked template via `scaffold.mjs --mode adopt`, then ONLY fill `<!-- FILL: ... -->` slots with high-signal facts verified from real source code — never invent a custom doc layout or modify business logic.

## Language Selection (`--lang`)

- If the user passes `--lang en` or `--lang zh`, always honor it explicitly.
- If `--lang` is omitted: default to `--lang en` (or use `--lang zh` only if the repository's existing docs like `README.md` / `AGENTS.md` are clearly written in Chinese).

## Steps

1. **Read-Only Codebase Discovery First**:
   - Inspect root manifests (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Makefile`, `README.md`, existing `AGENTS.md`/`CLAUDE.md`).
   - Identify 2–6 real module slugs, their actual code paths, seams, non-obvious invariants/gotchas, and real test commands.
2. **Run Non-Destructive Deterministic Scaffolder**: Execute relative to this skill directory:
   ```bash
   node <skill-dir>/scripts/scaffold.mjs . --mode adopt --lang <en|zh> --modules <m1,m2,...> --name <project-name>
   ```
   `adopt` mode skips existing doc files, safely merges the zero-side-effect pre-edit spec hint hook into `.claude/settings.json`, and auto-whitelists existing root entries in `scripts/check_context.mjs`.
3. **Fill Slots Strictly From Real Code (No Code-Mirror Fluff)**:
   - Replace every `<!-- FILL: ... -->` slot in the newly created `docs/specs/<mod>.md`, `docs/architecture.md`, `GLOSSARY.md`, and `AGENTS.md` using facts verified from actual source files (focus on invariants, gotchas, and verification; update spec status to `production` / `in-progress` and fix code paths if not under `src/`).
   - If `AGENTS.md` or `CLAUDE.md` already existed and was skipped, cleanly merge the frond index and 6 rules into `AGENTS.md` (<= 80 lines) while preserving valuable existing project rules.
   - Keep all locked section headings and rules intact.
4. **Verify Without Breaking Anything**:
   - Run `node scripts/check_context.mjs --mark-wrapped` (enforces zero leftover `<!-- FILL:` slots and initializes the wrap watermark; if using `--strict-root`, add any remaining legitimate legacy root entries to `PROJECT_EXTRA_ROOT_*`). Report stray temp files instead of whitelisting them.
   - Confirm zero business code was modified and existing tests remain green.

**Done when**: Zero `<!-- FILL:` slots remain, `node scripts/check_context.mjs --mark-wrapped` passes, existing business code is untouched, and all module specs match code reality.
