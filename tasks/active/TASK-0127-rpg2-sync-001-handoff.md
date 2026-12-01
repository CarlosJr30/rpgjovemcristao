# TASK-0127 - RPG2-SYNC-001 handoff para outro computador
ID: TASK-0127
TITLE: Preparar transferência segura e completa do projeto RPG2-004
OBJECTIVE: Preservar documentos, tarefa, referência oficial aprovada e instruções executáveis para continuar na máquina Windows com RTX 3060 12 GB.
PRIORITY: P1 High
STATUS: DONE
SCOPE: Branch `codex/rpg2-004-official-travelers`; documentação de handoff, script idempotente de preflight, sincronização de RPG2-002/RPG2-003 e ASSET-007, inventário dos workspaces locais, bundle e pacote complementar offline, isolamento Vercel por branch e push normal.
OUT_OF_SCOPE: Alterações runtime/gameplay, instalação de ferramentas/modelos neste computador, deploy manual, alteração Supabase, secrets, migrations, merge em main, testes.
DEPENDENCIES: Nenhuma; usuário autorizou Preview automático exclusivamente em `rpgjovemcristao-test` e push normal após isolamento dos projetos Vercel.
ASSIGNED_AGENT: Codex
REQUIRED_CONTEXT: RPG2-SYNC-001; RPG2-HANDOFF.md; AGENTS.md; `.agent/GLOBAL_CONTEXT.md`, `WORKFLOW.md`, `RULES.md`, `SECURITY.md`, `memory/CURRENT_STATE.md`; TASK-0126.
SECURITY_CONSIDERATIONS: Revisar conteúdo rastreado e novo; excluir tokens, arquivos `.env`, dados de conta, venv e pesos do branch/tar. Só alterar a regra Vercel do projeto web para ignorar a branch exata desta tarefa, mantendo o Preview TEST ativo e a produção em `main`.
ACCEPTANCE_CRITERIA:
- Branch atual e base confirmadas; arquivos pendentes relevantes da RPG2-003 estão preservados.
- Referência RPG2-004A aprovada e seu SHA-256 conferidos.
- Handoff e script idempotente descrevem ferramentas, versões, licenças, variáveis e retomada.
- Memória registra status e próxima atividade.
- Push normal cria a branch remota; Preview automático somente no TEST; produção não muda.
- Bundle e pacote suplementar preservam refs/commits e estados locais relevantes dos demais workspaces, sem sobrescrever arquivos de origem.
TEST_PLAN:
- Revisar `git status`, lockfile, branch, base remota e arquivos alterados; nenhum teste de produto.
- Conferir SHA-256 da referência origem/cópia.
- Fazer revisão estática do script e documentos; `git diff --check`.
- Revisar workflow `quality.yml` e configurações Vercel disponíveis para efeitos de push.
DEFINITION_OF_DONE:
- Todos os artefatos estão no GitHub na branch e SHA remotos, sem disparar publicação; ou a dependência inevitável de deployment está documentada como BLOCKED, sem push.

## Estado em 2026-12-01

Branch local `codex/rpg2-004-official-travelers`, base local `ef015bca6063767eb5fea2b3bfeaf2b86f2d2403`; branch de destino ainda não existe no `origin` segundo `git ls-remote`. A cópia idêntica da referência RPG2-004A está preservada em `dev-assets/rpg2-004/references/`. A documentação RPG2-003 pendente foi trazida do worktree separado sem modificá-lo: `TASK-0125`, `RPG2-003-REPORT.md` e o registro de publicação em `CURRENT_STATE.md`.

Preflight de publicação: `.github/workflows/quality.yml` executa em todo push; o job Preview exige `preview/*` ou `codex/pinned-preview-ci`, então não se aplica a esta branch. Vercel confirmou os projetos web e TEST ligados ao repositório. Para o pedido atualizado, o projeto web recebeu uma regra `commandForIgnoringBuildStep` que ignora somente `codex/rpg2-004-official-travelers`; TEST segue Git-linked e pode criar Preview. A confirmação pós-atualização e pós-push ainda está pendente.

Self-review limitada à documentação/script e inventário, sem testes de produto ou instalações neste computador.

Inventário em `D:\Projetos IA` e workspaces Telemetry: 56 repositórios Git. Todos os refs de branches/tags e tracking refs foram agregados em bundle local com `git bundle verify` PASS; snapshots dos arquivos locais alterados/não rastreados incluem 179 arquivos (dados em `workspace-manifests/workspace-state.json`). Um scan adicional encontrou 7.053 mídias ignoradas/não versionadas (6.119.041.500 bytes), guardadas por nomes hash e com caminho original/hash SHA-256 no manifesto `workspace-manifests/ignored-media.json`. LFS não é usado (0 objetos em `git lfs ls-files --all`). Configurações privadas foram copiadas separadamente para diretório local com ACL de Owner e SYSTEM; não entram no branch nem no tar público.

Commit local de handoff preparado; será atualizado após inclusão do inventário e pacote offline. Push ainda pendente.

## Encerramento em 2026-12-01

Push normal concluido para `origin/codex/rpg2-004-official-travelers`; SHA remoto: consultar o HEAD remoto desta branch no GitHub. O clone integral esta em `D:\Projetos\RPG_JOVEM_CRISTAO`, branch correta, working tree limpo. SHA-256 da prancha, ASSET-007 e tela inicial confere com os arquivos versionados. Bundle completo validado (10.448 refs) e pacote complementar TAR.GZ legivel (7.469 entradas; nenhum snapshot parcial `__ignored-media`). Hashes, tamanhos e SHA final estao na ficha local de transferencia, fora do Git. Arquivos privados separados em `D:\Projetos\RPG_JOVEM_CRISTAO_PRIVATE_20261201`, fora do Git e do pacote publico.

O Vercel TEST nao apresentou deployment para esta branch nas consultas apos o push; nao foi solicitado deploy manual. A producao permanece no projeto `rpgjovemcristao-web`, deployment READY de `main` SHA `bc8ebfde9f28989d8b2fb8a29e5087728ba54f71`. Nenhum teste foi executado. Nenhum merge, mudanca Supabase ou alteracao de producao ocorreu. TASK-0127 concluida; a copia segura dos arquivos offline e das configuracoes privadas para o computador destino e uma etapa operacional do usuario.