# AutoramaWar

**Documento de design · v0.1 · 16/12/2026**  
Primeira versão jogável para navegador no PC | [Plano de implementação](AutoramaWar-Plano.md)

> Você está em segundo, com uma vida. O líder entra na avenida. Pelo estacionamento dá para sair na frente, mas o alarme de uma viatura acabou de atrair uma horda. Na avenida há um reparo. No estacionamento, uma rampa. Você tem um segundo para escolher.

A partida acima exemplifica a experiência desejada. O teste central é descobrir se o jogador muda de rota por causa dos zumbis com a mesma frequência e urgência com que reage a um rival.

## 1. Decisões do projeto

| Aspecto | Definição acordada |
|---|---|
| Mundo | Atualidade, alguns anos após o apocalipse. Um circuito em uma cidade americana abandonada, com prédios destruídos e veículos enferrujados. |
| Disputa | Um jogador e sete pilotos controlados pelo jogo. Cada um tem três vidas no total. Vence quem terminar em primeiro ou for o último com vidas. Duração de referência de cinco minutos. |
| Percurso | Ruas abertas, atalhos e checkpoints obrigatórios. Direção arcade com derrapagens, saltos e nitro. |
| Câmera | Vista isométrica com orientação fixa. O enquadramento abre conforme a velocidade aumenta. |
| Combate | Equipamentos frontais, traseiros e de mira independente. Teclado e mouse ou controle de Xbox, com assistência de mira configurável. |
| Dano | Avarias visíveis que afetam velocidade, direção e equipamentos. Destruição, explosão e retorno após alguns segundos enquanto houver vidas. |
| Zumbis | Hordas e tipos distintos. Perseguem, agarram-se ao carro, causam danos e reduzem a velocidade. Devem influenciar a corrida tanto quanto os pilotos. |
| Cenário | Eventos aleatórios e objetos destrutíveis, incluindo postes, cercas, lixeiras e vitrines. |
| Arte | Low-poly sombrio, poeira, fogo, ferrugem, desmembramentos e sangue no asfalto, pneus e carroceria. |
| Sessão | Menu, corrida, HUD, minimapa, classificação, resultado e opção de jogar novamente. |

**Escopo posterior acordado.** A campanha combina campeonato, disputa por território e sobrevivência de uma comunidade. Terá história, facções, chefões, garagem, dinheiro e melhorias persistentes. O primeiro protótipo usa equipamentos predefinidos e recursos coletáveis na pista. Multiplayer online fica para depois.

As próximas seções detalham **propostas para o primeiro teste**. Nomes, tempos, números, comandos e distribuição de conteúdo podem mudar sem rever as decisões acima.

## 2. Como uma corrida termina

Proposta de duração: três voltas de aproximadamente 100 segundos em condições reais de disputa, da largada à chegada. Cinco minutos são a meta de ritmo. Um cronômetro regressivo poderia encerrar a corrida antes de uma ultrapassagem na reta final. A vitória por eliminação pode ocorrer mais cedo.

1. A largada libera os oito carros ao mesmo tempo. A primeira passagem pela linha não conta como volta.
2. Cada piloto deve atravessar os portais A, B, C e D nessa ordem e cruzar a linha no sentido correto. O próximo portal permanece destacado mesmo se o piloto errar uma entrada.
3. Na primeira e na segunda destruição, descontar uma vida. Após 3 segundos, o carro reparado retorna em um ponto livre junto ao último portal válido, orientado para a saída. Antes de A, usar a largada. Manter a volta e o próximo portal.
4. Por 2 segundos após o retorno, o carro fica translúcido e não causa nem recebe dano. Atacar encerra a proteção. O retorno não concede coleta, avanço ou impulso gratuito.
5. A terceira destruição elimina o piloto. Quem está esperando para voltar ainda disputa a corrida. Se o jogador for eliminado, oferecer revanche imediata ou acompanhar o desfecho.
6. A primeira chegada válida na terceira volta encerra a corrida. Se restar só um piloto com vidas antes disso, ele vence, mesmo durante o retorno. Se todos perderem a última vida juntos, há empate. Em chegada e destruição no mesmo instante, prevalece a chegada válida.

**Posição em tempo real.** Comparar voltas, portais válidos e progresso pelo trecho de rua até o próximo portal. Normalizar os caminhos alternativos entre os mesmos portais. Um piloto atrás de uma parede não ganha posição só por estar perto do portal em linha reta. Eliminados ficam atrás dos pilotos com vidas, em ordem inversa de eliminação.

## 3. Um circuito para testar a ideia

**Nome provisório: Ashford, distrito da estação.** Um único bairro com referências visuais altas nos pontos de decisão e fachadas baixas ou transparentes entre a câmera e o carro. Todas as alternativas se reencontram antes do portal seguinte.

| Trecho | Referência visual | Decisão durante a corrida |
|---|---|---|
| Largada → A | Estação e caixa-d'água | Avenida larga para o pelotão se separar. Disputar um nitro na lateral ou manter a linha para a primeira curva. |
| A → B | Supermercado | Contornar pela avenida com reparo ou romper a cerca do estacionamento e saltar pela rampa. Uma horda pode ocupar a aterrissagem. |
| B → C | Hospital | Usar a rua larga exposta aos rivais ou a passagem estreita entre ambulâncias, com risco de zumbis se agarrarem ao carro. |
| C → D | Oficina e viaduto | Escolher a curva aberta para manter velocidade ou cortar pelo pátio da oficina, com reposição de munição. |
| D → chegada | Letreiro da estação | Reta de ultrapassagem, com espaço para nitro e para desviar do pelotão. Linha visível antes da última curva terminar. |

**Eventos aleatórios.** Uma sirene atrai uma horda para o estacionamento, um portão da oficina abre uma passagem ou fumaça cobre parte da avenida. Avisar antes da bifurcação por som, sinal no mundo e ícone no minimapa. Manter ao menos uma passagem praticável para todos. Evitar eventos sobre pontos de retorno. O sorteio pode ser repetido em testes.

## 4. Oito pilotos reconhecíveis

Proposta de elenco original. O jogador ocupa uma destas vagas. Os outros sete assumem seus respectivos perfis de IA. A segunda pickup permite comparar dois estilos na mesma categoria.

| Piloto | Veículo e assinatura visual | Comportamento quando controlado pela IA |
|---|---|---|
| June Vega | Muscle car vinho, duas faixas creme, jaqueta clara | Guarda nitro para ultrapassar na reta. |
| Clay Boone | Pickup laranja, caçamba alta, boné branco | Pressiona o carro à frente, mas recua quando danificado. |
| Kit Park | Buggy amarelo, gaiola exposta, capacete preto | Procura saltos e muda de rota ao encontrar uma horda. |
| Mack Doyle | Caminhão azul, teto branco, barba ruiva | Mantém a trajetória mesmo no meio de pequenos grupos. |
| Inez Cruz | Esportivo prata, faixa turquesa, viseira espelhada | Prioriza curvas limpas e evita contato. |
| Dot Ellis | Van roxa, antenas no teto, óculos redondos | Disputa recursos e protege a posição contra perseguidores. |
| Sol Reed | Off-road verde, estepe alto, lenço amarelo | Passa pelos detritos e procura ruas laterais. |
| Hank Bell | Pickup preta rebaixada, porta vermelha, macacão cinza | Persegue brevemente o último rival que o atingiu e volta à corrida. |

Silhueta, cor e marcas identificam o veículo à distância. Retratos no menu e no resultado mostram os pilotos. Todos obedecem às mesmas regras de dano, recursos, checkpoints e retorno.

## 5. Condução, combate e recuperação

| Ação | Teclado e mouse | Controle de Xbox |
|---|---|---|
| Acelerar e frear ou dar ré | W/S ou ↑/↓ | RT/LT |
| Esterçar | A/D ou ←/→ | Analógico esquerdo |
| Mirar livremente | Cursor sobre o mundo | Analógico direito |
| Acionar equipamento de mira livre | Botão esquerdo | RB |
| Acionar frontal ou traseiro | Botão direito ou Q, respectivamente | LB ou B, respectivamente |
| Derrapar e usar nitro | Espaço e Shift | X e A |
| Pausar e ajustar assistência | Esc | Menu |

Testar assistência desligada, leve e forte. Mostrar o alvo assistido e soltar a seleção quando o jogador apontar para outro lado. A mira deve permanecer coerente com a posição na rua durante o zoom. Testar se é possível manter a mira enquanto se usa nitro no controle.

**Dano legível.** Fumaça no motor indica perda de velocidade final. Roda avariada reduz a resposta em curva. Faíscas em um equipamento indicam indisponibilidade temporária. Mostrar o mesmo estado no HUD. Limitar a penalidade para que ainda seja possível alcançar um reparo. Nitro, munição e reparo têm formas e sons distintos. O reparo recupera o carro sem repor vidas.

## 6. Zumbis e direção de arte

| Tipo proposto | Sinal perceptível | Efeito na escolha do piloto |
|---|---|---|
| Comum | Grupo lento atravessando a pista | Um isolado pouco atrasa. Muitos juntos custam velocidade e integridade. |
| Corredor | Inclina o corpo e acelera | Persegue carros lentos na saída da curva. |
| Saltador | Agacha antes do salto | Agarra-se à lataria. Uma derrapagem pode soltá-lo. |
| Gigante | Silhueta acima dos carros | Ocupa parte da rua e desloca veículos no contato. |
| Explosivo | Pulsação luminosa e som crescente | Torna perigoso atravessar um grupo compacto. |
| Gritador | Grito direcional e ícone de alerta | Atrai uma horda e altera o risco de uma rota. |

Começar os testes com comum, corredor e saltador. Avaliar os demais na mesma cidade, um por vez, para verificar se o jogador entende a ameaça. Uma horda deve afetar bots e jogador de forma equivalente.

Asfalto frio e fachadas desbotadas dão contraste aos carros. Usar âmbar para rota, ciano para recursos e vermelho para dano, sempre com formas distintas. Marcas de pneus ensanguentadas prolongam visualmente o atropelamento. Reservar a física detalhada de fragmentos para perto da câmera. Nenhum efeito deve encobrir o próximo portal ou a silhueta do jogador.

## 7. O que o jogador vê

- **Menu.** Corrida rápida, escolha entre veículos predefinidos, controles e assistência. Sem loja no protótipo.
- **Em movimento.** Posição entre oito, volta, três indicadores de vida, integridade, nitro, disponibilidade dos equipamentos e minimapa. Uma seta aponta o próximo portal. Avisos de evento aparecem junto à via afetada.
- **Na destruição.** Exibir causa, vidas restantes, contagem para voltar e local do retorno. Distinguir “retornando” de “eliminado” na classificação.
- **Resultado.** Mostrar quem venceu e como, classificação, tempo, eliminações e zumbis atropelados. Estatísticas não substituem a condição de vitória. Oferecer revanche ou menu.

## 8. Critério para avançar à campanha

Após cada teste, pedir que a pessoa descreva uma decisão de rota, a causa de sua última destruição e a diferença que percebeu entre dois rivais. Se ela sempre escolher o mesmo atalho, não reconhecer uma ameaça ou não entender a derrota, ajustar a corrida antes de adicionar progressão.

Na campanha, a mesma vitória poderá render dinheiro para a garagem, mudar o controle de um bairro e garantir recursos para a comunidade. A relação entre essas recompensas e os chefões fica para a etapa de narrativa e economia.
