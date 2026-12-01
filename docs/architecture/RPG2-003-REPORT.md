# RPG2-003 â€” Cadastro e confirmaÃ§Ã£o por e-mail

**Estado:** implementaÃ§Ã£o local validada. R1/R2 visualmente aprovados pelo usuÃ¡rio no pedido R3; R3 concluÃ­do tecnicamente local e aguarda homologaÃ§Ã£o visual. ConfiguraÃ§Ã£o/Auth remoto, riscos e gates documentados abaixo permanecem pendentes.
**Branch:** `codex/rpg2-003-account-registration`
**Base homologada:** `d46b0b6105f0f15a315d739c654495db0ca77a77`
**HEAD local:** permanece na base; nenhum commit ou push foi feito.

## ImplementaÃ§Ã£o

- Cadastro separado do login com e-mail, senha, confirmaÃ§Ã£o, mostrar/ocultar senha, validaÃ§Ã£o de correspondÃªncia e mensagens seguras.
- Usa `supabase.auth.signUp`, `verifyOtp({ email, token, type: 'email' })` e `resend({ type: 'signup', email })`, conforme documentaÃ§Ã£o e SDK 2.117.2 instalado.
- A sessÃ£o de cadastro precisa ser persistida pelo SDK e o usuÃ¡rio retornado por `getUser` precisa ter `email_confirmed_at` antes de navegar para `registrationDestination()`. Uma sessÃ£o inesperada apÃ³s signup Ã© encerrada localmente e bloqueada.
- Erros distinguem conexÃ£o, cÃ³digo invÃ¡lido/expirado e limites HTTP 429, sem registrar senha ou OTP. Comprimento/expiraÃ§Ã£o reais nÃ£o foram lidos; o campo aceita dÃ­gitos e a validaÃ§Ã£o final fica no Supabase.
- A tela OTP Ã© funcional e recebeu composiÃ§Ã£o visual R2; o usuÃ¡rio a aprovou visualmente no pedido R3. ConfiguraÃ§Ã£o remota e teste real de e-mail continuam fora desta tarefa.
- Reutiliza somente os quatro arquivos oficiais jÃ¡ versionados em `apps/web/public/assets/journey/home-entry/`. Home e assets nÃ£o foram alterados.
- Login e recuperaÃ§Ã£o continuam em seus fluxos; `next` continua validado pelas funÃ§Ãµes existentes, inclusive convite de Guilda.

DocumentaÃ§Ã£o oficial consultada: [signup](https://supabase.com/docs/reference/javascript/auth-signup), [verifyOtp](https://supabase.com/docs/reference/javascript/auth-verifyotp), [resend](https://supabase.com/docs/reference/javascript/auth-resend) e [templates de e-mail](https://supabase.com/docs/guides/auth/auth-email-templates). Os templates Supabase devem conter `{{ .Token }}` para o fluxo de cÃ³digo; essa configuraÃ§Ã£o remota nÃ£o foi alterada.

## EvidÃªncias locais

- Testes focados auth/login e cadastro/OTP: 15/15 PASS.
- Suite completa: 1.312 PASS, 74 SKIP existentes, 196 arquivos; a primeira execuÃ§Ã£o isolada nÃ£o tinha dependÃªncias dos workspaces e foi corrigida com `npm ci` na raiz. A suite integral repetida depois da instalaÃ§Ã£o completa passou.
- Lint integral: PASS; TypeScript de todos os workspaces: PASS; build Next: PASS, inclusive gates de assets/Ã¡udio.
- `git diff --check`: PASS.
- Capturas reais com Edge headless em `build/task-0125-registration/`: `desktop-1920x1080.png`, `desktop-1280x720.png`, `tablet-768x1024.png`, `mobile-390x844.png`, `mobile-320x568.png`; capturas mobile de pÃ¡gina inteira tambÃ©m estÃ£o no mesmo diretÃ³rio.
- Nas cinco dimensÃµes: assets carregados, 3 campos presentes, sem erro de pÃ¡gina ou overflow horizontal. Os controles foram alcanÃ§ados por foco; a rolagem vertical aparece em 390Ã—844 e 320Ã—568. Em 1280Ã—720 o formulÃ¡rio completo estÃ¡ visÃ­vel apÃ³s ajuste de espaÃ§amento.
- As imagens raster de referÃªncia visual nÃ£o estavam neste workspace/anexos acessÃ­veis; nÃ£o foi possÃ­vel comparaÃ§Ã£o pixel a pixel. O usuÃ¡rio aprovou visualmente R1/R2 no pedido R3; as capturas R3 seguem aguardando homologaÃ§Ã£o.
- Capturas usam URL/chave Supabase fictÃ­cias e nÃ£o enviaram requests de cadastro. `.env.local` temporÃ¡rio continha somente valores fictÃ­cios e foi removido.

## Supabase e Vercel, somente leitura

- Supabase TEST `wkdvdzfkbwvhyjmamrsg`: `ACTIVE_HEALTHY`, regiÃ£o `sa-east-1`, PostgreSQL 17.11.0.003. Nenhuma tabela, migration, funÃ§Ã£o, policy, conta ou configuraÃ§Ã£o remota foi modificada.
- Ãšltima auditoria documentada de Auth (DEPLOY-002, 21/10/2026) registrou email habilitado, signup permitido, confirmaÃ§Ã£o obrigatÃ³ria (`mailer_autoconfirm=false`) e usuÃ¡rios anÃ´nimos desabilitados. NÃ£o hÃ¡ ferramenta MCP administrativa de Auth disponÃ­vel nesta execuÃ§Ã£o para confirmar se esses valores, template, SMTP, expiraÃ§Ã£o ou tamanho do OTP continuam iguais.
- O SMTP padrÃ£o TEST foi anteriormente documentado como limitado a endereÃ§os prÃ©-autorizados da equipe e 2 mensagens/hora. NÃ£o houve envio real. Antes de testadores externos, o responsÃ¡vel precisa revisar uma configuraÃ§Ã£o SMTP adequada, sem desativar confirmaÃ§Ã£o.
- Para template Confirm signup, a proposta Ã© manter confirmaÃ§Ã£o habilitada e incluir `{{ .Token }}` no corpo; deixar comprimento/expiraÃ§Ã£o nos valores atuais atÃ© que o painel os confirme. NÃ£o mudar redirects, SMTP ou Auth remotamente nesta etapa.
- Vercel TEST `prj_qKzjXMVXwiVpGlU66SoTA71mStXX`: a listagem sem descriptografia nÃ£o encontrou variÃ¡veis Preview vinculadas Ã  nova branch. Na branch RPG2-002 homologada existem apenas variÃ¡veis Preview branch-scoped `NEXT_PUBLIC_CREATION_CHECKPOINTS`, `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. NÃ£o se copiaram nem alteraram valores. Essas trÃªs variÃ¡veis TEST deverÃ£o ser aprovadas/configuradas antes de qualquer Preview futuro; nenhuma variÃ¡vel de produÃ§Ã£o foi consultada ou copiada.
- Nenhum deployment foi criado. ProduÃ§Ã£o nÃ£o foi consultada ou alterada.

## SeguranÃ§a e limitaÃ§Ãµes

- RevisÃ£o de seguranÃ§a feita pelo prÃ³prio autor; nÃ£o independente. CÃ³digo de OTP sÃ³ trafega para `verifyOtp`, nÃ£o Ã© salvo em storage prÃ³prio ou log. A checagem de sessÃ£o/usuÃ¡rio ocorre antes do redirect; o runtime real depende de confirmaÃ§Ã£o obrigatÃ³ria no projeto.
- `npm audit` do lockfile sinalizou trÃªs vulnerabilidades altas preexistentes: `undici`, `vite` e `zod` (tambÃ©m hÃ¡ moderadas). NÃ£o foram atualizadas por estarem fora do escopo de autenticaÃ§Ã£o e exigirem alteraÃ§Ã£o de dependÃªncias; sÃ£o pendÃªncia para remediaÃ§Ã£o separada e impedem classificar a entrega como DONE sob o gate de seguranÃ§a do projeto.
- Signup/OTP real, template, SMTP, expiraÃ§Ã£o/tamanho do cÃ³digo e login autenticado nÃ£o foram testados porque nÃ£o houve envio de e-mail/conta real. NÃ£o houve acesso ou alteraÃ§Ã£o de dados de teste.

## PrÃ³ximos gates

1. UsuÃ¡rio revisar/homologar as cinco capturas do login R3.
2. ResponsÃ¡vel confirmar Auth/template/SMTP e parÃ¢metros OTP no dashboard Supabase TEST; propor mudanÃ§as antes de executÃ¡-las.
3. Aprovar previamente o escopo das trÃªs variÃ¡veis Preview TEST para a nova branch, sem copiar variÃ¡veis de produÃ§Ã£o.
4. Tratar vulnerabilidades altas do lockfile em tarefa compatÃ­vel; depois executar teste real de e-mail/OTP autorizado.
5. SÃ³ entÃ£o atualizar o contrato/estado da TASK-0125. Esta entrega nÃ£o autoriza push, deployment ou prÃ³xima tarefa.

## RPG2-003-R1 â€” refinamento visual do cadastro (30/11/2026)

- Painel de cadastro recebeu acabamento de pergaminho com moldura dourada, cabeÃ§alho angular azul/dourado, Ã­cones por campo, controles independentes para revelar cada senha e botÃ£o de cadastro angular. O fundo foi suavizado; personagens e logotipo foram reaproveitados sem alteraÃ§Ã£o. OTP e login mantiveram seus estilos anteriores.
- Arquivos R1: `apps/web/features/auth/registration-screen.tsx`, `apps/web/features/auth/registration-screen.module.css`, `apps/web/features/auth/registration-screen.test.tsx`. O teste cobre alternÃ¢ncia independente entre as duas senhas. AlteraÃ§Ãµes locais funcionais preexistentes em `auth-screen.tsx`, `auth-screen.test.tsx` e `lib/supabase/auth.ts` foram preservadas.
- Testes focados de cadastro/login: 15/15 PASS. ESLint direcionado, TypeScript de todos os workspaces e build Next PASS; gates de isolamento de Ã¡udio e assets PASS.
- Capturas Edge headless: `build/task-0125-registration-r1/` em 1920Ã—1080, 1280Ã—720, 768Ã—1024, 390Ã—844 e 320Ã—568, mais versÃµes mobile full-page. Nas cinco viewports: assets carregados, campos visÃ­veis/focÃ¡veis, link de login acessÃ­vel, sem erros no browser e sem overflow horizontal. Os dois celulares tÃªm scroll vertical; o tÃ­tulo foi ajustado no breakpoint estreito para evitar colisÃ£o com o Ã­cone.
- Rasters de referÃªncia nÃ£o estavam disponÃ­veis nos anexos/workspace; o refinamento seguiu a especificaÃ§Ã£o textual. O usuÃ¡rio aprovou visualmente R1 no pedido R2. Capturas usaram configuraÃ§Ã£o Supabase fictÃ­cia apenas no build local; nenhum request de Auth foi feito e o `.env.local` temporÃ¡rio foi removido.
- Nenhum cÃ³digo da HomeEntry/OTP/assets, Auth, dependÃªncias, Supabase ou Vercel remotos foi alterado. Sem push, commit, merge ou deployment. Os gates funcionais/security da TASK-0125 continuam pendentes.

## RPG2-003-R2 â€” confirmaÃ§Ã£o por e-mail OTP (30/11/2026)

- Passo OTP agora usa o painel aprovado de pergaminho/moldura dourada e cabeÃ§alho azul angular, com logotipo e viajantes oficiais, seis caixas visuais de cÃ³digo, aÃ§Ã£o dourada com Ã­cone, reenviar e voltar. Em 1280Ã—720 o logo foi reduzido no breakpoint de pouca altura para preservar separaÃ§Ã£o do cabeÃ§alho.
- Componente mantÃ©m um Ãºnico input real para teclado numÃ©rico, paste e `autocomplete="one-time-code"`; seis dÃ­gitos sÃ£o apresentados em slots ornamentais. Colagem de cÃ³digo completo remove espaÃ§os e nÃ£o envia o formulÃ¡rio; confirmaÃ§Ã£o requer botÃ£o. O contrato pÃºblico Supabase confirma Email OTP de seis dÃ­gitos ([guia](https://supabase.com/docs/guides/auth/auth-email-passwordless), [verifyOtp JS](https://supabase.com/docs/reference/javascript/auth-verifyotp)). ExpiraÃ§Ã£o permanece descrita sem prazo inventado.
- Fluxo de Supabase, sessÃ£o persistida/verificada, retorno para criaÃ§Ã£o/acesso, chamadas de resend e mensagens de erro mantidos. A prÃ©-validaÃ§Ã£o do campo exige seis dÃ­gitos. Retornar ao cadastro limpa o token, preserva o e-mail.
- Testes focados cadastro/login/OTP: 20/20 PASS (input/slots, paste, cÃ³digo incompleto e nÃ£o numÃ©rico, botÃ£o manual, verificaÃ§Ã£o pendente sem duplicaÃ§Ã£o, resend/limite e retorno). ESLint direcionado, TypeScript, build Next e gates de Ã¡udio/assets PASS. A suÃ­te completa nÃ£o foi repetida, conforme pedido.
- Capturas Edge headless em cinco dimensÃµes no diretÃ³rio `build/task-0125-registration-r2/`; telas vazias, preenchidas com `123456` fictÃ­cio e mobile full-page. Assets carregados, controles acessÃ­veis, seis slots, sem erro no browser ou overflow horizontal. Signup em cada viewport foi interceptado com fixture local; nenhum request Auth/e-mail real. Arquivo local `.env.local` fictÃ­cio removido.
- ReferÃªncias raster nÃ£o vieram com o anexo textual e nÃ£o foram localizadas no workspace; comparaÃ§Ã£o pixel a pixel indisponÃ­vel. NÃ£o se consultou config Auth do projeto nem se modificou Supabase. Sem Vercel, push, merge, deploy, dependÃªncias, R3 ou alteraÃ§Ã£o Ã s telas aprovadas.
- Estado: visualmente aprovado pelo usuÃ¡rio no pedido R3. LimitaÃ§Ã£o: seis dÃ­gitos baseiam-se na documentaÃ§Ã£o pÃºblica do Email OTP e testes existentes; nÃ£o houve leitura remota da configuraÃ§Ã£o especÃ­fica do projeto.

## RPG2-003-R3 â€” visual da tela de login (30/11/2026)

- Login redesenhado somente na variante signed-out de `AuthScreen`: cenÃ¡rio full-screen existente, logo e viajantes oficiais, painel pergaminho/dourado com cantos ornamentais, placa azul, envelope/cadeado, revelar/ocultar senha independente e CTA azul/dourado angular no padrÃ£o da home. Layout responsivo permite scroll em 320Ã—568 e mantÃ©m links recovery/cadastro acessÃ­veis.
- AlteraÃ§Ãµes de cÃ³digo R3 em `apps/web/features/auth/auth-screen.tsx`, `apps/web/features/auth/auth.module.css` e `apps/web/features/auth/auth-screen.test.tsx`. `signIn`, `getSession`, `getAuthenticatedUser`, storage/session check, `entryReturn`, recovery, registro e GuildInvitePreview permanecem existentes. Nenhuma alteraÃ§Ã£o nos arquivos R1/R2, no estado signed-in ou na chamada de Auth.
- Testes direcionados Auth/login + registro/OTP: 24/24 PASS; ESLint direcionado, TypeScript, build Next e gates de assets/Ã¡udio PASS. Captura Edge nas cinco dimensÃµes com quatro imagens carregadas, campos/link utilizÃ¡veis e password visibility verificada; zero erro de pÃ¡gina ou overflow horizontal. Screenshot login nÃ£o realizou submit nem chamadas Auth.
- Capturas em `build/task-0125-registration-r3/`; duas imagens mobile full-page. Imagens raster de referÃªncia R3 nÃ£o estavam acessÃ­veis; comparaÃ§Ã£o pixel a pixel indisponÃ­vel, implementaÃ§Ã£o seguiu a especificaÃ§Ã£o textual. ConfiguraÃ§Ã£o fictÃ­cia local removida apÃ³s o build.
- Supabase, Vercel, bancos, produÃ§Ã£o, contas, assets oficiais, dependÃªncias e lockfile intactos. Sem commit/push/merge/deployment; nenhum e-mail real e nenhum serviÃ§o adicional. R1/R2 permanecem aprovadas visualmente segundo a autorizaÃ§Ã£o R3. Estado R3: DONE tÃ©cnico local; aguarda homologaÃ§Ã£o visual do usuÃ¡rio. Nenhuma tarefa seguinte iniciada.

## RPG2-003-R4 â€” RecuperaÃ§Ã£o de senha (30/11/2026)

Escopo: tela de solicitaÃ§Ã£o redesenhada conforme o STYLE-LOCK, usando os assets existentes, painel/cabeÃ§alho aprovados e CTA dourado. Os passos de cÃ³digo e senha continuam com apresentaÃ§Ã£o bÃ¡sica existente enquanto nÃ£o houver referÃªncia aprovada. A tela signed-in de recuperaÃ§Ã£o por link continua aceita e agora a transiÃ§Ã£o para senha acompanha uma sessÃ£o Auth estabelecida apÃ³s o retorno.

Contrato: solicitaÃ§Ã£o via `resetPasswordForEmail(email, { redirectTo })`; confirmaÃ§Ã£o de cÃ³digo via `verifyOtp({ email, token, type: 'recovery' })`; antes de mostrar a senha, valida sessÃ£o SDK persistida, usuÃ¡rio autenticado nÃ£o anÃ´nimo e identidade igual Ã  sessÃ£o retornada. `updateUser({ password })` e saÃ­da seguem protegidos por sessÃ£o autenticada. Mensagens de solicitaÃ§Ã£o nÃ£o revelam se a conta existe; submit ocupado bloqueia duplicaÃ§Ã£o; erros nÃ£o registram e-mail, token ou senha.

O SDK instalado aceita `EmailOtpType: 'recovery'`. DocumentaÃ§Ã£o oficial: [resetPasswordForEmail](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail), [verifyOtp](https://supabase.com/docs/reference/javascript/auth-verifyotp), [templates de e-mail](https://supabase.com/docs/guides/auth/auth-email-templates). O template Recovery pode usar `{{ .Token }}` para enviar cÃ³digo; atualmente nÃ£o foi inspecionado nem alterado. AtÃ© R5 confirmar template e entrega, o cÃ³digo nÃ£o Ã© declarado funcional no remoto. O fallback de link permanece.

QA local: testes direcionados recovery/login/cadastro/OTP 31/31 PASS; ESLint direcionado PASS; TypeScript web PASS; build Next PASS; gates de Ã¡udio/assets PASS; `git diff --check` PASS. Playwright no build local com configuraÃ§Ã£o Supabase fictÃ­cia: capturas em `build/task-0125-registration-r4/` (`1920x1080.png`, `1280x720.png`, `768x1024.png`, `390x844.png`, `320x568.png`). Em cinco tamanhos os quatro assets oficiais carregaram, links e campo/CTA estavam visÃ­veis, sem erros JS ou overflow horizontal. Sem submit/Auth/e-mail real.

LimitaÃ§Ãµes: referÃªncias raster desktop/mobile nÃ£o estavam anexadas/disponÃ­veis. NÃ£o foi possÃ­vel validar entrega/OTP contra configuraÃ§Ã£o Supabase remota. Layout de OTP e senha nÃ£o homologado visualmente. ConfiguraÃ§Ã£o futura R5 deve conferir o template Reset Password/Recovery para `{{ .Token }}` (ou manter link), redirect allow-list de `/auth/recover`, SMTP nativo/limites e teste controlado de entrega. Nenhuma chamada remota de escrita, e-mail, SQL, migration ou leitura administrativa foi feita; Vercel/produÃ§Ã£o nÃ£o alterados; dependÃªncias/lockfile intactos; sem commit/push/merge/deploy. Home e telas R1/R2/R3 preservadas.

STATUS R4: DONE tÃ©cnico local. Aguardando homologaÃ§Ã£o visual desta tela e gates globais pendentes da TASK-0125 (incluindo leitura de configuraÃ§Ã£o Auth e vulnerabilidades preexistentes de R6). R5 nÃ£o iniciada.

## RPG2-003-R4-AB â€” FinalizaÃ§Ã£o visual de cÃ³digo e nova senha (30/11/2026)

**Status R4-AB: DONE tÃ©cnico local; aguardando homologaÃ§Ã£o visual.** Foram finalizadas as telas complementares R4-A Confirmar CÃ³digo e R4-B Nova Senha. R4 solicitaÃ§Ã£o nÃ£o teve seu markup ou estilo alterado nesta etapa.

R4-A reutiliza o shell/parchment e os estilos de OTP de `registration-screen.module.css` aprovados em R2: seis slots ornamentais, um input acessÃ­vel `autocomplete=one-time-code`/teclado numÃ©rico, colagem normalizada, estado de foco, submissÃ£o manual, erros, progresso, reenviar e voltar preservando o e-mail. Reenvio usa novamente `resetPasswordForEmail`, sem burlar limites ou permitir concorrÃªncia duplicada.

R4-B reutiliza os campos e controles visibilidade da R1: nova senha e confirmaÃ§Ã£o tÃªm alternÃ¢ncia independente; mensagem expÃµe apenas o requisito local jÃ¡ aplicado pela tela (mÃ­nimo 8 caracteres), sem impor letras/nÃºmeros/sÃ­mbolos sugeridos pela referÃªncia. A senha sÃ³ Ã© atualizada apÃ³s sessÃ£o vÃ¡lida do fluxo recovery; sucesso encerra a sessÃ£o via signOut, confirma conclusÃ£o e oferece retorno ao login. Recovery por link legado continua suportado.

QA local: 37/37 testes focados em recovery, login e cadastro/OTP PASS; ESLint direcionado PASS; TypeScript web PASS; build Next PASS; gates de Ã¡udio/assets PASS; Prettier e `git diff --check` PASS. Dez capturas Playwright em `build/task-0125-registration-r4a/` e `build/task-0125-registration-r4b/`, uma por cada resoluÃ§Ã£o 1920Ã—1080, 1280Ã—720, 768Ã—1024, 390Ã—844 e 320Ã—568. Quatro assets oficiais carregados em cada tamanho, tÃ­tulos/campos/botÃµes/links acessÃ­veis, sem erros JS ou overflow horizontal; mobile permite scroll vertical. Capturas feitas com fixture visual local, sem sessÃ£o Auth, chamada Supabase ou e-mail.

Arquivos R4-AB: `apps/web/features/auth/recovery-screen.tsx`, novo `apps/web/features/auth/recovery-stage-screen.tsx`, `apps/web/features/auth/recovery-screen.test.tsx` e adiÃ§Ãµes isoladas em `apps/web/features/auth/registration-screen.module.css`. Nenhuma mudanÃ§a nas telas R1/R2/R3 ou no request visual R4; home e assets oficiais preservados.

As quatro referÃªncias raster aprovadas mencionadas no pedido nÃ£o estavam acessÃ­veis neste workspace/anexo; composiÃ§Ã£o seguiu o texto e estilos locais aprovados, sem comparaÃ§Ã£o pixel a pixel. A polÃ­tica remota de senha nÃ£o foi inspecionada; mantÃ©m-se apenas o mÃ­nimo de 8 caracteres que jÃ¡ era aplicado pela tela, sem regras adicionais. Template Recovery Supabase continua nÃ£o inspecionado nem alterado; OTP de e-mail segue dependendo da configuraÃ§Ã£o/teste futuro R5. Nenhuma alteraÃ§Ã£o remota, e-mail, SQL/migration, Vercel, dependÃªncia, commit, push, merge ou deploy. Arquivo de fixture temporÃ¡rio foi removido e a rota `/auth/recover` original foi restaurada. Aguardar homologaÃ§Ã£o; R5 nÃ£o iniciada.
## RPG2-003-R5 â€” Supabase Auth e e-mail TEST (30/11/2026)

**Status: ENCERRADA com limitaÃ§Ã£o aceita pelo usuÃ¡rio.** O painel requer SMTP personalizado para editar templates; conforme decisÃ£o do usuÃ¡rio, nenhum SMTP serÃ¡ contratado. A integraÃ§Ã£o confirma o projeto TEST (`rpgjovemcristao-test`, ref `wkdvdzfkbwvhyjmamrsg`, organizaÃ§Ã£o `xwyyrzctzharutyqysch`, regiÃ£o `sa-east-1`, `ACTIVE_HEALTHY`) e sua URL `https://wkdvdzfkbwvhyjmamrsg.supabase.co`. Nenhuma ferramenta disponÃ­vel nesta sessÃ£o permite ler ou editar Auth config/templates. NÃ£o houve acesso ao painel administrativo, uso de SQL no schema Auth, mudanÃ§a remota ou envio.

Docs oficiais Supabase atuais: signup OTP usa `{{ .Token }}` com `verifyOtp` tipo `email`; recovery usa `resetPasswordForEmail` e OTP tipo `recovery`. VersÃ£o declarada do SDK: `@supabase/supabase-js` 2.117.2. Comprimento/validade OTP, limites reais, polÃ­tica de senha, confirmaÃ§Ã£o obrigatÃ³ria, signup/anÃ´nimos, URLs, serviÃ§o SMTP e templates efetivos deste projeto estÃ£o **nÃ£o verificados**. Os seis slots das telas nÃ£o foram conferidos com a configuraÃ§Ã£o remota.

O Supabase documenta que o serviÃ§o nativo hospedado sÃ³ envia para e-mails membros da equipe/organizaÃ§Ã£o. EndereÃ§os externos falham com `email_address_not_authorized`; a cota horÃ¡ria Ã© dinÃ¢mica e compartilhada no projeto, e o serviÃ§o nÃ£o tem SLA. Cooldown padrÃ£o documentado de envio signup/recovery/OTP Ã© 60 segundos, configurÃ¡vel. Nenhum teste real foi enviado; nÃ£o alegar entrega. NÃ£o foi incorrido custo.

Encerramento aceito: o Dashboard bloqueia a ediÃ§Ã£o de templates sem SMTP personalizado. O usuÃ¡rio determinou manter custo zero e e-mail nativo, sem contratar SMTP. A proposta de ediÃ§Ã£o/teste real descrita historicamente abaixo fica cancelada; nenhum template serÃ¡ alterado nem e-mail enviado nesta fase.

R5 encerrada sem alteraÃ§Ãµes remotas. As variÃ¡veis Preview e publicaÃ§Ã£o TEST pertencem Ã  autorizaÃ§Ã£o futura R7. Nenhum acesso admin, revisÃ£o independente, envio ou custo foi realizado.
### Texto dos templates aprovado no contrato R5

**Confirm signup â€” assunto:** RPG Jovem CristÃ£o â€” Confirme seu cadastro

**Mensagem:**

Bem-vindo ao RPG Jovem CristÃ£o!

Sua Jornada BÃ­blica estÃ¡ prestes a comeÃ§ar.

Utilize o cÃ³digo abaixo para confirmar seu endereÃ§o de e-mail dentro do jogo:

{{ .Token }}

O cÃ³digo possui validade limitada. NÃ£o compartilhe este cÃ³digo com outras pessoas.

Caso vocÃª nÃ£o tenha solicitado este cadastro, ignore esta mensagem.

RPG Jovem CristÃ£o

**Recovery â€” assunto:** RPG Jovem CristÃ£o â€” RecuperaÃ§Ã£o de senha

**Mensagem:**

Recebemos uma solicitaÃ§Ã£o de recuperaÃ§Ã£o de senha para sua conta.

Utilize o cÃ³digo abaixo dentro do RPG Jovem CristÃ£o:

{{ .Token }}

O cÃ³digo possui validade limitada e deve ser utilizado somente por vocÃª.

Caso nÃ£o tenha solicitado a recuperaÃ§Ã£o de senha, ignore esta mensagem.

RPG Jovem CristÃ£o

## RPG2-003-R6-FINAL â€” Compatibilidade temporÃ¡ria por link e seguranÃ§a (30/11/2026)

**Status: DONE tÃ©cnico local.** O modo LINK fica padrÃ£o por causa do limite aceito do SMTP nativo: o Dashboard impede ediÃ§Ã£o dos templates sem SMTP personalizado; o usuÃ¡rio determinou custo zero, serviÃ§o nativo e que R5 fosse encerrada com essa limitaÃ§Ã£o. NÃ£o configuramos SMTP, nÃ£o alteramos Supabase e nÃ£o enviamos e-mails. LINK nÃ£o equivale a recebimento/uso real validado.

### ImplementaÃ§Ã£o

- `NEXT_PUBLIC_AUTH_EMAIL_FLOW` seleciona `otp` somente pelo valor explÃ­cito `otp`; ausÃªncia/outro valor mantÃ©m `link`. Adicionado ao `.env.example` sem valor secreto.
- Cadastro solicita `signUp` com redirect de confirmaÃ§Ã£o e mostra a instruÃ§Ã£o para abrir o link; nÃ£o exibe campo OTP no modo LINK. Reenvio solicita link. Recovery usa `resetPasswordForEmail`, CTA â€œEnviar Linkâ€ e etapa de espera sem input de cÃ³digo.
- Rota `/auth/callback` aceita o fragmento de confirmaÃ§Ã£o Supabase, conforme o fluxo implÃ­cito default do SDK. Um query code PKCE nÃ£o Ã© aceito porque PKCE nÃ£o foi habilitado no client. SÃ³ roteia apÃ³s SDK persistir sessÃ£o, validar usuÃ¡rio/identidade confirmada, nÃ£o-anÃ´nima, armazenamento e destino interno fixo/safe. Erro permanece genÃ©rico. Fluxos OTP existentes e testes ficam disponÃ­veis sem alteraÃ§Ã£o de contrato para futura ativaÃ§Ã£o.
- E2E estÃ¡vel cobre cadastro/recovery nas variantes desktop/mobile e regressÃ£o da entrada/convite sem sessÃ£o. Um E2E separado simulando a troca completa do link pelo SDK foi inconclusivo por limitaÃ§Ãµes da fixture; nÃ£o Ã© PASS, foi removido da suÃ­te estÃ¡vel e nÃ£o serÃ¡ repetido. Unidade do callback cobre sessÃ£o, confirmaÃ§Ã£o e destino. NÃ£o houve conta/e-mail real.

### DependÃªncias e advisories

A auditoria da baseline `d46b0b6` via lockfile identificou **3 altas** e **13 moderadas**, 16 total. `npm audit --omit=dev` na baseline identificou 1 alta de produÃ§Ã£o: Zod; undici/Vite eram dependÃªncias de desenvolvimento.

| Pacote | Antes â†’ atual | Advisory(s) alto(s) na baseline | Resultado |
| --- | --- | --- | --- |
| `undici` (transitivo de jsdom) | 8.10.2 â†’ 8.14.0 | GHSA-4qv8-2p9j-2685, GHSA-f72v-6w45-q472, GHSA-xjj6-f33q-929c, GHSA-4w7w-5xrc-9h26, GHSA-2m5v-pch6-74hx, GHSA-qrxm-fqhp-jwvm, GHSA-9fm3-97px-rjf6, GHSA-55wc-3pg8-jfw6 | Sem alta/crÃ­tica na auditoria atual |
| `vite` (dev) | 7.3.6 â†’ 7.3.8 | GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-587h-7wmj-h5pm | Sem alta/crÃ­tica; inclui patches atÃ© 7.3.8 |
| `zod` (prod) | 4.6.5 â†’ 4.6.7 | GHSA-mrhx-c7xc-m3w5 | Sem vulnerabilidade atual conhecida na auditoria |

Vite 7.3.8 tambÃ©m inclui patch do advisory crÃ­tico GHSA-p4f5-76q4-ffq7 (RCE no servidor de desenvolvimento); baseline 7.3.6 estava afetada. [Advisory undici](https://github.com/nodejs/undici/security/advisories/GHSA-2m5v-pch6-74hx), [Vite](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7), [Zod](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). AtualizaÃ§Ãµes foram patch/minor compatÃ­veis, sem `--force`.

Auditoria atual: `npm audit` mostra 0 altas, 0 crÃ­ticas e 13 moderadas (cadeia de desenvolvimento); `npm audit --omit=dev` encontrou 0 vulnerabilidades. Portanto as trÃªs altas especÃ­ficas foram remediadas; moderadas de dev permanecem reportadas sem gate desativado.

### ValidaÃ§Ã£o e limites

- Testes direcionados de auth: 44/44 PASS; suÃ­te completa depois da remediaÃ§Ã£o: 1.346 PASS e 74 SKIP prÃ©-existentes (registrada na execuÃ§Ã£o R6; workers limitados a 2).
- E2E estÃ¡vel: 10/10 PASS (desktop/mobile); checkout visual LINK e regressÃµes de entrada/convite. O E2E adicional do retorno SDK permanece INCONCLUSIVO, nÃ£o PASS.
- ESLint global PASS; Prettier direcionado PASS. TypeScript, build Next, gates de isolamento de Ã¡udio/assets e RSC PASS; `git diff --check` PASS. SuÃ­te completa apÃ³s remediaÃ§Ã£o: 193 arquivos PASS, 7 SKIP prÃ©-existentes; 1.346 PASS, 74 SKIP.
- Capturas geradas: `build/task-0125-registration-r6/signup-link-desktop.png`, `signup-link-mobile.png`, `recovery-link-desktop.png`, `recovery-link-mobile.png`.
- Arquivos de implementaÃ§Ã£o do R6: `apps/web/.env.example`, `apps/web/app/providers.tsx`, `apps/web/features/auth/registration-screen.tsx`, `apps/web/features/auth/recovery-screen.tsx`, `apps/web/features/auth/recovery-stage-screen.tsx`, novo `apps/web/features/auth/auth-link-callback-screen.tsx`, `apps/web/lib/supabase/auth-email-flow.ts`, `auth-return.ts`, `auth.ts`; dependÃªncias em `package.json`, `packages/database/package.json`, `package-lock.json`; testes unitÃ¡rios/E2E correspondentes e ajustes de seletores de `tests/e2e/supabase-auth.spec.ts`. Trabalho local preexistente em telas aprovadas foi preservado. Home/aprovados, assets oficiais e funcionalidades de gameplay/economia enumeradas no contrato nÃ£o foram alterados.
- Recebimento e utilizaÃ§Ã£o de links reais continuam pendentes. Redirect allow-list/template real tambÃ©m nÃ£o foi inspecionada; antes da publicaÃ§Ã£o TEST, confirmar no Dashboard que o redirect `/auth/callback` estÃ¡ permitido e que o template nativo efetivamente retorna o fragmento implÃ­cito esperado. Se o template retornar query code PKCE, a implementaÃ§Ã£o atual vai rejeitar o callback atÃ© compatibilizaÃ§Ã£o autorizada. Supabase/Vercel remoto e produÃ§Ã£o intactos; zero custo adicional; sem commit/push/merge/deployment.

ProntidÃ£o: cÃ³digo local de R6 concluÃ­do; aguardar autorizaÃ§Ã£o especÃ­fica para RPG2-003-R7. O R7 deve verificar variÃ¡veis Preview e executar a publicaÃ§Ã£o TEST conforme autorizaÃ§Ã£o prÃ³pria, sem presumir aprovaÃ§Ã£o real do e-mail.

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