# TASK-0127 — RPG2-005 Official traveler selection
ID: TASK-0127
TITLE: Add male/female official traveler selection before existing customization
PRIORITY: P1 High
STATUS: VALIDATING (owner approved; lint correction pending push, final CI and Vercel TEST Preview pending)
SCOPE: `apps/web/features/journey/screens/traveler-selection.tsx`, focused CSS, `/journey/select` route, existing `/journey/create` handoff, canonical route catalog, ASSET-007 traveler visuals, focused tests, `build/rpg2-005-traveler-selection/`, task docs/checklist/memory.
OUT_OF_SCOPE: Authentication implementation/provider/confirmation mechanics, schema/migrations/remote data, production/deployment, gameplay, new/generated art, rejected 3D candidates, parallel traveler/avatar persistence, forcing existing travelers through onboarding.
DEPENDENCIES: Approved ASSET-007 HD pack (available in repository and already shipped under `public/assets/journey/home-entry/`); existing canonical `registerTraveler` / Traveler avatar gender.
ASSIGNED_AGENT: Codex (Luna Low)
REQUIRED_CONTEXT: `AGENTS.md`, `.agent/GLOBAL_CONTEXT.md`, `.agent/WORKFLOW.md`, `.agent/RULES.md`, `.agent/SECURITY.md`, current state, `TASK-0121`, `TASK-0031`, `TASK-0126`, ASSET-007 manifest/STYLE-LOCK, existing Home/Create/Auth callback routing and Journey storage.
SECURITY_CONSIDERATIONS: Selection is a presentation preference only, never authorization. Gate creation through existing signed-in check and `registerTraveler` ownership/session verification. Do not read/write remote data except through existing canonical flow; no credential/token handling. Do not mutate or recreate current Travelers/progress.
ACCEPTANCE_CRITERIA:
- A signed-in user with no Traveler sees `Escolha seu Viajante` before the existing customization flow.
- Only approved ASSET-007 blue/red PNGs depict the two choices. Reuse existing scenario/logo/theme; no new/generated art and no simulated 360° rotation.
- Male/female can be selected by pointer/touch and keyboard; selection is explicit, visibly marked with gold illuminated frame and indicator; Continue is unavailable before a choice.
- Continue carries the selected identity into existing customization; the eventual canonical Traveler records the corresponding existing avatar gender/visual identity.
- Back navigation preserves choice. A fresh/invalid selection cannot bypass explicit choice through direct route entry.
- Existing users with saved Travelers retain their existing selection/continue flow and data; they are not forced back through new Traveler creation.
- Responsive desktop and mobile render without horizontal overflow; owner explicitly approved local visual and functional homologation. No additional screenshots were requested or generated.
- Existing signup/confirmation/auth logic, schema, gameplay, Supabase TEST data and Vercel Production are unchanged; only branch-scoped Vercel TEST Preview configuration/deployment is authorized after CI.
TEST_PLAN:
- Focused component checks for male, female, disabled-before-choice, keyboard selection and handoff.
- Focused regression proving an existing Traveler is resumed without being routed through the creation selector; do not use real accounts or remote writes.
- Build/typecheck or targeted lint only if needed to validate the changed route/components; no full suites.
- Owner approved local desktop/mobile visual and functional homologation; do not generate more captures.
- Required GitHub CI passes for the exact pushed SHA, and Vercel TEST Preview is READY for that SHA with branch-scoped TEST configuration.
DEFINITION_OF_DONE: Focused behavior and existing-Traveler preservation are evidenced; owner visual/functional approval is recorded; CI and Vercel TEST Preview pass; production stays isolated; task/checklist/memory updated. Keep TASK-0126 blocked/pending 3D and record RPG2-004B-F as temporarily deferred, not complete.

## Acceptance checklist
- [x] Add explicit male/female selection screen using only official ASSET-007 HD PNGs and existing RPG2 auth scenery/logo.
- [x] Selected identity persists in session navigation and is passed into canonical customization as `avatar.gender`.
- [x] Keep existing saved-traveler resume view; “Criar outro Viajante” returns through selection.
- [x] Direct creation without a matching session selection redirects to selection; submit rechecks the stored identity.
- [x] Add focused selection coverage and update focused creation-flow regression coverage.
- [x] Focused selection/create/home checks passed: 11 tests across 3 files (from the prior implementation turn; not repeated).
- [x] Inspect desktop selector in the local browser: title and logo are separated, character images and captions do not overlap, and selection visibly highlights the chosen official character.
- [x] Owner explicitly approved local visual and functional homologation of RPG2-005-R1; no new captures requested.
- [x] Confirmed Vercel TEST is the intended isolated project; exact branch Preview variables were absent and are being configured for this branch only.
- [x] First scoped implementation commit pushed as `8b5914ad`; unit tests, release protocol, demo isolation, RSC regression and both isolated PostgreSQL jobs passed. CI lint failed on two issues in changed files.
- [x] Corrected React session-selection hydration and the test portrait mock; focused ESLint on both affected files passed.
- [ ] Push lint correction and await required CI for the final exact SHA.
- [ ] Publish and verify the matching Vercel TEST Preview after CI passes; report any required Supabase TEST redirect.

## Current status
The owner approved local visual and functional homologation of RPG2-005-R1. Prior focused checks passed (11 tests across `traveler-selection.test.tsx`, `create.test.tsx`, and `home.test.tsx`) and are reused without rerunning. The Vercel project `rpgjovemcristao-test` is isolated from Production; no Preview variables existed for this branch, so the approved TEST URL, publishable client key and creation-checkpoint flag are configured with Preview target and exact branch scope. Commit/push and required CI remain pending; deployment is authorized only to Vercel TEST after gates. No Supabase data, gameplay, production, captures, or model 3D candidates are changed. TASK-0126 stays blocked and RPG2-004B-F remains deferred.

## Design references

No dedicated traveler-selection mock file was present in the workspace at task start. The ASSET-007 desktop/mobile images are the approved RPG2-002 Home references, not selection-specific screens. Implement the user's explicit RPG2-005 visual contract using those approved HD characters and existing authentication theme, and retain desktop/mobile screenshots for owner homologation.
