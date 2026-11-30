# TASK-0120 — GAMEPLAY-004L Creation challenge presentation
ID: TASK-0120
TITLE: Unify authorized challenge entry and presentation across Creation days 1–7.
OBJECTIVE: Give Days 2–7 the same HUD entry and premium challenge-form presentation as Day 1 while preserving all existing official authorization and progress rules.
PRIORITY: P2 Normal
STATUS: DONE
SCOPE: `apps/web/features/story/creation-explorer.tsx`, its CSS module and directly affected tests; this task contract.
OUT_OF_SCOPE: Question/option/answer content, checkpoints, attempts, progression, Supabase/RPCs, camera, movement, cinematics/audio, global navigation, dependencies, push, deployment, merge.
DEPENDENCIES: GAMEPLAY-004J at `dc8936aad6e115c205051b2f4a8b25f05c1fcce8`.
ASSIGNED_AGENT: Frontend and focused QA by author.
REQUIRED_CONTEXT: `AGENTS.md`, `.agent/GLOBAL_CONTEXT.md`, `.agent/memory/CURRENT_STATE.md`, `.agent/WORKFLOW.md`, `.agent/RULES.md`, `.agent/SECURITY.md`, `apps/web/AGENTS.md`.
SECURITY_CONSIDERATIONS: Keep official challenge entry gated by current server-confirmed authorization; do not log or change player data, answers, attempts, or checkpoints.
ACCEPTANCE_CRITERIA:
- When authorized, the challenge action is available in the collapsed HUD or Objectives panel for each day.
- Days 1–7 share the same responsive premium challenge form and dynamic day/reference header.
- Shared modal focus, close/Escape, return-focus and exploration behavior remain intact.
- No question content or official progress rules change.
TEST_PLAN:
- Focused tests for HUD challenge visibility across Days 1–7 and shared form presentation, including server authorization gate.
- TypeScript, targeted ESLint, and `git diff --check`.
- Browser visual inspection if an existing browser/test harness permits; otherwise record the limitation.
DEFINITION_OF_DONE: Focused behavior and presentation checks pass; only task-scoped implementation, tests and contract are committed locally; no push, deployment, merge or backend mutation.

SELF_VALIDATION: PASS — seven focused tests cover authorized HUD/Objectives access for Days 2–7, shared premium modal metadata, Escape and return focus; Day 1 regression test updated for return-to-trigger focus.
QA: PASS — TypeScript, targeted ESLint and git diff --check.
SECURITY: PASS — no changes to challenge authorization, content, answers, attempts, checkpoints, backend or player data.
ACCEPTANCE: PASS — all scoped criteria confirmed by tests; browser visual inspection unavailable in this local session.
