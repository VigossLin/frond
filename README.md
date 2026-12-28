<div align="center">

# LiteSpec

**Minimalist context & memory management for coding agents.**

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
  <a href="#key-features">Key Features</a> ·
  <a href="#30-second-quick-start">Quick Start</a> ·
  <a href="#why-litespec">Why LiteSpec</a> ·
  <a href="#skill-reference">Skill Reference</a>
</p>

</div>

---

## Key Features

- **Cross-session, cross-agent, cross-device memory**: Stored purely as Markdown in Git — syncs seamlessly across sessions, agents, and machines with no local SQLite or background daemon.
- **Progressive disclosure to save tokens**: Root `AGENTS.md` stays a compact index; each task reads only the relevant module doc instead of loading the entire repository.
- **Task tracking with one-command archive & cleanup**: Track active work cleanly, then purge scratch files, update affected module docs, and archive-and-delete finished cards so docs never bloat.
- **Radically light & restrained**: Distilled from OpenSpec with heavy ceremony stripped out; ships locked EN/ZH templates for consistent output across any model.
- **Works with major agents without hijacking your workflow**: Natively compatible with Codex, Claude Code, Antigravity, OpenCode, Cursor, Gemini CLI, Pi, and more — keep coding in natural language.

---

## 30-Second Quick Start

> [!NOTE]
> Requires **Node.js >= 20** (works across Windows, macOS, and Linux for Python, TypeScript, Go, Rust, Java, and monorepos). See [`examples/sample-project/`](./examples/sample-project/) for a complete runnable initialized repository.

### 1. Install all 3 global skills in one command

Built on the open **[Agent Skills (`agentskills.io`)](https://agentskills.io)** standard:

```bash
npx skills@latest add VigossLin/litespec -g
```

<details>
<summary><b>Target specific agents, update, or install locally</b></summary>

```bash
# Install only for specific agents
npx skills@latest add VigossLin/litespec -g -a claude-code -a codex -a opencode -a antigravity -a cursor

# Update installed skills later
npx skills@latest update

# Install from a local clone
npx skills@latest add ./path/to/litespec -g
```

</details>

<details>
<summary><b>Native trigger prefix across major coding agents</b></summary>

All agents run the exact same `SKILL.md` standard; only the command prefix follows each tool's convention:

| Action | Claude Code / OpenCode / Antigravity / Cursor / Gemini CLI | Codex | Pi |
|---|---|---|---|
| Initialize a blank repo | `/litespec-init` | `$litespec-init` | `/skill:litespec-init` |
| Adopt into an existing repo | `/litespec-adopt` | `$litespec-adopt` | `/skill:litespec-adopt` |
| Wrap up, clean & auto-commit | `/wrap` | `$wrap` | `/skill:wrap` |

</details>

### 2. Initialize or adopt in any repository

- **New / blank repo** (defaults to English template; pass `--lang zh` for Chinese):
  ```text
  /litespec-init            # Default English template
  /litespec-init --lang zh  # Chinese template
  ```
  The agent confirms your project goal, tech stack, and initial modules, stamps out the locked deterministic template skeleton, fills only the `<!-- FILL: ... -->` slots, and verifies `node scripts/check_context.mjs`.
- **Existing repo** (non-destructive, zero edits to business code):
  ```text
  /litespec-adopt           # Default English (auto-matches if existing repo docs are Chinese)
  /litespec-adopt --lang zh # Force Chinese template
  ```
- **After finishing & accepting any task** (automatically follows the repo's language):
  ```text
  /wrap
  ```

<details>
<summary><b>Standalone zero-AI CLI (optional)</b></summary>

```bash
npx github:VigossLin/litespec init  <target-dir> --lang en --modules api,storage --name my-app
npx github:VigossLin/litespec adopt <target-dir> --lang en --modules core,worker
```

</details>

---

## Why LiteSpec

### 1. Completed Tasks Rot Searches and Context Over Time
Dumping finished task logs into `archive/` folders or append-only journals fills `grep`/`glob` with stale noise. LiteSpec caps `tasks/active/` at 3 cards; on close, durable changes are merged into the module doc, one compact JSON line (`git_tag: "[NNNN]"`) is written to `tasks/history.jsonl`, and the finished card is **deleted** (Git preserves full history via `git log --grep="[0001]"`).

### 2. Monolithic Docs Waste Tokens; Missing Docs Cause Hallucinations
A 500-line `AGENTS.md` taxes every turn, while undocumented repos force models to guess. LiteSpec enforces 2-tier progressive disclosure: root `AGENTS.md` (<= 80 lines) serves as a clean index, and each module maintains one current-state doc in `docs/specs/<mod>.md` (<= 80 lines) loaded strictly on demand.

### 3. Throwaway Demos & Debug Scripts Pollute the Codebase
One-off scripts like `demo_test.py` or `tmp_probe.js` often linger in root or `src/` and mislead future sessions. LiteSpec isolates all disposable files in `.gitignore`d `scratch/`, paired with zero-dependency `node scripts/check_context.mjs` to guard line budgets, root cleanliness, dead pointers, temp leaks, and `--gc` cleanup.

### 4. Free-Form AI Scaffolding Drifts Across Models
Asking LLMs to author guidelines from scratch yields inconsistent layouts across different models. LiteSpec stamps out locked EN/ZH skeletons deterministically first and restricts the agent strictly to filling `<!-- FILL: ... -->` slots in place.

---

## Skill Reference

All 3 skills set **`disable-model-invocation: true`** — **zero permanent context overhead**, triggered only when you explicitly invoke them:

| Skill | Use Case | Parameters | What It Does |
|---|---|---|---|
| [`litespec-init`](./skills/litespec-init/SKILL.md) | New / blank repos | `[--lang en\|zh]` *(default `en`)* | Stamps locked template skeleton, fills project slots in place, verifies guard |
| [`litespec-adopt`](./skills/litespec-adopt/SKILL.md) | Existing repos | `[--lang en\|zh]` *(default `en` or existing lang)* | Scans code read-only, scaffolds non-destructively (auto-whitelists legacy root), writes real module docs |
| [`wrap`](./skills/wrap/SKILL.md) | Post-acceptance closeout | *(none — automatic)* | Purges `scratch/`, syncs changed module docs, updates snapshot or archives-and-deletes cards, verifies & auto-commits |

---

## Local Development & Testing

Templates and scaffolding logic live in `core/` (single source of truth) and sync into self-contained `skills/` and [`examples/sample-project/`](./examples/sample-project/):

```bash
npm run sync   # Sync core/ changes into skills/ and examples/
npm test       # Run end-to-end tests (sync parity, EN/ZH zero-AI init, adopt, example check)
```

License: [MIT](./LICENSE)
