---
name: frond-review
description: Run a skeptical, fresh-context, read-only cross-review (local empty-context subagent or zero-config cross-CLI such as codex, claude, gemini, agy) on code changes, plans, or Meta-Context.
disable-model-invocation: true
---

# Fresh-Context Cross-Review (`frond-review`)

Break sunk-cost bias and "yes-man" blind spots by delegating review to a **zero-history, read-only reviewer** armed only with your project's `AGENTS.md` principles/taste and the objective artifact to review.

## Arguments

- `/frond-review [target]` — default: launch a fresh, read-only subagent in the current tool (target defaults to uncommitted/recent diff, or a specific file/plan/requirement).
- `/frond-review --cross [target]` — auto-detect other installed headless CLIs (`codex`, `claude`, `gemini`, `agy`) and run a different-family reviewer with zero extra setup.
- `/frond-review <agent> [target]` — request a specific CLI (fuzzy-match aliases/typos, e.g. `codex`/`openai`, `claude`, `gemini`/`google`, `agy`/`antigravity`). If it matches the current agent, run the default fresh subagent.

## Steps

1. **Respect Kickoff vs. Standalone Timing**:
   - Invoked **alongside a build/edit request** ("do X, then review with `/frond-review`") → complete X and its basic tests FIRST, then run Steps 2–4 automatically on the finished result.
   - Invoked **standalone** (after changes, or on a plan/doc before coding) → stay **strictly read-only** (zero file edits).
2. **Select Reviewer (Zero-Config Auto-Detection & Runtime Fallback)**:
   - Default (no `--cross` / external name): launch a **fresh, read-only subagent** inside the current tool (clean context; zero chat history).
   - `--cross` or explicit `<agent>`: run `node scripts/check_context.mjs --detect-reviewers` (or check `which`/`where` for `codex`, `claude`, `gemini`, `agy` if `check_context.mjs` is absent).
     - Same as current agent OR target CLI not installed → print 1 concise notice (`🌿 <target> unavailable; using fresh read-only subagent`) and fall back to fresh subagent.
     - `--cross` finds **0** other CLIs → 1-line notice + fall back to fresh subagent.
     - `--cross` finds **1** other CLI → run it immediately (zero questions).
     - `--cross` finds **2+** other CLIs → standalone interactive: 1-line numbered pick (default `#1`); post-task/unattended: auto-pick the first different-vendor CLI and announce it.
   - Headless read-only CLI invocations (reuse local login; avoid stuffing large diffs into CLI args — instruct the CLI to read `AGENTS.md`, touched specs, and `git diff` directly from disk, or pipe the prompt via stdin):
     - `codex`: `codex exec -s read-only --skip-git-repo-check --ephemeral "<short-prompt>"`
     - `claude`: `claude -p "<short-prompt>" --permission-mode plan --no-session-persistence`
     - `gemini`: `gemini -p "<short-prompt>" --approval-mode plan`
     - `agy`: `agy -p "<short-prompt>" --mode plan --disable-slash-commands`
   - **Runtime fallback**: if an external CLI exits non-zero (unauthenticated, expired token, rate limit, or sandbox restriction), print 1 short notice and fall back automatically to a fresh read-only subagent.
3. **Objective Handoff Iron Law (No Self-Defense)**:
   - Pass **ONLY objective inputs**: (a) `AGENTS.md` (principles, taste, threat boundaries) + touched `docs/specs/*.md` (or existing project README / `CLAUDE.md` when invoked in a non-frond repo); (b) target files / diff / plan + original requirement; (c) the skeptical rubric below.
   - **NEVER** include main-session conversation logs, excuses, or leading conclusions.
   - **Skeptical Rubric**: *"Act as a cold, skeptical external reviewer. Read-only — modify nothing. Hunt for real bugs, missed requirements, violated product taste or threat boundaries, unnecessary complexity, and broken Meta-Context loops. Omit cosmetic nitpicks. Group findings into: Must Fix / Worth Discussing / Verified OK."*
4. **Report & Loop Guard**:
   - Present findings concisely in the repo's language: **Must Fix**, **Worth Discussing**, and **Verified OK**.
   - **Standalone mode**: make zero edits; wait for user decision.
   - **Post-task kickoff mode**: fix objective **Must Fix** defects in **at most 1 pass** (never loop), re-run tests, then transparently report what was caught, fixed, and any subjective trade-offs left for the user.
