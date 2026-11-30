# TASK-0121 — RPG2-002 home entry
ID: TASK-0121
TITLE: Implement RPG2-002 cinematic home entry screen
OBJECTIVE: Replace only the logged-out home presentation with an accessible, responsive RPG adventure landing page faithful to the approved user reference.
PRIORITY: P2 Normal
STATUS: DONE
SCOPE: Logged-out home presentation, entry links to the existing auth forms and their initial display mode, dedicated styles and assets, focused validation and screenshots, task contract and state memory.
OUT_OF_SCOPE: Signed-in home/sanctuary, auth rules or backend, Supabase/database, account/avatar data, RPG2-003 email confirmation, production, unrelated navigation and game features.
DEPENDENCIES: None
ASSIGNED_AGENT: Frontend implementation
REQUIRED_CONTEXT: Approved reference supplied in the conversation; `.agent/GLOBAL_CONTEXT.md`; `.agent/WORKFLOW.md`; `.agent/RULES.md`; `.agent/SECURITY.md`; `apps/web/AGENTS.md`; existing `ReleaseHome` and `AuthScreen` flows.
SECURITY_CONSIDERATIONS: Keep existing auth entry and invite handling intact; no credentials, auth behavior, database, or external services change. Inspect only approved static assets. No production publish.
R2 AUTHORIZATION: The user supplied the approved ASSET-007 package with four runtime layers and two visual references. RPG2-SAFE-001 was closed by the user with the database backup and restore exercise waived for this visual task. Publication and RPG2-003 require separate authorization.
ACCEPTANCE_CRITERIA:
- Logged-out home shows the official logo, both approved travelers, the landscape, and live Criar Conta and Entrar links.
- No guest play, EBD, or church area appears in the new entry UI.
- Approved boy/blue cape, girl/red cape, logo and cinematic composition are preserved without substituting unrelated assets.
- Desktop and mobile sizes remain legible, uncut, touch accessible, and have no horizontal scrolling.
- Existing signed-in journey, traveler selection, Auth route and invitation flow remain unchanged.
- Visual screenshots and exact button destinations are evidenced.
TEST_PLAN:
- Focused route/button and accessibility assertions for `/`.
- Browser screenshots at 320, 390, 768, 1280 and 1920 widths; inspect at least desktop and mobile captures.
- TypeScript, focused ESLint, and production build.
- `git diff --check` and manual preservation/security review.
DEFINITION_OF_DONE:
- Applicable acceptance criteria pass with recorded evidence; required lint/typecheck/build gates pass; no secrets or production changes; update current state and move this same contract to completed only after all gates.

SELF VALIDATE / BLOCKED (2026-11-30): Audited `ReleaseHome`, existing auth route, `AuthScreen`, public assets, and prior home screenshots. Initial exact source art was absent; R1 supplied two local flattened reference files. Both are 1672×941; the character board's alpha channel is entirely 255 (no transparency). Pixel-preserving crops were prepared in `build/rpg2-002-r1-preview/` for source inspection. They show that character/logo extraction would require background removal/inpainting, not a lossless crop; generated editing changed approved identity and was rejected. No runtime code was modified, no tests/build were run, no auth/backend/data changes or production publication occurred. Waiting for visual approval of the proposed clean source layers or explicit acceptance of the flattened-composite approach before implementation.

## RPG2-002-R2 — entrega técnica de 2026-11-30

Branch `codex/rpg2-002-home-entry`, base `379fc4854dff5b44d49210679bbb8ef78b7853b7`. A autorização R2 acima encerrou o bloqueio de R1. O preview preservado, as referências de backup, a branch `main` e a configuração da Vercel ficaram intactos.

### Arquivos e assets

| Caminho | Mudança |
| --- | --- |
| `apps/web/features/release-ebd/home-entry.tsx` e `home-entry.module.css` | Nova composição, com quatro imagens independentes e links semânticos. |
| `apps/web/public/assets/journey/home-entry/` | Quatro PNGs originais, conferidos byte a byte. |
| `apps/web/app/page.tsx`, `apps/web/features/release-ebd/home.tsx` | Nova apresentação restrita à rota `/` para sessões deslogadas. |
| `apps/web/app/auth/page.tsx`, `apps/web/features/auth/auth-screen.tsx` | Seleção inicial de cadastro com `/auth?mode=register`. `/auth` continua abrindo login. A alternância dos modos, recuperação, convites e envio dos formulários seguem pelo fluxo existente. |
| `apps/web/app/page.test.tsx`, `tests/e2e/supabase-auth.spec.ts` | Expectativas atualizadas para as duas ações da entrada. |
| TASK-0121 e `.agent/memory/CURRENT_STATE.md` | Aceite técnico, escopo e evidências. |

O ZIP ASSET-007 tem 15.934.983 bytes e SHA-256 `ad1fdf18e4f0420f9c93930aa8757f0d306e077153a74acae18eec38839c574c`. Os seis arquivos corresponderam aos bytes, SHA-256, dimensões e modos do manifesto. Os três PNGs RGBA têm alfa de 0 a 254, com 856.893, 794.093 e 763.920 pixels totalmente transparentes para o Viajante azul, a Viajante vermelha e o logotipo, respectivamente. Os arquivos públicos são ASSET-001 `cenario.png`, ASSET-002 `viajante-azul.png`, ASSET-003 `viajante-vermelha.png` e ASSET-004 `logotipo.png`. O ZIP original, o manifesto e ASSET-005/006 permanecem locais fora de `public`. A entrega usa o otimizador de imagens existente do Next.js.

### Evidências e comparação

Capturas do build local, em `build/rpg2-002-r2-evidence/`.

| Viewport | Evidência | Layout |
| --- | --- | --- |
| 1920 × 1080 | [Desktop](../../build/rpg2-002-r2-evidence/1920x1080.png) | Personagens nas laterais, logo e controles centrais. |
| 1280 × 720 | [Desktop compacto](../../build/rpg2-002-r2-evidence/1280x720.png) | Composição desktop com os dois controles visíveis. |
| 768 × 1024 | [Tablet](../../build/rpg2-002-r2-evidence/768x1024.png) | Composição vertical, personagens lado a lado. |
| 390 × 844 | [Mobile](../../build/rpg2-002-r2-evidence/390x844.png) | Logo superior, dois personagens e controles empilhados. |
| 320 × 568 | [Mobile compacto](../../build/rpg2-002-r2-evidence/320x568.png) | Controles de 46 px inteiramente visíveis. |

A inspeção visual das cinco capturas confirmou proporções dos PNGs e bordas limpas, sem halos evidentes. O enquadramento do cenário independente e os botões em CSS geram diferenças em relação às referências achatadas. No desktop, a composição mantém a posição relativa do logo, dos viajantes e dos controles. No mobile, o recorte do panorama enfatiza o vale, com menos visibilidade da cidade e da cascata do que no mockup. A sobreposição parcial das capas preserva rostos, silhuetas legíveis e controles. Em 280 × 380, o conteúdo rola verticalmente para manter os controles acessíveis. Sem homologação em dispositivo físico ou aceite visual final do usuário.

### Validação e segurança

- **PASS** para Playwright no build local. Cinco capturas, seis viewports, carregamento e decodificação das quatro imagens, zero overflow horizontal, dois controles inteiramente visíveis nos cinco tamanhos obrigatórios, ordem de foco, acionamento por teclado, recuperação e fallback de modo inválido. Zero erros de console/carregamento e zero requisições externas no ensaio.
- **PASS** para smoke local sem sessão em 15 rotas com proteção, incluindo Jornada, Criação, mapa, Diário, Guilda/EBD, Arena/Torre/cartas, Mochila e minigame. Três respostas 403 esperadas no perfil de teste para `/journey/acts/as-origens`, Loja e Equipamentos. As verificações não exercitaram operações reais de jogo, contas existentes ou transações.
- **PASS** para Vitest direcionado, 64 testes em cinco arquivos. **PASS** para Playwright de entrada e proteção, nove testes em Chromium desktop, Chromium mobile e WebKit mobile. **PASS** para dois cenários adicionais de cadastro simulado, sessão dependente de confirmação e falha de gravação do avatar tratada.
- **PASS** para ESLint direcionado, formatação dos novos arquivos, `npm run typecheck`, `npm run build` e gates do artefato. Dependências existentes foram instaladas offline a partir do lockfile, mantido sem alterações.
- **Falha preexistente reproduzida** em `tests/e2e/quick-registration.spec.ts:158`. A verificação sintética de cadastro e retomada espera “Nove mundos. Um caminho seu.”, mas o fluxo chega a “Bem-vindo, Ana”. O mesmo cenário falhou na mesma asserção em um build separado da baseline `379fc485`. O restante desse cenário ficou sem verificação. Os rastros da branch e da baseline foram guardados em `build/rpg2-002-r2-evidence/browser-tests/` e `baseline-tests/`.
- QA e segurança revisadas pelo autor. A opção na URL só escolhe o formulário inicial, com valor aceito explicitamente. Verificação de sessão, validação dos formulários, cadastro, convites, recuperação, autorização e RLS continuam sob os mecanismos existentes. Os testes usaram backend simulado localmente, sem chamadas ao Supabase hospedado, SQL ou migrations.
- O escopo de código preserva a home autenticada, Acampamento, gameplay, progressão e economia. Nenhum push, merge, deployment ou publicação. RPG2-003 permanece fora da tarefa.

**Aceite técnico local concluído.** A homologação visual do usuário e a autorização para publicação seguem pendentes.
