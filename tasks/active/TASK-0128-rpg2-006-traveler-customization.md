# TASK-0128 â€” RPG2-006 Viajante: personalizaÃ§Ã£o oficial
ID: TASK-0128
TITLE: Substituir a tela antiga por personalizaÃ§Ã£o visual com os assets RPG2-006
OBJECTIVE: Entregar a etapa de personalizaÃ§Ã£o apÃ³s a seleÃ§Ã£o masculina/feminina, refletindo e persistindo nome, sexo, rosto e cabelo no viajante canÃ´nico.
PRIORITY: P1 High
STATUS: VALIDATING
SCOPE: `apps/web/features/journey/screens/create.tsx`, novo CSS isolado da personalizaÃ§Ã£o, `OfficialTravelerPortrait`, mapeamento de identidade visual, `registerTraveler`/AvatarConfig, cÃ³pias exatas dos PNGs RPG2-006 aprovados para os assets web, testes focados, servidor local, tarefa e memÃ³ria.
OUT_OF_SCOPE: Auth flow, remote schema/migrations/data, gameplay, economy, optional clothing/skin controls, old/new unrelated assets, production, remote Supabase and 3D models.
DEPENDENCIES: SeleÃ§Ã£o RPG2-005 existente; pacote local `dev-assets/rpg2-006/RPG2-006-ASSETS-REVIEW` com 18 combinaÃ§Ãµes; persistÃªncia canÃ´nica `registerTraveler` e `AvatarConfig`.
ASSIGNED_AGENT: Codex (Luna Low)
REQUIRED_CONTEXT: `AGENTS.md`, `.agent/GLOBAL_CONTEXT.md`, `.agent/memory/CURRENT_STATE.md`, `.agent/RULES.md`, `.agent/SECURITY.md`, `TASK-0127`, `docs/game-design/CHARACTER-SYSTEM.md`, `dev-assets/rpg2-006/RPG2-006-ASSETS-REVIEW/README.md` e `manifest.json`, componentes de seleÃ§Ã£o/personalizaÃ§Ã£o/avatar e repositÃ³rio canÃ´nico.
SECURITY_CONSIDERATIONS: Manter a verificaÃ§Ã£o de sessÃ£o/ownership em `registerTraveler`; gravar somente via persistÃªncia canÃ´nica existente. Valores de rosto/cabelo limitados a 1â€“3 e sexo a male/female. NÃ£o ler ou alterar tabelas remotas, credenciais, Auth ou Supabase TEST.
ACCEPTANCE_CRITERIA:
- Tela de personalizaÃ§Ã£o substitui integralmente a tela antiga, sem Shell/menu/cabeÃ§alho/rodapÃ© legados.
- CenÃ¡rio, logo, cabeÃ§alho azul/dourado, painel de pergaminho, botÃ£o `Iniciar Jornada` e link `Voltar` estÃ£o presentes e responsivos.
- A identidade masculino/feminino da etapa anterior Ã© mantida; viajante oficial aparece em corpo inteiro.
- Nome, 3 rostos e 3 cabelos sÃ£o selecionÃ¡veis; miniaturas usam imagens reais e a prÃ©via muda imediatamente para a combinaÃ§Ã£o correspondente das 18 opÃ§Ãµes aprovadas.
- Nenhuma opÃ§Ã£o antiga de roupa ou tom de pele aparece na tela.
- `registerTraveler` persiste nome, `avatar.gender`, `avatar.face`, `avatar.hair` e aparÃªncia compatÃ­vel na estrutura existente; sem duplicar viajante nem alterar dados/progresso existentes.
- Entrada direta sem seleÃ§Ã£o vÃ¡lida ainda retorna Ã  seleÃ§Ã£o; conta com viajante existente continua entrando no jogo sem reiniciar criaÃ§Ã£o.
- Desktop/mobile approved by the user; no remote Supabase or production changes.
TEST_PLAN:
- Testes focados para atualizaÃ§Ã£o da prÃ©via ao trocar rosto/cabelo, argumento persistido no mecanismo canÃ´nico e criaÃ§Ã£o masculina/feminina; reaproveitar testes vÃ¡lidos sem repetir suÃ­tes.
- Self-review das 18 fontes e hashes, sem transformar/ampliar os PNGs.
- Confirmar servidor local e rota `/journey/create?gender=male` ou `female`; usuÃ¡rio farÃ¡ homologaÃ§Ã£o visual/funcional manual.
DEFINITION_OF_DONE: Flow replaced and choices reflected/persisted; visual approval recorded; CI passed; Preview TEST deployed and routes checked; task and memory updated. Production unchanged; 3D models not declared complete.

## Checklist
- [x] Copiar para `public` sem modificar os assets 16 recortes de avaliaÃ§Ã£o; reutilizar os dois originais ASSET-007 para face 1/cabelo 1 (manifesto de 18, cÃ³pias verificadas por SHA-256).
- [x] Trocar a tela antiga por fluxo RPG2-006 independente do Shell.
- [x] Atualizar prÃ©via com miniaturas reais e seleÃ§Ã£o dourada.
- [x] Persistir sexo, rosto e cabelo por `registerTraveler`/`AvatarConfig` existente, sem alterar schema ou Supabase remoto.
- [x] Executar os quatro testes focados do fluxo; ESLint direcionado passou.
- [x] Confirmar `http://127.0.0.1:3000/journey/create?gender=male` no servidor de desenvolvimento local (HTTP 200).
- [x] Definitive visual/functional approval of RPG2-006-R4 recorded on 2026-12-02.
- [x] Registrar resultado em memÃ³ria; manter TASK-0126 pendente de 3D.

- [ ] Commit/push only to development branch `codex/rpg2-004-official-travelers`; wait for mandatory CI gates.
- [ ] Confirm TEST Preview vars and redirect requirement without exposing values; publish only to Vercel TEST after CI and smoke-test both customization routes.
VALIDATION_RESULT: Five previously approved focused tests reused, not repeated locally. R4 inspected on desktop/mobile and approved by the user on 2026-12-02. Canonical registerTraveler/AvatarConfig persistence retained; no migration or remote write. git diff --check passed before this release record; additional local checks limited to the diff. CI, Preview TEST and remote smoke await release.

## RPG2-006-R2 â€” atualizaÃ§Ã£o de assets e acabamento

Mantido `STATUS: VALIDATING`; seleÃ§Ã£o da fonte final aguarda homologaÃ§Ã£o manual desktop/mobile. Lido README/manifest do pacote `dev-assets/rpg2-006-v2/RPG2-006-ASSETS-V2`: pacote parcial, IDs estÃ¡veis, 2 originais HD, 6 candidatos nativos 512Ã—768, 10 fallbacks anteriores 256Ã—384, RGBA e miniaturas 160Ã—160. Os seis candidatos foram comparados visualmente nos previews e sÃ£o usados somente nas combinaÃ§Ãµes marcadas como `new-art-candidate`; os originais ASSET-007 e as dez variantes anteriores foram preservados. Miniaturas dedicadas substituem os recortes de corpo inteiro. RÃ³tulos agora sÃ£o: masculino `Original`, `Penteado lateral`, `Ondulado volumoso`; feminino `Longo e ondulado`, `Meio-preso`, `TranÃ§a lateral`. A prÃ©via mantÃ©m proporÃ§Ã£o por `object-fit: contain`; faixa prÃ³pria para nome/nÃ­vel evita que pÃ©s cubram a legenda.

ValidaÃ§Ã£o RPG2-R2: 18 combinaÃ§Ãµes verificadas quanto a hash de pacote, dimensÃ£o, RGBA, caminho resolvido e miniatura; cÃ³pias dos 6 candidatos conferidas por SHA-256; fallback anterior conferido contra seu manifesto; originais referenciados sem alteraÃ§Ã£o. Comp composiÃ§Ã£o temporÃ¡ria em fundo branco e azul escuro do candidato masculino face 3/cabelo 3 nÃ£o mostrou halo branco perceptÃ­vel; inspeÃ§Ã£o aprofundada das bordas dos demais candidatos permanece pendente. Teste focado da personalizaÃ§Ã£o: 4/4 passed. ESLint direcionado passou. Servidor local `next dev` responde HTTP 200 para pÃ¡gina, candidato, miniatura e fallback em `http://127.0.0.1:3000/journey/create?gender=male`. Sem deployment, Supabase remoto, gameplay ou produÃ§Ã£o.


## RPG2-006-R3 — atualização visual V3

Implementados os 18 PNGs V3 na nova árvore `public/assets/journey/rpg2-006-v3/full`; fontes originais V3 mantidas byte a byte e versões R1/R2 preservadas em seus caminhos. Os nomes `{gender}_face{1-3}_hair{1-3}.png` mais `CODEX-CONTEXTO-RPG2-006-V3.txt` definem o mapeamento; o pacote não inclui README.md nem manifest.json. Todas as fontes verificadas como RGBA 512×768 com transparência e SHA-256 da cópia igual ao original. Para altura consistente, a prévia usa escala CSS uniforme derivada do bbox alpha detectado; proporção e pixels do PNG não são alterados, e o alinhamento da base fica comum. Foram geradas 18 miniaturas transparentes 160×160 a partir de recortes 360×360 da região superior, reduzidos sem ampliação; uma amostra masculina e uma feminina foram revistas sobre claro/escuro. Cenário menos escurecido e moldura dourada dupla com filete interno.

Validação R3: teste focado da tela 5/5; ESLint direcionado passou. Smoke local: rotas masculina/feminina e 36 URLs de PNG retornaram HTTP 200. Sem mudanças de autenticação, persistência, gameplay, Supabase remoto, Vercel ou produção. Homologação visual desktop/mobile ainda aguarda o usuário; pacote sem manifesto e ausência de inspeção manual das 18 combinações renderizadas permanecem ressalvas de qualidade.

## RPG2-006-R4 - visible-area alignment

Status: visually approved by the user on 2026-12-02. Browser inspection on desktop and narrow viewport covered both genders and face/hair changes. The image is absolutely positioned in the portrait area, centered horizontally and scaled uniformly using each PNG alpha bounding box; clipping affects transparent canvas margins only. The portrait height is reserved separately from the name/level caption and feet remain above that caption. Height is normalized for all 18 PNGs; thumbnails use a small top-anchored CSS zoom. No PNG, persistence, or gameplay changes; functional tests were not repeated. Local routes were previously available at `/journey/create?gender=male|female`.

## RPG2-006-FINAL - release authorized for TEST

The user gave definitive visual/functional approval on 2026-12-02. Preserve all 18 V3 PNG combinations and 18 thumbnails without editing them; keep the prior R1/R2 directories. Alpha-based centering, consistent scale/height, a portrait area separate from the name/level caption, and feet above that caption remain approved. Canonical persistence of gender, name, face and hair remains; no migration, remote write or reset.

Release scope: development branch `codex/rpg2-004-official-travelers` and Vercel TEST project only; `main` and production are excluded. Do not repeat the five previously approved focused tests locally. Mandatory CI runs the gates; after they pass, smoke-test Preview TEST routes `/journey/create?gender=male` and `female`. Confirm Preview variable names/targets and TEST redirects without revealing values. Do not change remote Supabase. RPG2-004B-F real 3D remains pending; RPG2-007 is not started.
