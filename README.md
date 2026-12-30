<div align="center">
<img src="./assets/logo.svg" width="88" height="88" alt="frond logo" />

# frond

**Lightweight project context management for coding agents.**

<p>
  <a href="./README.md"><img src="https://img.shields.io/badge/Language-English-0969da?style=for-the-badge" alt="English" /></a>
  <a href="./README.zh-CN.md"><img src="https://img.shields.io/badge/语言-简体中文-6e7781?style=for-the-badge" alt="简体中文" /></a>
</p>
<p>
  <img src="https://img.shields.io/badge/Standard-Agent%20Skills-111827?style=flat-square" alt="Agent Skills" />
  <img src="https://img.shields.io/badge/Node-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node >= 20" />
  <img src="https://img.shields.io/badge/Dependencies-0-0ea5e9?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Storage-Pure%20Markdown-f97316?style=flat-square" alt="Pure Markdown" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT" /></a>
</p>
</div>

## Highlights

- **Lightweight & zero overhead**: Pure Markdown, zero dependencies, just 3 on-demand commands (`disable-model-invocation: true`).
- **Works across major agents**: Built on the open Agent Skills standard — ready for Claude Code, Codex, Antigravity, Cursor, OpenCode, Gemini CLI, and Pi.
- **Local, parallel & cloud ready**: Works in plain non-Git folders, concurrent multi-agent sessions, and stateless cloud routines.
- **Grows naturally, stays lean**: Context expands only when needed, tracks why each rule exists, and prunes stale rules before they rot.

## Quick Start

Requires **Node.js >= 20** (Windows / macOS / Linux; any language). See [`examples/sample-project/`](./examples/sample-project/) for a complete repo.

```bash
npx skills@latest add VigossLin/frond -g
```

<details>
<summary><b>Target specific agents, update & command prefixes</b></summary>

```bash
npx skills@latest add VigossLin/frond -g -a claude-code -a codex -a antigravity -a cursor -a opencode
npx skills@latest update
```

Prefixes: `/frond-init` (Claude Code / Antigravity / Cursor / OpenCode / Gemini CLI) · `$frond-init` (Codex) · `/skill:frond-init` (Pi). Same for `frond-review` and `frond-prune`.

</details>

## Common Problems & How `frond` Solves Them

### #1: Starting a new project and not sure how to set up guidelines

At the start of a project you may not know what conventions to write yet — or when stepping into an existing repo, you want the agent to understand the codebase without altering business code.

**Solution:** Run **`/frond-init`** (add `--lang zh` for Chinese). It inspects the folder with zero questions: sets up a minimal starting skeleton for new projects, scans read-only to onboard existing codebases, or upgrades an older `frond` repo while keeping all your notes. Your project rules, taste, and module docs then grow naturally through normal conversation.

### #2: Every new session, device, or agent starts from scratch

You correct an agent's mistake today; tomorrow a fresh session, another device, or a parallel agent makes the exact same mistake — or multiple agents edit the same doc and collide.

**Solution:** Context lives as plain Markdown inside your repo, module rules load automatically for the files you touch, and parallel notes stay isolated without conflicts. Whenever you finish a task or a batch of parallel work, run **`/frond-prune`** to digest everything changed locally or in the cloud, sync rules, and clean up temporary scratch files safely.

### #3: My rules file keeps growing, and nobody dares delete anything

Every fix adds another bullet to `AGENTS.md` / `CLAUDE.md`. Months later it's bloated and contradictory, slowing the agent down — yet nobody remembers *why* old rules were added.

**Solution:** Every rule records a brief reason (`[why: ...]`), and repeatable bugs are promoted into automated tests instead of prose. Each **`/frond-prune`** quietly removes contradictions; periodically (or anytime via **`/frond-prune --audit`**), it surfaces a clean **Retire / Promote-to-Test / Keep** list for your approval.

### #4: The agent reviewing its own work misses obvious flaws

An agent that spent 30 minutes building a feature or plan shares your session's blind spots and tends to rationalize its own choices.

**Solution:** Run **`/frond-review`** (or `/frond-review docs/plan.md`, or ask in your kickoff prompt to run `/frond-review` after tests pass). It launches a zero-history, read-only reviewer armed only with your project principles and the actual change. Want a second opinion from another AI already installed on your machine? Run **`/frond-review --cross`** to auto-detect `codex`, `claude`, `gemini`, or `agy` with zero extra setup.

## Commands

| Command | When to use |
|---|---|
| [`/frond-init`](./skills/frond-init/SKILL.md) `[--lang en\|zh]` | Initialize a new project, adopt an existing repo, or upgrade `frond` |
| [`/frond-review`](./skills/frond-review/SKILL.md) `[--cross\|<agent>] [target]` | Get a fresh-context, read-only review on diffs or plans |
| [`/frond-prune`](./skills/frond-prune/SKILL.md) `[--audit] [--no-commit] [--gc-all]` | Digest changes, sync rules, clean scratchpad, and prune stale rules |

<details>
<summary><b>Standalone CLI & local development</b></summary>

```bash
npx github:VigossLin/frond init <dir> --lang en [--modules api,storage] [--name my-app]
npx github:VigossLin/frond upgrade <dir>
npm run sync && npm test
```

</details>

License: [MIT](./LICENSE)
