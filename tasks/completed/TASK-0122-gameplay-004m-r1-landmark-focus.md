# TASK-0122 — GAMEPLAY-004M-R1 restore exploration after landmark observation
ID: TASK-0122
TITLE: Restore movement and camera input after landmark observation in Creation days 2–7.
OBJECTIVE: Ensure completing, cancelling, or skipping a local landmark presentation restores exploration focus and input without changing official progress.
PRIORITY: P1 High
STATUS: DONE
SCOPE: shared Days 2–7 presentation/input lifecycle, focused regression tests and this task contract.
OUT_OF_SCOPE: Checkpoints, attempts, quiz, Supabase, narrative, economy, audio, deployment, push, merge and unrelated controls.
DEPENDENCIES: GAMEPLAY-004M `7bd53aa203a3e8563389805dad2fbfee045de979`; GAMEPLAY-004I lifecycle behavior.
ASSIGNED_AGENT: Frontend implementation and focused QA by author.
REQUIRED_CONTEXT: `AGENTS.md`, `.agent/GLOBAL_CONTEXT.md`, `.agent/memory/CURRENT_STATE.md`, `.agent/WORKFLOW.md`, `.agent/RULES.md`, `.agent/SECURITY.md`, `apps/web/AGENTS.md`, `tasks/completed/TASK-0118-gameplay-004i-day-one-recovery.md`, `tasks/completed/TASK-0121-gameplay-004m-exploration-inputs.md`.
SECURITY_CONSIDERATIONS: Keep observation cancellation separate from marker completion and official progress; no server or player data changes.
ACCEPTANCE_CRITERIA:
- Finishing an observation restores focus to the exploration viewport after its trigger disappears.
- Escape cancels an active presentation, restores controls/focus, and does not complete the marker.
- Movement lock is derived only from an active cinematic; post-observation walking, Shift sprint and camera orbit work.
- Render failure/unmount cleanup leaves no persistent input lock.
- No official progress, attempt or checkpoint is simulated or modified.
TEST_PLAN:
- Focused regression test for enter, move, start/finish, post-finish move/run/orbit, and cancel without completion.
- TypeScript, targeted ESLint and `git diff --check` only.
- Browser/WebGL reproduction if an existing authorized local game session is available; do not alter official progress.
DEFINITION_OF_DONE: Focus/input lifecycle is corrected in the shared renderer; focused regression and required checks pass; only scoped files and task record are committed locally, without push/deploy/merge.

SELF_VALIDATION:
- PASS — shared cinematic completion now clears held input and restores viewport focus after overlay removal; Escape and the new “Pular observação” cancel without calling the marker completion callback.
- PASS — WebGL context loss and renderer cleanup clear transient input; camera orbit code and controller are unchanged.
- PASS — focused Vitest test covers movement before observation, natural cinematic completion, movement and Shift sprint afterward, mouse orbit, Escape cancellation, and skip cancellation without completion.
- PASS — `tsc --noEmit -p apps/web/tsconfig.json`; targeted ESLint for the changed TSX files; `git diff --check` (only line-ending notices for workspace files).
QA: PASS — controlled jsdom/component integration with a stub WebGL renderer; 3/3 tests passed. No authenticated browser session was available, and no official progress was simulated or changed.
SECURITY: N/A — local UI input/focus only; no auth, persistence, network, player data, or backend changes.
ACCEPTANCE: PASS — post-observation controls restore; cancellation is non-completing; camera/sprint behavior retained; no push, deployment, or merge.
COMMIT: `fix(gameplay): restore movement after landmark observation`.
