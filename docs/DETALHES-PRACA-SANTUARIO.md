# Praça do Novo Santuário — detalhes

Referência de direção de arte: estudo conceitual da praça de mercado, com calcário, madeira quente, toldos verde-musgo e vinho, vasos floridos, cestos, bancas e poço coberto. A implantação existente continua a mesma; não é uma nova geometria de cidade. São complementos tridimensionais procedurais em metros, com cores por vértice, sem texturas ou dependências externas.

## Conjunto realizado

- Quatro bancas existentes (centros `(-6,5)`, `(-6,7)`, `(6,-5)`, `(6,-7)` em X/Z): lona de duas águas com costuras e bordas recortadas, ferragens, travamentos e painéis de madeira; mercadorias variadas (horta, pomar, cerâmica e padaria) em caixas sarrafeadas; cestos arredondados e vasos terracota com flores.
- Duas fontes existentes: bordas de calcário segmentado, faixas de pedra trabalhadas. A fonte norte `(-6,-5)` ganha coberta de telha, estrutura de madeira, corda, roldana e balde; a fonte sul recebe remate esculpido. A coluna e água preexistentes permanecem.
- Não altera os marcadores, economia, NPCs, portas, mapa, relevo, tamanho dos edifícios ou inventário. A decoração é visual, sem interação de compra adicional; as interações originais permanecem.

## Limites e teste

`buildSantuarioPlazaDetails(room)` retorna `{group,entries,update(x,z),dispose()}`. Adicionar a cada cena de cidade, atualizar antes de qualquer retorno antecipado na função de câmera e liberar no descarregamento. Cada conjunto é uma única malha com material compartilhado. São 25.136 triângulos em seis lotes, com geometria visível somente até 52 m e sombras somente até 23 m. O custo de desenho é de no máximo seis malhas adicionais na passada principal (sem carga extra de modelos, texturas ou mapas de sombra). Não há reconstrução contínua da geometria.

O teste `node --test tests/santuario-plaza-details.test.js` verifica os vértices de peças abaixo de 2,10 m contra a colisão oficial do mapa: todos permanecem nos obstáculos já existentes (raio de colisão do jogador incluído). Confirma altura de origem, orçamento geométrico, descarte, corredor axial livre e acesso à banca da Lia e à interação da história da fonte.

Capturas do Chromium em primeira pessoa, entrando pelo menu oficial e posicionando a câmera de inspeção em coordenadas caminháveis: (-1,1) olhando (-6,-5) para a fonte norte; (0,7) olhando (-6,5) para a feira; (0,0) olhando (6,-5) para o lado leste. Não são imagens geradas nem promessa de FPS no Ryzen; a qualidade final também depende do restante da implantação da cidade.
