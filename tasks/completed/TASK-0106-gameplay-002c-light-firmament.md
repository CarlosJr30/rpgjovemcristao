# TASK-0106 — GAMEPLAY-002C light and firmament
ID: TASK-0106
TITLE: GAMEPLAY-002C — Distinct observation experiences for Creation Days 1–2
OBJECTIVE: Reuse existing Three.js scenes and observation markers to present the Day 1 light reveal and Day 2 firmament/water separation as distinct, non-player-caused visual events.
PRIORITY: P2 Normal
STATUS: DONE
SCOPE:
- `apps/web/features/story/creation-day-one-world.ts`
- `apps/web/features/story/creation-day-one.tsx`
- `apps/web/features/story/creation-days-world.ts`
- `apps/web/features/story/creation-days-3d.tsx`
- Directly related tests for these world update paths
OUT_OF_SCOPE: Other days' visuals/mechanics, new scene/assets/dependencies, camera or movement changes except disabling Day 2 cinematic camera movement under reduced motion, marker IDs, official progression/checkpoints, quiz/answers/Harmony, RPCs, Supabase, Vercel, production.
DEPENDENCIES: `docs/gameplay/GAMEPLAY-002-SEVEN-DAYS.md`; `TASK-0105` observation event plumbing; owner-approved GAMEPLAY-002C request.
ASSIGNED_AGENT: FRONTEND (self-executed by orchestrator)
REQUIRED_CONTEXT: `.agent/GLOBAL_CONTEXT.md`, `.agent/memory/CURRENT_STATE.md`, `.agent/WORKFLOW.md`, `.agent/RULES.md`, `.agent/SECURITY.md`, `.agent/agents/frontend.md`, `.agent/skills/frontend.md`, `.agent/skills/coding.md`, `.agent/skills/testing.md`, `docs/gameplay/GAMEPLAY-002-SEVEN-DAYS.md`.
SECURITY_CONSIDERATIONS: Frontend-only rendering changes. Observation and cinematic presentation must not write data, consume attempts, authorize challenges, or alter checkpoints.
ACCEPTANCE_CRITERIA:
- Day 1 renders in an intentionally dark state and smoothly presents the existing Genesis 1:3–5 light sequence through existing illumination/atmosphere controls; it returns to normal exploration afterward.
- Day 2 animates the existing water and firmament/sky presentation through existing scene materials, distinct from Day 1, with existing Genesis 1:6–8 text and natural return to exploration.
- `prefers-reduced-motion` avoids continuous Day 1 light and Day 2 camera/environment transitions while preserving readable narrative and a clear return.
- Existing observation IDs, HUD, controls, evaluation gating, attempts, checkpoints, and all other days remain unchanged.
TEST_PLAN:
- Focused unit tests assert Day 1's initial dark/final light state and Day 2's initial/final separation state.
- Targeted ESLint, direct TypeScript check, `git diff --check`, and direct Next.js production build.
- No full suite, general audit, or hosted validation.
SELF_VALIDATION:
- `vitest run apps/web/features/story/creation-day-observation-world.test.ts`: PASS, 2/2.
- Targeted ESLint on changed runtime and test files: PASS.
- `tsc --noEmit -p apps/web/tsconfig.json`: PASS.
- `next build` from `apps/web`: PASS.
- `git diff --check`: PASS.
- Narrative wording was reused from existing Day 1 captions and Day 2 beats; no new canonical claim or quiz content added.
- No browser capture/hosted validation was requested or run; rendered color/animation remains for visual playtest.
- QA evidence is the focused world-state tests and author self-review; no independent reviewer was available.
DEFINITION_OF_DONE:
- Acceptance criteria and targeted checks pass; one local commit contains only this task; current owner-pending changes remain untouched.
