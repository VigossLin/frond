---
name: frond-init
description: Zero-question unified initializer — auto-detects new project (minimal sprout), existing codebase (non-destructive adopt), or existing frond repo (in-place upgrade) with --lang en|zh.
disable-model-invocation: true
---

# Unified Context Bootstrap & Upgrade (`frond-init`)

Zero-question setup for **any** workspace: auto-detects new projects, existing codebases, and frond upgrades via one single command.

## Language Selection (`--lang`)

- Honor explicit `--lang en` or `--lang zh`. When omitted, default to `--lang en`, or match `--lang zh` if existing repo docs or user prompt are clearly Chinese.

## Steps

1. **Silent Workspace Inspection (Zero Questions)**:
   - Inspect root read-only: **new project (`init`)** = empty or bare boilerplate only (no business code); **existing codebase (`adopt`)** = real business code without frond; **upgrade (`upgrade`)** = `scripts/check_context.mjs` or frond rules already present.
2. **Execute Deterministic Scaffolder**:
   - **New project (`init`)** — ask ZERO questions about idea, stack, modules, or taste (Meta-Context grows docs organically):
     ```bash
     node <skill-dir>/scripts/scaffold.mjs . --mode init --lang <en|zh>
     ```
   - **Existing codebase (`adopt`)** — scan read-only to identify real modules (0–6), code paths, test command, and non-obvious invariants/gotchas (zero edits to business code), then run (omit `--modules` if 0):
     ```bash
     node <skill-dir>/scripts/scaffold.mjs . --mode adopt --lang <en|zh> [--modules m1,m2] --name <project-name>
     ```
     Fill all `<!-- FILL: ... -->` slots from verified source code (update YAML `paths:` & `status: production` in specs). If `AGENTS.md` already existed, merge frond's index & Meta-Rules into it (`<= 80` lines) while preserving existing rules. If `CLAUDE.md` already existed without `@AGENTS.md`, fold its durable rules into `AGENTS.md` (`<= 80` lines) and replace `CLAUDE.md` with the 3-line `@AGENTS.md` pointer.
   - **Upgrade (`upgrade`)** — refresh engine & skills while preserving user docs and root whitelists:
     ```bash
     node <skill-dir>/scripts/scaffold.mjs . --mode upgrade --lang <en|zh>
     ```
     Inspect existing `AGENTS.md` and gently add missing v0.3 Meta-Rules (`[why: ...; YYYY-MM]`, `tasks/inbox/`, code-guardrails-first, `paths:`/`status:` spec sync, `frond-review`, `frond-prune`) without erasing user content.
3. **Sync Native Rules, Verify & Report Minimally**:
   - Run `node scripts/check_context.mjs --sync-rules --mark-pruned` until `FROND CONTEXT CHECK PASSED`.
   - Output **ONLY** a minimal 2–3 line status log in the chosen language (no tutorials or fluff):
     - New: `🌿 Status: New project 🆕` / `- Minimalist context foundation: initialized ✅` *(ZH: `🌿 项目现状：新项目 🆕` / `- 极简上下文地基：已建立 ✅`)*
     - Existing: `🌿 Status: Existing codebase ♻️` / `- Codebase read-only scan: done ✅` / `- Context system adopted (business code untouched): done ✅` *(ZH: `🌿 项目现状：已有代码库 ♻️` / `- 代码库只读扫描：已完成 ✅` / `- 上下文体系接入：已建立（未改动业务代码）✅`)*
     - Upgrade: `🌿 Status: Existing frond workspace ⬆️` / `- Engine & Meta-Context upgraded (existing memory preserved): done ✅` *(ZH: `🌿 项目现状：已接入 frond ⬆️` / `- 引擎与元规则升级：已完成（原有记忆已完整保留）✅`)*
