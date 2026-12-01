# TASK-0123 — RPG2-002 R6 CI failures and TEST publication
ID: TASK-0123
TITLE: Diagnose and correct nine pre-existing CI failures; publish approved RPG2-002 home to TEST
OBJECTIVE: Compare the affected tests at the preserved baseline and current branch, correct verified root causes without weakening coverage, pass local/remote gates, and publish the existing approved home only to the TEST Preview project.
PRIORITY: P1 High
STATUS: BLOCKED
SCOPE: Three affected test files and directly implicated implementation/configuration only; isolated baseline validation; required CI and TEST Preview deployment/smoke checks; this task contract and state memory.
OUT_OF_SCOPE: Home UI/assets; economy; auth behavior; unrelated runtime; Supabase changes, SQL, migrations; main, backup refs, production, RPG2-003, merge, force push.
DEPENDENCIES: None
ASSIGNED_AGENT: Codex
REQUIRED_CONTEXT: User authorization RPG2-002-R6; `.agent/GLOBAL_CONTEXT.md`; `.agent/WORKFLOW.md`; `.agent/RULES.md`; `.agent/SECURITY.md`; STORY-007 checkpoint contracts and migration proposals; Vercel project `prj_qKzjXMVXwiVpGlU66SoTA71mStXX`.
SECURITY_CONSIDERATIONS: Do not expose secrets or read environment values; no remote Supabase mutation; confirm TEST project, preview environment, and TEST backend before deployment; keep production and existing deployment intact.
ACCEPTANCE_CRITERIA:
- Execute the same three test files on baseline and current branch using isolated lockfile installs and independent caches.
- Diagnose every CI failure against behavior and versioned contracts; preserve test coverage and functional rules.
- Pass the nine affected cases, three full files, CI-equivalent unit suite, lint, typecheck, and build.
- Commit only required fixes, push normally on the existing branch, and confirm required checks on the exact new SHA.
- Create at most one default Preview deployment in the named TEST project with the target parameter omitted; verify Supabase TEST and smoke-test the ready URL.
- Preserve approved home/assets, production, remote Supabase, baseline, and backup refs.
TEST_PLAN:
- Record isolated baseline/current commands and summaries for the three test files.
- Run affected cases first, then each file, CI unit suite, lint, typecheck, build.
- Check exact remote SHA/checks and Vercel deployment project, environment, source SHA, and TEST backend; smoke-test home/assets/auth and available gameplay routes without mutating data.
DEFINITION_OF_DONE:
- All required local/remote checks and acceptance criteria pass; report evidence and limitations; update memory; move this same contract to completed.

SELF VALIDATE / CURRENT RESULTS (2026-11-30):
- Baseline isolated at `D:\rpg2-r6-baseline`; fresh `npm ci --cache D:\rpg2-r6-npm-cache`; no junction/shared node_modules. Three-file command reproduced the exact nine failures (57 tests total) at baseline and at the current SHA before changes.
- Seven explorer failures were outdated test interaction/label expectations: tests did not open the explicit challenge dialog, did not confirm official submissions, expected old next-day labels, and expected capitalization/text across separate DOM nodes. Updated tests to exercise current day-one, educational seven-day, lost-response, server-rejection/lock and backend-fallback flows.
- Diary failure expected a NODE_ENV gate. `isReleasedPath(CREATION_DEMO_PATH)` is a static release allowlist and the chapter must stay visible in both environments; updated the invariant assertion only.
- Checkpoint malformed-response failure expected internal parser text, while adapter intentionally emits safe `CreationCheckpointReadFailure`; assertions now verify safe error kind/message. Added PostgreSQL `42501` to the permission mock to match the actual SQLSTATE contract. Added an `offline` error-classification assertion and included `offline` in the network classifier.
- Three affected files: PASS, 57/57 (final focused run). Full suite: PASS, 1305/1305 executed; 74 existing skips. `npm run lint`, `npm run typecheck`, `npm run build`, `node --test scripts/ci/*.test.mjs` passed. Full unit suite used `--maxWorkers=4` because default on this host spawned 195 workers and timed out one unrelated 5-second test; first uncapped run was 1304 passed / 1 timeout.
- `node scripts/ci/demo-isolation.mjs`: `eligible=false` as configured; no deployment eligibility from this local-only result.
- Vercel TEST project confirmed. User authorized copying three encrypted Preview variables from the TEST branch `codex/gameplay-001-immersive-creation`; all three were added to `codex/rpg2-002-home-entry`, Preview only. The URL was checked against Supabase TEST project `wkdvdzfkbwvhyjmamrsg`; values were not printed. No deployment exists for SHA `a3bc513…`.
- BLOCKED: required RSC job `Reprodução e contraste RSC isolados` failed on the same assertion for the baseline `379fc485`, prior branch SHA `7dc800ec` and corrected SHA `a3bc513`. The affected viewport suite reports missing region `Objetivos e requisitos` (desktop, mobile, small mobile and landscape). This is outside the nine affected tests and no related runtime/UI/test files were changed. User's publication gate requires every mandatory check to pass, so no Preview deployment was created.
- Production and Supabase were not modified; the existing Vercel deployment remains intact. Deployment smoke tests were not run because the required CI gate failed.
