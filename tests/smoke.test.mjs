import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function runNode(scriptPath, args = [], cwd = ROOT, input = undefined) {
  return execFileSync(process.execPath, [scriptPath, ...args], {
    cwd,
    input,
    encoding: "utf8",
    stdio: [input !== undefined ? "pipe" : "ignore", "pipe", "pipe"],
  });
}

function runGit(args, cwd) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function runNodeExpectFail(scriptPath, args = [], cwd = ROOT) {
  try {
    runNode(scriptPath, args, cwd);
  } catch (err) {
    return `${err.stdout || ""}\n${err.stderr || ""}`;
  }
  assert.fail(`Expected command to fail: node ${scriptPath} ${args.join(" ")}`);
}

function fillAllSlots(rootDir) {
  const targets = [
    path.join(rootDir, "AGENTS.md"),
    path.join(rootDir, "GLOSSARY.md"),
    path.join(rootDir, "docs", "architecture.md"),
  ];
  const specsDir = path.join(rootDir, "docs", "specs");
  if (fs.existsSync(specsDir)) {
    for (const f of fs.readdirSync(specsDir)) {
      if (f.endsWith(".md")) targets.push(path.join(specsDir, f));
    }
  }
  for (const file of targets) {
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    fs.writeFileSync(file, text.replace(/<!--\s*FILL:[^>]*-->/g, "filled"), "utf8");
  }
}

test("skills/ copies are byte-identical to core/ and frontmatter has no unquoted YAML colons", () => {
  const out = runNode(path.join(ROOT, "scripts", "sync_skills.mjs"), ["--check"]);
  assert.match(out, /SKILL SYNC CHECK PASSED/);
  for (const name of ["frond-init", "frond-adopt", "wrap"]) {
    const text = fs.readFileSync(path.join(ROOT, "skills", name, "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
    const fm = text.split("---", 3)[1] || "";
    for (const line of fm.trim().split("\n")) {
      const idx = line.indexOf(":");
      const val = line.slice(idx + 1).trim();
      if (val && !val.startsWith('"') && !val.startsWith("'")) {
        assert.ok(!val.includes(": "), `Unquoted ": " in ${name}/SKILL.md YAML line: ${line}`);
      }
    }
  }
});

test("self-contained frond-init (--lang en) enforces v0.2 skeleton, unfilled slots, pointers, skills, root modes & --gc", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-init-en-"));
  try {
    const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "init", "--lang", "en", "--modules", "api,storage", "--name", "demo-svc"]);

    for (const rel of [
      "AGENTS.md",
      "CLAUDE.md",
      "GLOSSARY.md",
      "docs/architecture.md",
      "docs/specs/api.md",
      "docs/specs/storage.md",
      "scripts/check_context.mjs",
      ".agents/skills/wrap/SKILL.md",
      ".claude/settings.json",
      ".gitignore",
    ]) {
      assert.ok(fs.existsSync(path.join(tmp, rel)), `Missing expected deterministic file: ${rel}`);
    }
    assert.ok(!fs.existsSync(path.join(tmp, "tasks", "BOARD.md")), "BOARD.md should not be created in v0.2");

    const gi = fs.readFileSync(path.join(tmp, ".gitignore"), "utf8");
    assert.match(gi, /scratch\//);
    assert.match(gi, /tasks\/\.frond-state\.json/);

    const claudeSettings = JSON.parse(fs.readFileSync(path.join(tmp, ".claude", "settings.json"), "utf8"));
    assert.equal(claudeSettings.hooks.PreToolUse[0].matcher, "Edit|Write");
    assert.match(claudeSettings.hooks.PreToolUse[0].hooks[0].command, /--hook-pre-edit/);

    const agents = fs.readFileSync(path.join(tmp, "AGENTS.md"), "utf8");
    assert.match(agents, /`demo-svc`/);
    assert.match(agents, /Principles & Preferences/);
    assert.match(agents, /docs\/specs\/api\.md/);
    assert.match(agents, /docs\/specs\/storage\.md/);

    // Unfilled slots MUST fail default check, but pass with --allow-unfilled
    const unfilledErr = runNodeExpectFail(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(unfilledErr, /\[UNFILLED_SLOT\]/);
    const allowOut = runNode(path.join(tmp, "scripts", "check_context.mjs"), ["--allow-unfilled"], tmp);
    assert.match(allowOut, /FROND CONTEXT CHECK PASSED/);

    // Filling all slots passes default strict check
    fillAllSlots(tmp);
    const passOut = runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(passOut, /FROND CONTEXT CHECK PASSED/);

    // Scratchpad file is allowed
    fs.mkdirSync(path.join(tmp, "scratch"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "scratch", "demo_probe.js"), "console.log(1);\n", "utf8");
    runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);

    // Legitimate unlisted root config passes default mode, but fails --strict-root
    fs.writeFileSync(path.join(tmp, "custom.config.toml"), "ok = true\n", "utf8");
    runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    const strictRootErr = runNodeExpectFail(path.join(tmp, "scripts", "check_context.mjs"), ["--strict-root"], tmp);
    assert.match(strictRootErr, /\[ROOT_POLLUTION\]/);
    fs.unlinkSync(path.join(tmp, "custom.config.toml"));

    // Temp leak outside scratch/ must FAIL in default mode
    fs.writeFileSync(path.join(tmp, "demo_leak.js"), "console.log('bad');\n", "utf8");
    const leakErr = runNodeExpectFail(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(leakErr, /\[TEMP_LEAK\]/);
    fs.unlinkSync(path.join(tmp, "demo_leak.js"));

    // Orphan spec not indexed in AGENTS.md must FAIL
    fs.writeFileSync(path.join(tmp, "docs", "specs", "orphan.md"), "# Orphan\n", "utf8");
    const orphanErr = runNodeExpectFail(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(orphanErr, /\[ORPHAN_SPEC\]/);
    fs.unlinkSync(path.join(tmp, "docs", "specs", "orphan.md"));

    // Dangling pointer inside an active task card (including concrete ADR path) must FAIL
    const badCard = path.join(tmp, "tasks", "active", "0001-bad.md");
    fs.writeFileSync(badCard, "# [0001] Bad\n\nSee `docs/specs/nonexistent.md` and `docs/adr/0099-deleted.md`.\n", "utf8");
    const deadPtrErr = runNodeExpectFail(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(deadPtrErr, /docs\/specs\/nonexistent\.md/);
    assert.match(deadPtrErr, /docs\/adr\/0099-deleted\.md/);
    fs.unlinkSync(badCard);

    // Production spec pointing to missing src/<mod>/ when src/ exists must FAIL
    fs.mkdirSync(path.join(tmp, "src", "storage"), { recursive: true });
    const apiSpecPath = path.join(tmp, "docs", "specs", "api.md");
    const origApiSpec = fs.readFileSync(apiSpecPath, "utf8");
    fs.writeFileSync(apiSpecPath, origApiSpec.replace("`planned`", "`production`"), "utf8");
    const staleSpecErr = runNodeExpectFail(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(staleSpecErr, /\[STALE_SPEC_PATH\]/);

    // Concrete dead source file pointer once src/ exists must FAIL
    const badSrcCard = path.join(tmp, "tasks", "active", "0002-src.md");
    fs.writeFileSync(badSrcCard, "# [0002] Src\n\nTouch `src/storage/removed.ts`.\n", "utf8");
    const deadSrcErr = runNodeExpectFail(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(deadSrcErr, /\[DEAD_POINTER\].*src\/storage\/removed\.ts/);
    fs.unlinkSync(badSrcCard);

    fs.mkdirSync(path.join(tmp, "src", "api"), { recursive: true });
    runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);

    // User-defined custom project skill (>45 lines, auto-invocable) must NOT be blocked by frond
    const customSkillDir = path.join(tmp, ".agents", "skills", "deploy");
    fs.mkdirSync(customSkillDir, { recursive: true });
    const longCustomSkill = [
      "---",
      "name: deploy",
      "description: Deploy service to staging.",
      "---",
      ...Array.from({ length: 55 }, (_, i) => `- Step ${i + 1}`),
    ].join("\n");
    fs.writeFileSync(path.join(customSkillDir, "SKILL.md"), `${longCustomSkill}\n`, "utf8");
    runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);

    // --gc cleans scratch/ and passes
    const gcOut = runNode(path.join(tmp, "scripts", "check_context.mjs"), ["--gc"], tmp);
    assert.match(gcOut, /GC CLEANED 1 item\(s\): scratch\/demo_probe\.js/);
    assert.match(gcOut, /FROND CONTEXT CHECK PASSED/);
    assert.ok(!fs.existsSync(path.join(tmp, "scratch")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("non-Git folder watermark (--diff & --mark-wrapped) tracks changes accurately without Git", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-nogit-"));
  try {
    const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "init", "--lang", "en", "--modules", "api,storage", "--name", "folder-app"]);
    fillAllSlots(tmp);
    fs.mkdirSync(path.join(tmp, "src", "api"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "src", "api", "index.ts"), "export const v = 1;\n", "utf8");

    const checker = path.join(tmp, "scripts", "check_context.mjs");

    // Baseline before first wrap
    const baseDiff = runNode(checker, ["--diff"], tmp);
    assert.match(baseDiff, /mode=baseline/);
    assert.match(baseDiff, /Git: none \(folder mode/);

    // Mark wrapped creates local watermark with git_head=null
    const markOut = runNode(checker, ["--mark-wrapped"], tmp);
    assert.match(markOut, /FROND WATERMARK UPDATED \(mode=hash/);
    const state = JSON.parse(fs.readFileSync(path.join(tmp, "tasks", ".frond-state.json"), "utf8"));
    assert.equal(state.git_head, null);
    assert.ok(state.files["src/api/index.ts"]);

    // Modify + add + delete files without Git
    fs.writeFileSync(path.join(tmp, "src", "api", "index.ts"), "export const v = 2;\n", "utf8");
    fs.writeFileSync(path.join(tmp, "src", "api", "rate.ts"), "export const limit = 30;\n", "utf8");

    const hashDiff = runNode(checker, ["--diff"], tmp);
    assert.match(hashDiff, /mode=hash/);
    assert.match(hashDiff, /M src\/api\/index\.ts/);
    assert.match(hashDiff, /A src\/api\/rate\.ts/);
    assert.match(hashDiff, /Affected module specs: docs\/specs\/api\.md/);

    // Advance watermark -> 0 changed files
    runNode(checker, ["--mark-wrapped"], tmp);
    const cleanDiff = runNode(checker, ["--diff"], tmp);
    assert.match(cleanDiff, /Changed files \(0\): workspace matches last wrap watermark/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("Git watermark (--diff & --mark-wrapped) captures multi-commit + uncommitted changes since last wrap", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-git-wm-"));
  try {
    const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "init", "--lang", "en", "--modules", "api,storage", "--name", "git-app"]);
    fillAllSlots(tmp);
    fs.mkdirSync(path.join(tmp, "src", "api"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "src", "storage"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "src", "api", "a.ts"), "export const a = 1;\n", "utf8");

    runGit(["init", "-b", "main"], tmp);
    runGit(["config", "user.email", "test@example.com"], tmp);
    runGit(["config", "user.name", "Test User"], tmp);
    runGit(["add", "-A"], tmp);
    runGit(["commit", "-m", "init"], tmp);

    const checker = path.join(tmp, "scripts", "check_context.mjs");
    const markOut = runNode(checker, ["--mark-wrapped"], tmp);
    assert.match(markOut, /FROND WATERMARK UPDATED \(mode=git\+hash/);

    // Make 2 separate commits AFTER last wrap (simulating days of commits or parallel sessions)
    fs.writeFileSync(path.join(tmp, "src", "api", "a.ts"), "export const a = 2;\n", "utf8");
    runGit(["add", "src/api/a.ts"], tmp);
    runGit(["commit", "-m", "update api"], tmp);

    fs.writeFileSync(path.join(tmp, "src", "storage", "b.ts"), "export const b = 1;\n", "utf8");
    runGit(["add", "src/storage/b.ts"], tmp);
    runGit(["commit", "-m", "add storage"], tmp);

    // Plus 1 uncommitted file
    fs.writeFileSync(path.join(tmp, "src", "api", "c.ts"), "export const c = 3;\n", "utf8");

    const gitDiff = runNode(checker, ["--diff"], tmp);
    assert.match(gitDiff, /mode=git/);
    assert.match(gitDiff, /branch=main \| uncommitted=yes/);
    assert.match(gitDiff, /M src\/api\/a\.ts/);
    assert.match(gitDiff, /A src\/storage\/b\.ts/);
    assert.match(gitDiff, /A src\/api\/c\.ts/);
    assert.match(gitDiff, /Affected module specs: docs\/specs\/api\.md, docs\/specs\/storage\.md/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("zero-side-effect --hook-pre-edit whispers matching spec once per session and never blocks", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-hook-"));
  try {
    const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "init", "--lang", "zh", "--modules", "auth", "--name", "hook-app"]);
    const checker = path.join(tmp, "scripts", "check_context.mjs");
    const sessionId = `sess-${Date.now()}-${Math.random()}`;

    const payload = JSON.stringify({
      session_id: sessionId,
      tool_name: "Edit",
      tool_input: { file_path: path.join(tmp, "src", "auth", "jwt.ts") },
    });

    // First edit under src/auth/ emits additionalContext pointing to docs/specs/auth.md (ZH full-width parens!)
    const firstOut = runNode(checker, ["--hook-pre-edit"], tmp, payload).trim();
    const parsed = JSON.parse(firstOut);
    assert.equal(parsed.hookSpecificOutput.hookEventName, "PreToolUse");
    assert.match(parsed.hookSpecificOutput.additionalContext, /docs\/specs\/auth\.md/);

    // Second edit in same session is deduplicated (empty stdout, exit 0)
    const secondOut = runNode(checker, ["--hook-pre-edit"], tmp, payload).trim();
    assert.equal(secondOut, "");

    // Malformed stdin never throws or blocks (exits 0 silently)
    const badOut = runNode(checker, ["--hook-pre-edit"], tmp, "{not-json").trim();
    assert.equal(badOut, "");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("self-contained frond-init (--lang zh) stamps locked Chinese templates and catches ZH STALE_SPEC_PATH", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-init-zh-"));
  try {
    const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "init", "--lang", "zh", "--modules", "auth,billing", "--name", "shop-api"]);

    const agents = fs.readFileSync(path.join(tmp, "AGENTS.md"), "utf8");
    assert.match(agents, /项目原则与个人偏好/);
    assert.match(agents, /渐进式上下文索引/);
    assert.match(agents, /docs\/specs\/auth\.md/);
    assert.match(agents, /docs\/specs\/billing\.md/);

    const authSpecPath = path.join(tmp, "docs", "specs", "auth.md");
    const authSpec = fs.readFileSync(authSpecPath, "utf8");
    assert.match(authSpec, /模块规范：Auth/);
    assert.match(authSpec, /原则与红线/);

    const allowOut = runNode(path.join(tmp, "scripts", "check_context.mjs"), ["--allow-unfilled"], tmp);
    assert.match(allowOut, /FROND CONTEXT CHECK PASSED/);

    fillAllSlots(tmp);
    runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);

    // Regression: Chinese full-width colon/parens (`**：` and `（`src/auth/`）`) MUST trigger STALE_SPEC_PATH
    fs.mkdirSync(path.join(tmp, "src", "billing"), { recursive: true });
    const filledAuth = fs.readFileSync(authSpecPath, "utf8");
    fs.writeFileSync(authSpecPath, filledAuth.replace("`规划中`", "`已投产`"), "utf8");
    const zhStaleErr = runNodeExpectFail(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(zhStaleErr, /\[STALE_SPEC_PATH\].*src\/auth\//);

    fs.mkdirSync(path.join(tmp, "src", "auth"), { recursive: true });
    const passOut = runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(passOut, /FROND CONTEXT CHECK PASSED/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("examples/sample-project passes its own check_context guard cleanly", () => {
  const exampleDir = path.join(ROOT, "examples", "sample-project");
  const out = runNode(path.join(exampleDir, "scripts", "check_context.mjs"), ["--strict-root"], exampleDir);
  assert.match(out, /FROND CONTEXT CHECK PASSED/);
});

test("frond-adopt non-destructively preserves existing files, merges .claude/settings.json, and whitelists legacy root", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-adopt-"));
  try {
    fs.writeFileSync(path.join(tmp, "legacy.config.yaml"), "port: 8080\n", "utf8");
    fs.mkdirSync(path.join(tmp, "migrations"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "migrations", "001.sql"), "SELECT 1;\n", "utf8");
    fs.writeFileSync(path.join(tmp, ".gitignore"), "dist/\n", "utf8");
    fs.writeFileSync(path.join(tmp, "CLAUDE.md"), "# Existing custom CLAUDE\n", "utf8");
    fs.mkdirSync(path.join(tmp, ".claude"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, ".claude", "settings.json"),
      JSON.stringify({ permissions: { allow: ["Bash(npm test)"] }, hooks: { PreToolUse: [{ matcher: "Bash", hooks: [] }] } }, null, 2),
      "utf8"
    );

    const skillScaffold = path.join(ROOT, "skills", "frond-adopt", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "adopt", "--lang", "en", "--modules", "core,worker"]);

    assert.equal(fs.readFileSync(path.join(tmp, "CLAUDE.md"), "utf8"), "# Existing custom CLAUDE\n");
    const gi = fs.readFileSync(path.join(tmp, ".gitignore"), "utf8");
    assert.match(gi, /dist\//);
    assert.match(gi, /scratch\//);
    assert.match(gi, /tasks\/\.frond-state\.json/);

    // Existing .claude/settings.json keys & hooks must be preserved alongside frond's PreToolUse entry
    const merged = JSON.parse(fs.readFileSync(path.join(tmp, ".claude", "settings.json"), "utf8"));
    assert.deepEqual(merged.permissions.allow, ["Bash(npm test)"]);
    assert.equal(merged.hooks.PreToolUse.length, 2);
    assert.equal(merged.hooks.PreToolUse[0].matcher, "Bash");
    assert.equal(merged.hooks.PreToolUse[1].matcher, "Edit|Write");

    const out = runNode(path.join(tmp, "scripts", "check_context.mjs"), ["--allow-unfilled", "--strict-root"], tmp);
    assert.match(out, /FROND CONTEXT CHECK PASSED/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
