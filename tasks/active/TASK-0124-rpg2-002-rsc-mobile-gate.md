# TASK-0124 → Corrigir validação mobile RSC da Jornada
ID: TASK-0124
TITLE: Corrigir fluxo da validação mobile para a história Criação
OBJECTIVE: Corrigir a falha preexistente do gate RSC/mobile sem alterar comportamento funcional ou enfraquecer cobertura.
PRIORITY: P1 High
STATUS: ACTIVE
SCOPE: tests/hosted/ui-mobile-validation.mjs; gate remoto obrigatório da branch codex/rpg2-002-home-entry; publicação exclusiva Preview no projeto TEST após todos os checks aprovados.
OUT_OF_SCOPE: Código runtime, conteúdo/arte, assets, Supabase, produção, main, merge, backups, RPG2-003 e qualquer deployment antes do CI verde.
DEPENDENCIES: Nenhuma. Continuation authorized by RPG2-002-R7.
ASSIGNED_AGENT: Codex
REQUIRED_CONTEXT: User request RPG2-002-R7; TASK-0123; catalog.ts; stories/[storyId]/page.tsx; stories/[storyId]/explore/page.tsx; creation-explorer.tsx.
SECURITY_CONSIDERATIONS: Sem credenciais, endpoints remotos ou dados reais; teste local usa simulador sintético existente. Deployment deve ser Preview do projeto TEST, sem target.
ACCEPTANCE_CRITERIA:
- O validator diferencia o destino especial da história `creation` dos destinos de consulta das outras quatro histórias.
- As quatro viewports verificam a chegada à exploração dedicada da Criação e layout sem overflow.
- As outras quatro histórias mantêm assertions de região, modo somente leitura, ausência de controles de conclusão e layout.
- O gate RSC/mobile local e todos os checks obrigatórios remotos passam no SHA final.
- Só então criar deployment Preview no projeto TEST e verificar ambiente/URL.
EVIDENCE (local):
- Causa: `/journey/stories/creation` redireciona por contrato para `/journey/stories/creation/explore`; a região testada existe nas demais histórias em modo leitura. A validação aplicava à Criação a expectativa errada e também selecionava dois títulos com o mesmo texto em landscape.
- `node tests/hosted/local-rsc-app-regression.mjs --ui-mobile`: probe RSC Chromium/WebKit PASS; desktop 52 checks, mobile 58, small-mobile 58, landscape 58 PASS, sem erros, erros de console ou rotas proibidas.
- `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build`: PASS.
- `npm.cmd run test`: 187 arquivos passaram, 7 skipped, 1304 testes passaram, 74 skipped; um teste não relacionado de arena expirou no limite global de 5s. Reexecução isolada `npx.cmd vitest run apps/web/features/arena-deck/editor.test.tsx`: 7/7 PASS. Sem alteração de teste/produto dessa área.
- `git diff --check`: PASS.
PENDING: CI remoto no SHA de correção, deployment TEST, smoke remoto e fechamento do status/memória.
TEST_PLAN:
- Executar primeiro a validação mobile direcionada nas quatro viewports.
- Executar o job RSC completo localmente quando disponível.
- Executar lint/typecheck/build aplicáveis.
- Push normal e confirmar checks obrigatórios do SHA final no GitHub.
- Confirmar deployment existente antes de solicitar Preview e executar smoke test permitido.
DEFINITION_OF_DONE:
- Causa comprovada, diff mínimo, checks e CI remoto verdes, Preview TEST READY, limites de produção/Supabase preservados, memória/status atualizados.
