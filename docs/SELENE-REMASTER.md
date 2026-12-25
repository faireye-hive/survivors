# Selene · o Observatório das Marés

O primeiro planeta era muito aberto, com poucas referências no chão. Esta
remodelação parte de uma captura real de entrada, em 420×780, e de uma
imagem conceitual editada para preservar o mesmo observatório, a lua e a
direção da câmera. A referência é uma proposta visual: não é uma captura
do jogo nem representa um novo motor.

| Antes (jogo) | Conceito (imagem de referência) | Depois (jogo) |
|---|---|---|
| ![Antes](art/selene-remaster/01-antes.webp) | ![Conceito](art/selene-remaster/02-conceito.webp) | ![Depois](art/selene-remaster/03-depois.webp) |

- Lajes segmentadas, marcações astronômicas douradas e embutidos
  turquesa acompanham o relevo real; o caminho se divide em dois junto
  à zona de poeira para não cobrir os avisos de perigo.
- Cristais, rochas estratificadas, pilares e fragmentos de arcos
  dão identidade ao observatório. Os dez grupos dentro da região
  compartilham as coordenadas e os raios de colisão com o motor físico.
  Rochas de horizonte ficam além dos limites caminháveis.
- 4.612 triângulos adicionais em 15 malhas/lotes; nenhuma luz dinâmica
  ou textura adicional. A simulação, os dois espelhos, o segredo,
  a relíquia e a saída mantêm suas identidades originais.
- Nimbo e Âmbar não foram redesenhados neste incremento.

Acesso: Novo Santuário → portão norte → Vigia → Serra de Brasa → subida
e ponte → feixe → Templo do Firmamento → rota de saltos frontal → Selene.
O retorno preserva a região de origem.

![Observatório depois](art/selene-remaster/04-observatorio.webp)

## Verificação

No Chromium em viewport móvel 420×780, a caminhada desde o ponto de
nascimento, o passo, a subida da serra (981 passos de solver), o templo
e os saltos até Selene foram percorridos pelo motor de movimento.
Os controles de toque acionaram a passagem, o planetário, os dois
espelhos, o observatório (Astrolábio recuperado) e a saída para o
Firmamento, preservando a Serra de Brasa. Sem erro JavaScript.
A segunda captura registra a relíquia recuperada junto ao observatório,
não é uma vista panorâmica. O teste não simula a habilidade de um jogador
humano nos saltos; acelera a sequência com a física real.

A arte do conceito é mais detalhada do que a implementação dinâmica.
O objetivo desta primeira rodada é recuperar sua linguagem de lajes,
cristais e pilares sem introduzir pós-processamento pesado. Não foi
medido FPS no computador do jogador.
