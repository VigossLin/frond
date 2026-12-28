import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function runNode(scriptPath, args = [], cwd = ROOT) {
  return execFileSync(process.execPath, [scriptPath, ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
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

test("self-contained frond-init (--lang en) passes check_context IMMEDIATELY with zero AI edits, plus red/green & --gc", () => {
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
      "tasks/BOARD.md",
      "scripts/check_context.mjs",
      ".agents/skills/wrap/SKILL.md",
      ".gitignore",
    ]) {
      assert.ok(fs.existsSync(path.join(tmp, rel)), `Missing expected deterministic file: ${rel}`);
    }

    const agents = fs.readFileSync(path.join(tmp, "AGENTS.md"), "utf8");
    assert.match(agents, /`demo-svc`/);
    assert.match(agents, /docs\/specs\/api\.md/);
    assert.match(agents, /docs\/specs\/storage\.md/);

    // Passes check_context IMMEDIATELY out of the box (zero AI required)
    const passOut = runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(passOut, /FROND CONTEXT CHECK PASSED/);

    // Scratchpad file is allowed
    fs.mkdirSync(path.join(tmp, "scratch"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "scratch", "demo_probe.js"), "console.log(1);\n", "utf8");
    runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);

    // Temp leak outside scratch/ must FAIL
    fs.writeFileSync(path.join(tmp, "demo_leak.js"), "console.log('bad');\n", "utf8");
    assert.throws(() => runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp));
    fs.unlinkSync(path.join(tmp, "demo_leak.js"));

    // Orphan spec not indexed in AGENTS.md must FAIL
    fs.writeFileSync(path.join(tmp, "docs", "specs", "orphan.md"), "# Orphan\n", "utf8");
    assert.throws(() => runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp));
    fs.unlinkSync(path.join(tmp, "docs", "specs", "orphan.md"));

    // Dangling pointer inside an active task card must FAIL
    const badCard = path.join(tmp, "tasks", "active", "0001-bad.md");
    fs.writeFileSync(badCard, "# [0001] Bad\n\nSee `docs/specs/nonexistent.md`.\n", "utf8");
    assert.throws(() => runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp));
    fs.unlinkSync(badCard);

    // Production spec pointing to missing src/<mod>/ when src/ exists must FAIL
    fs.mkdirSync(path.join(tmp, "src", "storage"), { recursive: true });
    const apiSpecPath = path.join(tmp, "docs", "specs", "api.md");
    const origApiSpec = fs.readFileSync(apiSpecPath, "utf8");
    fs.writeFileSync(apiSpecPath, origApiSpec.replace("`planned`", "`production`"), "utf8");
    assert.throws(() => runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp));
    fs.mkdirSync(path.join(tmp, "src", "api"), { recursive: true });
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

test("self-contained frond-init (--lang zh) stamps locked Chinese templates and passes immediately", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-init-zh-"));
  try {
    const skillScaffold = path.join(ROOT, "skills", "frond-init", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "init", "--lang", "zh", "--modules", "auth,billing", "--name", "shop-api"]);

    const agents = fs.readFileSync(path.join(tmp, "AGENTS.md"), "utf8");
    assert.match(agents, /渐进式上下文索引/);
    assert.match(agents, /docs\/specs\/auth\.md/);
    assert.match(agents, /docs\/specs\/billing\.md/);

    const authSpec = fs.readFileSync(path.join(tmp, "docs", "specs", "auth.md"), "utf8");
    assert.match(authSpec, /模块事实库：Auth/);

    const passOut = runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(passOut, /FROND CONTEXT CHECK PASSED/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("examples/sample-project passes its own check_context guard cleanly", () => {
  const exampleDir = path.join(ROOT, "examples", "sample-project");
  const out = runNode(path.join(exampleDir, "scripts", "check_context.mjs"), [], exampleDir);
  assert.match(out, /FROND CONTEXT CHECK PASSED/);
});

test("frond-adopt non-destructively preserves existing files and auto-whitelists legacy root entries", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frond-adopt-"));
  try {
    fs.writeFileSync(path.join(tmp, "legacy.config.yaml"), "port: 8080\n", "utf8");
    fs.mkdirSync(path.join(tmp, "migrations"), { recursive: true });
    fs.writeFileSync(path.join(tmp, "migrations", "001.sql"), "SELECT 1;\n", "utf8");
    fs.writeFileSync(path.join(tmp, ".gitignore"), "dist/\n", "utf8");
    fs.writeFileSync(path.join(tmp, "CLAUDE.md"), "# Existing custom CLAUDE\n", "utf8");

    const skillScaffold = path.join(ROOT, "skills", "frond-adopt", "scripts", "scaffold.mjs");
    runNode(skillScaffold, [tmp, "--mode", "adopt", "--lang", "en", "--modules", "core,worker"]);

    assert.equal(fs.readFileSync(path.join(tmp, "CLAUDE.md"), "utf8"), "# Existing custom CLAUDE\n");
    const gi = fs.readFileSync(path.join(tmp, ".gitignore"), "utf8");
    assert.match(gi, /dist\//);
    assert.match(gi, /scratch\//);

    const out = runNode(path.join(tmp, "scripts", "check_context.mjs"), [], tmp);
    assert.match(out, /FROND CONTEXT CHECK PASSED/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
