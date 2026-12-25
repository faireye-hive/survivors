# Pico Sem Nome · a floresta retoma as ruínas

## Referência visual e execução

A referência fotográfica foi a [captura anterior do jogo](art/pico-novo-santuario/trilha-e-ruinas.webp). A partir dela foi gerada e revisada uma proposta de imagem, preservando as estátuas, pedras, inscrições e os mecanismos, com hera nos pilares, samambaias, musgo e flores discretas. A imagem gerada foi inspecionada na ferramenta, mas seu arquivo não foi retornado para arquivar neste repositório. Não se confunde com as capturas abaixo; o jogo preserva sua iluminação e estilo low-poly, portanto as plantas permanecem geometricamente simplificadas.

- Trilha das Inscrições: plantas baixas e flores junto às margens do caminho real.
- Pátio de pedra: pigmento mais claro no piso e nas pedras antigas, pequenas manchas de musgo, heras nos pilares e cantos dos painéis, sem ocultar os textos.
- Uma única malha decorativa estática, determinística, com 2.234 triângulos, sem sombra própria ou luz extra. A composição completa continua abaixo de 30 mil triângulos.
- Nenhuma alteração nas alturas, volumes sólidos, caminhos, interações, missões e recompensas. A cópia do antigo Vale mantém a aparência original.

## Capturas reais comparáveis

As quatro imagens são capturas do jogo no Chromium, obtidas em primeira pessoa nos mesmos pontos e ângulos, antes e depois da alteração.

| Trilha das Inscrições | Pátio das ruínas |
|---|---|
| Antes ![](art/pico-atmosfera/antes-trilha.webp) | Antes ![](art/pico-atmosfera/antes-portal.webp) |
| Depois ![](art/pico-atmosfera/depois-trilha.webp) | Depois ![](art/pico-atmosfera/depois-portal.webp) |

## Acesso e verificação

Do nascimento no Novo Santuário, siga pelo portão norte e vire à esquerda na Trilha das Inscrições, em direção ao Pico Sem Nome. O percurso foi repetido com a movimentação real de colisões `moveInCity` na página do jogo (a partir do nascimento e pelos nós do caminho), sem teletransportar o personagem. A câmera foi ajustada somente nos dois pontos de comparação: (-20, -46,8), de frente para oeste; (-27, -47,8), de frente para norte. As duas execuções chegaram às mesmas posições e alturas, sem erros de JavaScript. Testes direcionados: 8/8; as sete estações podem ser alcançadas, e a recompensa continua única. Foi acrescentado um teste de determinismo, limites e orçamento da malha. Não se mediu desempenho em hardware real nem se refez o percurso por toque.
