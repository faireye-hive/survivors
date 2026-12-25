# Trilha dos Carvoeiros · região oeste do Novo Santuário

Agora a estrada do Poente continua pela mata noroeste e retorna à trilha da Mina do Âmbar. O caminho forma um circuito conectado à Pedreira; não é um portal ou extensão decorativa sem colisão.

- **66,59 m de trilha contínua**, com ramal de 3,32 m para o Mirante do Carvoeiro, total de 69,91 m amostrados.
- A trilha principal mede 2,8 m de largura e segue o terreno compartilhado com o jogador; inclinação máxima amostrada de 26,1% no conjunto. As árvores e pedras que ocupariam a estrada são removidas da renderização e das colisões pela mesma reserva de terreno.
- Marcos gravados, placas, pedras cobertas por vegetação, trilha sinuosa, e uma construção abandonada no alto da colina. O mirante tem paredes sólidas, arco quebrado, braseira apagada, tábuas, carvão e piso assentado no relevo. A entrada pode ser percorrida.
- O ponto de descoberta `mirante-carvoeiro` fica no ramal, à entrada do abrigo (-87,2 m, -41,1 m); o registro de descoberta é delegado ao sistema comum, sem duplicar recursos ou recompensas.
- Cenário estático em lotes espaciais, 7.120 triângulos em 12 malhas, sem novas luzes ou sombras projetadas. Não se apresenta estimativa de FPS em hardware real.

## Referência visual

A proposta foi criada a partir da captura real **antes-mirante.webp**. O conceito representa a direção artística, não o jogo implementado: a versão jogável preserva as proporções low-poly, o aclive existente e as aberturas transitáveis.

![Conceito gerado, não é uma captura do jogo](art/estradas-poente/conceito.webp)

## Comparação real

| Entroncamento do Poente: antes | Entroncamento do Poente: depois |
|---|---|
| ![](art/estradas-poente/antes-juncao.webp) | ![](art/estradas-poente/depois-juncao.webp) |

| Colina do Mirante: antes | Colina do Mirante: depois |
|---|---|
| ![](art/estradas-poente/antes-mirante.webp) | ![](art/estradas-poente/depois-mirante.webp) |

Vista próxima do abrigo implementado e chegada ao acesso real da mina:

![](art/estradas-poente/depois-abrigo.webp)

![](art/estradas-poente/depois-mina.webp)

## Verificação

Chromium desktop em primeira pessoa, imagens reais de 960 × 600. Em ambas as execuções o personagem partiu do ponto de nascimento e chegou por movimentos de colisão às duas posições de câmera idênticas (-94, 1,5) e (-90, -34). O percurso antes utilizou desvios reais em torno da vegetação; o depois percorreu diretamente os nós novos, ramal e retorno, chegando ao ponto real da Mina do Âmbar (-62, -43,9) com indicação de entrada. Testes e navegador repetidos depois do polimento das lajes e placa do abrigo, sem erros JavaScript.

Três testes específicos do Poente (largura inteira, declive, conexão, colisões, acesso ao interior e orçamento de malhas), dois testes de acesso a aventuras e seis testes de fauna passaram. As 39 criaturas do mapa permanecem válidas. A execução limitou-se ao desktop e ao acesso da mina; a masmorra existente não foi modificada.
