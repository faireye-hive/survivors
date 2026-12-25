# Estradas do leste · Novo Santuário

## Referência e intenção visual

A margem do rio já tinha árvores e animais, mas nenhum caminho prolongado
para o norte. As capturas abaixo foram retiradas do jogo no mesmo terreno.
O conceito foi gerado a partir da primeira captura; é uma proposta de
direção artística, não um print de uma versão implementada.

| Antes, no jogo | Estudo visual |
| --- | --- |
| ![Margem antes](art/east-road-remaster/antes-margem.webp) | ![Conceito gerado, não jogável](art/east-road-remaster/conceito.webp) |

O conceito pede uma trilha contínua rente ao rio, pequenas pedras de
bordadura, vegetação ripária, marcos de pedra com placa verde, um abrigo
de madeira e uma silhueta monumental na crista. O jogo conserva toda
a geografia original, inclusive árvores, rio e os limites físicos.

## Como explorar

1. Saia pelo portão leste, atravesse a ponte e siga a placa
   **Cartógrafos**, virando ao norte da Estrada da Travessia.
2. O Caminho dos Cartógrafos tem **83 m** de curvas suaves, passa por
   um abrigo de madeira e ruínas de um aqueduto e termina no **Mirante
   dos Cartógrafos**. A rosa armilar de bronze recorda os antigos
   responsáveis por medir as cheias. O ponto de descoberta fica na
   junção das duas estradas.
3. Continue pelo **Circuito da Crista**, uma volta de **73,5 m** com
   outro abrigo, placas e marcas de pedra. Retorne pela Trilha do Farol
   à Estrada da Travessia e à ponte.
4. Para o sul, tome a trilha já existente da Cidade Afundada; na altura
   de (95,16), a nova **Trilha das Comportas Perdidas** segue por outros
   **67,4 m** ao sul, passa pelas ruínas de um canal e termina num marco
   com banco. Pode voltar pelo mesmo caminho; não há precipício falso
   nem teleporte para fora da região.

São cerca de **224 metros de novas trilhas**, além da rede existente.
Os três trechos medem de 2,2 a 2,4 m de largura. As cores são distintas:
terra clara no rio, terra ocre na crista e cascalho acinzentado nas
comportas. As bordas são baixas; fundações, pilares, bancos e marcos
altos têm colisões reais fora da largura útil.

## Capturas reais, mesmas posições e câmeras

| Lugar | Antes | Depois |
| --- | --- | --- |
| Margem (87,−19), norte | ![antes](art/east-road-remaster/antes-margem.webp) | ![depois](art/east-road-remaster/depois-margem.webp) |
| Mirante (100,−78), sul | ![antes](art/east-road-remaster/antes-mirante.webp) | ![depois](art/east-road-remaster/depois-mirante.webp) |
| Acesso das cisternas (92,26), sul | ![antes](art/east-road-remaster/antes-cisternas.webp) | ![depois](art/east-road-remaster/depois-cisternas.webp) |

Outras vistas jogáveis:

- ![Abrigo da crista](art/east-road-remaster/depois-abrigo-crista.webp)
- ![Extremo sul](art/east-road-remaster/depois-extremo.webp)

## Validação e custo

A passarela do rio continua sendo a única travessia: os trechos novos
não modificam o terreno nem permitem cruzar a margem íngreme. Foram
verificados todos os pontos amostrados e suas bordas, as inclinações,
a conexão a partir da praça e o percurso completo de ida e volta.
A cenografia tem vinte lotes estáticos com **21.658 triângulos**, sem
luz dinâmica, sem textura externa adicional e sem callbacks por quadro.
A reserva dos trechos permite conservar os **39 animais e 14 habitats**,
com seus movimentos longe da faixa da estrada. Os testes específicos de
fauna e navegação passaram. As fotos de comparação usam Chromium em
960×540 e os mesmos enquadramentos; o teste de percurso percorreu
as funções de movimento do jogo, e não mede FPS no Ryzen do jogador.
