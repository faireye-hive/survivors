# Atlas do Explorador: marcadores e legibilidade

O minimapa continua sendo uma vista norte-para-cima do mundo real. Agora o
jogador pode abrir o mapa e marcar **qualquer ponto dentro de seus limites**.
O marcador azul é pessoal; não é uma missão nova, rota automática ou teleporte.

- Clique no mapa redondo para ampliá-lo; depois clique/toque no ponto desejado.
- Com o mapa focado, Enter marca sua posição atual e as setas deslocam o
  marcador (não o personagem). Escape retorna ao mapa compacto.
- Recolha o mapa. Uma seta orientada em relação à câmera e uma distância
  horizontal em metros continuam disponíveis ao lado do instrumento.
- Ao chegar a 1,4 m, o indicador diz "Você chegou". O ponto continua marcado
  até apagar, mudar de área/região ou iniciar outra expedição.
- Abra o mapa e use **Apagar marcador** para limpar a referência.

O marcador não calcula caminhos pelos muros, rios ou passagens. Cada mapa
possui seu próprio sistema de coordenadas. A marcação é temporária e não altera
a posição do herói, o progresso, as missões, o salvamento ou a descoberta de
segredos.

## Polimento visual

A projeção direta e inversa usam exatamente a mesma escala. Os nomes dos
lugares têm prioridade e procuram posições que não colidam com outros nomes,
pontos, seta do jogador ou botão de fechar. Em mapas estreitos, alguns nomes
podem ficar abreviados ou omitidos para preservar a leitura. A legenda inclui a
cor/forma do marcador. O botão de apagar tem alvo de toque de 44 px em telas
touch. A versão compacta não bloqueia a movimentação.

O mapa local deixa de emitir comandos Canvas para pontos, formas e caminhos
inteiramente fora da sua área visível; a versão ampla mantém os pontos
pertinentes. Não se afirma uma taxa de FPS medida no computador do jogador.

## Verificação

Testes automatizados de conversão de coordenadas, chegada, separação entre
áreas, projeção/culling e disposição de nomes. Verificação de interação real em
Chromium desktop (1152×720), mobile (420×780) e landscape (844×390): abertura do
jogo, marcar e apagar, posição coerente, controles inteiramente visíveis,
indicador compacto; teclado e Escape no desktop. A navegação é independente dos
novos sistemas de combate e história.

Capturas da revisão final em Chromium (420×780): [mapa ampliado](art/atlas-marcadores/mobile-mapa.webp)
e [marcador compacto durante a exploração](art/atlas-marcadores/mobile-marcador.webp).
