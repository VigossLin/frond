---
name: frond-prune
description: Digest changes & inbox notes since last prune (local or cloud), sync native path rules, trim or run reset-audit, reconcile cards, verify, advance watermark, and optionally commit.
disable-model-invocation: true
---

# Memory Consolidation & Pruning (`frond-prune`)

Run anytime — after a single task, parallel multi-agent sessions, or a cloud/CI routine. Works with **or without Git** (falls back to `Frond-Prune: true` Git trailers in stateless cloud sandboxes). Write updates in the repo's doc language. Flags: `--no-commit`, `--audit` (force deep reset-audit), `--gc-all` (force full `scratch/` wipe when solo).

0. **Pre-Flight Initialization Guard (Never Mutate Uninitialized Repos)**:
   - Check whether `scripts/check_context.mjs` exists in the workspace root BEFORE cleaning, editing, or deleting anything.
   - If missing: **STOP immediately** (zero file changes, zero `scratch/` cleanup, never improvise manual pruning or ad-hoc docs).
     - Interactive session → ask concisely in the user's language:
       - EN: `🌿 This workspace is not initialized with frond yet (no files were touched).` / `- Run non-destructive /frond-init now to set up the context system first? (business code stays untouched)`
       - ZH: `🌿 当前目录尚未接入 frond（未改动任何文件）` / `- 是否需要先无损执行 /frond-init 建立上下文体系？（不改动业务代码）`
       - If the user confirms, run the standard `/frond-init` workflow; if declined, stop cleanly.
     - Unattended / cloud routine → exit safely with a 1-line notice to run `/frond-init` first.
1. **Safe Cleanup & Incremental Diff**:
   - Run `node scripts/check_context.mjs --gc --diff` (preserves `<60m` active `scratch/` probes from concurrent agents; add `--gc-all` only when certain no parallel session is using `scratch/`).
   - Review changed files, affected module specs, pending `tasks/inbox/*.md` notes, active cards, growth hints, and any `AUDIT DUE` banner.
2. **Digest Learnings, Inbox & Organic Growth**:
   - Process all `tasks/inbox/*.md` notes plus durable learnings from the diff/session: update `AGENTS.md` (auto-fill TBD summary/test command; capture taste, threat boundaries, or traps with `[why: <reason>; YYYY-MM]`) or affected `docs/specs/<mod>.md` (flip `status` to `production` / `已投产` once a planned module ships). Delete processed `tasks/inbox/*.md` files.
   - **Promote to Code First**: before adding a new gotcha/rule in Markdown, check if a test, type check, or script can enforce it permanently — prefer code guardrails over prose.
   - **Grow On Demand**: if `--diff` notes distinct new code modules without specs, propose creating `docs/specs/<mod>.md` with YAML `paths:` + `status:` frontmatter, Fast Check + Self-Verify, and an entry in `AGENTS.md`.
3. **Light Hygiene (Every Run) + Deep Reset-Audit (When Due or `--audit`)**:
   - **Every run (fast, non-intrusive)**: keep affected specs synced to current truth, delete rules directly contradicted by the diff, deduplicate merged inbox notes, and replace relative dates with concrete dates.
   - **When `AUDIT DUE` appears or `--audit` is passed**: review rules across `AGENTS.md`, `docs/specs/*.md`, and any optional global docs (`docs/principles.md`, `docs/architecture.md`, `GLOSSARY.md`) using `[why: ...]` provenance; present a concise **Reset-Audit Table** (`Retire` / `Promote-to-Test` / `Keep`). In interactive sessions, wait for user approval before deleting uncertain rules and pass `--mark-audited` in Step 5 once confirmed; in unattended/cloud routines, output the table in the PR/summary without deleting uncertain rules or marking audited.
4. **Reconcile Active Task Cards (`tasks/active/*.md`)**:
   - Update `Current Snapshot & Next Step` for unfinished cards (flag `[STALE >14d]`); for verified-green finished cards, append 1 compact JSON line (`id`, `git_tag`, `closed_at`, `title`, `modules`, `summary`) to `tasks/history.jsonl` and **delete** the card. For large multi-module changes, suggest `/frond-review` if not yet reviewed.
5. **Sync Native Rules, Verify, Adaptive Closeout & Advance Watermark**:
   - Run `node scripts/check_context.mjs --sync-rules` and the project's test command (stop without committing or advancing watermark if any gate fails).
   - **No Git, `--no-commit`, or clean Git working tree** → run `node scripts/check_context.mjs --mark-pruned` (add `--mark-audited` if a deep audit was confirmed) and output a concise summary.
   - **Git + pending changes** → inspect `git status --short` (never blind `git add -A`), selectively stage intended paths, commit with trailer `Frond-Prune: true` (plus `Frond-Audit: true` if deep audit was confirmed) in the commit body, then run `node scripts/check_context.mjs --mark-pruned` (`--mark-audited` if audited). On an otherwise clean `main`/`master` branch (e.g., scheduled routine touching docs only), open a branch or leave edits unstaged instead of force-committing directly to `main`.
