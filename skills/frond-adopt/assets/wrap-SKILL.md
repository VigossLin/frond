---
name: wrap
description: Digest changes since last wrap (Git or folder), extract & prune memory, reconcile task cards, verify, advance watermark, and optionally commit.
disable-model-invocation: true
---

# Memory Consolidation & Wrap-Up (`wrap`)

Run anytime — after a single task, once after multiple parallel sessions, or on a schedule. **`wrap` is watermark-driven**: it digests every change since the last wrap (works with **or without Git**), never misses elapsed commits, and does not depend on any single session's chat history (in-session corrections are captured live into docs as they happen). Write all updates and messages in the repo's documentation language. Supports optional `--no-commit`.

1. **Clean Scratchpad & Compute Exact Incremental Diff**:
   - Run `node scripts/check_context.mjs --gc --diff` to purge `scratch/` and list all files & module specs changed since the last wrap watermark (plus active card ages and Git status).
2. **Extract Durable Learnings (No Noise)**:
   - From the incremental diff (and current conversation, if any), capture durable invariants, user style/design preferences, non-obvious gotchas, or changed verification commands into `AGENTS.md` (`Principles & Preferences`) or `docs/specs/<mod>.md`.
   - Skip one-off debug chatter; never mirror raw code or function lists.
3. **Consolidate, Align & Prune (Anti-Rot)**:
   - Update affected `docs/specs/<mod>.md` (and `docs/architecture.md` / `GLOSSARY.md` / `docs/adr/` only when seams, terms, or hard-to-reverse trade-offs changed) to reflect **current truth only**.
   - **Actively prune**: resolve contradictory rules, deduplicate quick notes captured across parallel sessions, replace relative dates ("yesterday"/"last week") with concrete dates or drop them, and trim rules already enforced by tests/linters so every hot doc stays well within budget.
4. **Reconcile Active Task Cards (`tasks/active/*.md`)**:
   - For multi-module or long-session changes, prefer a fresh read-only subagent (when supported) to independently verify acceptance criteria and spec sync against the diff.
   - For each card in `tasks/active/`: overwrite `Current Snapshot & Next Step` if unfinished (flag `[STALE >14d]` cards for user decision); if all criteria are verified green, append 1 compact JSON line (`id`, `git_tag`, `closed_at`, `title`, `modules`, `summary`) to `tasks/history.jsonl` and **delete** the card.
5. **Final Gate, Adaptive Closeout & Advance Watermark**:
   - Run the project's test command and `node scripts/check_context.mjs` (if any check fails, stop without committing or advancing the watermark).
   - **No Git repo** → skip commit, run `node scripts/check_context.mjs --mark-wrapped`, and report updated docs, pruned rules, closed cards, and cleanup summary.
   - **Git repo + `--no-commit`** → skip commit, run `node scripts/check_context.mjs --mark-wrapped`, and report ready state.
   - **Git repo + pending changes** → inspect `git status --short` first (stop if unexpected secrets or stray untracked files appear; never blind `git add -A`), selectively stage intended paths, and commit (`<[NNNN] or [chore]> <summary>`), then run `node scripts/check_context.mjs --mark-wrapped` (since `.frond-state.json` is `.gitignore`d, this cleanly records the post-commit `HEAD`). On a feature branch/worktree, also output a concise PR-ready summary. On an otherwise clean `main`/`master` branch (e.g., scheduled audit touching docs only), leave doc edits unstaged or on a new branch rather than force-committing directly to `main`, then mark wrapped.

**Done when**: `scratch/` is clean, all changes since the last wrap are digested, stale/conflicting memory is pruned, active cards are reconciled, tests & `check_context.mjs` pass, closeout matches the workspace mode, and `--mark-wrapped` has updated the watermark.
