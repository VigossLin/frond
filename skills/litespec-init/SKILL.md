---
name: litespec-init
description: Initialize a greenfield repository using LiteSpec's locked EN/ZH deterministic templates and strict slot-filling.
disable-model-invocation: true
---

# Initialize a New Project (`litespec-init`)

Bootstrap a blank or new repository with **LiteSpec's locked deterministic template skeleton** (`AGENTS.md`, `CLAUDE.md`, `GLOSSARY.md`, `docs/architecture.md`, `docs/specs/<mod>.md`, `tasks/BOARD.md`, `scripts/check_context.mjs`, `.agents/skills/wrap/SKILL.md`).

**Anti-Drift Principle**: NEVER invent your own document layout or rewrite the LiteSpec rules from scratch. Stamp out the locked EN/ZH templates first via `scaffold.mjs`, then ONLY fill the `<!-- FILL: ... -->` slots in place.

## Steps

1. **Gather Minimal Inputs**: If not already stated in the user's message, ask once concisely for:
   - Project name & 1-sentence goal
   - Primary language/tech stack
   - 2–5 initial module slugs (e.g. `api,storage`)
2. **Stamp Out the Locked Template Skeleton**: Pick `--lang zh` if the user communicates in Chinese, otherwise `--lang en`, and run the bundled script relative to this skill directory:
   ```bash
   node <skill-dir>/scripts/scaffold.mjs . --mode init --lang <en|zh> --modules <m1,m2,...> --name <project-name>
   ```
3. **Strict In-Place Slot Filling Only**:
   - Replace every `<!-- FILL: ... -->` marker across `AGENTS.md`, `GLOSSARY.md`, `docs/architecture.md`, and each `docs/specs/<mod>.md` with concise, concrete facts for this project.
   - **Keep all section headings, tables, and the 5 LiteSpec rules verbatim** (no freestyle restructuring or fluff).
   - Append stack-specific ignore entries to `.gitignore` (e.g., `node_modules/`, `.venv/`, `target/`).
4. **Verify Zero Leftover Slots & Green Guard**:
   - Confirm zero `<!-- FILL:` markers remain in the repository.
   - Run `node scripts/check_context.mjs --gc` until `LITESPEC CONTEXT CHECK PASSED`.
   - If not yet a Git repo, run `git init -b main`. Report created files and ask whether to make the initial commit.

**Done when**: Every `<!-- FILL: ... -->` slot is filled without altering the locked template structure, and `node scripts/check_context.mjs` passes cleanly.
