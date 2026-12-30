---
paths:
  - "src/{{MODULE_SLUG}}/**"
status: planned
---
# Module Spec: {{MODULE_TITLE}}

## 1. Scope & Seam
- **Responsibility**: <!-- FILL: 1 sentence stating this module's single responsibility -->
- **Key Seam**: <!-- FILL: public contract/boundary callers rely on (omit internals & full function lists) -->

## 2. Invariants & Boundaries (Not Obvious From Code)
- <!-- FILL: hard product, design, or threat-model boundary [why: trigger/risk; YYYY-MM] -->

## 3. Known Gotchas & Traps
- <!-- FILL: non-obvious edge case or external trap [why: trigger/incident; YYYY-MM] -->

## 4. Verification
- **Fast Check**: `<!-- FILL: fast unit/type check command -->`
- **Self-Verify**: <!-- FILL: how to verify end-to-end (real run, CLI, HTTP, UI, or logs) -->
