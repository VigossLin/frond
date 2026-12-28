# LiteSpec

**English** | [简体中文](./README.zh-CN.md)

**Zero-entropy project context, living module fact-bases, and one-command `wrap` cleanup for AI coding agents.**

Heavyweight spec frameworks (Spec-Kit, BMAD, full OpenSpec) take over your whole workflow and pile up archived Markdown folders; local memory daemons trap project knowledge in SQLite outside Git where teams and multiple machines cannot sync cleanly.

**LiteSpec** stays radically light: **100% pure-Git Markdown + a zero-dependency Node guard script**. Keep coding with plain natural language; LiteSpec ensures every agent loads only the exact module context it needs and stays razor-sharp even after 1,000+ completed tasks.

---

## 30-Second Quick Start

> Requirements: **Node.js >= 20** (works across Windows, macOS, and Linux for Python, TypeScript, Go, Rust, Java, and monorepos).

### 1. Install all 3 global skills in one command

Built on the open **[Agent Skills (`agentskills.io`)](https://agentskills.io)** standard — works across **Claude Code, Codex, OpenCode, Antigravity, Cursor, Gemini CLI, GitHub Copilot, Pi, Windsurf, and Zed**:

```bash
npx skills@latest add VigossLin/litespec -g
```

<details>
<summary><b>Per-agent install, updates, and local testing</b></summary>

Target specific agents explicitly:

```bash
npx skills@latest add VigossLin/litespec -g -a claude-code -a codex -a opencode -a antigravity -a cursor
```

Update installed skills later:

```bash
npx skills@latest update
```

Install from a local clone:

```bash
npx skills@latest add ./path/to/litespec -g
```

</details>

<details>
<summary><b>How to invoke across major coding agents</b></summary>

All agents share the exact same `SKILL.md` standard; only the trigger prefix follows each tool's native convention:

| Action | Claude Code / OpenCode / Antigravity / Cursor / Gemini CLI | Codex | Pi |
|---|---|---|---|
| Initialize a blank repo | `/litespec-init` | `$litespec-init` | `/skill:litespec-init` |
| Adopt into an existing repo | `/litespec-adopt` | `$litespec-adopt` | `/skill:litespec-adopt` |
| Wrap up, clean & auto-commit | `/wrap` | `$wrap` | `/skill:wrap` |

**Locked EN & ZH Templates (Not Free-Form AI Generation)**: LiteSpec ships deterministic, hand-crafted template skeletons for both `--lang en` and `--lang zh`. `scaffold.mjs` stamps out the exact fixed structure (`AGENTS.md`, `GLOSSARY.md`, `docs/architecture.md`, `docs/specs/<mod>.md`, `tasks/BOARD.md`, `scripts/check_context.mjs`) first — **passing `check_context.mjs` even with zero AI**. The agent is restricted strictly to filling `<!-- FILL: ... -->` slots in place, guaranteeing consistent structure across models of any strength.

</details>

<details>
<summary><b>Standalone zero-AI CLI (optional)</b></summary>

```bash
# Deterministic scaffold — passes check_context.mjs out of the box with zero AI
npx github:VigossLin/litespec init  <target-dir> --lang en --modules api,storage --name linkshort
npx github:VigossLin/litespec adopt <target-dir> --lang zh --modules data,engine
```

</details>

### 2. Use it in any repo

- **New project**: Open an agent session and run `/litespec-init Build a URL shortener in TypeScript + SQLite with api and storage modules`
- **Existing project**: Open an agent session and run `/litespec-adopt` (scans real code, auto-whitelists legacy root files, writes real living specs without touching business code)
- **Finish any task**: Code naturally, verify results, then run **`/wrap`** to clean `scratch/`, sync changed living specs, hand off or close-and-delete finished task cards, pass checks, and auto-commit.

---

## Why LiteSpec Exists (4 Failure Modes → Concrete Fixes)

### #1: Context Rot After Hundreds of Completed Tasks
- **The problem**: Dumping completed task logs into `archive/` folders or append-only journals fills `grep`/`glob` with dead noise and degrades agent attention over time.
- **The fix**: **Hot board + 1-line cold index + delete closed cards.** At most 3 active cards live in `tasks/active/`. On close, durable truth is folded into `docs/specs/<mod>.md`, one compact JSON line (tagged `[NNNN]`) is appended to `tasks/history.jsonl`, and the finished card is **deleted** (Git preserves full history forever via `git log --grep="[0001]"`).

### #2: Giant Monolithic Docs Waste Tokens; Missing Docs Cause Hallucinations
- **The problem**: A 500-line `AGENTS.md` taxes every turn; zero docs leave agents guessing from stale pretraining priors.
- **The fix**: **Strict 2-tier progressive disclosure.** Root `AGENTS.md` (<= 80 lines) acts as a compressed map; each module owns one living fact-base `docs/specs/<mod>.md` (<= 80 lines, **current state only**). Touching `api` loads only `docs/specs/api.md`, never unrelated modules.

### #3: Throwaway Demos & Debug Scripts Litter the Repo
- **The problem**: Agents scatter `demo_test.py`, `tmp_probe.js`, and `debug.csv` across root and `src/`, polluting searches and confusing future sessions.
- **The fix**: **Quarantined `scratch/` (`.gitignore`d) + deterministic guard.** All one-off probes live exclusively in `scratch/`. Zero-dependency `node scripts/check_context.mjs` enforces hot-doc line budgets, root whitelist, temp-filename leak detection, zero dead pointers, and zero orphan specs — plus `--gc` to wipe `scratch/` and caches in milliseconds.

### #4: Closing Out Every Session Is Tedious & Error-Prone
- **The problem**: Repeating "clean temp files, update docs, update the board, run tests, commit" at the end of every session creates friction and drift.
- **The fix**: **One zero-flag `wrap` skill.** No sub-modes to remember — `wrap` automatically detects small edits, mid-task handoffs, or completed tasks, cleans `scratch/`, updates changed specs, closes and deletes verified cards, runs guards + tests, and **auto-commits only when everything is green**.

---

## What an Initialized Repo Looks Like (Runnable Example)

Browse the complete, runnable reference project in **[`examples/sample-project/`](./examples/sample-project/)** (a minimal URL shortener showing a completed `[0001]` in cold history and an in-progress `[0002]` card), and run its guard directly:

```bash
node examples/sample-project/scripts/check_context.mjs
```

```text
examples/sample-project/
├── AGENTS.md                           # Map + living-spec index + 5 LiteSpec rules (<= 80 lines)
├── CLAUDE.md                           # Cross-tool bridge (@AGENTS.md)
├── GLOSSARY.md                         # Canonical domain terms & _Avoid_ synonyms
├── docs/
│   ├── architecture.md                 # Module topology, seams & global invariants
│   ├── specs/                          # Living module fact-bases (current truth only, <= 80 lines each)
│   │   ├── api.md                      #   Routes, validation gotchas, deps & test command
│   │   └── storage.md                  #   LinkStore seam, adapters, gotchas & test command
│   └── adr/
│       └── 0001-sqlite-for-local-state.md  # Hard-to-reverse trade-off record (<= 50 lines)
├── tasks/
│   ├── BOARD.md                        # Single-screen board (Active <= 3, rolling top 5 done)
│   ├── active/
│   │   └── 0002-rate-limit.md          # Single-file in-flight card (deleted on close)
│   └── history.jsonl                   # Cold 1-line-per-task index (never auto-loaded)
├── scripts/
│   └── check_context.mjs               # Zero-dependency Node guard (budgets/hygiene/pointers/--gc)
├── .agents/skills/wrap/SKILL.md        # Repo-local wrap skill (works for teammates too)
└── .gitignore                          # Includes scratch/ quarantine
```

<details>
<summary><b>Walkthrough: what happens when you run <code>/wrap</code>?</b></summary>

1. Runs `node scripts/check_context.mjs --gc` to wipe `scratch/` and caches.
2. Checks `git diff` and updates `docs/specs/<mod>.md` **only** if a module's public interface, constraints, or verification command changed.
3. Handles task cards automatically:
   - **No active card** (small edit) → skips task tracking.
   - **Unfinished active card** → checks verified criteria and overwrites the bottom snapshot for next session.
   - **All criteria verified** → appends 1 line (`git_tag: "[0002]"`) to `tasks/history.jsonl`, updates `tasks/BOARD.md` (rolling top 5), and **deletes** `tasks/active/0002-rate-limit.md`.
4. Runs `node scripts/check_context.mjs` + project test suite.
5. If 100% green, automatically runs `git add -A && git commit -m "[0002] ..."` and prints the commit hash & summary (stops without committing if anything is red).

</details>

---

## Skill Reference

All 3 skills declare **`disable-model-invocation: true`** — **zero permanent context overhead** on every turn, triggered only when you explicitly invoke them:

| Skill | Use Case | What It Does |
|---|---|---|
| [`skills/litespec-init`](./skills/litespec-init/SKILL.md) | New / blank repos | Runs bundled scaffolder + generates zero-placeholder `AGENTS.md`, `docs/specs/*.md`, `GLOSSARY.md`, `docs/architecture.md`, and stack `.gitignore` in your language |
| [`skills/litespec-adopt`](./skills/litespec-adopt/SKILL.md) | Existing repos | Scans existing code read-only, installs guard non-destructively (auto-whitelisting legacy root entries), and distills accurate first-pass `docs/specs/*.md` |
| [`skills/wrap`](./skills/wrap/SKILL.md) | Post-acceptance closeout | Zero-flag cleanup, spec sync, card handoff or archive-and-delete, guard + test verification, and green-only auto-commit |

---

## Contributing & Local Development

All templates and scaffolding logic live in `core/` (single source of truth) and sync into self-contained `skills/` and `examples/sample-project/` copies:

```bash
# Sync core/ changes into self-contained skills/ and examples/
npm run sync

# Run end-to-end tests (sync parity, greenfield init, brownfield adopt, red/green guard, example check)
npm test
```

License: [MIT](./LICENSE)
