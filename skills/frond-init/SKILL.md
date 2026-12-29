---
name: frond-init
description: Initialize a greenfield repository with frond locked templates (--lang en default, --lang zh for Chinese) and strict slot-filling.
disable-model-invocation: true
---

# Initialize a New Project (`frond-init`)

Bootstrap a blank or new repository with **frond's locked deterministic template skeleton** (`AGENTS.md`, `CLAUDE.md`, `GLOSSARY.md`, `docs/architecture.md`, `docs/specs/<mod>.md`, `tasks/active/`, `scripts/check_context.mjs`, `.agents/skills/wrap/SKILL.md`, and zero-side-effect `.claude/settings.json` pre-edit spec hint hook).

**Anti-Drift Principle**: NEVER invent your own document layout or rewrite the frond rules from scratch. Stamp out the locked template first via `scaffold.mjs`, then ONLY fill the `<!-- FILL: ... -->` slots in place.

## Language Selection (`--lang`)

- Parse `--lang en` or `--lang zh` from the user's invocation arguments.
- **Default when omitted**: `--lang en` (English).
- All generated templates, slot values, and follow-up questions follow the selected `--lang`.

## Steps

1. **Gather Minimal Project Inputs (Single Lightweight Round)**: If the user ran bare `frond-init` (or `frond-init --lang zh`) without a project description, ask once concisely (in the selected `--lang`) for:
   - Project name & 1-sentence goal
   - Primary language / tech stack
   - 2–5 initial module slugs (e.g. `api,storage`; if the user hasn't decided yet, propose a sensible 2–4 module split for quick confirmation)
2. **Stamp Out the Locked Template Skeleton**: Run the bundled script relative to this skill directory:
   ```bash
   node <skill-dir>/scripts/scaffold.mjs . --mode init --lang <en|zh> --modules <m1,m2,...> --name <project-name>
   ```
3. **Strict In-Place Slot Filling Only**:
   - Replace every `<!-- FILL: ... -->` marker across `AGENTS.md`, `GLOSSARY.md`, `docs/architecture.md`, and each `docs/specs/<mod>.md` with concise, concrete facts (focus specs on invariants, gotchas, and verification — never mirror raw code).
   - **Keep all section headings, tables, and the 6 frond rules verbatim** (no freestyle restructuring or fluff).
   - Append stack-specific ignore entries to `.gitignore` (e.g., `node_modules/`, `.venv/`, `target/`).
4. **Verify Zero Leftover Slots & Green Guard**:
   - Run `node scripts/check_context.mjs --gc --mark-wrapped` until `FROND CONTEXT CHECK PASSED` (this enforces zero leftover `<!-- FILL:` slots and initializes the wrap watermark).
   - Report created files cleanly (works both with and without Git; if in a Git repo, ask whether to make the initial commit).

**Done when**: Every `<!-- FILL: ... -->` slot is filled without altering the locked template structure, and `node scripts/check_context.mjs --mark-wrapped` passes cleanly.
