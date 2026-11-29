# GAMEPLAY-004 — Arquitetura do RPG 3D cinematográfico

Base inspecionada: `3bd8136abfe7c5f85cfa9769b14ae370f378b1e5`, na branch `codex/gameplay-001-immersive-creation`. Este documento descreve decisões para as próximas etapas. A experiência continua centrada no Viajante que explora e testemunha a obra de Deus.

## 1. Diagnóstico e inventário

Os caminhos de história abaixo ficam em `apps/web/features/story/`.

| Área | Implementação encontrada e limite |
| --- | --- |
| Entrada e renderização | `creation-explorer.tsx` carrega `creation-day-one.tsx` e `creation-days-3d.tsx` dinamicamente no cliente. Cada componente cria um `WebGLRenderer`, mundo, câmera e loop próprios. O resize ajusta enquadramento e densidade de pixels. Falhas de inicialização ou perda de contexto acionam o fallback DOM do dia. |
| Câmera | Os dois renderizadores usam câmera em perspectiva, alvo interpolado e deslocamento fixo em relação ao avatar. A posição acompanha o deslocamento, sem órbita por mouse ou toque. As apresentações usam trajetórias Bézier e alvos próprios, com tratamento especial de enquadramento em alguns dias. No Dia 7, a retrospectiva mantém câmera seguidora e movimento. |
| Movimento | WASD, setas e botões de toque alteram o eixo XZ. `walkDayOne` em `creation-day-one-world.ts` normaliza diagonais e limita passo, X e Z. `walkCreationWorld` em `creation-days-world.ts` reaproveita esse cálculo. O renderizador posiciona o avatar no plano e gira na direção do movimento. Os limites da faixa jogável funcionam como barreiras gerais. Não há resolução de colisão com pedras, árvores ou marcos, nem apoio dos pés baseado na altura do terreno. |
| Avatar 3D | Os dois builders montam o Viajante com primitivas Three.js e grupos para tronco, capa, braços e pernas. Os loops oscilam membros e tronco em função da passada e amortecem a rotação. É um personagem articulado por pivôs, sem `SkinnedMesh`, esqueleto, bones, clips ou `AnimationMixer` nesse fluxo. `Appearance` e `AvatarConfig` vêm de `apps/web/features/journey/domain/traveler.ts`; cores, cabelo e roupa já dão continuidade visual ao perfil. `apps/web/features/journey/components/avatar-runtime.tsx` compõe imagens e SVG em outro fluxo, sem fornecer um modelo 3D. |
| Marcos e observações | `creation-content-v1.json` e `creation-days.ts` fornecem nove marcos e referências. Proximidade registra observação efêmera via `creation-observations.ts`. E, Enter, toque e o caminho acessível do explorador iniciam a apresentação existente. O Dia 1 usa `playing/onStart/onComplete`. Os Dias 2–7 mantêm o relógio no renderer e aceitam `requestedMarker`. Hoje a conclusão chama o fluxo existente de visita ao marco, separado do simples registro de proximidade. |
| Efeitos | `creation-day-one-world.ts` expõe `illuminate` e `updateAtmosphere`. `creation-day-one-atmosphere.ts` constrói neblina, céu e efeitos de luz. `creation-days-world.ts` atualiza o mundo por tempo e progresso normalizado: separação das águas, terra/vegetação, luminares, fauna aquática/aérea, fauna terrestre/tableau humano e serenidade. `creation-scenery-shaders.ts` e `creation-scenery-terrain.ts` fornecem shaders, malhas e vegetação. São recursos procedurais reutilizáveis. |
| HUD e regras oficiais | `creation-explorer.tsx` e `creation-explorer.module.css` controlam objetivos recolhíveis, Diário, Jornada, marcos visitados e painel de avaliação. Os módulos CSS dos renderizadores cuidam do canvas, controles e legendas. O explorador consulta e envia pelo adaptador `apps/web/lib/supabase/repositories/creation-checkpoint-repository.ts` (`read_creation_checkpoints`, `submit_creation_day`). A visita pode cumprir requisito local do desafio. Checkpoint oficial depende do resultado confirmado no fluxo atual. |
| Áudio | `apps/web/features/journey/hooks/use-game-audio.ts` e `apps/web/features/journey/audio/audio-manager.ts` oferecem preferências, volume, desbloqueio e canais de música/efeitos. `approved-audio-assets.ts` tem catálogos de música/efeitos vazios nesta base. As legendas da Criação são textos temporizados em código. Nenhuma faixa narrada, alinhamento de legendas ou asset de voz aprovado foi identificado no fluxo. |

## 2. Arquitetura proposta

Manter o explorador como dono da navegação, fallback e estado do desafio. Extrair primeiro funções pequenas de câmera e depois de movimento/pose. Os renderizadores continuam donos do mundo Three.js, da criação e do descarte dos recursos. Compartilham a leitura de comandos e a aplicação de poses por uma interface com os pivôs que ambos os builders já retornam. Three.js permanece no cliente.

O quadro lê comandos → calcula deslocamento e pose → aplica comandos da apresentação ao mundo → atualiza a câmera → renderiza. A HUD recebe eventos discretos, como mudança de alvo e de legenda. Posições e tempo por quadro ficam fora do estado React. O motor de apresentação produz tempo, intenção de câmera e eventos locais. Ele recebe adaptadores do mundo e de áudio e não depende do explorador nem do repositório de checkpoints.

## 3. Movimento e animação do Viajante

- Modelar entrada como vetor normalizado, intenção de corrida e ação de interação. Começar pelo mapa atual de WASD, setas e toque. Desktop ganha Shift pressionado para correr. Mobile mantém o direcional e oferece alternância explícita de corrida, com estado anunciado. Limpar entrada ao perder foco, ocultar a página, trocar dia, abrir painel modal ou iniciar um trecho que reserve o controle.
- Usar aceleração e desaceleração por delta de quadro limitado, com partida e parada visíveis. Começar com caminhada no ritmo atual (5,2 unidades/s) e corrida de até 1,45 vez esse valor. Ajustar por playtest. Manter a direção de caminhada atual na primeira entrega. Orientar o avatar pela velocidade e usar o menor arco na rotação. Durante uma interação, orientar para o ponto de observação sem mover a raiz.
- Manter os limites atuais da faixa. Introduzir cápsula ou círculo simples no plano XZ e poucos volumes estáticos, definidos à mão, para o marco e obstáculos que invadam o caminho do Dia 1. Resolver deslocamento com deslizamento lateral em vez de teletransporte. Validar o ponto de interação do lado acessível da barreira. Manter apoio no plano atual na primeira entrega. Estender para altura de terreno somente se a área jogável futura exigir, reutilizando o amostrador do cenário.
- Estados de pose: `idle`, `walk`, `run`, `interact`. Derivar passada e balanço da velocidade real, preservar fase entre walk/run e mesclar poses em cerca de 150–250 ms. No idle, repouso e respiração discreta. Na interação, gesto curto de atenção, com pés estáveis e sem alterar o ato bíblico. Movimento reduzido mantém legibilidade da direção e da interação com menos oscilação de tronco/capa.
- Usar os pivôs atuais primeiro. Não há clips a reaproveitar. Esse caminho preserva aparência e reduz custo, com limites em deformação, contato fino dos pés e expressividade. Se o gesto de referência continuar rígido após playtest, avaliar rig próprio/licenciado em tarefa separada, com prova de compatibilidade de pele, cabelo, roupa e identidade antes de substituir a representação.

## 4. Câmera de terceira pessoa

- Extrair um controlador que receba alvo, orientação, dimensão do viewport, delta e intenção cinematográfica. Começar com as distâncias, FOV e offset atuais como perfis por tela. Mirar próximo ao tronco e suavizar posição e alvo com amortecimento independente da taxa de quadros. Manter o avatar legível em retrato e espaço para HUD e controles.
- Acrescentar órbita horizontal por arrasto explícito no canvas, com botão de recentralização acessível. Usar Pointer Events e captura apenas no gesto de câmera. Ignorar interações do HUD, direcional e botões. Mobile começa com um dedo na área livre, sem exigir gesto de pinça. Limitar pitch e oferecer a câmera seguidora sem arrasto como padrão utilizável.
- Limitar distância e altura para preservar o avatar. Interceptar o segmento alvo–câmera contra volumes simples do cenário, encurtar imediatamente com margem e restaurar a distância com amortecimento. Na falta de posição válida, usar enquadramento seguidor seguro definido por cena. Evitar raycast contra toda a vegetação por quadro.
- Enquadramentos autorais vêm de poses ou trajetórias do dia. Misturar a partir da pose real de entrada. Na saída, recomputar a pose seguidora com a posição atual do avatar e restaurar o ângulo de exploração. Com movimento reduzido, usar quadro estável, sem órbita automática, balanço ou travelling. Validar o Sol e a Lua do Dia 4 nos dois formatos de tela antes de migrar o enquadramento.

## 5. Voz, legendas e efeitos sonoros

Cada sequência terá um manifesto local com duração, mídia opcional, idioma `pt-BR` e lista de legendas com início/fim. Preferir clipes gravados ou produzidos previamente, comprimidos e revisados, com licença e aprovação por faixa. Carregar só a faixa da sequência atual após solicitação. A produção editorial precisa aprovar texto, referência, distinção entre paráfrase e citação, voz e direitos. Usar inicialmente a apresentação textual existente como base visual, sem substituir conteúdo bíblico oficial.

Estender o gerenciador de áudio com um único canal de voz, respeitando mute e volume mestre, com volume próprio e redução temporária da música se houver faixa aprovada. Desbloquear com gesto válido e tratar rejeição de `play()` sem atrasar a interação. Sons pontuais usam o canal de efeitos e chaves já aprovadas, quando disponíveis. Descartar listeners, restaurar mix e parar mídia em saída, cancelamento, troca de dia e desmontagem.

Usar `currentTime` como referência enquanto a voz toca. Caso esteja ausente, silenciada ou falhe, seguir com relógio monotônico a partir do último tempo apresentado. Congelar o tempo enquanto a apresentação estiver pausada pela página oculta. Derivar legenda e efeitos contínuos do mesmo tempo. Eventos pontuais têm ID e disparam uma vez por reprodução. Ao avançar, aplicar o estado visual do destino sem tocar efeitos saltados. Repetir recomeça voz, legendas e cursor de eventos sem reenviar a visita ao marco. Mostrar texto também no modo sem áudio e no fallback. Movimento reduzido altera a apresentação visual, mantendo o tempo de leitura.

## 6. Motor de apresentações

| Estado | Responsabilidade |
| --- | --- |
| EXPLORING | Controles livres e câmera seguidora. Proximidade apenas anuncia e registra a observação local existente. |
| OBSERVING | Valida o pedido e seu ID, escolhe a sequência, captura pose e decide se há alinhamento do avatar. O caminho acessível usa a mesma entrada. |
| CINEMATIC | Executa trilhas do manifesto: câmera, luz, ambiente, pose, voz, legendas e efeitos. Cada sequência declara controle livre ou reservado. O Dia 7 mantém exploração durante a retrospectiva. |
| EXPLORING | Saída única restaura controle, câmera, foco e áudio e aplica estado ambiental final conforme configuração. |

Definir resultados `finished`, `skipped` e `cancelled` com número de execução. Finalização natural ou avanço explícito equivalente ao atual pode invocar a visita existente, uma vez por marco. Cancelar ou perder WebGL devolve controle ou encaminha ao fallback sem registrar visita nova por conta própria. Introdução e repetição de voz nunca emitem visita. Invalidar callbacks de mídia de execuções anteriores. Cancelamento, conclusão manual e timer convergem na mesma limpeza idempotente. Manter opções de sair, repetir e seguir legíveis e acessíveis. O motor não envia avaliação, consome tentativas, concede checkpoint, escreve estado oficial ou muda o requisito de marcos.

Arquivos propostos abaixo são destinos possíveis de extração, não componentes já existentes. Adiar um editor de timelines, motor de física e migração de avatar até que a referência do Dia 1 demonstre necessidade.

## 7. Dia 1 Premium

1. Apresentar uma breve abertura em ambiente escuro com legenda e voz opcional de Gênesis 1. Oferecer seguir para exploração e manter acesso ao caminho textual. A abertura não conta visita.
2. Devolver a câmera seguidora e permitir caminhar e correr até o marco da luz. A proximidade indica observação. Preservar a ação E/Enter, o botão de toque e a opção acessível já disponível.
3. Ao iniciar, orientar o Viajante ao horizonte. Enquadrar o fenômeno com a trajetória existente como ponto de partida, preservando o modo estático quando necessário. Sincronizar o surgimento da luz ao trecho narrado ou legendado sobre Gênesis 1:3–5.
4. Usar `illuminate`, atmosfera, água e luz já existentes. A transformação deve ser perceptível em um quadro amplo. Usar gesto breve de atenção com os pivôs do avatar. O evento representa a obra de Deus, com o Viajante como testemunha.
5. Retomar câmera, movimento e foco sem reposicionar o jogador. Honrar o encerramento do marco existente. O desafio permanece no painel de objetivos pelas regras atuais.

Reutilizar terreno, marco, shader, avatar e transformação luminosa. Criar posteriormente a partitura de câmera, gesto por pivôs, manifesto e voz/legendas revisadas. Uma faixa de voz é necessária para aceitar a versão com áudio. O percurso e a sincronização visual podem ser validados antes com legendas.

## 8. Adaptação dos Dias 2 a 7

| Dia | Sequência a adaptar | Aceite específico |
| --- | --- | --- |
| 2 | Usar água e shader existentes para firmamento. | A separação permanece legível com som desligado e sem travelling. |
| 3 | Associar destaques de terra, mares e vegetação aos três marcos atuais. | Qualquer ordem de visita funciona e nenhum ID ou requisito é acrescentado. |
| 4 | Reusar Sol, Lua, estrelas e transição de luz. | Sol e Lua inteiros no enquadramento aprovado, inclusive em retrato. |
| 5 | Usar tempos distintos para cardumes e aves já instanciados. | Água e céu têm momentos próprios e o limite móvel de criaturas é mantido. |
| 6 | Passar de fauna ao tableau humano com luz e legenda. | O avatar continua separado do tableau, com referência à imagem de Deus. |
| 7 | Conservar serenidade, os seis destaques DOM e a exploração durante a observação. | Retrospectiva legível em modo estático, sem novo requisito ou ato criador. |

## 9. Checklist de implementação

Os caminhos abreviados referem-se a `apps/web/features/story/` salvo indicação contrária.

| Etapa / modelo | Entrega e arquivos previstos | Dependências e critérios objetivos |
| --- | --- | --- |
| 004B — GPT-6 Luna Medium | Ajustar área jogável, HUD e foco em `creation-explorer.tsx` e seu CSS. Extrair câmera em `creation-camera.ts`, integrar primeiro a `creation-day-one.tsx` e seu CSS. Reutilizar câmera seguidora, resize, painel e controles. | Esta arquitetura. Em 1440×900 e 390×844, avatar e direcional visíveis, sem rolagem horizontal, órbita sem capturar toque do HUD, recentralização e retorno ao seguidor, sem clipping observável nos limites jogáveis. |
| 004C — GPT-6 Luna Medium | Criar `creation-movement.ts` e `creation-avatar-motion.ts`, conectar ao renderer e builder do Dia 1. Adicionar parada, corrida, rotação, poses, colisores simples e orientação ao marco. Reutilizar pivôs e limites de `walkDayOne`. | 004B. Testar diagonal, troca de ritmo, parada, passagem junto a um obstáculo, bloqueio de entrada por painel e alcance do marco por teclado e toque. Aparência do perfil reconhecível. |
| 004D — GPT-6 Luna Medium | Definir manifesto e adaptador em `creation-narration.ts` e canal de voz em `apps/web/features/journey/audio/audio-manager.ts`, com integração às preferências do Journey. Usar mídia opcional, volume, mute, legenda, repetir e cancelar. | Pode começar após 004A. Com faixa autorizada, legenda e voz continuam alinhadas ao repetir ou avançar. Com reprodução bloqueada ou sem mídia, legenda e conclusão funcionam. Nenhum áudio fantasma após saída. |
| 004E — GPT-6.2 Sol Medium | Criar `creation-cinematics.ts` com estados, tempo, trilhas, retorno e limpeza. Conectar câmera, pose, áudio e `creation-day-one.tsx` sem migrar os outros dias ainda. | 004B–004D. Verificar término, avanço, cancelamento, aba oculta e WebGL perdido. Em qualquer corrida de callbacks, há no máximo uma visita válida e nenhuma chamada de avaliação disparada pelo motor. |
| 004F — GPT-6 Luna Medium | Completar roteiro de apresentação em `creation-day-one.tsx`, `creation-day-one-world.ts`, CSS e manifesto do Dia 1. Usar a cena escura, luz e pivôs existentes para o fluxo completo da seção 7. | 004E e aprovação editorial/mídia para a versão narrada. Abertura → exploração → horizonte → luz → gesto → retorno, com fechamento acessível e desafio ainda sujeito ao fluxo existente. |
| 004G — GPT-6 Luna Medium | Migrar em pequenos lotes 2/3, 4, 5/6 e 7 em `creation-days-3d.tsx`, `creation-days-world.ts`, CSS e manifestos correspondentes. Adaptar o fallback em `creation-explorer.tsx` quando necessário. | Aceite do Dia 1. Em cada lote, conferir os critérios da seção 8, retomada do controle, fallback por dia e as regras oficiais de acesso. Manter nove marcos e sete mundos. |

## 10. Riscos, limites e medida de imersão

- **Deriva entre renderizadores.** Migrar o Dia 1 primeiro e compartilhar interfaces pequenas. Conservar adaptadores de cena em vez de duplicar entrada, relógio e saída.
- **Controles em conflito e câmera desconfortável.** Testar toque simultâneo e abertura de painéis. Medir avatar enquadrado nos extremos da faixa, retomada sem salto perceptível e estabilidade com movimento reduzido.
- **Excesso de custo em celular.** Manter perfil compacto, resolução adaptativa e recursos procedurais. Em aparelho de referência acordado, mirar pelo menos 30 fps sustentados durante um percurso de 60 segundos. Medir também o tempo de quadro nas transições e conferir que só um mundo está montado.
- **Perda de foco ou desvio da progressão.** Verificar teclado, toque, escape e caminho DOM. Abertura, repetição, falha de áudio e encerramento não podem criar uma confirmação oficial de dia. Usar as mesmas regras de marcos, avaliação, tentativas e checkpoint.
- **Sensação de página com um canvas.** Em homologação manual, observar se um jogador novo consegue mover, parar, olhar ao redor, reconhecer o marco e voltar à exploração sem orientação verbal. Pedir que aponte onde a luz apareceu e quem realizou o ato. Comparar com a base no mesmo dispositivo e registrar esquecimento de controles, travamentos de câmera ou necessidade de parar para procurar botões.
- **Dependências de produção de mídia.** Licença, revisão bíblica, gravação pt-BR e marcação de tempos ainda são entregas futuras. A experiência silenciosa deve permanecer completa. A validação desta arquitetura foi por inspeção do código, sem medição de desempenho ou execução do jogo.
