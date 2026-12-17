# AutoramaWar | Plano de implementação

**Base analisada:** Starter-Kit-Racing, revisão `40942fb` · [Documento de design](AutoramaWar-GDD.md)

Plano proposto para a primeira versão jogável. As etapas abaixo ainda não foram implementadas. A prioridade é testar uma corrida completa na cidade com oito carros antes de investir em acabamento ou campanha.

## O que o projeto já oferece

| Código existente | O que aproveitar | Mudança necessária |
|---|---|---|
| [main.js](../js/main.js) | Cena Three.js, mundo crashcat, carregamento, luzes e ciclo de atualização | Hoje há um único veículo e o áudio de impacto considera seu corpo. Separar participantes, regras de partida, câmera local e apresentação. |
| [Track.js](../js/Track.js) e [Physics.js](../js/Physics.js) | Grade modular, instâncias, limites do mapa e corpos de colisão | As paredes laterais das peças fecham as ruas. Definir cruzamentos, calçadas, rotas alternativas e superfícies físicas de rampa. |
| [LapTimer.js](../js/LapTimer.js) | Cruzamento direcional da chegada | A volta exige visitar todas as células obrigatórias e o relógio inicia com o primeiro comando. Criar progresso por piloto, portais ordenados e largada comum. |
| [Vehicle.js](../js/Vehicle.js) | Movimento, esterçamento, inclinação da carroceria e rodas | Parametrizar cada carro, acrescentar aderência de drift, nitro, avarias e retorno. Substituir a posição fixa de recuperação após queda. |
| [Camera.js](../js/Camera.js) | Câmera em perspectiva com aparência isométrica, orientação fixa e antecipação do movimento | Variar suavemente a distância com a velocidade horizontal real. Conferir recorte, visibilidade e obstrução por fachadas. |
| [Controls.js](../js/Controls.js) | Teclado, toque e leitura básica do gamepad | Separar condução e mira. Mapear novas ações, assistência e troca ou desconexão do controle. |
| [Audio.js](../js/Audio.js), [Particles.js](../js/Particles.js) e [DriftMarks.js](../js/DriftMarks.js) | Motor, colisões, fumaça e marcas | Priorizar sons do jogador e avisos. Reaproveitar efeitos com limites de quantidade e duração. |
| [Loader.js](../js/Loader.js) e [modelos](../models/) | Carregamento de GLB e modelos de teste | Há quatro variantes de caminhonete. Planejar novas silhuetas, pilotos, quarteirões, mobiliário, zumbis e estados de dano. |

## Sequência proposta

### 1. Uma volta válida por dois caminhos

Montar uma versão simplificada do bairro com blocos, sem esperar pelos modelos finais. Definir em dados separados a malha de ruas, largada, oito posições iniciais, portais direcionais, caminhos alternativos, rampas e pontos seguros de retorno. O modo urbano pode ler esses dados diretamente, preservando a abertura de mapas antigos por `?map=`.

Implementar largada, progresso, chegada, zoom e reinício. O portal verifica se o segmento percorrido entre dois instantes cruzou a abertura no sentido correto. Reinicializar o segmento após reposicionamento.

**Pronto quando** os dois caminhos completarem a mesma volta, pular um portal ou cruzá-lo de ré não conceder progresso e o nitro não permitir atravessar o portal sem registro. Verificar também uma pista do editor original.

### 2. Oito carros terminam a corrida

Separar a sessão da interface. Cada piloto tem um identificador estável, veículo, origem dos comandos, progresso e estado de vida. Fazer jogador e bots produzirem o mesmo conjunto de ações. Atualizar todos no mesmo mundo físico, com um relógio comum. Usar passos fixos de simulação e uma ordem explícita para resolver eventos simultâneos.

Dar aos bots rotas entre portais, referência de direção adiante, redução de velocidade nas curvas, desvio de obstáculos e recuperação quando presos. Separar preferências de risco e de rota da lógica de condução. Exibir posição, volta e minimapa provisórios.

**Pronto quando** os sete bots puderem terminar sem intervenção, inclusive após colisões. Conferir a ordem na bifurcação e na reunião das ruas. Medir a duração com e sem atalhos. Repetir a partida sem duplicar veículos, controles ou temporizadores.

### 3. Combate, dano e três vidas

Conectar os equipamentos do GDD aos comandos comuns. Converter a mira em posição no mundo considerando a câmera atual. Aplicar dano e efeitos funcionais pelo estado do participante. Tratar destruição uma única vez por vida, ainda que várias fontes de dano coincidam.

Representar os estados correndo, aguardando retorno e eliminado. Resolver a chegada e as vidas de todos antes de declarar vitória. Reiniciar posição, velocidades, efeitos e contatos no retorno, preservando progresso e consumindo a vida apenas na destruição. Acrescentar coletas e assistência configurável.

**Pronto quando** cada participante voltar duas vezes e sair na terceira destruição. Cobrir chegada convencional, último sobrevivente, adversário aguardando retorno, eliminações simultâneas e chegada no mesmo instante da destruição. Jogar uma partida com cada esquema de controle.

### 4. A cidade muda a escolha de rota

Adicionar hordas, perseguição, contato e zumbis agarrados. Introduzir os tipos do GDD aos poucos. Fazer bots avaliarem o custo das rotas com a mesma informação visível ao jogador. Implementar objetos quebráveis removendo a colisão junto com o objeto. Sortear eventos com uma semente registrada para reproduzir falhas.

**Pronto quando** o mesmo trecho admitir decisões distintas com e sem horda, os efeitos atingirem também os bots, nenhum evento fechar todas as saídas e a destruição de uma cerca realmente liberar a passagem.

### 5. Identidade e desempenho

Substituir blocos e modelos provisórios pelos veículos e cenários originais. Conferir pivôs e nomes de rodas e carroceria esperados pelo carregamento do veículo. Acrescentar retratos, avarias, efeitos de atropelamento, áudio, menus, classificação e revanche.

Medir o custo da iluminação pré-calculada no bairro completo. O código atual dimensiona a grade de luz pelo tamanho da pista. Comparar tempo de abertura e fluidez antes de ampliar a área. Agrupar objetos repetidos e limitar fragmentos, efeitos e sons distantes. Reduzir detalhe visual distante antes de reduzir a presença de zumbis que influenciam o percurso.

**Pronto quando** for possível entrar pelo menu, reconhecer os rivais, concluir a disputa, entender o resultado e reiniciar sem recarregar a página. Validar o trecho mais carregado com os oito carros, horda, fumaça e objetos quebrando ao mesmo tempo.

## Como validar o protótipo

| Pergunta | Evidência a coletar | Ajuste se houver problema |
|---|---|---|
| A partida dura cinco minutos? | Cronometrar da largada à chegada. Analisar vitórias por eliminação separadamente. Meta inicial proposta de 4min30 a 5min30 para a mediana das corridas por chegada. | Ajustar extensão do circuito e tempo perdido em congestionamentos antes de alterar o número de voltas. |
| As duas vitórias são possíveis? | Registrar forma de vitória, momento das eliminações, vidas restantes e tempo aguardando retorno. | Se sempre terminar do mesmo modo, rever dano, recursos, extensão e comportamento dos bots. |
| Os zumbis têm peso comparável aos rivais? | Observar desvios, perda de tempo, avarias e mudanças de decisão causadas por cada um. Perguntar ao jogador por que trocou de rua. | Ajustar posição das hordas, avisos e caminhos. Igualdade de dano bruto não é a meta. |
| O piloto entende o percurso? | Contar portais perdidos, inversões e pontos de bloqueio. Observar o primeiro teste sem orientar. | Revisar sinalização, enquadramento e ruas ambíguas. |
| O jogo permanece fluido? | Registrar PC, navegador, resolução, tempo de quadro, memória e carregamento inicial. Comparar largada, maior horda e várias revanches. | Identificar se o custo vem de física, IA, desenho ou iluminação antes de alterar a arte. |

**Preparação para multiplayer.** Manter as regras independentes da câmera, do DOM e do dispositivo de entrada. Identificar comandos e eventos por piloto e instante da simulação. Preservar dados de partida e semente de eventos para reprodução. A sincronização de física entre máquinas, servidor e salas online pertencem a outra etapa.

**Limite desta entrega.** Um único circuito e uma corrida rápida completa. Não incluir economia, garagem persistente, territórios, chefões, serviços online ou uma reformulação do editor na primeira versão.
