<div align="center">

<img src="./assets/logo.svg" width="96" height="96" alt="frond logo" />

# frond

**Minimalist context & memory management for coding agents.**

<p>
  <a href="./README.md"><img src="https://img.shields.io/badge/Language-English-0969da?style=for-the-badge" alt="English" /></a>
  <a href="./README.zh-CN.md"><img src="https://img.shields.io/badge/语言-简体中文-6e7781?style=for-the-badge" alt="简体中文" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Standard-Agent%20Skills-111827?style=flat-square" alt="Agent Skills Standard" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/Dependencies-0-0ea5e9?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Storage-Pure%20Markdown-f97316?style=flat-square" alt="Pure Markdown" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" /></a>
</p>

<p>
  <a href="#key-features">Key Features</a> ·
  <a href="#30-second-quick-start">Quick Start</a> ·
  <a href="#why-frond">Why frond</a> ·
  <a href="#skill-reference">Skill Reference</a>
</p>

</div>

---

## Key Features

- **Cross-session, cross-agent, cross-device memory**: Stored purely as Markdown inside your workspace — syncs seamlessly across agents, teams, and machines with Git, and works equally well in plain non-Git folders with no local database or daemon.
- **Full 4-step anti-rot memory loop**: Lean startup index (`AGENTS.md` <= 80 lines) → live capture of user corrections, preferences & traps during sessions → watermark-driven incremental `/wrap` that extracts durable learnings and actively prunes stale or conflicting rules.
- **Progressive disclosure + zero-side-effect spec hints**: Like a fern frond, root `AGENTS.md` stays a slender spine while `docs/specs/<mod>.md` focuses strictly on invariants, gotchas, and verification (never code mirrors). Ships a silent, non-blocking Claude Code `PreToolUse` hint hook (`.claude/settings.json`) so edits under a module remind the agent once per session to check its spec.
- **100% agent-maintained task tracking (no manual board)**: Active multi-session work lives as isolated cards under `tasks/active/` (<= 3 cards — zero shared-board merge conflicts across parallel sessions); `/wrap` distills finished cards into `tasks/history.jsonl` and deletes them.
- **Works with major agents without hijacking your workflow**: Natively compatible with Claude Code, Codex, Antigravity, OpenCode, Cursor, Gemini CLI, Pi, and more — keep coding in natural language.

---

## 30-Second Quick Start

> [!NOTE]
> Requires **Node.js >= 20** (works across Windows, macOS, and Linux for Python, TypeScript, Go, Rust, Java, and monorepos). See [`examples/sample-project/`](./examples/sample-project/) for a complete runnable initialized repository.

### 1. Install all 3 global skills in one command

Built on the open **[Agent Skills (`agentskills.io`)](https://agentskills.io)** standard:

```bash
npx skills@latest add VigossLin/frond -g
```

<details>
<summary><b>Target specific agents, update, or install locally</b></summary>

```bash
# Install only for specific agents
npx skills@latest add VigossLin/frond -g -a claude-code -a codex -a opencode -a antigravity -a cursor

# Update installed skills later
npx skills@latest update

# Install from a local clone
npx skills@latest add ./path/to/frond -g
```

</details>

<details>
<summary><b>Native trigger prefix across major coding agents</b></summary>

All agents run the exact same `SKILL.md` standard; only the command prefix follows each tool's convention:

| Action | Claude Code / OpenCode / Antigravity / Cursor / Gemini CLI | Codex | Pi |
|---|---|---|---|
| Initialize a blank repo | `/frond-init` | `$frond-init` | `/skill:frond-init` |
| Adopt into an existing repo | `/frond-adopt` | `$frond-adopt` | `/skill:frond-adopt` |
| Consolidate memory, clean & close out | `/wrap` | `$wrap` | `/skill:wrap` |

</details>

### 2. Initialize or adopt in any workspace

- **New / blank workspace** (defaults to English template; pass `--lang zh` for Chinese):
  ```text
  /frond-init            # Default English template
  /frond-init --lang zh  # Chinese template
  ```
  The agent confirms your project goal, tech stack, and initial modules in one quick step, stamps out the locked deterministic template skeleton, fills only the `<!-- FILL: ... -->` slots, and verifies `node scripts/check_context.mjs --mark-wrapped`.
- **Existing codebase** (non-destructive, zero edits to business code):
  ```text
  /frond-adopt           # Default English (auto-matches if existing repo docs are Chinese)
  /frond-adopt --lang zh # Force Chinese template
  ```
- **Consolidate memory & wrap up** (run anytime — after 1 task, once after multiple parallel sessions, or on a schedule; pass `--no-commit` to skip Git commit):
  ```text
  /wrap
  /wrap --no-commit
  ```

<details>
<summary><b>Standalone zero-AI CLI (optional)</b></summary>

```bash
npx github:VigossLin/frond init  <target-dir> --lang en --modules api,storage --name my-app
npx github:VigossLin/frond adopt <target-dir> --lang en --modules core,worker
```

</details>

---

## Why frond

### 1. Memory Drifts & Contradicts Itself Without Watermark Consolidation
Append-only notes and `archive/` folders rot search results, while ad-hoc cleanup misses changes committed days ago. `frond` captures corrections and preferences live during any session, tracks a lightweight last-wrap watermark (`tasks/.frond-state.json`, works with Git history **or** pure folder file hashes), and lets `/wrap` digest every change since the last wrap, prune contradictions, archive closed cards to `tasks/history.jsonl`, and **delete** finished cards.

### 2. Code-Mirroring Docs Waste Tokens & Hurt Accuracy
Bloated `AGENTS.md` files and LLM-generated function listings tax every turn and go stale immediately. `frond` enforces 2-tier progressive disclosure: root `AGENTS.md` (<= 80 lines) holds principles, user preferences, and an index; each `docs/specs/<mod>.md` (<= 80 lines) records **only what code cannot tell you** — boundaries, invariants, gotchas, and verification.

### 3. Throwaway Demos & Dead Pointers Quietly Pollute Workspaces
One-off scripts like `demo_test.py` or `probe_api.js` mislead future sessions. `frond` isolates disposable files in `.gitignore`d `scratch/`, paired with zero-dependency `node scripts/check_context.mjs` to guard line budgets, unfilled slots, dead file/ADR pointers, stale production spec paths, temp leaks, `--gc` cleanup, and a zero-side-effect pre-edit spec hint hook.

### 4. Free-Form AI Scaffolding Drifts Across Models
Asking LLMs to author guidelines from scratch yields inconsistent layouts across models. `frond` stamps out locked EN/ZH skeletons deterministically first and restricts the agent strictly to filling `<!-- FILL: ... -->` slots in place.

---

## Skill Reference

All 3 skills set **`disable-model-invocation: true`** — **zero permanent context overhead**, triggered only when you explicitly invoke them:

| Skill | Use Case | Parameters | What It Does |
|---|---|---|---|
| [`frond-init`](./skills/frond-init/SKILL.md) | New / blank workspace | `[--lang en\|zh]` *(default `en`)* | Stamps locked template skeleton + silent pre-edit hint hook, fills slots in place, initializes watermark & verifies guard |
| [`frond-adopt`](./skills/frond-adopt/SKILL.md) | Existing codebase | `[--lang en\|zh]` *(default `en` or existing lang)* | Scans code read-only, scaffolds non-destructively, writes high-signal module specs (invariants/gotchas/verification) |
| [`wrap`](./skills/wrap/SKILL.md) | Anytime consolidation & closeout | `[--no-commit]` | Watermark-driven (works with or without Git, single or parallel sessions, or scheduled): purges `scratch/`, diffs everything since last wrap, extracts & prunes memory, reconciles `tasks/active/`, verifies, advances watermark & adaptively commits |

---

## Local Development & Testing

Templates and scaffolding logic live in `core/` (single source of truth) and sync into self-contained `skills/` and [`examples/sample-project/`](./examples/sample-project/):

```bash
npm run sync   # Sync core/ changes into skills/ and examples/
npm test       # Run end-to-end tests (sync parity, EN/ZH init/adopt, guards, Git & non-Git watermarks, pre-edit hook, example)
```

License: [MIT](./LICENSE)
