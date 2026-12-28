---
name: litespec-adopt
description: Non-destructively adopt LiteSpec into an existing codebase by scanning code to build real living module fact-bases.
disable-model-invocation: true
---

# Adopt LiteSpec into an Existing Project (`litespec-adopt`)

Onboard an existing repository into **LiteSpec** with **zero edits to existing business code** and zero clobbering of existing files.

**Language Rule**: Match the repository's existing documentation language (or the user's conversation language if no docs exist yet).

## Steps

1. **Read-Only Codebase Discovery First**:
   - Inspect root manifests (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Makefile`, `README.md`, existing `AGENTS.md`/`CLAUDE.md`).
   - Scan top-level source and test directories to identify 2–6 real modules, seams, and actual test/build commands.
2. **Run Non-Destructive Scaffolder**: Execute the bundled script relative to this skill directory:
   ```bash
   node <skill-dir>/scripts/scaffold.mjs . --mode adopt
   ```
   `adopt` mode skips existing files and auto-populates `PROJECT_EXTRA_ROOT_FILES` / `PROJECT_EXTRA_ROOT_DIRS` in `scripts/check_context.mjs` for legitimate legacy root entries.
3. **Distill Real Living Docs from Code**:
   - If `AGENTS.md` or `CLAUDE.md` already exists, preserve high-signal project rules/commands and merge them cleanly into a tight root `AGENTS.md` (<= 80 lines) with the `docs/specs/*.md` index and LiteSpec rules.
   - Following `<skill-dir>/assets/spec-template.md`, create `docs/specs/<mod>.md` (<= 80 lines each) grounded strictly in real code interfaces, real gotchas, accurate status (`production` / `in-progress`), and real test commands.
   - Write concise `docs/architecture.md` (<= 80 lines) and `GLOSSARY.md` (<= 100 lines, real domain terms from the codebase).
4. **Verify Without Breaking Anything**:
   - Run `node scripts/check_context.mjs`. Add any remaining legitimate legacy root config to `PROJECT_EXTRA_ROOT_*` (never whitelist real temp junk — report stray temp files to the user instead).
   - Confirm zero business code was modified and existing tests remain unaffected.

**Done when**: `node scripts/check_context.mjs` passes, existing business code is untouched, and every `docs/specs/<mod>.md` matches reality.
