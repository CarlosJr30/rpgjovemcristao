# TASK-0126 - RPG2-004B-C Official travelers 3D models
ID: TASK-0126
TITLE: Produce the two approved RPG2-004A travelers as real 3D models
OBJECTIVE: Produce actual male and female traveler GLB and Blender files, with four-view previews and verified mesh/material/size.
PRIORITY: P2 Normal
STATUS: BLOCKED
SCOPE: Isolated branch `codex/rpg2-004-official-travelers`, based on `ef015bca6063767eb5fea2b3bfeaf2b86f2d2403`; references under `dev-assets/rpg2-004/references/`; future source, GLB, BLEND and previews in `dev-assets/rpg2-004/` only.
OUT_OF_SCOPE: Gameplay integration, avatar replacement, rigging/animation, production, Supabase, Vercel, paid infrastructure, paid generation, generic substitutes, flat images/planes.
DEPENDENCIES: Confirmed official combined RPG2-004A board; a generation/workstation path that satisfies zero incremental cost and quality requirements.
ASSIGNED_AGENT: Codex
REQUIRED_CONTEXT: User request RPG2-004B-C; approved official character board copied byte-identically from RPG2-002 workspace; project AGENTS.md, .agent/GLOBAL_CONTEXT.md, .agent/WORKFLOW.md, .agent/RULES.md, .agent/SECURITY.md.
SECURITY_CONSIDERATIONS: Do not send reference art to a paid service or expose credentials. A connected Runway tool currently requires reauthentication and documents 3D as paid-workspace-only; do not generate or consume credits without confirming zero incremental charge. No secrets used.
ACCEPTANCE_CRITERIA:
- Two real, inspectable textured GLB meshes plus editable BLEND files exist.
- Male/female likeness, costume, cape colors, Christian symbols and proportions match the approved board.
- Four-view previews are available; mesh, material, UV/texture, rotation, size and license checks pass.
- No gameplay integration; wait for user's visual approval before rigging/animation.
TEST_PLAN:
- Only inspect GLB opening, 3D geometry, materials/textures, 360 rotation, mesh integrity, reference fidelity and file sizes.
DEFINITION_OF_DONE:
- All acceptance criteria pass, files and reference licenses/attribution documented, and user has visual previews for approval.

## 2026-12-01 initial preflight

Branch/worktree created locally: `D:\Projetos IA\Telemetry\story-002b-checkout-rpg2-004`, branch `codex/rpg2-004-official-travelers`, exact base SHA `ef015bca6063767eb5fea2b3bfeaf2b86f2d2403`. The original RPG2-003 worktree and its three uncommitted documentation changes remain untouched. User confirmed the located combined board is the approved RPG2-004A reference. A byte-identical copy is saved at `dev-assets/rpg2-004/references/Prancha dos persoganes oficiais.png` (SHA-256: `1B057C23EB0437BFD4F0B14D263FC1E243EE8A61F1D54B64FDDE711E6A1C353E`).

Environment: Blender not found in PATH, standard install locations or Appx; Python runtime unavailable (Windows Store alias only); TripoSR/Hunyuan3D/mesh tooling absent; AMD Radeon integrated GPU reports 512 MB AdapterRAM; system RAM is 11.4 GiB; `nvidia-smi` unavailable. No software or model weights installed/downloaded.

Generation blocker: Runway connector `whoami` returned UNAUTHORIZED requiring reconnection; its 3D generator is documented as paid-workspace-only, so no generation or credits were used. The official Hugging Face TripoSR Space was checked on 2026-12-01 and showed a runtime error while building `torchmcubes` due `scikit-build-core` being below 1.0. The official TripoSR README requires about 6 GB VRAM by default, beyond this machine. Official Tencent Hunyuan3D-2 states 6 GB VRAM for shape and 16 GB for shape+texture; its model license is non-commercial/community terms, so it is not selected for this project.

No GLB, BLEND, mesh or renders were produced. Best zero-cost route to retry: use the official TripoSR hosted Space once it is healthy, or a user-accessible hosted image-to-3D service whose current plan includes two generations at zero additional cost, then finish/inspect in Blender. Local model inference is not suitable on current hardware. Resume only after a zero-cost generation path is accessible; do not upgrade, buy credits, install heavy runtimes or use a generic substitute.