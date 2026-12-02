# TASK-0129 — RPG2-007C Acampamento Principal
ID: TASK-0129
TITLE: RPG2-007C — Implementação local do Acampamento Principal
OBJECTIVE: Substituir a entrada autenticada do painel legado por um acampamento responsivo com viajante, dados reais e acessos às funcionalidades existentes.
PRIORITY: P1 High
STATUS: VALIDATING
SCOPE: `apps/web/features/release-ebd/home.tsx`, novos componentes/estilos do acampamento em `apps/web/features/journey/`, assets de runtime copiados do pacote aprovado `dev-assets/RPG2-007B-ASSETS` para `apps/web/public/assets/journey/rpg2-007b/`, este contrato, checklist/memória técnica.
OUT_OF_SCOPE: Auth/persistência/domínio, Supabase remoto, gameplay/economia/progressão, main/produção/Vercel, deploy, GLB/movimentação livre, geração de arte, Igreja/EBD nova, reset de conta/viajante.
DEPENDENCIES: RPG2-007B assets e propostas aprovados; RPG2-006 V3 e persistência existentes.
ASSIGNED_AGENT: FRONTEND (Luna Low); QA visual/fluxo pelo autor, sem revisão independente disponível.
REQUIRED_CONTEXT: `AGENTS.md`, `.agent/GLOBAL_CONTEXT.md`, `.agent/memory/CURRENT_STATE.md`, `.agent/RULES.md`, `.agent/SECURITY.md`, `.agent/WORKFLOW.md`, `dev-assets/RPG2-007B-ASSETS/README.md`, `manifest.json`, `CODEX-CONTEXTO.md`, rotas/auth-return atuais, `TASK-0128`.
SECURITY_CONSIDERATIONS: Preservar auth guards, retornos e destinos; não ler/escrever valores secretos nem tocar backend/Supabase remoto. HUD lê somente o viajante ativo local já carregado pelo estado canônico.
ACCEPTANCE_CRITERIA:
- Sessão autenticada com viajante ativo entra no acampamento após login e após criação, sem substituir destinos legítimos de convite/retorno.
- Usuário sem viajante continua no fluxo atual de seleção/criação; telas deslogadas e demais áreas mantêm shell/comportamento atuais.
- Cenários aprovados desktop/mobile usados sem upscale e sem sobrepor construções/fogueira duplicadas.
- Corpo inteiro do avatar V3 reflete gênero, rosto e cabelo persistidos; nenhum viajante fixo no cenário.
- HUD mostra nome, nível, XP e moedas reais do viajante ativo, sem inventar estatísticas.
- Pontos acessíveis abrem destinos existentes: missões (`/journey/phases/o-jardim-e-a-escolha`), guilda, loja, arena, mapa bíblico (`/journey/worlds`), perfil e mochila. O perfil existente exibe os equipamentos; a loja usa seu gate oficial e o gerenciamento direto de equipamentos permanece indisponível, sem atalho que contorne esse gate.
- Menu lateral/shell legado ausente somente no acampamento; responsivo e com movimento reduzido respeitado.
- Sem alterações a banco, economia, gameplay, produção, main ou publicação.
TEST_PLAN:
- Conferir assets/dimensões/hashes copiados e inspeção do cenário desktop/mobile.
- Executar lint direcionado e testes focados estritamente necessários ao render/rotas/HUD; sem suíte completa.
- Smoke local e inspeção visual em desktop e mobile; verificar viajante existente, criação concluída, dados reais e hotspots.
DEFINITION_OF_DONE:
- Usuário ainda fará homologação manual; manter status VALIDATING até o aceite visual.
- SELF VALIDATE (02/12/2026): Vitest focado `main-camp.test.tsx` 1/1 PASS; ESLint direcionado PASS; TypeScript web PASS. Uma falha inicial do teste era query ambígua em dois links Equipamentos; teste corrigido e reexecutado com PASS.
- Smoke local em `http://127.0.0.1:3000/journey` respondeu 200. Sessão TEST já existente no navegador mostrou conta autenticada, viajante feminino V3 salvo, nível 1, XP/moedas lidos de seus dados; nenhum registro foi modificado. Links observados para os destinos mapeados. Fluxo sem viajante/criação nova não foi exercitado para evitar escrita na conta.
- Checagem autenticada confirmou que `/journey/shop` mostra “Este recurso ainda não está disponível” e `/journey/equipment` também usa o gate de indisponibilidade. Mantido o hotspot de suprimentos para o gate oficial; retirado o atalho de gerenciamento direto. `/journey/hero` abre o perfil real, que exibe os equipamentos e informa “Em desenvolvimento” para gerenciamento.
- Revisão visual CUA: desktop 1872×1080 e viewport mobile responsivo 400×872; cenário e avatar inteiros, pontos alinhados, ajustes de corte nas laterais mobile e backpack sem duplicação no desktop. Capturas reais foram exibidas na sessão de inspeção; arquivos de imagem não foram exportados.
- Assets nativos copiados byte a byte: desktop SHA-256 `336d0ea7360e961912a1c021b709e0e92899171dc3b4aeec51dd1478155eaaa0`; mobile `d728e284af257a635a759def037d89e5ff5f890c9ce89050afd4684ffe682668`; oito SVGs aprovados copiados para runtime. Fonte do pacote preservada.
- Nenhuma suíte completa, migration, operação remota, commit, push, deployment, alteração em main/produção ou alteração de persistência.
- Aguardando homologação manual antes de marcar DONE/publicar.

## Aprovação e publicação — 2026-12-02
- O usuário aprovou visualmente o Acampamento Principal e confirmou o funcionamento de todos os links. Critério de aceite manual: PASS.
- Autorizado commit/push somente em `codex/rpg2-004-official-travelers` e publicação exclusivamente em Vercel TEST Preview após os gates CI.
- Reutilizados os resultados locais ainda válidos: teste focado 1/1, ESLint direcionado e TypeScript web PASS; inspeção manual visual e dos links PASS. Nenhuma suíte completa local repetida.
- CI, commit/push e smoke publicado de `/journey`: pendentes nesta atualização; só marcar DONE após gates obrigatórios e smoke Preview PASS.
- Permanecem fora do escopo `main`, produção, Supabase remoto, reset de dados e RPG2-008.
- CI no commit `d637058531666bcaa51e7905ce7606cd45c22d2e`: 3 gates PASS; regressão RSC falhou porque os testes ainda esperavam o cabeçalho/menu legado após login. Adaptados os seletores e navegação do harness para o Acampamento aprovado, mantendo verificações de rotas/permissões. `node --check` nos quatro scripts alterados e `git diff --check`: PASS. CI da correção pendente.- Segundo CI em `ed35c00ffc077a7060782a5b587e01de72edbdaf`: três gates PASS; RSC avançou e falhou em `networkidle` da entrada, que não é readiness confiável para o acampamento com assets visuais. O harness agora aguarda o marcador de acampamento e mantém os asserts das navegações seguintes. `node --check` e `git diff --check` PASS; CI atualizado pendente.- CI em `be5f04f6840383dab3ed597d8f06113983bf1a8a`: outros três gates PASS; cenários funcionais RSC completaram, mas timeout em `networkidle` redundante após o título do perfil deixou o relatório de erros não vazio. Removida espera redundante, preservando asserts do perfil/navegação. Sintaxe e diff PASS; nova execução CI pendente.- CI em `ec882943fc14d6dcf43742d09a47af4d46567e8a`: RSC funcional passou, mas `errorFree` falhou em algumas navegações por link. Adicionado ao próximo relatório apenas um exemplo de evento sanitizado para localizar a causa sem relaxar o gate; sintaxe/diff PASS. Nova execução CI pendente.