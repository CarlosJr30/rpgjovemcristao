# TASK-0125 — RPG2-003 Cadastro e confirmação de e-mail

ID: TASK-0125
TITLE: RPG2-003 — novo cadastro e confirmação de e-mail
OBJECTIVE: Implementar localmente cadastro Supabase Auth com confirmação OTP e preservar login, retorno e criação posterior de avatar.
PRIORITY: P1 High
STATUS: VALIDATING
SCOPE: Branch isolada codex/rpg2-003-account-registration baseada em d46b0b6105f0f15a315d739c654495db0ca77a77; fluxo de cadastro/OTP, testes pertinentes, contrato e evidências visuais locais.
OUT_OF_SCOPE: Mudar home aprovada, assets, autenticação remota/configuração/templates, Supabase remoto, SQL/migrations, contas/dados, produção, push/merge/deployment, RPG2-004 ou finalizar visual OTP sem homologação.
DEPENDENCIES: Autorização explícita do usuário na solicitação RPG2-003; base RPG2-002 homologada d46b0b6105f0f15a315d739c654495db0ca77a77.
ASSIGNED_AGENT: Frontend / auth; segurança e QA por auto revisão identificada.
REQUIRED_CONTEXT: Supabase skill e docs oficiais; AGENTS.md; regras e segurança do projeto; fluxo Auth atual e testes existentes.
SECURITY_CONSIDERATIONS: Senhas apenas no Supabase; OTP validado exclusivamente por verifyOtp; não autenticar nem liberar avatar antes da confirmação; secrets nunca documentados; somente leitura remota.
ACCEPTANCE_CRITERIA:

- Cadastro contém email, senha e confirmação da senha, com alternância de visibilidade e validações acessíveis.
- Cadastro confirmado por OTP Supabase real, com reenviar, erros, limites e expiração comunicados sem fabricar sessão.
- Não redirecionar/liberar criação de avatar antes de sessão persistida e usuário confirmado pelo Supabase.
- Login, recuperação, return path e convite existente permanecem funcionais.
- Home/arte oficial permanecem inalteradas; visuais fornecidos localmente para aprovação.
- Nenhum deploy, alteração remota, migration ou segredo incluído.
  TEST_PLAN:
- Testes focados de formulário, fluxo OTP e regressão de login/invite/return path.
- Lint, TypeScript e build do workspace web; suite aplicável com concorrência moderada.
- Capturas em 1920x1080, 1280x720, 768x1024, 390x844 e 320x568; comparar somente com referências disponíveis e registrar limitações.
- Inspeção read-only de configuração Auth remota quando a ferramenta permitir; não alterar projeto.
  DEFINITION_OF_DONE:
- Validações e documentação local registradas; alterações restritas ao contrato; aprovação visual do usuário continua necessária para homologar OTP; sem publicar.
  SELF_VALIDATE: PASS para diff-check, contrato do SDK e capturas; execução documentada em docs/architecture/RPG2-003-REPORT.md. Login/signup OTP real e template remoto não executados.
  QA: PASS local: 15 testes auth focados; suite total 1312 PASS/74 SKIP; lint, typecheck, build e capturas sem overflow horizontal/erros de página. R1/R2 visualmente aprovados pelo usuário no pedido R3; teste de e-mail real pendente.
  SECURITY_REVIEW: Auto revisão pelo autor, não independente. Sem secrets/códigos nos logs ou armazenamento próprio; Supabase exige confirmação e sessão verificada antes do redirect. As três vulnerabilidades altas (undici, vite, zod) foram corrigidas em R6; audit atual registra zero altas/críticas, 13 moderadas dev e produção audit zero.
  OPEN_GATES após R6: recebimento/uso real de link e homologação visual pendentes; confirmar allow-list/template ao preparar R7.
  EVIDENCE: docs/architecture/RPG2-003-REPORT.md; build/task-0125-registration/*.png; branch HEAD d46b0b6105f0f15a315d739c654495db0ca77a77, sem commit/push/deploy.

## RPG2-003-R1 — Refinamento visual (30/11/2026)

Escopo aditivo autorizado: somente apresentação da tela de cadastro e controles individuais de senha. OTP visual, Auth, Supabase, Vercel, home, assets e dependências fora do escopo. Preservar alterações funcionais locais existentes.

Critérios: painel RPG de pergaminho e moldura dourada; faixa angular azul/dourada com ícone/título; ícones envelope/cadeado e olhos individuais; botão angular baseado no padrão da HomeEntry; ajuste mobile mantendo scroll e link acessível. Nenhuma alteração visual no passo OTP.

Validação R1: testes direcionados da tela/formulário; lint direcionado; TypeScript; build; capturas em cinco resoluções em `build/task-0125-registration-r1/`. Referências raster de cadastro não localizadas; usar especificação R1 sem gerar arte. Sem push/merge/deployment ou operação remota.

R1 SELF_VALIDATE: PASS — fluxo e acessibilidade dos três campos preservados; visibilidade de senha e confirmação alterna de forma independente; build compilado com valores fictícios locais.

R1 QA: PASS local — 15/15 testes auth focados; ESLint direcionado, TypeScript, build e gates de assets/áudio aprovados. Edge headless em cinco resoluções: quatro imagens carregadas, três inputs e link de login acessível, todos os inputs focáveis por teclado, zero erros de página e zero overflow horizontal. Mobile com scroll vertical funcional. Ajuste adicional impede sobreposição no título em 320px.

R1 STATUS: visualmente aprovado pelo usuário conforme autorização R3; os gates funcionais/security da TASK-0125 continuam separados.

R1 EVIDENCE: `build/task-0125-registration-r1/` (cinco capturas requeridas e duas mobile full-page); referência raster não estava disponível. Auth, OTP visual, home, assets oficiais e Supabase não foram alterados. O `.env.local` fictício foi removido. Sem commit, push, deployment, merge ou operação remota.

## RPG2-003-R2 — Visual da confirmação OTP (30/11/2026)

Escopo: apenas visual e pré-validação de comprimento do formulário OTP, mantendo a lógica Supabase existente. OTP de e-mail usa código de seis dígitos conforme a documentação oficial atual; `verifyOtp({ email, token, type: 'email' })`, resend, persistência de sessão, confirmação de identidade e destino permanecem inalterados. A pre-validação de interface agora exige os seis dígitos do contrato documentado. Sem configuração remota ou envio real.

SELF_VALIDATE: PASS — input único lógico acessível com apresentação de seis slots; teclado numérico, autocomplete `one-time-code`, colagem normalizada, navegação/foco único e envio exclusivamente manual. Mensagem de validade não inventa duração. Erros existentes, estados de carga/reenvio e bloqueio de clique duplicado mantidos/expostos. Voltar conserva e-mail e limpa código.

QA: PASS local — 20 testes focados de cadastro/login/OTP; ESLint direcionado; TypeScript de todos os workspaces; build e gates de assets/áudio PASS. Edge headless em 1920×1080, 1280×720, 768×1024, 390×844 e 320×568: imagens carregadas, seis slots e três controles visíveis no DOM, zero erros de página e overflow horizontal. Capturas incluem tela vazia, preenchida e mobile full-page em `build/task-0125-registration-r2/`. Signup foi interceptado localmente e respondido com fixture; nenhum pedido chegou ao Supabase e nenhum e-mail foi enviado.

Segurança/escopo: nenhuma alteração à lógica `signUp`, `verifyOtp`, resend ou validação de sessão, além do guard visual de seis dígitos; login, recuperação, convite, seleção/criação de avatar e navegação final intactos. Telas de cadastro R1 e início RPG2-002, assets oficiais, Supabase, Vercel e dependências preservados. `.env.local` local temporário usou valores fictícios e foi removido. Nenhum push, merge, deployment ou mudança remota.

Limitações: referências raster desktop/mobile mencionadas no pedido não estavam anexadas nem acessíveis no workspace; layout derivado do STYLE-LOCK e da descrição textual. O painel Supabase remoto não foi consultado (fora do escopo explícito), portanto não foi feita leitura da configuração Auth específica; a contagem de seis usa o contrato documentado de Email OTP. Estado R2: visualmente aprovado pelo usuário conforme autorização R3; gates funcionais/security da TASK-0125 permanecem. RPG2-003-R3 concluído localmente.

## RPG2-003-R3 — Visual da tela de login (30/11/2026)

Escopo autorizado: atualizar somente a apresentação do login, preservando integralmente as alterações locais anteriores e os fluxos de cadastro/OTP.

SELF_VALIDATE: PASS — login usa cenário oficial em tela cheia, Viajantes azul/vermelha, logotipo, painel de pergaminho/moldura dourada, placa azul angular, ícones de e-mail/senha, olhinho independente, botão azul/dourado e links para recuperação/cadastro. Autenticação e submit existentes mantidos. Rotas recovery e registro continuam `/auth/recover` e `/auth?mode=register` com return path validado preservado.

QA: PASS local — 24 testes focados combinados auth/login e cadastro/OTP; ESLint direcionado; TypeScript de todos os workspaces; build Next e gates de assets/áudio PASS. Edge headless nas cinco dimensões solicitadas: quatro assets carregados, campos/links utilizáveis, revelar/ocultar senha, zero erros de página/overflow; 320×568 tem scroll vertical. Fixture de ambiente era fictícia e nenhuma chamada Auth foi feita.

EVIDENCE: `build/task-0125-registration-r3/` (cinco capturas viewport mais full-page mobile); sem rastros/segredos. Nenhuma alteração a `signIn`, Supabase, Vercel, assets, dependências, lockfile, produção, banco ou contas; sem commit/push/merge/deploy. R1 e R2 permanecem preservadas e aprovadas visualmente pelo usuário. Referências raster do R3 não estavam acessíveis; implementado conforme a especificação. Estado R3: DONE técnico local, aguarda homologação visual desta tela. Próxima tarefa não iniciada.

## RPG2-003-R4 — Recuperação de senha (30/11/2026)

Escopo visual: tela de solicitação usa o cenário, logo e viajantes oficiais; painel de pergaminho/moldura e cabeçalho azul reutilizados do login aprovado; chave, envelope, mensagem solicitada e CTA dourado. Links `/auth` e `/auth?mode=register`. A tela é responsiva e permite scroll vertical em telas menores. Os passos de código e nova senha mantêm a apresentação funcional básica existente, aguardando referência/aprovação própria.

Fluxo local: `resetPasswordForEmail` preserva o pedido de recuperação e redirect `/auth/recover`; OTP via `verifyOtp` com tipo `recovery`; sessão, usuário e persistência SDK são verificados antes do passo de senha; `updateUser` exige sessão Auth e continua seguido por signOut. Resposta de solicitação é neutra para não enumerar contas; bloqueio busy protege contra envio duplicado. Caminho legado por magic link continua suportado.

SELF_VALIDATE: PASS — SDK local reconhece `EmailOtpType` `'recovery'`; docs oficiais confirmam APIs de reset, verify e template com `{{ .Token }}`. R5 foi encerrada com limitação aceita; nenhuma configuração ou entrega real foi alegada.

QA: PASS local — 31/31 testes focados recovery/login/registro/OTP; ESLint direcionado; TypeScript web; build Next; gates de assets/áudio; diff-check. Capturas do build local com valores fictícios em `build/task-0125-registration-r4/`, cinco viewports exigidos. Quatro assets carregados, formulário/links visíveis, zero erros JS/overflow horizontal. Nenhuma chamada Auth/SMTP ou e-mail enviada.

Arquivos R4: `apps/web/features/auth/recovery-screen.tsx`, `apps/web/features/auth/recovery-screen.test.tsx`, `apps/web/features/auth/auth.module.css`; documentação atualizada. Implementação home, assets oficiais, cadastro R1, OTP de cadastro R2, login R3, convite, return path, contas/sessões e funcionalidades existentes preservados.

Sem referência raster acessível; sem comparação pixel a pixel. Configuração Auth/template remota não verificada nem alterada; Vercel e Supabase sem alterações, SQL/migrations não executados, dependências/lockfile intactos. Sem commit/push/merge/deployment. R4: DONE técnico local, aguardando homologação visual; limitações e gate geral de security da TASK-0125 permanecem. RPG2-003-R5 encerrada com limitação aceita.

## RPG2-003-R4-AB — Finalização visual da recuperação (30/11/2026)

STATUS: DONE técnico local; aguardar homologação visual do usuário.

R4-A Confirmar Código reutiliza o shell ornamental e os estilos OTP da R2: seis slots, input lógico único com `autocomplete=one-time-code`, teclado numérico, paste, destaque ativo, envio manual, estados/erros, reenviar e voltar. Reenvio reaproveita resetPasswordForEmail e seu limite/bloqueio busy. R4-B Nova Senha reutiliza campos/ícones e toggles independentes da R1, mantém o mínimo já aplicado de oito caracteres sem exigir letras, números ou símbolos, confirma senhas, salva apenas sob sessão válida e encerra a sessão após sucesso com mensagem clara/link `/auth`. Link legado continua funcionando; R4 solicitação preservada sem alteração de aparência.

QA: 37/37 testes focados recovery/login/cadastro OTP; lint direcionado, Prettier, TypeScript, build Next, gates assets/áudio e diff-check PASS. Dez capturas Playwright nos cinco tamanhos para cada tela em `build/task-0125-registration-r4a/` e `build/task-0125-registration-r4b/`; quatro assets em todas, controles visíveis, zero erros de página/overflow horizontal. Fixture visual local não criou sessão nem acionou Auth.

Arquivos R4-AB: `apps/web/features/auth/recovery-screen.tsx`, `apps/web/features/auth/recovery-screen.test.tsx`, novo `apps/web/features/auth/recovery-stage-screen.tsx`, adições escopadas a `registration-screen.module.css`, este documento, relatório e memória. R1/R2/R3/home/request R4 e assets oficiais preservados.

Limitações: referências raster alegadamente aprovadas não acessíveis neste workspace/anexo; seguiu-se texto e componentes existentes. Política real remota de senha não verificada; oito caracteres são a validação local preexistente, sem regras inventadas. Template Recovery não inspecionado/configurado/testado; envio OTP remoto continua pendente de R5. Nenhuma operação remota, e-mail real, SQL/migration, Vercel, dependência, commit/push/merge/deploy. Fixture/rota temporários removidos; `page.tsx` original restaurado. R5 encerrada com limitação aceita pelo usuário.
## RPG2-003-R5 — auditoria e configuração Auth TEST (30/11/2026)

STATUS R5: ENCERRADA com limitação aceita pelo usuário. O dashboard impede editar templates sem configurar SMTP personalizado; nenhum SMTP será contratado nesta fase. Não houve mudanças remotas nem envios.

SELF_VALIDATE: PASS parcial — identidade Supabase conferida via integração: projeto `rpgjovemcristao-test`, ref `wkdvdzfkbwvhyjmamrsg`, organização `xwyyrzctzharutyqysch`, região `sa-east-1`, status `ACTIVE_HEALTHY`, URL `https://wkdvdzfkbwvhyjmamrsg.supabase.co`. Ferramentas conectadas disponibilizam metadados, SQL/migrations e funções, mas não leitura/edição de Auth config nem de templates; não foi usado SQL para inspecionar ou alterar configuração interna de Auth. Não há acesso administrativo ao dashboard por ferramenta nesta sessão.

Documentação Supabase consultada em 30/11/2026: Email OTP usa `{{ .Token }}` e a confirmação de signup combina `signUp` com `verifyOtp` do tipo `email`; recovery usa `resetPasswordForEmail` e `verifyOtp` tipo `recovery`. Prazo, comprimento, limites configurados, política de senha, confirmação obrigatória, signup/anônimos, URLs, SMTP nativo e templates efetivos deste projeto não puderam ser lidos e não são presumidos. SDK declarado: `@supabase/supabase-js` 2.117.2. Os seis slots locais permanecem sem validação contra a configuração remota.

Limitação de envio documentada oficialmente: o serviço nativo hospedado só entrega a endereços de membros da equipe/organização; os demais recebem `email_address_not_authorized`. Cota horária compartilhada é dinâmica e pode mudar sem aviso; cooldown padrão documentado para signup/recovery/OTP é 60 segundos, sujeito à configuração do projeto. O serviço é best-effort, sem SLA. Não se afirma que um endereço de teste será elegível nem que houve recebimento. Foi solicitada autorização de endereço(s) descartável(is); não iniciar envio sem identificar o(s) destinatário(s) e confirmar elegibilidade.

Preservação: não houve leitura/cópia dos templates atuais porque o dashboard/admin API não está disponível; nenhum template ou configuração foi alterado. Não há snapshot de config a restaurar. Não foram lidos nem alterados produção, dados, contas, banco, Vercel, variáveis, migrations ou código; não houve custo adicional. Branch local e mudanças preexistentes mantidas.

O procedimento administrativo proposto abaixo foi supersedido por R6-FINAL: o Dashboard exige SMTP personalizado para editar templates e o usuário optou por não contratar SMTP. Não executar a configuração nem os testes reais descritos nesta proposta.

R5 encerrada sem configuração remota. As variáveis Preview e publicação TEST ficam para uma autorização R7 separada; entrega real de link não está validada.

## RPG2-003-R6-FINAL — Compatibilidade temporária por link e segurança (30/11/2026)

**Status R6: DONE técnico local; recebimento/uso real do link permanece pendente.** R5 foi encerrada com limitação aceita pelo usuário: o painel exige SMTP personalizado para editar templates, então mantemos o e-mail nativo e não contratamos SMTP. Nenhum e-mail OTP real foi enviado.

O modo padrão é LINK. `NEXT_PUBLIC_AUTH_EMAIL_FLOW=otp` mantém a opção explícita de ativar OTP após a futura migração; valor ausente/inválido usa LINK. Cadastro usa confirmação por link, recuperação usa `resetPasswordForEmail` com callback; o callback aceita resposta nativa por fragmento no fluxo implícito default do SDK e valida sessão SDK persistida, identidade/usuário confirmado e rota interna antes de navegar. Mensagens instruem conferir o e-mail/abrir o link; recuperação mostra “Enviar Link”. Componentes e APIs OTP continuam preservados para ativação futura, com seis slots, paste, `verifyOtp`, resend e testes.

Segurança de dependências: base `d46b0b6` tinha 3 altas/16 totais (npm audit; 13 moderadas), a auditoria de produção encontrou uma alta em Zod, enquanto undici/Vite eram dev; atuais: `undici` 8.10.2→8.14.0, `vite` 7.3.6→7.3.8 e `zod` 4.6.5→4.6.7. As altas foram GHSA-4qv8-2p9j-2685/GHSA-f72v-6w45-q472/GHSA-xjj6-f33q-929c/GHSA-4w7w-5xrc-9h26/GHSA-2m5v-pch6-74hx/GHSA-qrxm-fqhp-jwvm/GHSA-9fm3-97px-rjf6/GHSA-55wc-3pg8-jfw6 (undici), GHSA-698v-4r3x-3vcv/GHSA-r825-w8mm-5pxw/GHSA-587h-7wmj-h5pm (vite) e GHSA-mrhx-c7xc-m3w5 (zod); o advisory crítico de Vite GHSA-p4f5-76q4-ffq7 também é coberto pelo 7.3.8. Referências: advisories oficiais em [undici](https://github.com/nodejs/undici/security/advisories/GHSA-2m5v-pch6-74hx), [Vite](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7) e [Zod](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). Auditoria atual: 0 altas/críticas, 13 moderadas restantes (dev/transitivas); `npm audit --omit=dev`: 0 vulnerabilidades.

Validação local: 44 testes focados PASS; suite completa após remediação: 193 arquivos PASS, 7 SKIP pré-existentes; 1.346 PASS, 74 SKIP. Playwright estável 10/10 desktop/mobile; ESLint global e Prettier direcionado PASS; TypeScript/build e gates de áudio/assets/RSC PASS; diff-check PASS. O E2E adicional de troca do link pelo SDK foi inconclusivo com fixture local, conforme instrução; não é evidência positiva e não será repetido. Recebimento real e utilização de link continuam sem validação.

Capturas LINK: `build/task-0125-registration-r6/signup-link-desktop.png`, `signup-link-mobile.png`, `recovery-link-desktop.png`, `recovery-link-mobile.png`. Nenhum asset foi regenerado. Tela inicial, telas visuais previamente aprovadas, login, criação de personagem, convites, Guildas/EBD, Acampamento, Mapa/Jornada, Mundo 1, movimento, missões, checkpoints, salvamento, Arena/cartas/equipamentos/economia não tiveram código funcional modificado neste R6. Nenhum reset, produção, Supabase remoto, Vercel, SQL/migration, commit, push, merge, deployment ou custo adicional.

Próximo passo: aguardar autorização específica para RPG2-003-R7; homologação real de recebimento/uso do link não está incluída nem afirmada.
## RPG2-003-R7 -- Publicacao TEST (01/12/2026)

STATUS: PARTIAL -- deploy TEST publicado e CI aprovado; allow-list/templates Auth do Supabase e recebimento real continuam pendentes de verificacao administrativa/homologacao.

Branch `codex/rpg2-003-account-registration`; SHA publicado `a623917f81a211609c467ae3590af9eb50d48d56`. Commits: `46c8bfc` (implementacoes R1-R6/dependencias/diretriz), `8171925` e `73b5ff1` (seletor/titulo do gate UI alinhados a interface), `a623917` (restaurado Nome de exibicao e `user_metadata.display_name` que existiam na baseline). A baseline R6 tinha campo ausente no cadastro refatorado; restauracao validada com 19 testes focados PASS. CI no SHA final: Testes/lint/tipos/build PASS; RSC/mobile PASS; PostgreSQL governanca010A PASS; PostgreSQL STORY-007 PASS; gate Preview SHA aprovado foi SKIPPED por nao aplicavel. Nenhuma suite completa foi repetida localmente.

Vercel TEST `prj_qKzjXMVXwiVpGlU66SoTA71mStXX`: deployment `dpl_8qa5tnsp9Bdqjdm7mkHMcXz9sFPi`, `READY`, Preview (`target=null`), branch/SHA conferidos. URL: `https://rpgjovemcristao-test-p4p132kqh-carlos-junior-s-projects.vercel.app/`. Criado pela API sem parametro `target`, apos confirmar que nao havia deploy para o SHA. Variaveis Preview `NEXT_PUBLIC_CREATION_CHECKPOINTS`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` copiadas da configuracao TEST aprovada e escopadas somente a branch atual; sem imprimir valores. Home, `/auth`, `/auth?mode=register`, `/auth/recover` retornaram HTTP 200. `cenario.png`, `logotipo.png`, `viajante-azul.png`, `viajante-vermelha.png` retornaram HTTP 200 e `image/png`. O gate UI/RSC completo passou no CI. Sem envio de formulario/email real.

Supabase TEST `wkdvdzfkbwvhyjmamrsg` segue `ACTIVE_HEALTHY`; nenhuma alteracao no banco, Auth, templates ou Storage. A integracao nao permite ler Auth URL Configuration/templates. Antes da homologacao real, no Dashboard Supabase TEST, adicionar allow-list especifica para o host deste preview e os callbacks `/auth/callback?flow=signup*`, `/auth/callback?flow=recovery` e retorno legado `/auth/recover`; nao usar wildcard de host. Confirmar template nativo compatível com callback implicito/hash do SDK (`flowType` default); template retornando PKCE `code` permanece nao suportado. Nao modificar SMTP/templates nem desabilitar confirmacao. Homologacao manual do usuario deve testar cadastro, login, recuperacao e recebimento de email; nenhum segredo/codigo deve ser enviado pelo chat.

Producao, `main` e preview anterior `https://rpgjovemcristao-test-bfappnowm-carlos-junior-s-projects.vercel.app/` preservados. Nenhum plano/servico pago/SMTP criado; equipe Vercel continua Hobby, sem custo adicional identificado. RPG2-004 nao iniciado. Aguardar allow-list/template e homologacao manual do usuario.

## 2026-12-01 -- RPG2-003-R8-R9 local corrections awaiting visual approval

R8 cause confirmed: AuthGate hid `/auth/callback` until AuthProvider completed its boot `getSession()`. Supabase auto-initialized the implicit callback during that boot lookup, verified/persisted the session, cleared the URL fragment, then emitted the auth event. The callback component mounted afterward and misread the cleared fragment as an invalid link. Fix: callback renders during provider loading, waits for SDK initialization via `getSession()`, and only routes after validating the original signup/recovery response, fragment consumption, persisted session, server-verified matching nonanonymous identity, signup email confirmation, and safe internal destination. A real failure shows the themed invalid/expired state only after SDK initialization settles; interim themed message and spinner are present. LINK default and OTP option remain unchanged.

R9: signed-in account screen now uses approved home-entry scenery, logo, both travelers, parchment panel, blue/gold heading and gold controls. Shows account email; `Voltar ao jogo` remains primary and both button actions are preserved. Desktop and mobile captures inspected; all four official assets loaded and no horizontal overflow. Captures: `build/task-0125-r8-r9/account-connected-desktop.png` and `build/task-0125-r8-r9/account-connected-mobile.png`.

Focused validation after the final component extraction/formatting: 3 files, 19/19 tests PASS (callback initialization, real invalid callback, provider loading, signed-in controls included); targeted ESLint PASS. App TypeScript check PASS (`next typegen` and `tsc --noEmit`). No full suite, E2E, Supabase, production, commit, push, or deployment performed. R8/R9 remain local and await user's visual approval before publication. TASK-0125 details and report updated; RPG2-004 not started.
## RPG2-003-FINAL approval and publication

On 2026-12-01 the user explicitly approved the R9 Conta Conectada desktop/mobile visuals. Authorization now covers committing and pushing R8-R9 to `codex/rpg2-003-account-registration`, waiting for mandatory CI, then publishing that SHA only to Vercel TEST after required gates pass. Preserve main/production, prior preview, TEST Supabase, LINK default, and OTP option. Await quick user homologation after publication before closing RPG2-003.
## RPG2-003-FINAL publication result

STATUS: PARTIAL; published to TEST and awaiting the user's quick homologation. Visual approval was explicitly received before commit/push.

Commit and published SHA: `ef015bca6063767eb5fea2b3bfeaf2b86f2d2403` (`fix(auth): resolve callback startup and account screen`). Normal push only to `codex/rpg2-003-account-registration`; no merge or force push. GitHub Actions run 46584774902 completed successfully: required jobs `Testes, lint, tipos e build`, `Reprodução e contraste RSC isolados`, `PostgreSQL isolado — governança010A`, and `PostgreSQL isolado — STORY-007` all PASS. The pinned-preview gate did not apply to this branch.

Vercel project `rpgjovemcristao-test` / `prj_qKzjXMVXwiVpGlU66SoTA71mStXX`; deployment `dpl_F8ug8Z6Gu9zdprJTsKAPwB9ZjvHn`, READY, Preview (`target=null`), exact branch/SHA verified. URL: `https://rpgjovemcristao-test-in859n1v1-carlos-junior-s-projects.vercel.app/`. The earlier preview `dpl_8qa5tnsp9Bdqjdm7mkHMcXz9sFPi` remains present. Only TEST project was deployed; no production project, Supabase project, database, Auth configuration, or templates were changed.

Focused remote smoke: `/`, `/auth`, `/auth/callback?flow=signup`, and `/auth/recover` HTTP 200; callback HTML contains the new validation state. The four official journey assets return HTTP 200, `image/png`. The authenticated account-connected remote state and real email delivery were not repeated; the user previously validated the actual Auth flows and will do a quick check on this deployment.

Supabase TEST is `ACTIVE_HEALTHY`. The connected Supabase tool cannot read Auth URL Configuration, therefore current allow-list coverage for the fresh deployment host cannot be confirmed. Before testing new signup/recovery links, inspect/add these exact TEST redirect entries (use this host only; no broad wildcard):
- `https://rpgjovemcristao-test-in859n1v1-carlos-junior-s-projects.vercel.app/auth/callback?flow=signup*`
- `https://rpgjovemcristao-test-in859n1v1-carlos-junior-s-projects.vercel.app/auth/callback?flow=recovery`
- Legacy return if needed: `https://rpgjovemcristao-test-in859n1v1-carlos-junior-s-projects.vercel.app/auth/recover`

LINK remains the default and OTP is preserved for future activation. No paid infrastructure/SMTP, production deployment, gameplay change, or RPG2-004 work. Await quick user homologation before closing RPG2-003.