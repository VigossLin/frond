#!/usr/bin/env node
/**
 * Syncs canonical files from `core/` into self-contained `skills/` folders and `examples/sample-project/`
 * so `npx skills add <repo> -g` works standalone with zero broken relative imports.
 *
 * Usage:
 *   node scripts/sync_skills.mjs          # Sync files
 *   node scripts/sync_skills.mjs --check  # Fail if any copy is out of sync
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const CHECK_ONLY = process.argv.includes("--check");

const LANG_TEMPLATES = ["AGENTS.md", "CLAUDE.md", "GLOSSARY.md", "architecture.md", "spec.md"];

const SYNC_PAIRS = [
  ["core/scaffold.mjs", "skills/frond-init/scripts/scaffold.mjs"],
  ["core/assets/check_context.mjs", "skills/frond-init/assets/check_context.mjs"],
  ["core/assets/frond-prune-SKILL.md", "skills/frond-init/assets/frond-prune-SKILL.md"],
  ["core/assets/frond-review-SKILL.md", "skills/frond-init/assets/frond-review-SKILL.md"],
  ["core/assets/frond-prune-SKILL.md", "skills/frond-prune/SKILL.md"],
  ["core/assets/frond-review-SKILL.md", "skills/frond-review/SKILL.md"],
  ["core/assets/check_context.mjs", "examples/sample-project/scripts/check_context.mjs"],
  ["core/assets/en/CLAUDE.md", "examples/sample-project/CLAUDE.md"],
  ["core/assets/frond-prune-SKILL.md", "examples/sample-project/.agents/skills/frond-prune/SKILL.md"],
  ["core/assets/frond-review-SKILL.md", "examples/sample-project/.agents/skills/frond-review/SKILL.md"],
];

for (const lang of ["en", "zh"]) {
  for (const tpl of LANG_TEMPLATES) {
    SYNC_PAIRS.push([`core/assets/${lang}/${tpl}`, `skills/frond-init/assets/${lang}/${tpl}`]);
  }
}

const drifted = [];
let synced = 0;

for (const [srcRel, dstRel] of SYNC_PAIRS) {
  const src = path.join(ROOT, srcRel);
  const dst = path.join(ROOT, dstRel);
  const srcBytes = fs.readFileSync(src);
  const dstExists = fs.existsSync(dst);
  const same = dstExists && Buffer.compare(srcBytes, fs.readFileSync(dst)) === 0;

  if (same) continue;

  if (CHECK_ONLY) {
    drifted.push(`${dstRel} != ${srcRel}`);
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, srcBytes);
    synced += 1;
  }
}

if (CHECK_ONLY) {
  if (drifted.length > 0) {
    console.error("SKILL SYNC CHECK FAILED (run `npm run sync`):");
    for (const d of drifted) console.error(`  - ${d}`);
    process.exit(1);
  }
  console.log(`SKILL SYNC CHECK PASSED (${SYNC_PAIRS.length} synced file pairs verified).`);
} else {
  console.log(`Synced ${synced} file(s) across skills/ and examples/ (${SYNC_PAIRS.length} total managed pairs).`);
}
