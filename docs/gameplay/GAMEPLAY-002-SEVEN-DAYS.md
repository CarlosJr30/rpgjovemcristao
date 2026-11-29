# GAMEPLAY-002 — Mecânicas de exploração dos sete dias

**Projeto:** RPG Jovem Cristão  
**Branch de referência:** `codex/gameplay-001-immersive-creation`  
**Base de referência:** `38d7862f61128e77d4a9e8d2c979e52c28936f02`  
**Status:** especificação para implementação; nenhuma mecânica deste documento foi implementada nesta etapa.

## Objetivo e princípios

Dar a cada dia uma ação de exploração reconhecível e distinta. O jogador observa e testemunha a obra de Deus; não a causa, controla ou recebe crédito por ela. As mecânicas são microexperiências locais sobre as cenas atuais, não novos requisitos para o progresso oficial.

- Reutilizar os sete cenários e os nove marcos existentes. Não adicionar nem renomear IDs.
- Manter exploração, desafio bíblico e checkpoint como etapas distintas. Visitar um marco ou assistir a um efeito visual nunca conclui um dia oficialmente.
- Preservar os requisitos atuais para abrir o desafio, as tentativas, gabaritos, RPCs e confirmação de checkpoint no servidor.
- Não persistir descobertas em banco. Estados de observação podem ser locais à sessão; recarregar a página não deve afetar o progresso oficial.
- Usar animações curtas, não bloqueantes, responsivas e compatíveis com `prefers-reduced-motion` e com o fallback 2D/WebGL existente.

## Mecânicas propostas

| Dia e mecânica principal | Ação do jogador | Feedback visual | Fim da microexperiência local |
|---|---|---|---|
| **1 — Luz e trevas: observar o limiar** | Percorrer a área entre zonas escuras e iluminadas e aproximar-se do `Marco da luz` para observar/rever a revelação já existente. O jogador não ativa nem cria a luz. | O contraste do cenário conduz o olhar; a cinemática existente apresenta a luz sem exigir comando de criação. Texto breve pode contextualizar Gênesis 1:3–5. | A revelação termina ou o jogador deixa a área. O marco atual continua sendo a interação narrativa; nenhum marco ou checkpoint adicional. |
| **2 — Firmamento: descobrir a separação** | Caminhar entre a margem e o ponto de observação do `Marco do céu`; observar a composição das águas e da expansão a partir da perspectiva da cena. | Camadas de água, céu e expansão já representadas tornam-se legíveis por uma transição visual suave ou pela cinemática atual do marco. Rótulo breve: “Observe o firmamento”. | A apresentação visual existente termina. A exploração não permite mover águas nem alterar o cenário. |
| **3 — Terra e vegetação: percorrer três ambientes** | Visitar na ordem que preferir os marcos atuais `Terra`, `Mares` e `Vegetação`, percebendo a diferença entre solo, águas reunidas e plantas. | Cada marco realça por poucos segundos o elemento correspondente que já existe no cenário. Um contador apenas informativo pode indicar quantos dos três marcos foram vistos. | Os três marcos atuais foram visitados e suas apresentações terminaram. Isso reflete a exploração que já compõe a condição atual do desafio; não cria um gate oficial novo. |
| **4 — Luminares: observar o ciclo** | Aproximar-se do `Marco dos luminares` e observar Sol, Lua e estrelas em uma apresentação curta de transição entre aspecto diurno e noturno. | Variação de luz e visibilidade apoiada nos luminares e animações existentes. A composição mantém Sol e Lua integralmente visíveis no enquadramento aprovado. Em movimento reduzido, mostrar os dois estados sem uma animação contínua. | Uma apresentação curta (ou os dois estados estáticos em movimento reduzido) foi vista. Não sugerir duração de dias, modelo orbital ou explicação científica que o texto bíblico não afirma. |
| **5 — Aves e criaturas das águas: acompanhar duas faixas de vida** | Explorar a margem observando primeiro a vida aquática e depois olhar para as aves no céu, ou vice-versa; interagir com o único `Marco da vida` quando estiver próximo. | Realce discreto, acionado pela posição do jogador, para a faixa aquática e a faixa aérea. Aproveitar peixes e aves animados já presentes e a cinemática do marco; não nomear espécies. | As duas faixas foram apresentadas e o marco existente foi observado. O estado serve apenas à experiência local e não substitui o desafio oficial. |
| **6 — Animais terrestres e humanidade: da fauna ao tableau humano** | Percorrer a região dos animais e chegar ao `Marco da humanidade`, observando a composição narrativa da humanidade. | Realces breves distinguem fauna terrestre e tableau humano existente. Texto respeitoso pode contextualizar Gênesis 1:24–31; não representar Deus nem atribuir pontuação ou vantagem a tipos de pessoa/avatar. | A apresentação do marco humano terminou. Sem classificação de jogadores, recompensa, comparação ou nova condição de progressão. |
| **7 — Descanso e reflexão: recordar e contemplar** | Aproximar-se do `Marco do descanso`, consultar uma recapitulação dos seis dias anteriores e, se desejar, abrir o Diário Bíblico/reflexão existente. | Animação calma e pouco movimento. Recapitulação somente de leitura, com links/referências já disponíveis; oferecer saída clara para Jornada e desafio. | A recapitulação foi vista. Reflexão é opcional, não cronometrada, não avaliada e não armazenada como requisito. O checkpoint oficial continua seguindo o fluxo existente. |

### Regra comum de progresso

“Fim da microexperiência” significa apenas que o jogador viu o conteúdo local daquele dia. Não chamar isso de dia concluído nem alterar a habilitação do quiz. O fluxo oficial continua: requisitos e marcos atuais → desafio oficial existente → envio pela integração atual → checkpoint confirmado pelo servidor → próximo dia. Respostas corretas, tentativas consumidas, falhas de leitura e bloqueios continuam sujeitos ao estado oficial já implementado.

## Componentes e recursos existentes para reutilizar

| Área | Reutilização prevista | Limite |
|---|---|---|
| `apps/web/features/story/creation-explorer.tsx` | Composição da rota, seleção do dia, estado de marcos, abertura do desafio e apresentação do fallback. Ponto de integração para feedback local e recapitulação. | Não duplicar estado oficial nem contornar a abertura do desafio/checkpoint. |
| `apps/web/features/story/creation-days-3d.tsx` | Renderer/controller compartilhado dos Dias 2–7, movimento, proximidade, teclado/toque, cinemáticas e tratamento de movimento reduzido. | Evitar nova física, câmera, controles ou cena. |
| `apps/web/features/story/creation-days-world.ts` | `buildCreationDaysWorld`, objetos animados e `update` por tempo/progresso; elementos visuais já montados para água, plantas, luminares, aves, peixes, animais e Dia 7. | Preferir parâmetros/efeitos pequenos nos objetos atuais; não reconstruir mundos nem mudar geometria sem necessidade comprovada. |
| `apps/web/features/story/creation-day-one.tsx` e `creation-day-one-world.ts` | Caminho e apresentação premium exclusivos do Dia 1, incluindo contraste de luz/trevas e cinemática. | Preservar o Dia 1 aprovado e sua sequência. |
| `apps/web/features/story/creation-days.ts` e manifesto `creation-content-v1.json` | `CreationMarker` e conteúdo atual: títulos, referências, objetivo e os nove IDs/posições dos marcos. | Tratar perguntas/opções como conteúdo protegido; não alterar gabaritos, IDs ou quantidade de marcos. |
| CSS dos componentes de exploração | HUD, feedback, painéis responsivos, foco e controles existentes. | Evitar cobrir avatar/controles, criar rolagem horizontal ou depender de hover. |
| Adaptador de avaliação e checkpoints existente | Nenhuma mudança; referência para garantir que a experiência local não afete o estado oficial. | Não alterar RPC, banco, tentativas, checkpoint ou regra de acesso. |

## Plano de implementação em tarefas pequenas

Executar em sequência para reduzir conflitos nos arquivos compartilhados. Cada tarefa deve manter escopo frontend e produzir uma mudança revisável; não incluir deploy.

### GAMEPLAY-002B — Fundação dos eventos de observação

- Definir estado efêmero tipado para observações da cena, separado de `visitedMarkers` e do estado de avaliação/checkpoint.
- Ligar eventos a IDs de marcos já existentes ou a regiões visuais derivadas da cena; não criar IDs oficiais.
- Implementar feedback acessível e não bloqueante, com fallback 2D equivalente e apresentação imediata em `prefers-reduced-motion`.
- Aceite: explorar ou recarregar não muda o progresso oficial; interagir com desafio e checkpoint continua no fluxo atual.

### GAMEPLAY-002C — Dias 1 e 2: contraste e firmamento

- Ajustar a apresentação existente para deixar observação/revisita clara e contextual.
- Aproveitar as cenas/cinemáticas atuais; não adicionar controles de criação.
- Aceite: os dois dias têm feedback distinto e nenhum efeito visual é condição nova para o desafio.

### GAMEPLAY-002D — Dias 3 e 4: habitats e ciclo dos luminares

- Dar feedback individual aos três marcos do Dia 3 e um estado diurno/noturno curto no Dia 4.
- Respeitar o enquadramento aprovado do Dia 4, mobile e movimento reduzido.
- Aceite: os três elementos do Dia 3 são distinguíveis; Sol e Lua permanecem visíveis; não há afirmação sobre duração/orbita.

### GAMEPLAY-002E — Dias 5 e 6: faixas de vida e tableau humano

- Conectar as duas faixas de observação do Dia 5 às animações existentes; conduzir o olhar dos animais ao tableau do Dia 6.
- Manter linguagem bíblica respeitosa e não avaliativa.
- Aceite: feedback não revela respostas nem muda o desafio ou o tratamento de qualquer jogador.

### GAMEPLAY-002F — Dia 7: recapitulação contemplativa

- Apresentar resumo somente de leitura dos seis dias e acesso opcional ao Diário/reflexão já existente.
- Aceite: sem timer, obrigação de escrever, persistência nova ou bloqueio do desafio/conclusão.

### GAMEPLAY-002G — Integração acessível e regressão direcionada

- Conferir navegação por teclado/toque, foco, rótulos, Escape/fechamento de painéis, telas estreitas, fallback WebGL e `prefers-reduced-motion`.
- Conferir separadamente que abertura/envio do desafio, estado de tentativa e restauração do checkpoint continuam usando o fluxo existente.
- Aceite: nenhum novo gate, gravação ou efeito colateral de progressão; sem regressão da área 3D e dos controles.

## Ordem recomendada

1. Implementar GAMEPLAY-002B e revisar a fronteira entre estado local e estado oficial.
2. Implementar 002C, 002D, 002E e 002F em sequência, mantendo cada mudança por grupo de dias pequena.
3. Concluir com 002G e corrigir apenas regressões diretamente relacionadas às mecânicas.
4. Revisar conteúdo bíblico e acessibilidade com foco nos comportamentos descritos; não reabrir escopo de arte, física, backend ou progressão.

## Escopo: frontend versus mudanças estruturais

**Frontend suficiente para esta proposta:** realces temporários, animações/estados já derivados da cena, mensagens HUD, estados de observação em memória, recap de conteúdo existente e equivalentes no fallback. Nenhum serviço ou dependência externa é necessário.

**Mudanças estruturais não necessárias nem autorizadas por esta especificação:** novas tabelas/migrations, persistência de descobertas, novas RPCs, mudanças de checkpoints ou avaliações, alteração da regra de tentativas, novos IDs de marco, novas cenas completas, mudanças de física/câmera ou assets externos. Se futuramente houver requisito de salvar observações entre sessões, isso exige contrato e aprovação separados; não incluir como parte desta implementação.

## Riscos e salvaguardas

- **Confundir observar com criar:** efeitos sempre acontecem como obra divina apresentada pela cena; jogador não aciona, constrói ou recebe crédito pela criação.
- **Progressão duplicada:** estados locais jamais autorizam dia, desafio ou checkpoint. A fonte oficial continua sendo o servidor.
- **Repetição de “andar e pressionar E”:** variar a observação por deslocamento, perspectiva, comparação visual, acompanhamento das animações e contemplação; manter o marco apenas como interação narrativa quando já existe.
- **Escopo dos marcos:** o manifesto atual contém exatamente nove IDs: um nos Dias 1, 2, 4, 5, 6 e 7; três no Dia 3. Não adicionar um décimo marco.
- **Performance/mobile:** evitar pós-processamento, novas malhas pesadas, efeitos contínuos ou dependência de hover. Preferir reutilizar animações e limitar efeitos à proximidade/tempo curto.
- **Acessibilidade:** instruções devem funcionar por teclado e toque, ter foco visível e não depender somente de cor, som ou movimento; oferecer estado estático para movimento reduzido.
- **Fallback WebGL:** a experiência equivalente deve continuar utilizável se o canvas falhar; o erro de uma cena não deve persistir como fallback indevido em dias seguintes.
- **Conteúdo bíblico:** não adicionar espécies, cosmologia, duração de ciclos ou interpretação doutrinária não aprovada. Reflexão do Dia 7 permanece opcional e não avaliada.
- **Estado após recarga:** observações locais podem reiniciar sem prejuízo; tentativas e checkpoints precisam ser restaurados pelo fluxo oficial atual.

## Fora de escopo

Alterações de código nesta etapa; cenários novos; qualidade gráfica, câmera, física ou movimentação; gabaritos; tentativas; checkpoints; RPCs; banco/Supabase; Vercel/deploy; vídeos; recompensas; economia; Harmonia; quiz final; qualquer alteração em `main`.
