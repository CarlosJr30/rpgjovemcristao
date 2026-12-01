# TASK-0127 - RPG2-SYNC-001 handoff para outro computador
ID: TASK-0127
TITLE: Preparar transferência segura e completa do projeto RPG2-004
OBJECTIVE: Preservar documentos, tarefa, referência oficial aprovada e instruções executáveis para continuar na máquina Windows com RTX 3060 12 GB.
PRIORITY: P1 High
STATUS: BLOCKED
SCOPE: Branch `codex/rpg2-004-official-travelers`; documentação de handoff, script idempotente de preflight, sincronização das mudanças documentais pendentes de RPG2-003, referência oficial já aprovada, inspeção de CI/Vercel e push normal se comprovadamente sem deployment automático.
OUT_OF_SCOPE: Alterações runtime/gameplay, instalação de ferramentas/modelos neste computador, deploy manual, mudança de Vercel/Supabase, secrets, migrations, merge em main, testes completos.
DEPENDENCIES: Confirmação administrativa de que os projetos Vercel conectados ignorarão o push desta branch, sem criar Preview/Production deployment.
ASSIGNED_AGENT: Codex
REQUIRED_CONTEXT: RPG2-SYNC-001; RPG2-HANDOFF.md; AGENTS.md; `.agent/GLOBAL_CONTEXT.md`, `WORKFLOW.md`, `RULES.md`, `SECURITY.md`, `memory/CURRENT_STATE.md`; TASK-0126.
SECURITY_CONSIDERATIONS: Revisar conteúdo rastreado e novo; excluir tokens, arquivos `.env`, dados de conta, venv e pesos. Não alterar configuração remota Vercel para evitar deployments.
ACCEPTANCE_CRITERIA:
- Branch atual e base confirmadas; arquivos pendentes relevantes da RPG2-003 estão preservados.
- Referência RPG2-004A aprovada e seu SHA-256 conferidos.
- Handoff e script idempotente descrevem ferramentas, versões, licenças, variáveis e retomada.
- Memória registra status e próxima atividade.
- Push somente se ficar comprovado que não dispara deployments; registrar SHA remoto e existência de todos os arquivos.
TEST_PLAN:
- Revisar `git status`, lockfile, branch, base remota e arquivos alterados; nenhum teste de produto.
- Conferir SHA-256 da referência origem/cópia.
- Fazer revisão estática do script e documentos; `git diff --check`.
- Revisar workflow `quality.yml` e configurações Vercel disponíveis para efeitos de push.
DEFINITION_OF_DONE:
- Todos os artefatos estão no GitHub na branch e SHA remotos, sem disparar publicação; ou a dependência inevitável de deployment está documentada como BLOCKED, sem push.

## Estado em 2026-12-01

Branch local `codex/rpg2-004-official-travelers`, base local `ef015bca6063767eb5fea2b3bfeaf2b86f2d2403`; branch de destino ainda não existe no `origin` segundo `git ls-remote`. A cópia idêntica da referência RPG2-004A está preservada em `dev-assets/rpg2-004/references/`. A documentação RPG2-003 pendente foi trazida do worktree separado sem modificá-lo: `TASK-0125`, `RPG2-003-REPORT.md` e o registro de publicação em `CURRENT_STATE.md`.

Preflight de publicação: `.github/workflows/quality.yml` executa em todo push, mas o único job de Preview exige branch `preview/*` ou `codex/pinned-preview-ci` e não se aplica à branch desta tarefa. Vercel confirma dois projetos conectados ao repositório (`rpgjovemcristao-web` e `rpgjovemcristao-test`). A documentação oficial diz que push a repositório conectado pode iniciar build/deployment; não foi possível confirmar as regras de branch/ignored-build-step dos projetos. Como a tarefa proíbe deployments, o push não foi feito. O projeto fica preparado localmente e bloqueado até essa configuração ser confirmada por leitura administrativa ou até o usuário decidir permitir Preview automático.

Self-review limitada à documentação/script: parser PowerShell PASS; `git diff --cached --check` PASS; varredura de padrões comuns de tokens/chaves sem correspondências. SHA-256 da referência origem/cópia confere. Sem testes de produto, instalações, Vercel/Supabase writes ou deployments.

Commit local preparado (`docs(rpg2): prepare safe workstation handoff`). Ainda não enviado ao GitHub. Push permanece bloqueado pelo risco de iniciar deploy automático; SHA remoto não existe.
