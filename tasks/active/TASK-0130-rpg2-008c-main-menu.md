# TASK-0130 — RPG2-008C Novo Menu Principal
ID: TASK-0130
TITLE: RPG2-008C — Menu Principal desktop e mobile
PRIORITY: P1 High
STATUS: VALIDATING
SCOPE: `apps/web/features/journey/screens/main-camp.tsx`, estilos associados, assets RPG2-008B necessários em `apps/web/public/assets/journey/rpg2-008b/`, este contrato, checklist e memória.
OUT_OF_SCOPE: Auth, persistência, gameplay, economia, Supabase remoto, produção, main, deploy, Área Igreja, novos dados/recompensas.
DEPENDENCIES: TASK-0129 DONE; pacote aprovado RPG2-008B.
ASSIGNED_AGENT: FRONTEND (Luna Low); QA visual pelo autor.
REQUIRED_CONTEXT: AGENTS.md, memória, checklist, README/manifest/CODEX-CONTEXTO RPG2-008B, shell e rotas existentes.
SECURITY_CONSIDERATIONS: manter guards e gates; sem prefetch de `/journey/shop` ou `/journey/equipment`; sem writes remotos.
ACCEPTANCE_CRITERIA:
- Estandarte desktop, painel inferior mobile recolhível, placas e botões oficiais aprovados.
- HUD real e avatar V3 preservados; atalhos de camp, hero, jornada, missões, mochila, coleção, diário, guilda, arena, EBD legado e administração respeitam acesso atual.
- Configurações/áudio e logout usam ações atuais.
- Teclado/Escape, abertura/fechamento, layouts e hotspots legíveis sem sobreposição.
- Loja/equipamentos conservam bloqueio e sem prefetch RSC.
- Servidor local e capturas desktop/mobile para homologação; sem deploy.
TEST_PLAN:
- Teste focado de menu e lint direcionado.
- Smoke local em desktop/mobile, menu aberto/fechado e sem prefetch às rotas bloqueadas.
DEFINITION_OF_DONE:
- Implementação e verificações mínimas passam; usuário homologa visual antes de qualquer publicação.

## R1 — Revisão visual e correções iniciais
- Corrigidos os caminhos das placas de Loja e Equipamentos para os nomes shop-locked.png e equipment-locked.png do pacote aprovado. Labels duplicados agora ficam visualmente ocultos e acessíveis por leitor de tela.
- Textos de placas e hotspots sem duplicação visível. Mantido prefetch={false} nas rotas bloqueadas.
- Integrados estandarte e HUD de madeira/dourado com logo oficial, preservando dados atuais do viajante e retrato V3. Menu móvel em grade CSS recolhível.
- ESLint direcionado PASS; TypeScript web PASS. git diff --check pendente de acabamento de whitespace. Servidor local ativo em http://127.0.0.1:3000/journey.
- Layout ainda precisa de inspeção visual desktop/mobile e capturas antes de sair de REWORK/ACTIVE.


## R2 ? HUD, r?tulos e acabamento ? 2026-12-02
- Recomposto HUD em madeira/dourado com retrato `OfficialTravelerPortrait` do viajante ativo, nome, n?vel, XP com indicador derivado de XP real e moedas/currency reais. N?o usa imagens HUD de refer?ncia que cont?m dados fict?cios.
- Logotipo oficial centralizado. Bot?es menu preservam os PNGs com r?tulos incorporados, com nome acess?vel e texto duplicado oculto visualmente. Placas dos hotspots tamb?m usam r?tulos acess?veis ocultos.
- Caminhos auditados contra arquivos aprovados, incluindo `menu/equipment-locked.png` e `menu/shop-locked.png`. Prefetch desativado para equipamentos e loja. EBD permanece em `/journey/guild/ebd`; configura??es abrem o `AudioSettings` existente e logout chama `signOutAccount`.
- Corrigida codifica??o UTF-8 dos arquivos de tela e CSS e removidos espa?os finais/linhas vazias no EOF. `git diff --check` PASS; ESLint direcionado PASS; TypeScript web PASS.
- Servidor dev local permanece ativo em `http://127.0.0.1:3000/journey`. Capturas automatizadas indispon?veis nesta sess?o; homologa??o manual desktop/mobile permanece pendente. Sem commit, push ou deployment.

## R3: Refinamento visual
- O viajante V3 usa a mesma personalização, com nova escala e ponto de apoio, sombra de contato e tonalidade de pôr do sol. O HUD usa a miniatura oficial da mesma combinação, XP da curva existente e saldo real em placa própria no alto à direita.
- Estandarte com onze itens e espaçamento regular. Placas mantidas fora da área do menu. No mobile, a grade inferior reserva espaço para os pontos interativos. Voltar, recolher, silenciar, configurações de áudio e sair ficam numa fileira própria. O painel de áudio e a saída usam as ações existentes. Loja e Equipamentos mantêm os gates e o prefetch desativado.
- Verificações do autor: ESLint direcionado, TypeScript web e git diff --check passaram. /journey e PNGs de marca, Loja e Equipamentos retornaram HTTP 200 no servidor local. Chrome com sessão existente mostrou a composição em desktop e na emulação de 400 x 788. Aguardando homologação visual do usuário.


## RPG2-008C-FINAL ? aprova??o visual e publica??o
- Em 2026-12-02, o usu?rio aprovou explicitamente a vers?o R3. Homologa??o visual registrada; valida??es locais reutilizadas (ESLint direcionado, TypeScript web, `git diff --check`, rota/preview local e inspe??o desktop/mobile), sem repetir su?tes.
- Escopo final: MainCamp, estilos e assets runtime RPG2-008B necess?rios; assets de refer?ncia n?o s?o consumidos pelo runtime. Arquivos de tarefas RPG2-004/005 e altera??es preexistentes ficam fora do commit.
- Commit/push, quatro gates CI e deployment Vercel TEST pendentes nesta etapa. N?o encerrar como DONE sem CI, Preview READY e confirma??o autenticada do usu?rio no Preview.


## CI SHA 29d9d28d - QA findings
- The first CI run completed the two PostgreSQL gates successfully. The app test gate found an outdated MainCamp HUD assertion and a pre-existing corrupt accessible label/focus failure in DuplicateActions; the camp test now asserts the current HUD, locked destinations, and disabled prefetch, and the sale completion restores focus with a correct accessible label without changing economy behavior. Both focused tests pass locally.
- The RSC gate completed with one browser page error in WebKit / continue / goto (repeat 2), while all functional checks passed and DOM errors, console errors, and external origins were empty. No HTTP 403 was reported. No Preview was started. RSC result must be rechecked on the corrected final SHA; diagnose rather than weaken the assertion if it recurs.


## UI gate follow-up
- On SHA 14ef7896, the RSC matrix itself passed all 24 browser/transport cases. The same CI job then failed because `ui-mobile-validation.mjs` expected the former Shell modal menu. Updated that targeted UI gate to exercise the approved camp banner collapse/open/Escape behavior, keyboard focus, EBD navigation, and retain the HTTP 403 checks for Shop and Equipment. ESLint and `git diff --check` pass; final CI must re-run this gate.
