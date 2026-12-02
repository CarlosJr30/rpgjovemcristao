# Checklist de validação do projeto

Atualização específica da TASK-0073. Registros antigos permanecem nas tarefas e relatórios correspondentes; esta lista não aprova gates humanos ou remotos anteriores.

| Critério | Estado / evidência |
| --- | --- |
| Mobile como prioridade; leitura sem truncamento | PASS técnico/visual no build de produção local, inclusive texto200% |
| Intro curta da Serpente e tutorial opcional de duas etapas | PASS; introdução/HUD separados e instruções disponíveis na pausa |
| Pontos numerados e painel contextual acessível | PASS; foco, Escape, Tab, respostas parciais e recompensa idempotente |
| Câmera, swipe e buffer da TASK-0066 | PASS; fontes/loop idênticos, regressão swipe/touch/colisões/vitória/derrota |
| Matriz de onze dimensões / Android e WebKit | PASS emulado;352capturas antes/depois, sem teste físico |
| Lint / typecheck / build | PASS no build final da TASK-0073 |
| Unitários / E2E |443unit PASS;108E2E distintos PASS,12rechecks adicionais PASS;1skip desktop do caso exclusivo mobile Arena |
| Segurança, assets, saves, Auth e banco | Sem alterações de domínio/banco; integridade protegida PASS |
| Avatar HD / Body-Fit | 54 identidades preservadas; nenhum gate Body-Fit humano/runtime promovido |
| Chat | Integrado externamente pelo PR#1; regressão UI com fixtures, aceite real de duas contas da TASK-0072B permanece pendente |
| Oito áudios restritos / DEV | Build bloqueia distribuição; confirmar oito 404 e rotas DEV em produção |
| Commit / push / SHA remoto / Vercel READY | Pendente dos gates finais; usar projeto existente e um deployment automático |
| Produção / POCO X7 | Validação pública após deploy; teste físico cabe ao usuário |

Decisões: privilegiar área útil do gameplay; manter informações críticas completas; usar seleção por toque e leitura em painel dedicado para enigmas; publicar após gates; distinguir emulação, DEPLOY_COMPLETE e PHYSICAL_QA_APPROVED.

## RPG2-007C — Acampamento Principal (2026-12-02)

| Critério | Estado / evidência |
| --- | --- |
| Contrato TASK-0129 | Aceite visual e funcional manual aprovado; gates CI e Preview em andamento |
| Cenas desktop/mobile RPG2-007B | Integradas nas dimensões originais; hashes preservados |
| Viajante V3 e HUD | Smoke local autenticado observado com dados reais; nenhuma escrita de conta |
| Destinos e atalhos | Missões, guilda, loja, arena, mapa, perfil e mochila; loja/gestão de equipamentos respeitam os gates existentes |
| Lint / tipos / teste focado | PASS; ESLint direcionado, TypeScript web e `main-camp.test.tsx` 1/1 |
| Visual desktop/mobile | Inspecionado em 1872×1080 e 400×872; aprovado pelo usuário em 2026-12-02 |
| Publicação | Autorizada exclusivamente em Vercel TEST após aprovação dos gates CI |

## RPG2-007C e RPG2-008C

| Critério | Estado / evidência |
| --- | --- |
| RPG2-007C / TASK-0129 | DONE; usuário confirmou login e entrada autenticada no Preview TEST; CI 46820838683 4/4 gates; SHA e4975185c7d87591e2bc25365f7aa3b4400b7b3b; deployment dpl_2n2662gaSpi1BUXZvreq67fEZJjy READY |
| RPG2-008C / TASK-0130 | DONE; user authenticated and approved the Vercel TEST Preview; CI 46836440143 four gates PASS on SHA f16f8065628603c1824b7ded9a3755c2ceb5538e |

| RPG2-008C R2 ? HUD/labels/assets | ESLint direcionado, TypeScript e `git diff --check` PASS; PNGs aprovados usados com texto acess?vel sem duplica??o visual; smoke visual manual desktop/mobile pendente no servidor local |
| RPG2-008C R3 | ESLint direcionado, TypeScript, git diff --check e HTTP 200 em /journey. Conferência do autor no Chrome desktop e mobile emulado. Homologação visual do usuário pendente. |

| RPG2-008C R3 approval | User approved the Preview. TASK-0130 DONE; awaiting artistic approval of the Biblical Journey Map before RPG2-009. |

| TASK-0130 first CI SHA 29d9d28d | Two PostgreSQL gates PASS; app test and RSC gates FAIL; focused regression fixes pass locally. RSC had one WebKit page error in continue transport (1/24), no HTTP 403; Preview skipped. Awaiting corrected SHA gates. |

| TASK-0130 SHA 14ef7896 | App tests/lint/types/build and both PostgreSQL gates PASS; 24/24 RSC matrix scenarios PASS. UI mobile check failed on assertions for old Shell modal; updated targeted gate for approved camp menu and kept Shop/Equipment 403 assertions. Final SHA CI pending. |

| RPG2-008C FINAL / TASK-0130 | SHA f16f8065628603c1824b7ded9a3755c2ceb5538e; CI run 46836440143 four gates PASS; Vercel TEST deployment dpl_7c6H8dq94cdq3x2nRNtiEvMxvbCE READY; /journey HTTP 200; authenticated camp confirmation pending. |

| RPG2-008-CLOSE / TASK-0130 | DONE; authenticated user homologation approved; SHA f16f8065628603c1824b7ded9a3755c2ceb5538e; CI 46836440143 four gates PASS; Vercel TEST dpl_7c6H8dq94cdq3x2nRNtiEvMxvbCE READY. RPG2-009 awaits artistic approval of the Biblical Journey Map. |

## RPG2-009C / TASK-0131 — Mapa da Jornada Bíblica (2026-12-02)

| Critério | Estado / evidência |
| --- | --- |
| Catálogo e progressão | IDs, nomes e ordem oficiais de `WORLDS`; `useStoryProgress` e retomada existentes; cinco histórias de Origens preservadas; mundos vazios em preparação; sem progresso fictício. |
| Assets aprovados | Manifesto R2 e integridade 5/5 verificados; auditoria R1 reutilizada; todos os nove PNGs runtime retornam HTTP 200. |
| Navegação e acessibilidade | Nove seletores acessíveis com estados derivados de dados; teste focado `story.test.tsx` 7/7 PASS; rota `/journey/worlds` carregada localmente. |
| ESLint / TypeScript / diff | ESLint direcionado PASS; TypeScript web PASS; `git diff --check` PASS (avisos informativos LF/CRLF). |
| Visual desktop/mobile | Conferidos no Chrome local; capturas `artifacts/TASK-0131/map-desktop.png` e `map-mobile.png`; URL `http://127.0.0.1:3000/journey/worlds`. Homologação do usuário pendente. |
| Estado/publicação | TASK-0131 ACTIVE aguardando aceite visual; sem commit, push ou deployment. Sem mudanças em Supabase, main, produção, autenticação ou permissões. |
| Revisão R1 | VALIDATING. Cena imersiva com nove seletores, viajante V3 e pergaminho. ESLint, TypeScript e dois testes focados passaram. Chrome desktop 1440 × 900 e mobile 390 × 844 com conta sintética local. Capturas map-r1-desktop.png e map-r1-mobile.png em artifacts/TASK-0131. Aguardando homologação visual. |
