# TASK-0119 — GAMEPLAY-004J checkpoints and menu recovery
ID: TASK-0119
TITLE: Preserve authorized Creation progress through transient checkpoint read failures and remove duplicate mobile navigation.
OBJECTIVE: Keep the explorer recoverable when a checkpoint RPC read fails, expose safe diagnostics for the failure, keep official evaluation gated until a successful server read, and prevent simultaneous duplicate menu surfaces.
PRIORITY: P1 High
STATUS: VALIDATING
SCOPE: Creation checkpoint read adapter/UI recovery, Creation explorer tests, Journey shell menu presentation, focused tests.
OUT_OF_SCOPE: Backend/schema/RPC/migration changes, attempt/checkpoint rules, Supabase Production, Vercel, cinematics/audio, economy/rewards, Creation Days 2–7.
DEPENDENCIES: GAMEPLAY-004I at d9ce640253255041994b6e2ef975e2f7708e55ad.
ASSIGNED_AGENT: Frontend, Supabase client integration, QA by author.
REQUIRED_CONTEXT: AGENTS.md, .agent/GLOBAL_CONTEXT.md, .agent/memory/CURRENT_STATE.md, .agent/WORKFLOW.md, .agent/RULES.md, .agent/SECURITY.md, TASK-0118, STORY-QUIZ-002 migration.
SECURITY_CONSIDERATIONS: Do not read or write player data without an authorized session. Preserve server-side authorization, do not expose JWTs or secrets, and never enable official assessment from stale/local state.
ACCEPTANCE_CRITERIA:
- A failed revalidation does not erase the last server-confirmed snapshot or trap exploration.
- Official assessment remains unavailable until the current checkpoint read succeeds; retry revalidates via the existing RPC.
- Safe failure category, HTTP status, and database/API code are retained without logging tokens or player data.
- The mobile bottom navigation is hidden while the lateral navigation dialog is open.
- No backend or official progression rules change.
TEST_PLAN:
- Focused tests for transient checkpoint failure/retry, authenticated assessment gating, and mobile nav visibility.
- TypeScript, targeted ESLint, and git diff --check.
- Hosted authenticated RPC status requires an already-authorized player session; do not bypass authentication or progression.
DEFINITION_OF_DONE: Focused code fix committed locally; remote authenticated failure cause and hosted functional confirmation recorded as a limitation if no authorized session is available.

DIAGNOSIS:
- Supabase TEST project `wkdvdzfkbwvhyjmamrsg` is ACTIVE_HEALTHY. Migration `20261127190000_story_quiz_002_creation_attempt_state` is present.
- Read-only catalog inspection confirms `public.read_creation_checkpoints(uuid)` exists, is SECURITY DEFINER, grants EXECUTE to `authenticated`, and denies EXECUTE to `anon`.
- The migration's `require_creation_actor` requires a verified non-anonymous `auth.uid()`, a valid JWT `session_id` represented in `auth.sessions`, and an active traveler owned by that account.
- The player's hosted response/status and which authorization predicate failed cannot be established without that player's already-authorized Supabase Auth session. No player account or row was queried.
- Deterministic frontend defect: a failed periodic/focus checkpoint re-read cleared the last valid `saved` snapshot. The notice then hid the last confirmed count, and the assessment action could disappear. Fixed by retaining the snapshot for display/exploration while gating official assessment until a successful re-read.
- The adapter now retains safe PostgREST HTTP status and code, distinguishes network/session/traveler/RPC/contract failures, and displays a safe, actionable category.
- Mobile sidebar and bottom navigation were both visible when the drawer was open; the bottom navigation is now hidden for that state.

SELF_VALIDATION: Focused Vitest selection 6/6 passed across 3 files; direct TypeScript check passed; targeted ESLint passed; `git diff --check` passed (Git emitted only line-ending normalization notices for pre-existing modified files).
SECURITY: No remote player data read. No backend, database, migration, auth policy, attempt limit, or progression change. Official assessment remains blocked until fresh server read passes.
ACCEPTANCE: Local recovery and navigation criteria PASS. Hosted authenticated HTTP/RPC diagnosis and confirmation remain PENDING for an authorized player session; task remains VALIDATING.
