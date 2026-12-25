# Cidade de Cinza: remaster visual

## Ponto de partida e direção artística

A captura abaixo foi feita no jogo, depois de entrar no sumidouro do Novo
Santuário. As passarelas, os edifícios e as ilhas já existiam; a proposta
foi tornar este destino legível e visualmente distinto, sem reconstruir
a navegação ou alterar as missões.

| Antes (jogo) | Conceito gerado a partir da captura |
| --- | --- |
| ![Mirante antes](art/cinder-remaster/antes-mirante.webp) | ![Conceito visual, não captura do jogo](art/cinder-remaster/conceito.webp) |

O conceito inspira o enquadramento, o basalto aparente, as molduras
arqueadas em bronze, a pavimentação, as estalactites e as cascatas
de lava. As torres foram preservadas nas suas posições reais: a escala
exagerada no conceito não foi copiada, para evitar mudar colisões e
dimensões da cidade.

## Resultado implementado (capturas reais)

| Local e enquadramento idêntico | Antes | Depois |
| --- | --- | --- |
| Mirante (0, 62) | ![antes](art/cinder-remaster/antes-mirante.webp) | ![depois](art/cinder-remaster/depois-mirante.webp) |
| Avenida (0, 17) | ![antes](art/cinder-remaster/antes-avenida.webp) | ![depois](art/cinder-remaster/depois-avenida.webp) |
| Memorial (0, 3) | ![antes](art/cinder-remaster/antes-memorial.webp) | ![depois](art/cinder-remaster/depois-memorial.webp) |
| Jardim (46, -11.85) | ![antes](art/cinder-remaster/antes-jardim.webp) | ![depois](art/cinder-remaster/depois-jardim.webp) |

- Quatorze edifícios originais têm fiadas de basalto, arcos de janelas e
  detalhes de bronze. As duas torres têm cobertura escalonada e
  semi-arcos elevados, sem bloquear a avenida.
- A pavimentação segue o eixo real das oito passarelas sem a oscilação
  das lajes antigas. As juntas e faixas metálicas são superficiais,
  sem degraus extras no percurso. Os marcos luminosos têm bases e frisos.
- Um teto rochoso estratificado, com estalactites, passa a enquadrar a
  silhueta. As três cascatas existentes são mais largas e luminosas.
- O memorial tem inscrição e o Jardim das Brasas ganhou um desenho
  circular de pedras e cristais baixos, mantendo livre a chegada oeste.
- As texturas são geométricas/procedurais de baixa complexidade, não
  imagens pesadas carregadas em tempo de execução. Todo o vitral, os
  elementos sólidos e a abóbada permanecem agrupados em malhas estáticas.
  Nenhum novo ponto de luz dinâmico ou arquivo de textura foi adicionado.

## Validação

A geometria tem o orçamento fixo de 33 malhas e menos de 100 mil
triângulos, com teste específico. Os testes de queda, colisões,
passarelas, sino, recompensas e retorno foram preservados. O percurso
de verificação no Chromium foi feito no Novo Santuário: entrada
pela cratera, mirante, avenida, memorial, passarela leste, jardim,
retorno pela passarela, Portal das Cinzas e reaparecimento fora do
gatilho original da cratera. As posições intermediárias foram
percorridas em pequenos passos com a função de movimentação real
do jogo; a câmera foi alinhada para comparar as mesmas vistas.
Não se mediu FPS no computador físico do jogador. Os edifícios
continuam ruínas externas, não novos interiores habitáveis.
