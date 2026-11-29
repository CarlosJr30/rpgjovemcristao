# TASK-0105 — GAMEPLAY-002B observation foundation
ID: TASK-0105
TITLE: GAMEPLAY-002B — Local creation observation events
OBJECTIVE: Add ephemeral, typed observation events keyed only by existing Creation marker IDs, with accessible feedback and an equivalent DOM fallback.
PRIORITY: P2 Normal
STATUS: VALIDATING
SCOPE:
- `apps/web/features/story/creation-explorer.tsx`
- `apps/web/features/story/creation-day-one.tsx`
- `apps/web/features/story/creation-days-3d.tsx`
- `apps/web/features/story/creation-explorer.module.css`
- `apps/web/features/story/creation-observations.ts`
- Directly related Creation Explorer test coverage
OUT_OF_SCOPE: Scene geometry/assets, camera/physics, marker manifest/IDs, official visited-marker requirements, quizzes, attempts, checkpoints, RPCs, database, Supabase, Vercel, rewards, videos, other days' distinct mechanics from GAMEPLAY-002C onward.
DEPENDENCIES: `docs/gameplay/GAMEPLAY-002-SEVEN-DAYS.md` (approved scope); prior GAMEPLAY-001A/B/C Creation Explorer.
ASSIGNED_AGENT: FRONTEND (self-executed by orchestrator)
REQUIRED_CONTEXT: `.agent/GLOBAL_CONTEXT.md`, `.agent/memory/CURRENT_STATE.md`, `.agent/WORKFLOW.md`, `.agent/RULES.md`, `.agent/SECURITY.md`, `.agent/agents/frontend.md`, `.agent/skills/frontend.md`, `.agent/skills/coding.md`, `.agent/skills/testing.md`, `docs/gameplay/GAMEPLAY-002-SEVEN-DAYS.md`.
SECURITY_CONSIDERATIONS: Client-only transient display state. It must not authorize progression or be sent to server; preserve official checkpoint repository/RPC behavior.
ACCEPTANCE_CRITERIA:
- Typed observation records are local to the current browser session and keyed by current day plus an existing marker ID.
- 3D proximity emits an observation once per day/marker; DOM fallback emits the same event when the player reaches an existing marker.
- Feedback is accessible and non-blocking and distinguishes local observation from official marker completion.
- Observation state never sets visited markers, challenge eligibility, attempt state, or checkpoints.
- No new marker IDs, dependencies, or external services.
TEST_PLAN:
- Focused Creation Explorer tests prove that 3D and DOM fallback observation events are announced but do not open the official challenge before marker completion.
- Run the directly affected test, targeted ESLint, direct TypeScript check, and `git diff --check`; no full suite or E2E.
SELF_VALIDATION:
- Focused Vitest (`keeps local observations|records a DOM fallback`): PASS, 2/2.
- Targeted ESLint on changed TS/TSX: PASS.
- `tsc --noEmit -p apps/web/tsconfig.json`: PASS.
- `git diff --check`: PASS.
- An initial run of the full Creation Explorer test file had 9 failures among 24 tests in existing quiz/reward/checkpoint assertions. The focused tests pass; these failures were not investigated or changed, so baseline attribution remains open.
- Independent QA: not performed; the available check was self-review plus focused behavior tests.
DEFINITION_OF_DONE:
- Acceptance criteria pass with recorded evidence, broader test failures are dispositioned, and only files within this task are committed; pre-existing workspace changes remain untouched.
