---
name: wrap
description: Clean scratch/, sync living module docs, hand off or archive-and-delete finished task cards, verify, and auto-commit.
disable-model-invocation: true
---

# Post-Acceptance Wrap-Up & Auto-Commit (`wrap`)

Run this single zero-flag flow after accepting work. **`wrap` is repo-state-driven**: it inspects actual repository state (`git status`, `git diff`, `scratch/`, and ALL cards under `tasks/active/`), so it works identically whether invoked right after a single task OR once after multiple parallel sessions / worktrees finish. Write all doc updates, snapshots, cold summaries, and commit messages in the repository's documentation language.

1. **Clean Scratchpad & Scan Full Repo Diff**:
   - If `scripts/check_context.mjs` exists, run `node scripts/check_context.mjs --gc` to purge `scratch/` and caches (otherwise inspect and clear `scratch/` manually).
   - Run `git status --short` and `git diff --stat` to identify every touched module and file across all pending changes.
2. **Sync Affected Module Docs (`docs/specs/*.md`)**:
   - Compare `git diff` against every affected module. Only when behavior, public interfaces, constraints, gotchas, or verification commands changed, update the corresponding `docs/specs/<mod>.md` to reflect **current truth only** (prune stale prose; never write changelogs).
   - Update `docs/architecture.md`, `GLOSSARY.md`, or `docs/adr/` only when cross-module seams, domain terminology, or hard-to-reverse trade-offs changed. Skip if unchanged.
3. **Reconcile ALL Active Task Cards (`tasks/active/*.md`)**:
   - **No active cards** (small change) → skip task card updates.
   - For **each** card in `tasks/active/`:
     - If acceptance criteria remain unfinished → check off only criteria backed by real command output, and overwrite the bottom snapshot section (`Current Snapshot & Next Step`) for the next session.
     - If all acceptance criteria are verified green → **auto-close**:
       1. Append 1 compact JSON line to `tasks/history.jsonl` containing `id`, `git_tag` (`"[NNNN]"`), `closed_at`, `title`, `modules`, and `summary` (traceable via `git log --grep="[NNNN]"`).
       2. Update `tasks/BOARD.md`: remove from `Active`, add to `Recently Completed`, and trim to at most the latest 5 entries.
       3. **Delete** the finished `tasks/active/NNNN-*.md` card (Git preserves full history).
4. **Opportunistic Context Compaction**:
   - If any hot context file approaches or exceeds its line budget in `scripts/check_context.mjs`, tighten redundant wording immediately.
5. **Final Gate & Auto-Commit**:
   - Run `node scripts/check_context.mjs` (if present) plus the project's test command declared in `AGENTS.md` / `docs/specs/`.
   - **All green & pending changes exist**: run `git add -A && git commit -m "<[NNNN] or [NNNN,MMMM] or [chore]> <concise summary>"` and report the commit hash, updated module docs, closed cards, and cleanup summary.
   - **Any check fails**: stop without committing, report the failure, and fix before committing.

**Done when**: `scratch/` is clean, all affected module docs are synced, every active card is handed off or closed-and-deleted, all guards/tests pass, and an atomic `git commit` is created.
