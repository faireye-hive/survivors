# Escala humana no Santuário

![Antes e depois: o mesmo Guardião junto ao chalé, à oficina e às bancas](comparacao.webp)

Os pares são capturas do renderizador do jogo no Chromium. A câmera de comparação fica parada no mesmo lugar; jogador, terrenos, cores e lotes são os do jogo. Não são imagens conceituais. A versão anterior é `dfc5e48`. No jogo, **50 unidades de simulação = 1 metro de cenário**. O personagem não deve definir o tamanho da cidade inteira.

## O que mudou, em metros

| Referência | Antes | Agora |
|---|---:|---:|
| Guardião, botas ao cabelo | 2,25 | 1,86 |
| Patrulheiro / Mago, incluindo equipamento na cabeça | 2,23 / 2,31 | 1,92 / 1,99 |
| Câmera em pé: Guardião / Patrulheiro / Mago | 1,87 para todos | 1,68 / 1,61 / 1,62 |
| Chalé: topo do arco a partir da soleira | 1,52 | 2,14 |
| Escola: topo do arco a partir da soleira | 1,79 | 2,21 |
| Seis fachadas do norte: face inferior da travessa acima da base do lote | 1,39 | 2,17 |
| Oficina: passagem no eixo da varanda, da pedra real até a viga | 1,58 | 2,11 |
| Feira: ponta mais baixa da franja à frente do balcão | 1,45 | 2,00 |
| Casa por dentro: altura da mesa / banco | 0,99 / 0,52 | 0,77 / 0,46 |

As aberturas centrais dos arcos medem 1,04 m de largura no chalé e 1,14 m na escola. O topo arredondado é mais alto no centro do que nas laterais. As variações de altura do Bairro Oeste agora agem no telhado, não esticam a porta. O balcão (0,775 m) e o poço (2,244 m ao topo) não foram redimensionados; somente as bancas receberam toldos mais altos. Na casa, a louça e a comida acompanham a nova mesa. A animação do corpo não faz a câmera balançar.

## O que foi medido e mantido

- **Interiores instanciados:** casa 9,68 × 8,14 m de piso e oficina 9,50 × 8,00 m. A passagem interior da casa tem cerca de 1,56 m de largura e 2,35 m até a viga; na oficina a travessa interna está a 2,36 m do nível do piso, antes da pequena soleira. É intencional haver mais espaço do que na fachada; os dois interiores não passaram a ocupar terreno na cidade.
- **Mobiliário e muralhas:** colchão 1,53 × 2,25 m, topo a 0,55 m; cortina da muralha nominal de 1,74 m e ameias a 2,14 m. Guarita a 5,12 m; a grade elevada não foi abaixada para caber na câmera.
- **Moradores e natureza:** os 13 moradores da cidade em pose neutra medem 1,69–2,03 m com chapéus/toucas; Lia mede 1,79 m. Árvores originais do bosque antes da variação de escala por instância: cedro 4,08 m, pinheiro 4,58 m, carvalho 4,29 m e bétula 4,93 m. Na pose neutra da fauna fantástica, a aranha tem 1,55 m de largura e 0,59 m de altura; o morcego tem envergadura de 1,91 m. Espécies não receberam uma escala humana genérica.
- Câmera em primeira pessoa: a altura é a mesma dentro e fora, conforme a classe. Não alteramos FOV, colisões, alcances de interação/combate, coordenadas, lotes ou velocidade. A cena de apresentação do Guardião permanece em unidades de autoria.
- **Validação reproduzível:** `node --test tests/human-scale.test.js tests/market-blender-props.test.js`; depois `npm test && npm run build`. Os testes inspecionam as malhas exportadas e atravessam raios na varanda, nos seis batentes do norte, no banco e na mesa. As entradas e saídas da casa também foram acionadas no navegador com as três classes. O chalé/escola conservam 2.182/2.022 triângulos; não houve adição de malhas ou luzes. Isto não é um benchmark de FPS de hardware físico.

## Próximos modelos para Blender, por retorno visual

1. **Pessoas da cidade.** `TownActors.js` já dá roupas, ferramentas e rotinas diferentes, mas monta todos os rostos a partir da mesma cabeça facetada e os braços e pernas são rígidos. Começar por Lia (mercado), Nara (cura) e Mara (escola); preservar os lotes instanciados e a identificação visual de cada profissão.
2. **Oficina e fachadas de ofício do Norte.** `VillageScenery.js` ainda monta esses prédios de madeira com caixas, prismas e telhas repetidas. A oficina aberta, a ferraria, a botica e a cozinha são vistas de perto e têm ofícios que justificam silhuetas diferentes. Começar pela oficina jogável, sem refazer o chalé ou a escola já modelados.
3. **Cultivos e objetos que se colhem.** Os estágios de trigo/cenoura, irrigação e pomar já existem em `VillageFarms.js`, `FarmlandScenery.js` e `OrchardScenery.js`. Priorizar feixes maduros, folhagem e frutos; diferenciar broto/pronto para colher pela silhueta antes de adicionar ornamentos. Continuar compartilhando a geometria entre todos os canteiros.

**Não repetir trabalho:** o Guardião já possui malha própria e exportador para Blender; há quatro espécies do bosque, chalé/escola, poço, duas bancas, aranha e morcego com fontes de arte próprias. Não confundir o guerreiro clássico da galeria com o Guardião usado no jogo. Dragões, costa/oceano, solo e fauna de biomas são frentes paralelas; esta inspeção não certifica ativos delas nem os inclui neste PR.
