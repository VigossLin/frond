---
name: litespec-adopt
description: Non-destructively adopt LiteSpec locked templates (--lang en default, --lang zh for Chinese) into an existing codebase.
disable-model-invocation: true
---

# Adopt LiteSpec into an Existing Project (`litespec-adopt`)

Onboard an existing repository into **LiteSpec** with **zero edits to existing business code**, zero clobbering of existing files, and locked template consistency.

**Anti-Drift Principle**: Stamp out the locked template via `scaffold.mjs --mode adopt`, then ONLY fill `<!-- FILL: ... -->` slots with facts verified from real source code — never invent a custom doc layout or modify business logic.

## Language Selection (`--lang`)

- If the user passes `--lang en` or `--lang zh`, always honor it explicitly.
- If `--lang` is omitted: default to `--lang en` (or use `--lang zh` only if the repository's existing docs like `README.md` / `AGENTS.md` are clearly written in Chinese).

## Steps

1. **Read-Only Codebase Discovery First**:
   - Inspect root manifests (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Makefile`, `README.md`, existing `AGENTS.md`/`CLAUDE.md`).
   - Identify 2–6 real module slugs, their actual code paths, seams, and real test commands.
2. **Run Non-Destructive Deterministic Scaffolder**: Execute relative to this skill directory:
   ```bash
   node <skill-dir>/scripts/scaffold.mjs . --mode adopt --lang <en|zh> --modules <m1,m2,...> --name <project-name>
   ```
   `adopt` mode skips existing files and auto-whitelists existing root files/directories inside `scripts/check_context.mjs`.
3. **Fill Slots Strictly From Real Code**:
   - Replace every `<!-- FILL: ... -->` slot in the newly created `docs/specs/<mod>.md`, `docs/architecture.md`, `GLOSSARY.md`, and `AGENTS.md` using facts verified from actual source files (update each spec's status to `production` / `in-progress` as appropriate and fix code paths if not under `src/`).
   - If `AGENTS.md` or `CLAUDE.md` already existed and was skipped, cleanly merge the LiteSpec index and 5 rules into `AGENTS.md` (<= 80 lines) while preserving valuable existing project rules.
   - Keep all locked section headings and rules intact.
4. **Verify Without Breaking Anything**:
   - Confirm zero `<!-- FILL:` markers remain in generated docs.
   - Run `node scripts/check_context.mjs`. Add any remaining legitimate legacy root files to `PROJECT_EXTRA_ROOT_*` (never whitelist actual temp junk — report stray temp files instead).
   - Confirm zero business code was modified and existing tests remain green.

**Done when**: Zero `<!-- FILL:` slots remain, `node scripts/check_context.mjs` passes, existing business code is untouched, and all living specs match code reality.
