# [0002] Add per-IP token-bucket rate limiting on link creation

- **Status**: `in-progress`
- **Scope Module**: `api`
- **Created**: 2026-12-26
- **Read Only What You Need**: `docs/specs/api.md`, `GLOSSARY.md`

## Objective
Add configurable per-IP in-memory token-bucket rate limiting (default 30 req/min) to `POST /api/links`, returning `429` with a `Retry-After` header when exceeded.

## Non-Goals
- No distributed Redis limiter (single-node in-memory is sufficient).
- Do not rate-limit `GET /:shortCode` redirects.

## Acceptance Criteria
- [x] Implement zero-dependency token-bucket middleware with injectable clock.
- [ ] Add boundary unit tests (burst allow, 429 throttle, refill recovery) and pass full test suite.
- [ ] Update `docs/specs/api.md` with 429 behavior and close cleanly via `frond-prune`.

## Current Snapshot & Next Step (Overwrite; Never Append Diary)
- **Updated**: 2026-12-27
- **Completed & Verified**: Core token-bucket logic and basic allow tests green.
- **Next Session First Step**: Add `Retry-After` header assertions and clock-advance tests, update `docs/specs/api.md`, then run `frond-prune`.
- **Blockers**: None.
