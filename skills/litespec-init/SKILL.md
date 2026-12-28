---
name: litespec-init
description: Initialize a greenfield repository with LiteSpec zero-entropy context, living module fact-bases, and /wrap.
disable-model-invocation: true
---

# Initialize a New Project (`litespec-init`)

Bootstrap a blank or brand-new repository with the **LiteSpec** pure-Git context architecture (`AGENTS.md` index + `docs/specs/<mod>.md` living fact-bases + hot/cold `tasks/` + `scratch/` quarantine + `wrap`).

**Language Rule**: Write all generated project documentation (`AGENTS.md`, `GLOSSARY.md`, `docs/architecture.md`, `docs/specs/*.md`, `tasks/BOARD.md`) in the user's conversation language.

## Steps

1. **Gather Minimal Project Context**: If not already stated in the user's message, ask once concisely for: (a) 1-sentence project goal, (b) primary language/tech stack, and (c) 2–5 initial core modules.
2. **Run Deterministic Scaffolder**: Execute the bundled script relative to this skill directory:
   ```bash
   node <skill-dir>/scripts/scaffold.mjs . --mode init
   ```
   This writes `scripts/check_context.mjs`, `CLAUDE.md`, `tasks/BOARD.md`, `.agents/skills/wrap/SKILL.md`, and appends `scratch/` to `.gitignore`.
3. **Populate Real Living Docs (Zero Placeholders)**:
   - Extend `.gitignore` for the project's tech stack (e.g., `node_modules/`, `.venv/`, `target/`).
   - Following `<skill-dir>/assets/spec-template.md`, create one concise `docs/specs/<mod>.md` (<= 80 lines, `status: planned`) per initial module.
   - Write `GLOSSARY.md` (<= 100 lines, canonical domain terms and `_Avoid_` synonyms, zero implementation details).
   - Write `docs/architecture.md` (<= 80 lines, module topology, seams, and architectural invariants).
   - Write root `AGENTS.md` (<= 80 lines): project overview, complete `docs/specs/*.md` index, the 5 LiteSpec rules (progressive disclosure, tiered task cards, `scratch/` quarantine, living fact-base sync, `wrap` closeout), and test/check commands.
4. **Verify & Prepare Git**:
   - Run `node scripts/check_context.mjs --gc` until `LITESPEC CONTEXT CHECK PASSED`.
   - If not yet a Git repo, run `git init -b main`. Summarize created files and ask whether to make the initial commit.

**Done when**: `node scripts/check_context.mjs` passes, every initial module has an indexed `docs/specs/<mod>.md`, and zero placeholder text remains.
