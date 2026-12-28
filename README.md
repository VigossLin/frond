<div align="center">

# LiteSpec

**Zero-entropy project context, living module fact-bases, and one-command `wrap` cleanup for AI coding agents.**

<p>
  <a href="./README.md"><img src="https://img.shields.io/badge/Language-English-0969da?style=for-the-badge" alt="English" /></a>
  <a href="./README.zh-CN.md"><img src="https://img.shields.io/badge/语言-简体中文-6e7781?style=for-the-badge" alt="简体中文" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Standard-Agent%20Skills-111827?style=flat-square" alt="Agent Skills Standard" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/Dependencies-0-0ea5e9?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Storage-Pure%20Git%20Markdown-f97316?style=flat-square&logo=git&logoColor=white" alt="Pure Git Markdown" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" /></a>
</p>

<p>
  <a href="#30-second-quick-start">Quick Start</a> ·
  <a href="#language-selection---lang">Language Options</a> ·
  <a href="#why-litespec-exists">Why LiteSpec</a> ·
  <a href="#what-an-initialized-repo-looks-like">Example Repo</a> ·
  <a href="#skill-reference">Skill Reference</a>
</p>

</div>

---

Heavyweight spec frameworks (Spec-Kit, BMAD, full OpenSpec) take over your whole workflow and pile up archived Markdown folders; local memory daemons trap project knowledge in SQLite outside Git where teams and multiple machines cannot sync cleanly.

**LiteSpec** stays radically light: **100% pure-Git locked templates + a zero-dependency Node guard script**. Keep coding in plain natural language — LiteSpec guarantees consistent structure across models of any strength, loads only the module context each task touches, and stays crisp even after 1,000+ completed tasks.

---

## 30-Second Quick Start

> [!NOTE]
> Requires **Node.js >= 20** (works across Windows, macOS, and Linux for Python, TypeScript, Go, Rust, Java, and monorepos).

### 1. Install all 3 global skills in one command

Built on the open **[Agent Skills (`agentskills.io`)](https://agentskills.io)** standard — works natively across **Claude Code, Codex, OpenCode, Antigravity, Cursor, Gemini CLI, GitHub Copilot, Pi, Windsurf, and Zed**:

```bash
npx skills@latest add VigossLin/litespec -g
```

<details>
<summary><b>Target specific agents, update, or install from a local clone</b></summary>

```bash
# Install only for specific agents
npx skills@latest add VigossLin/litespec -g -a claude-code -a codex -a opencode -a antigravity -a cursor

# Update installed skills later
npx skills@latest update

# Local development install
npx skills@latest add ./path/to/litespec -g
```

</details>

<details>
<summary><b>Trigger prefix across major coding agents</b></summary>

All agents run the exact same `SKILL.md` standard; only the command prefix follows each tool's native convention:

| Action | Claude Code / OpenCode / Antigravity / Cursor / Gemini CLI | Codex | Pi |
|---|---|---|---|
| Initialize a blank repo | `/litespec-init` | `$litespec-init` | `/skill:litespec-init` |
| Adopt into an existing repo | `/litespec-adopt` | `$litespec-adopt` | `/skill:litespec-adopt` |
| Wrap up, clean & auto-commit | `/wrap` | `$wrap` | `/skill:wrap` |

</details>

### 2. Initialize or adopt a repository

- **New / blank repo** (defaults to English templates):
  ```text
  /litespec-init
  ```
  The agent asks 3 short questions (project goal, tech stack, 2–5 core modules), stamps out the locked deterministic template skeleton, fills only the `<!-- FILL: ... -->` slots, and verifies everything passes `node scripts/check_context.mjs`.
- **Existing repo** (non-destructive, zero edits to business code):
  ```text
  /litespec-adopt
  ```
- **After finishing & accepting any task**:
  ```text
  /wrap
  ```

---

## Language Selection (`--lang`)

LiteSpec ships **locked, hand-crafted deterministic templates** in both English (`en`) and Simplified Chinese (`zh`) inside one unified repository — the AI never invents structure from scratch, ensuring identical quality across both frontier and smaller models.

| Command | Template Language | Behavior |
|---|---|---|
| `/litespec-init` | **English (default)** | Stamps `en` locked templates; asks 3 short setup questions and fills slots |
| `/litespec-init --lang zh` | **简体中文** | Stamps `zh` locked templates; fills all docs (`AGENTS.md`, `docs/specs/*.md`, `GLOSSARY.md`) in Chinese |
| `/litespec-init --lang en` | **English** | Explicitly forces `en` locked templates even if you chat in another language |
| `/litespec-adopt` | **English default** *(or matches existing Chinese docs)* | Non-destructive scan; pass `--lang zh` or `--lang en` to force explicitly |
| `/wrap` | **Follows repo language** | Automatically matches the language already used in `AGENTS.md` / `docs/specs/*.md` |

> [!TIP]
> **Standalone Zero-AI CLI**: You can also stamp out the exact locked templates directly from the terminal without invoking any LLM — the generated skeleton passes `node scripts/check_context.mjs` out of the box:
> ```bash
> npx github:VigossLin/litespec init  <target-dir> --lang en --modules api,storage --name linkshort
> npx github:VigossLin/litespec init  <target-dir> --lang zh --modules api,storage --name linkshort
> npx github:VigossLin/litespec adopt <target-dir> --lang en --modules core,worker
> ```

---

## Why LiteSpec Exists

### 1. Context Rot After Hundreds of Completed Tasks
- **Problem**: Dumping completed task logs into `archive/` folders or append-only journals fills `grep`/`glob` with dead noise and degrades agent attention.
- **Fix**: **Hot board + 1-line cold index + delete closed cards.** At most 3 active cards live in `tasks/active/`. On close, durable truth merges into `docs/specs/<mod>.md`, one compact JSON line (`git_tag: "[NNNN]"`) is appended to `tasks/history.jsonl`, and the finished card is **deleted** (Git preserves full history via `git log --grep="[0001]"`).

### 2. Giant Docs Waste Tokens; Missing Docs Cause Hallucinations
- **Problem**: A 500-line `AGENTS.md` taxes every turn; zero docs leave agents guessing from stale pretraining priors.
- **Fix**: **Strict 2-tier progressive disclosure.** Root `AGENTS.md` (<= 80 lines) is a compressed map; each module owns one living fact-base `docs/specs/<mod>.md` (<= 80 lines, **current state only**). Touching `api` loads only `docs/specs/api.md`, never unrelated modules.

### 3. Throwaway Demos & Debug Scripts Litter the Repo
- **Problem**: Agents scatter `demo_test.py`, `tmp_probe.js`, and `debug.csv` across root and `src/`, polluting searches and confusing future sessions.
- **Fix**: **Quarantined `scratch/` (`.gitignore`d) + deterministic guard.** All one-off probes live exclusively in `scratch/`. Zero-dependency `node scripts/check_context.mjs` enforces line budgets, root whitelist, temp-filename leak detection, zero dead pointers, and zero orphan specs — plus `--gc` to wipe `scratch/` and caches in milliseconds.

### 4. Free-Form AI Scaffolding Drifts Across Models
- **Problem**: Asking an LLM to generate project guidelines from scratch produces wildly inconsistent structures across models ("千人千面").
- **Fix**: **Locked template skeleton + strict in-place slot-filling.** `scaffold.mjs` stamps the exact immutable structure first; the LLM only fills `<!-- FILL: ... -->` slots without touching headings or rules.

---

## What an Initialized Repo Looks Like

Inspect the complete, runnable reference project in **[`examples/sample-project/`](./examples/sample-project/)** (a minimal URL shortener with a completed `[0001]` in cold history and an in-progress `[0002]` card), and run its guard directly:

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

| Skill | Use Case | Parameters | What It Does |
|---|---|---|---|
| [`skills/litespec-init`](./skills/litespec-init/SKILL.md) | New / blank repos | `[--lang en\|zh]` *(default `en`)* | Stamps locked template skeleton + fills `<!-- FILL: ... -->` slots strictly in place + runs guard |
| [`skills/litespec-adopt`](./skills/litespec-adopt/SKILL.md) | Existing repos | `[--lang en\|zh]` *(default `en` or existing repo lang)* | Read-only code scan + non-destructive scaffold (auto-whitelists legacy root entries) + code-verified specs |
| [`skills/wrap`](./skills/wrap/SKILL.md) | Post-acceptance closeout | *(none — zero flags)* | Cleans `scratch/`, syncs living specs, hands off or closes-and-deletes cards, verifies guard + tests, auto-commits when green |

---

## Contributing & Local Development

All locked templates and scaffolding logic live in `core/` (single source of truth) and sync into self-contained `skills/` and `examples/sample-project/`:

```bash
# Sync core/ changes into self-contained skills/ and examples/
npm run sync

# Run end-to-end tests (sync parity, EN/ZH zero-AI instant pass, adopt, red/green guard, example check)
npm test
```

License: [MIT](./LICENSE)
