# TASK-0121 — GAMEPLAY-004M Exploration camera and sprint controls
ID: TASK-0121
TITLE: Make mouse orbit and Shift sprint work consistently across all Creation days.
OBJECTIVE: Fix desktop mouse orbit and held-Shift sprint for the seven Three.js exploration scenes while preserving existing touch controls and cinematics.
PRIORITY: P2 Normal
STATUS: DONE
SCOPE: `apps/web/features/story/creation-day-one.tsx`, `apps/web/features/story/creation-days-3d.tsx`, `apps/web/features/story/creation-days-world.ts`, related control tests and explorer instruction text; this task contract.
OUT_OF_SCOPE: Challenge/attempt/checkpoint rules, Supabase/RPCs, cinematics, story content, economy, audio, deployment, push, merge, dependencies, scene geometry and touch-control redesign.
DEPENDENCIES: GAMEPLAY-004L at `6cf536a0cf80e390632ce148946ad3964ae42d5c`.
ASSIGNED_AGENT: Frontend implementation and focused QA by author.
REQUIRED_CONTEXT: `AGENTS.md`, `.agent/GLOBAL_CONTEXT.md`, `.agent/memory/CURRENT_STATE.md`, `.agent/WORKFLOW.md`, `.agent/RULES.md`, `.agent/SECURITY.md`, `apps/web/AGENTS.md`.
SECURITY_CONSIDERATIONS: N/A — local input handling only; no auth, persistence, network or user data changes.
ACCEPTANCE_CRITERIA:
- Mouse drag on the Three.js scene orbits the camera and pointer release/cancel/lost focus safely ends the drag.
- Shift only increases speed while a movement direction is held; input is cleared on blur, visibility loss, scene exit and cinematic lock.
- Days 2–7 use the existing camera and movement controllers through their shared renderer.
- Player instructions state WASD, Shift, mouse drag and E; existing mobile direction pads remain unchanged.
TEST_PLAN:
- Focused tests for sprint mode gating and speed multiplier, if existing control unit harness permits.
- TypeScript, targeted ESLint, and `git diff --check`.
- Attempt a local WebGL browser repro only if a browser session is available; record a concrete limitation otherwise.
DEFINITION_OF_DONE: Root causes are corrected in shared runtime paths, scoped checks pass, changes are committed locally, pre-existing changes remain untouched, no push or deployment occurs.

SELF_VALIDATION: PASS — Vitest creation-inputs.test.ts (2/2), direct 	sc --noEmit -p apps/web/tsconfig.json, targeted ESLint on changed TS/TSX, and git diff --check.
QA: PASS — reviewed shared input/camera lifecycle and preservation of existing touch controls/cinematic camera; no live WebGL browser session was available for Days 2–7 without simulating official progress.
SECURITY: N/A — no auth, persistence, network, user data, or backend changes.
ACCEPTANCE: PASS — shared runtime handles drag orbit and held-Shift sprint with cleanup; mobile pad and cinematic camera path retained. Browser repro remains a stated limitation.
