# TASK-0131 — RPG2-009C Mapa da Jornada Bíblica
ID: TASK-0131
TITLE: RPG2-009C — Implementação do Mapa da Jornada Bíblica
PRIORITY: P1 High
STATUS: VALIDATING
SCOPE: `apps/web/features/story/`, rotas do mapa em `apps/web/app/journey/`, estilos associados, cópia dos assets aprovados RPG2-009B/R2 para `apps/web/public/assets/journey/`, este contrato, checklist geral e memória técnica.
OUT_OF_SCOPE: Alterar IDs/ordem/conteúdo/progressão; criar histórias/mundos; novo salvamento/checkpoints/recompensas; auth/permissões; Supabase remoto; main/produção; RPG2-010; commit, push ou deployment antes de aprovação visual.
DEPENDENCIES: TASK-0130 DONE; aprovação artística RPG2-009B/R2; auditoria RPG2-009B concluída.
ASSIGNED_AGENT: FRONTEND (Luna Low); QA visual pelo autor.
REQUIRED_CONTEXT: AGENTS.md, checklist, memória, `features/story/catalog.ts`, `progression.ts`, `use-story-progress.ts`, rotas/componentes existentes e contratos/manifests/STYLE-LOCK/CODEX-CONTEXTO dos pacotes RPG2-009B e RPG2-009B-R2.
SECURITY_CONSIDERATIONS: Reutilizar auth, autorização e `storyRepository`; progresso somente oficial; não adicionar persistência cliente como autoridade; preservar proteção de rotas e prefetch desativado em rotas bloqueadas.
ACCEPTANCE_CRITERIA:
- Mapa cinematográfico funcional desktop/mobile com regiões e caminhos selecionáveis para os nove mundos oficiais, sem usar prancha composta com textos/progresso/personagens como fundo runtime.
- ID, nome e ordem vêm exclusivamente de `WORLDS`; cinco histórias de `origins` e status/progresso refletem `useStoryProgress`/`storyRepository` e regras atuais.
- Estados visuais acessíveis e fiéis aos dados, sem percentuais, estrelas, desbloqueios, checkpoints ou recompensas fictícios; mundos vazios identificados como em preparação.
- Painel temático informa o mundo selecionado; viajante personalizado é resolvido pelo runtime existente; retorno ao Acampamento Principal disponível.
- Desktop e mobile legíveis, navegáveis por teclado, sem textos duplicados, assets quebrados ou sobreposições.
- Homologação local visual pelo usuário antes de qualquer publicação.
TEST_PLAN:
- Validar os novos assets R2 (manifest, SHA-256, bytes, dimensões e transparência); auditoria R1 reutilizada.
- ESLint direcionado, TypeScript, `git diff --check`.
- Verificação focada de carregamento de assets, seleção/navegação dos nove mundos e preservação de estados bloqueados; inspeção visual desktop/mobile.
DEFINITION_OF_DONE:
- Gates aplicáveis aprovados, evidências registradas, homologação visual obtida, checklist e memória atualizados. Até o aceite visual, tarefa permanece ACTIVE/VALIDATING; sem commit/push/deployment.

## Evidências de preparação
- TASK-0130 confirmada DONE em `tasks/completed/TASK-0130-rpg2-008c-main-menu.md`.
- Catálogo e progressão oficiais previamente auditados; não alterá-los nesta tarefa.
- RPG2-009B: auditoria anterior aprovada; pacote de cena, recortes, placas neutras e lacunas documentadas.
- RPG2-009B-R2: manifesto validado, 5/5 arquivos presentes; hashes, bytes e dimensões conferidos; PNGs de mapas opacos e 3 recortes com alpha transparente confirmado via `sharp`.

## Implementação entregue para homologação local (2026-12-02)
- `/journey/worlds` substitui a lista antiga pelo mapa responsivo; nove seletores usam IDs, nomes e ordem de `WORLDS`; caminhos e marcos são elementos runtime sobre cenas limpas, sem texto/personagem incorporado de composição R2.
- Progresso e retomada usam `useStoryProgress`, `worldSummary`, `nextStory` e `storyStatus`. As cinco histórias de Origens continuam sendo a contagem oficial; mundos sem conteúdo aparecem bloqueados/em preparação. Desafios opcionais ficam identificados como não registrados; sem estrelas, checkpoints, percentuais ou recompensas fictícias.
- Viajante personalizado usa `AvatarRuntime`; retorno ao Acampamento Principal e links existentes de iniciar/retomar preservados. Sem mudanças em autenticação, autorização, regras ou persistência.
- R2 manifesto/hash/dimensões/transparência validados (5/5); auditoria R1 reutilizada. Os nove PNGs servidos localmente retornaram HTTP 200.
- Verificações: ESLint direcionado PASS; TypeScript web PASS; `story.test.tsx` focado PASS (7/7); `git diff --check` PASS (somente avisos de conversão LF/CRLF do Git). A página abriu autenticada no servidor local e mostrou os nove mundos, seleção e estados de preparação; desktop e mobile conferidos visualmente.
- Capturas: `artifacts/TASK-0131/map-desktop.png` e `artifacts/TASK-0131/map-mobile.png`. URL: `http://127.0.0.1:3000/journey/worlds`.
- STATUS permanece ACTIVE aguardando homologação visual do usuário. Não houve commit, push ou deployment; não iniciar RPG2-010 até novo aceite/instrução.

## RPG2-009C-R1 — revisão local de 2026-12-02

Recuperada a implementação existente. A página do mapa ainda usava o Shell legado. A substituição ficou restrita a `/journey/worlds`, com RequireTraveler e a consulta de progresso preservados. A cena ocupa a tela, com estandarte aprovado, placas ornamentadas, trilha dourada e retrato V3 resolvido pelo mesmo componente do Acampamento. Os três recortes R2 aparecem no pergaminho dos respectivos mundos. Avisos de consulta, sincronização e economia preservados.

QA local pelo autor no Chrome com conta sintética e chamadas externas interceptadas. Em 1440 × 900 e 390 × 844, nove mundos acionados, sem sobreposição entre placas nem rolagem horizontal. Capturas finais em `artifacts/TASK-0131/map-r1-desktop.png` e `artifacts/TASK-0131/map-r1-mobile.png`. ESLint direcionado, TypeScript web e dois testes do mapa (seleção, retorno e indisponibilidade de progresso) passaram. Os cinco testes fora do filtro não foram repetidos. Controle de whitespace com `git diff --check`.

VALIDATING, aguardando aprovação visual na rota local. Sem commit, push ou deployment.
