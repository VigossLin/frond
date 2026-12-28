# AGENTS.md

`litespec`：通用零膨胀项目上下文与模块事实库初始化套件（通过 `npx skills add <owner>/litespec -g` 分发 3 个自包含 Skill：`litespec-init`、`litespec-adopt`、`wrap`）。

## 目录真相源

- `core/`：唯一模板与脚手架真相源（`core/scaffold.mjs`、`core/assets/*`）。
- `skills/`：供 `npx skills add` 扫描分发的自包含技能目录。除 `skills/litespec-init/SKILL.md` 与 `skills/litespec-adopt/SKILL.md` 直接编辑外，其余脚本与资产均由 `npm run sync` 从 `core/` 单向同步，禁止手工只改副本。
- `bin/litespec.mjs`：独立零依赖 CLI（`init` / `adopt`）。
- `examples/sample-project/`：安装后的真实可运行示例项目（`scripts/check_context.mjs`、`CLAUDE.md` 与项目级 `.agents/skills/wrap/SKILL.md` 均由 `npm run sync` 保持同步并纳入测试）。
- `tests/smoke.test.mjs`：端到端自动化验证（覆盖绿地初始化、老项目无损接入、示例项目验收、临时文件拦截、`--gc` 与同步一致性）。

## 修改与验收铁律

1. 任何一次性测试或临时探针仅写入 `scratch/`（已 `.gitignore`），提交前清理。
2. 改动 `core/` 后必须运行 `npm run sync` 同步自包含 `skills/`。
3. 提交前必须运行 `npm test`（含 `scripts/sync_skills.mjs --check`）并确保全部通过。
