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
    path.join(rootDir, "docs", "principles.md"),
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

test("skills/ copies are byte-identical to core/, frond-adopt is removed, and YAML frontmatter is valid", () => {
  const out = runNode(path.join(ROOT, "scripts", "sync_skills.mjs"), ["--check"]);
  assert.match(out, /SKILL SYNC CHECK PASSED/);
  assert.ok(!fs.existsSync(path.join(ROOT, "skills", "frond-adopt")), "skills/frond-adopt should be merged into frond-init");
  assert.ok(!fs.existsSync(path.join(ROOT, "skills", "wrap")), "skills/wrap should be renamed to skills/frond-prune");

  for (const name of ["frond-init", "frond-prune", "frond-review"]) {
    const text = fs.readFileSync(path.join(ROOT, "skills", name, "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
    const lineCount = text.replace(/\n$/, "").split("\n").length;
    assert.ok(lineCount <= 60, `skills/${name}/SKILL.md exceeds 60-line managed budget (${lineCount} lines)`);
    const fm = text.split("---", 3)[1] || "";
    assert.match(fm, /disable-model-invocation:\s*true/);
    for (const line of fm.trim().split("\n")) {
      const idx = line.indexOf(":");
      const val = line.slice(idx + 1).trim();
      if (val && !val.startsWith('"') && !val.startsWith("'")) {
        assert.ok(!val.includes(": "), `Unquoted ": " in ${name}/SKILL.md YAML line: ${line}`);
      }
    }
  }

  // Verify frond-prune carries pre-flight initialization guard against uninitialized repos
  const pruneSkill = fs.readFileSync(path.join(ROOT, "skills", "frond-prune", "SKILL.md"), "utf8");
  assert.match(pruneSkill, /Pre-Flight Initialization Guard/);
  assert.match(pruneSkill, /scripts\/check_context\.mjs/);
  assert.match(pruneSkill, /\/frond-init/);
});

test("zero-question Day-0 sprout (--mode auto on empty EN & ZH dirs) passes immediately with minimal files", () => {
  for (const lang of ["en", "zh"]) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `frond-sprout-${lang}-`));
    try {
      const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
      const out = runNode(skillScaffold, [tmp, "--mode", "auto", "--lang", lang]);
      assert.match(out, /mode=init/);

      // Minimal Day-0 files exist
      for (const rel of [
        "AGENTS.md",
        "CLAUDE.md",
        "scripts/check_context.mjs",
        ".agents/skills/frond-prune/SKILL.md",
        ".agents/skills/frond-review/SKILL.md",
        ".gitignore",
      ]) {
        assert.ok(fs.existsSync(path.join(tmp, rel)), `Missing expected Day-0 file: ${rel}`);
      }

      // Heavy optional docs & legacy cold-start hook are NOT forced on Day 0
      assert.ok(!fs.existsSync(path.join(tmp, "GLOSSARY.md")), "GLOSSARY.md should be optional on Day 0");
      assert.ok(!fs.existsSync(path.join(tmp, "docs", "architecture.md")), "architecture.md should be optional on Day 0");
      assert.ok(!fs.existsSync(path.join(tmp, ".claude", "settings.json")), "Legacy hook should not be created on Day 0");

      // Passes guard & watermark immediately with ZERO questions / ZERO manual slot-filling
      const checkOut = runNode(path.join(tmp, "scripts", "check_context.mjs"), ["--mark-pruned", "--strict-root"], tmp);
      assert.match(checkOut, /FROND CONTEXT CHECK PASSED/);
      assert.match(checkOut, /FROND WATERMARK UPDATED/);

      // Meta-Context essentials are present in initialized AGENTS.md
      const agents = fs.readFileSync(path.join(tmp, "AGENTS.md"), "utf8");
      assert.match(agents, /\[why:/);
      assert.match(agents, /tasks\/inbox\//);
      assert.match(agents, /frond-review/);
      assert.match(agents, /CLAUDE\.local\.md/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
});

test("YAML paths: specs sync native .claude/rules & .cursor/rules, support monorepo globs, and prune stale bridges", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-rules-"));
  try {
    fs.mkdirSync(path.join(tmp, ".cursor"), { recursive: true });
    fs.mkdirSync(path.join(tmp, ".claude", "rules"), { recursive: true });
    fs.writeFileSync(path.join(tmp, ".claude", "rules", "user-custom.md"), "# Keep me\n", "utf8");

    const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "init", "--lang", "en", "--modules", "auth,billing", "--name", "mono"]);
    fillAllSlots(tmp);

    // Upgrade auth spec to monorepo multi-path with brace glob + production
    const authSpec = path.join(tmp, "docs", "specs", "auth.md");
    fs.writeFileSync(
      authSpec,
      [
        "---",
        "paths:",
        '  - "apps/web/src/auth/**/*.{ts,tsx}"',
        '  - "packages/shared/auth/**"',
        "status: production",
        "---",
        "# Module Spec: Auth",
        "",
        "## 1. Scope & Seam",
        "- **Responsibility**: Auth flow across web and shared.",
        "- **Key Seam**: `AuthClient`.",
        "",
        "## 2. Invariants & Boundaries",
        "- Never import `packages/legacy/old_auth.ts` directly [why: removed in v2; 2026-12].",
      ].join("\n") + "\n",
      "utf8"
    );

    const checker = path.join(tmp, "scripts", "check_context.mjs");

    // Create packages/ without packages/shared/auth -> must trigger STALE_SPEC_PATH
    fs.mkdirSync(path.join(tmp, "packages", "other"), { recursive: true });
    const staleErr = runNodeExpectFail(checker, [], tmp);
    assert.match(staleErr, /\[STALE_SPEC_PATH\].*packages\/shared\/auth\//);

    // Create both monorepo dirs -> negative prose line must NOT false-positive DEAD_POINTER
    fs.mkdirSync(path.join(tmp, "apps", "web", "src", "auth"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "packages", "shared", "auth"), { recursive: true });
    const syncOut = runNode(checker, ["--sync-rules"], tmp);
    assert.match(syncOut, /FROND RULES SYNCED: specs=2/);
    assert.match(syncOut, /FROND CONTEXT CHECK PASSED/);

    // Verify native Claude & Cursor bridge files exist with both monorepo paths (including brace glob)
    const claudeAuth = fs.readFileSync(path.join(tmp, ".claude", "rules", "frond-auth.md"), "utf8");
    assert.match(claudeAuth, /apps\/web\/src\/auth\/\*\*\/\*\.{ts,tsx}/);
    assert.match(claudeAuth, /packages\/shared\/auth\/\*\*/);
    const cursorAuth = fs.readFileSync(path.join(tmp, ".cursor", "rules", "frond-auth.mdc"), "utf8");
    assert.match(cursorAuth, /globs:/);
    assert.match(cursorAuth, /packages\/shared\/auth\/\*\*/);

    // Regression: brace glob matches .tsx in --diff, and `[why: avoid ...]` does NOT hide a real dead pointer
    runNode(checker, ["--mark-wrapped"], tmp);
    fs.writeFileSync(path.join(tmp, "apps", "web", "src", "auth", "Login.tsx"), "export const Login = () => null;\n", "utf8");
    const braceDiff = runNode(checker, ["--diff"], tmp);
    assert.match(braceDiff, /Affected module specs: docs\/specs\/auth\.md/);

    fs.appendFileSync(authSpec, "- See `docs/adr/0099-missing.md` [why: avoid guessing; 2026-12].\n", "utf8");
    assert.match(runNodeExpectFail(checker, [], tmp), /\[DEAD_POINTER\].*docs\/adr\/0099-missing\.md/);
    fs.writeFileSync(
      authSpec,
      fs.readFileSync(authSpec, "utf8").replace(/.*docs\/adr\/0099-missing\.md.*\n?/g, ""),
      "utf8"
    );

    // Remove billing spec & its index entry -> --sync-rules prunes frond-billing.* while keeping user-custom.md
    fs.unlinkSync(path.join(tmp, "docs", "specs", "billing.md"));
    const agentsPath = path.join(tmp, "AGENTS.md");
    fs.writeFileSync(
      agentsPath,
      fs.readFileSync(agentsPath, "utf8").replace(/.*docs\/specs\/billing\.md.*\n?/g, ""),
      "utf8"
    );
    const archPath = path.join(tmp, "docs", "architecture.md");
    fs.writeFileSync(
      archPath,
      fs.readFileSync(archPath, "utf8").replace(/.*docs\/specs\/billing\.md.*\n?/g, ""),
      "utf8"
    );
    runNode(checker, ["--sync-rules"], tmp);
    assert.ok(!fs.existsSync(path.join(tmp, ".claude", "rules", "frond-billing.md")));
    assert.ok(!fs.existsSync(path.join(tmp, ".cursor", "rules", "frond-billing.mdc")));
    assert.ok(fs.existsSync(path.join(tmp, ".claude", "rules", "user-custom.md")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("guards enforce unfilled slots, temp leaks, orphan specs, real dead pointers, and concurrency-safe --gc", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-guards-"));
  try {
    const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "init", "--lang", "en", "--modules", "api,storage", "--name", "demo-svc", "--full"]);

    const checker = path.join(tmp, "scripts", "check_context.mjs");

    // Unfilled slots fail by default, pass with --allow-unfilled
    assert.match(runNodeExpectFail(checker, [], tmp), /\[UNFILLED_SLOT\]/);
    assert.match(runNode(checker, ["--allow-unfilled"], tmp), /FROND CONTEXT CHECK PASSED/);

    fillAllSlots(tmp);
    assert.match(runNode(checker, [], tmp), /FROND CONTEXT CHECK PASSED/);

    // Temp leak outside scratch/ fails
    fs.writeFileSync(path.join(tmp, "demo_leak.js"), "console.log(1);\n", "utf8");
    assert.match(runNodeExpectFail(checker, [], tmp), /\[TEMP_LEAK\]/);
    fs.unlinkSync(path.join(tmp, "demo_leak.js"));

    // Orphan spec fails
    fs.writeFileSync(path.join(tmp, "docs", "specs", "orphan.md"), "# Orphan\n", "utf8");
    assert.match(runNodeExpectFail(checker, [], tmp), /\[ORPHAN_SPEC\]/);
    fs.unlinkSync(path.join(tmp, "docs", "specs", "orphan.md"));

    // Real broken pointer fails
    fs.mkdirSync(path.join(tmp, "src", "storage"), { recursive: true });
    const badCard = path.join(tmp, "tasks", "active", "0001-bad.md");
    fs.writeFileSync(badCard, "# [0001] Bad\n\nTouch `src/storage/removed.ts` and `docs/adr/0099-missing.md`.\n", "utf8");
    const deadErr = runNodeExpectFail(checker, [], tmp);
    assert.match(deadErr, /src\/storage\/removed\.ts/);
    assert.match(deadErr, /docs\/adr\/0099-missing\.md/);
    fs.unlinkSync(badCard);

    // Concurrency-safe --gc: preserves fresh (<60m) file, removes stale (>60m) file; --gc-all removes all
    fs.mkdirSync(path.join(tmp, "scratch"), { recursive: true });
    const freshProbe = path.join(tmp, "scratch", "active_probe.js");
    const staleProbe = path.join(tmp, "scratch", "old_probe.js");
    fs.writeFileSync(freshProbe, "console.log('active');\n", "utf8");
    fs.writeFileSync(staleProbe, "console.log('stale');\n", "utf8");
    const twoHoursAgo = new Date(Date.now() - 2 * 3600 * 1000);
    fs.utimesSync(staleProbe, twoHoursAgo, twoHoursAgo);

    const safeGcOut = runNode(checker, ["--gc"], tmp);
    assert.match(safeGcOut, /GC CLEANED 1 item\(s\): scratch\/old_probe\.js/);
    assert.match(safeGcOut, /GC PRESERVED 1 active scratch item\(s\)/);
    assert.ok(fs.existsSync(freshProbe), "Fresh concurrent scratch file must be preserved by default --gc");
    assert.ok(!fs.existsSync(staleProbe), "Stale scratch file must be removed by --gc");

    const forceGcOut = runNode(checker, ["--gc", "--gc-all"], tmp);
    assert.match(forceGcOut, /GC CLEANED 1 item\(s\): scratch\/active_probe\.js/);
    assert.ok(!fs.existsSync(path.join(tmp, "scratch")), "Empty scratch/ should be removed after --gc-all");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("non-Git folder watermark (--diff & --mark-wrapped) remains 100% compatible without Git", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-nogit-"));
  try {
    const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "init", "--lang", "en", "--modules", "api,storage", "--name", "folder-app"]);
    fillAllSlots(tmp);
    fs.mkdirSync(path.join(tmp, "src", "api"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "src", "api", "index.ts"), "export const v = 1;\n", "utf8");

    const checker = path.join(tmp, "scripts", "check_context.mjs");
    assert.match(runNode(checker, ["--diff"], tmp), /mode=baseline/);
    assert.match(runNode(checker, ["--mark-wrapped"], tmp), /FROND WATERMARK UPDATED \(mode=hash/);

    fs.writeFileSync(path.join(tmp, "src", "api", "index.ts"), "export const v = 2;\n", "utf8");
    const hashDiff = runNode(checker, ["--diff"], tmp);
    assert.match(hashDiff, /mode=hash/);
    assert.match(hashDiff, /M src\/api\/index\.ts/);
    assert.match(hashDiff, /Affected module specs: docs\/specs\/api\.md/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("Git dual-layer watermark supports stateless cloud Frond-Wrap trailers, inbox notes, growth hints & audit triggers", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-cloud-wm-"));
  try {
    const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "auto", "--lang", "en", "--name", "cloud-app"]);

    fs.mkdirSync(path.join(tmp, "src", "api"), { recursive: true });
    fs.mkdirSync(path.join(tmp, "src", "billing"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "src", "api", "a.ts"), "export const a = 1;\n", "utf8");

    runGit(["init", "-b", "main"], tmp);
    runGit(["config", "user.email", "test@example.com"], tmp);
    runGit(["config", "user.name", "Test User"], tmp);
    runGit(["add", "-A"], tmp);
    runGit(["commit", "-m", "chore: initial prune\n\nFrond-Prune: true"], tmp);

    // Subsequent commit after wrap + parallel inbox note, WITH NO local tasks/.frond-state.json (simulating fresh cloud container!)
    fs.writeFileSync(path.join(tmp, "src", "billing", "pay.ts"), "export const ok = true;\n", "utf8");
    runGit(["add", "src/billing/pay.ts"], tmp);
    runGit(["commit", "-m", "feat: add billing"], tmp);

    fs.mkdirSync(path.join(tmp, "tasks", "inbox"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "tasks", "inbox", "20261230-timeout.md"), "- Always pass timeout to fetch.\n", "utf8");

    const checker = path.join(tmp, "scripts", "check_context.mjs");
    const cloudDiff = runNode(checker, ["--diff"], tmp);
    assert.match(cloudDiff, /mode=git-trailer/);
    assert.match(cloudDiff, /A src\/billing\/pay\.ts/);
    assert.doesNotMatch(cloudDiff, /src\/api\/a\.ts/);
    assert.match(cloudDiff, /Pending inbox notes \(1\):/);
    assert.match(cloudDiff, /tasks\/inbox\/20261230-timeout\.md/);
    assert.match(cloudDiff, /Growth hint: AGENTS\.md project summary is still TBD/);
    assert.match(cloudDiff, /Growth hint: Detected 2 code modules without specs/);

    // Mark wrapped creates local v2 watermark, then test audit-due trigger & --mark-audited reset + 75% cooldown
    runNode(checker, ["--mark-wrapped"], tmp);
    const statePath = path.join(tmp, "tasks", ".frond-state.json");
    const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
    state.wraps_since_audit = 15;
    fs.writeFileSync(statePath, JSON.stringify(state, null, 2), "utf8");

    assert.match(runNode(checker, ["--diff"], tmp), /Audit status: AUDIT DUE \(15 wraps since last audit/);
    runNode(checker, ["--mark-wrapped", "--mark-audited"], tmp);
    assert.match(runNode(checker, ["--diff"], tmp), /Audit status: OK/);

    // Regression: 75% line-budget AUDIT DUE must NOT loop forever after --mark-audited if file stays same length
    const agentsPath = path.join(tmp, "AGENTS.md");
    const origAgents = fs.readFileSync(agentsPath, "utf8");
    const extraLines = Array.from({ length: 28 }, (_, i) => `- Rule ${i + 1} [why: keep; 2026-12]`).join("\n");
    fs.writeFileSync(agentsPath, `${origAgents.trimEnd()}\n${extraLines}\n`, "utf8");
    assert.match(runNode(checker, ["--diff"], tmp), /Audit status: AUDIT DUE \(AGENTS\.md at \d+\/80 lines/);
    runNode(checker, ["--mark-wrapped", "--mark-audited"], tmp);
    assert.match(runNode(checker, ["--diff"], tmp), /Audit status: OK/);

    // Regression: unstaged modified tracked file (" M path") must NOT have its first char chopped by runGit.trim()
    fs.writeFileSync(path.join(tmp, "src", "api", "a.ts"), "export const a = 99;\n", "utf8");
    const dirtyDiff = runNode(checker, ["--diff"], tmp);
    assert.match(dirtyDiff, /M src\/api\/a\.ts/);
    assert.doesNotMatch(dirtyDiff, /M rc\/api\/a\.ts/);

    // Regression: hybrid local + cloud watermark — newer Frond-Wrap trailer after pull beats stale local git_head
    runGit(["add", "src/api/a.ts"], tmp);
    runGit(["commit", "-m", "feat: pre-cloud"], tmp);
    runNode(checker, ["--mark-wrapped"], tmp); // local watermark pinned at pre-cloud (A)
    fs.writeFileSync(path.join(tmp, "src", "api", "cloud1.ts"), "export const c1 = 1;\n", "utf8");
    runGit(["add", "src/api/cloud1.ts"], tmp);
    runGit(["commit", "-m", "chore: cloud routine wrap\n\nFrond-Wrap: true"], tmp); // newer cloud wrap (E)
    fs.writeFileSync(path.join(tmp, "src", "api", "after.ts"), "export const after = 1;\n", "utf8");
    runGit(["add", "src/api/after.ts"], tmp);
    runGit(["commit", "-m", "feat: after cloud wrap"], tmp);

    const hybridDiff = runNode(checker, ["--diff"], tmp);
    assert.match(hybridDiff, /mode=git-trailer/);
    assert.match(hybridDiff, /A src\/api\/after\.ts/);
    assert.doesNotMatch(hybridDiff, /src\/api\/cloud1\.ts/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("unified auto-detect handles existing codebase adopt AND safe in-place upgrade preserving user docs & whitelists", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-auto-upgrade-"));
  try {
    fs.mkdirSync(path.join(tmp, "src", "worker"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "src", "worker", "job.ts"), "export const run = () => true;\n", "utf8");
    fs.writeFileSync(path.join(tmp, "legacy.config.yaml"), "port: 8080\n", "utf8");
    fs.mkdirSync(path.join(tmp, "migrations"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "migrations", "001.sql"), "SELECT 1;\n", "utf8");
    fs.writeFileSync(path.join(tmp, "CLAUDE.md"), "# Custom CLAUDE\n", "utf8");

    const cli = path.join(ROOT, "bin", "frond.mjs");
    // 1. First `frond init` auto-detects existing codebase -> adopt
    const adoptOut = runNode(cli, ["init", tmp, "--lang", "en", "--modules", "worker"]);
    assert.match(adoptOut, /mode=adopt/);
    assert.equal(fs.readFileSync(path.join(tmp, "CLAUDE.md"), "utf8"), "# Custom CLAUDE\n");
    fillAllSlots(tmp);

    // Customize user AGENTS.md
    const agentsPath = path.join(tmp, "AGENTS.md");
    const customMarker = "- Keep latency under 50ms [why: SLA; 2026-12]";
    fs.writeFileSync(agentsPath, fs.readFileSync(agentsPath, "utf8").replace("## Progressive", `${customMarker}\n\n## Progressive`), "utf8");

    // Simulate v0.2 legacy .claude/settings.json with user permissions + another hook + frond's old hook
    fs.mkdirSync(path.join(tmp, ".claude"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, ".claude", "settings.json"),
      JSON.stringify(
        {
          permissions: { allow: ["Bash(npm test)"] },
          hooks: {
            PreToolUse: [
              { matcher: "Bash", hooks: [{ type: "command", command: "echo ok" }] },
              { matcher: "Edit|Write", hooks: [{ type: "command", command: "node scripts/check_context.mjs --hook-pre-edit" }] },
            ],
          },
        },
        null,
        2
      ),
      "utf8"
    );

    // Simulate legacy v0.2 .agents/skills/wrap/ directory -> upgrade should migrate & remove it
    fs.mkdirSync(path.join(tmp, ".agents", "skills", "wrap"), { recursive: true });
    fs.writeFileSync(path.join(tmp, ".agents", "skills", "wrap", "SKILL.md"), "---\nname: wrap\ndescription: legacy\n---\n", "utf8");

    // 2. Running `frond init` again (or `frond upgrade`) auto-detects existing frond -> upgrade!
    const upgradeOut = runNode(cli, ["init", tmp, "--lang", "en", "--modules", ""]);
    assert.match(upgradeOut, /mode=upgrade/);
    assert.match(fs.readFileSync(agentsPath, "utf8"), /Keep latency under 50ms/);
    assert.ok(!fs.existsSync(path.join(tmp, ".agents", "skills", "wrap")), "Legacy .agents/skills/wrap should be migrated on upgrade");
    assert.ok(fs.existsSync(path.join(tmp, ".agents", "skills", "frond-prune", "SKILL.md")));

    // Legacy --hook-pre-edit entry should be pruned while preserving user permissions & other hooks
    const cleanedSettings = JSON.parse(fs.readFileSync(path.join(tmp, ".claude", "settings.json"), "utf8"));
    assert.deepEqual(cleanedSettings.permissions.allow, ["Bash(npm test)"]);
    assert.equal(cleanedSettings.hooks.PreToolUse.length, 1);
    assert.equal(cleanedSettings.hooks.PreToolUse[0].matcher, "Bash");

    // Whitelisted legacy root entries MUST survive upgrade cleanly!
    const strictCheck = runNode(path.join(tmp, "scripts", "check_context.mjs"), ["--strict-root"], tmp);
    assert.match(strictCheck, /FROND CONTEXT CHECK PASSED/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("--detect-reviewers runs cleanly and legacy v0.2 specs + --hook-pre-edit remain backward compatible", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-compat-"));
  try {
    const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "init", "--lang", "zh", "--modules", "auth", "--name", "compat-app"]);
    fillAllSlots(tmp);

    const checker = path.join(tmp, "scripts", "check_context.mjs");

    // --detect-reviewers exits 0 cleanly
    const revOut = runNode(checker, ["--detect-reviewers"], tmp);
    assert.match(revOut, /FROND REVIEWERS DETECTED/);

    // Overwrite auth spec with legacy v0.2 format (no YAML frontmatter, ZH full-width parens)
    const authSpecPath = path.join(tmp, "docs", "specs", "auth.md");
    fs.writeFileSync(
      authSpecPath,
      "# 模块规范：Auth（`src/auth/`）\n\n## 1. 定位\n- **状态**：`已投产`\n",
      "utf8"
    );

    // Legacy STALE_SPEC_PATH still catches missing src/auth/ when src/ exists
    fs.mkdirSync(path.join(tmp, "src", "other"), { recursive: true });
    assert.match(runNodeExpectFail(checker, [], tmp), /\[STALE_SPEC_PATH\].*src\/auth\//);

    // Legacy --hook-pre-edit still works, deduplicates, and ignores bad JSON
    const sessionId = `sess-${Date.now()}-${Math.random()}`;
    const payload = JSON.stringify({
      session_id: sessionId,
      tool_name: "Edit",
      tool_input: { file_path: path.join(tmp, "src", "auth", "jwt.ts") },
    });
    const first = JSON.parse(runNode(checker, ["--hook-pre-edit"], tmp, payload).trim());
    assert.match(first.hookSpecificOutput.additionalContext, /docs\/specs\/auth\.md/);
    assert.equal(runNode(checker, ["--hook-pre-edit"], tmp, payload).trim(), "");
    assert.equal(runNode(checker, ["--hook-pre-edit"], tmp, "{bad").trim(), "");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("examples/sample-project passes its own check_context guard cleanly with native rules", () => {
  const exampleDir = path.join(ROOT, "examples", "sample-project");
  const out = runNode(path.join(exampleDir, "scripts", "check_context.mjs"), ["--strict-root"], exampleDir);
  assert.match(out, /FROND CONTEXT CHECK PASSED/);
  assert.ok(fs.existsSync(path.join(exampleDir, ".claude", "rules", "frond-api.md")));
  assert.ok(fs.existsSync(path.join(exampleDir, ".claude", "rules", "frond-storage.md")));
});
