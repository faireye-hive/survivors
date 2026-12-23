# Bairro da Olaria

O Santuário ganhou **144 m² de solo protegido fora da muralha original**, não casas e personagem aumentados. Sem lotes extras, a área passa de 1.007,5 para **1.151,5 m²**. Na Alameda do Portão, siga a rua de barro para oeste pelo trecho que antes era muro; a abertura de **3,30 m** leva à praça. Nenhum dos três portões antigos mudou de lugar.

![A mesma vista e a mesma câmera, antes e depois](passagem-antes-depois.webp)

À esquerda da praça fica a Casa do Oleiro: a porta leva a um ateliê com torno e moringas. Na parede do forno há um selo que pode ser lido. A banca vende água quando a feira está aberta; a compra usa o mesmo estoque, preço e carteira da feira. Não dá para comprar sem moedas, esvaziar estoque negativo ou reabrir para recomprar estoque. **Não há** receitas de cerâmica nem um novo NPC artesão nesta etapa.

| Praça no jogo | Banca no jogo |
| --- | --- |
| ![Casa e forno comunitário](praca-no-jogo.webp) | ![Moringas e toldo do balcão](moringas-no-jogo.webp) |

## Planta, arte e edição

O novo perímetro vai de x=−33,50 a −21,50 e z=−21 a −9 m; o centro da passagem é z=−15,45 m. A malha autoritativa está em `src/world/PotteryQuarter.js`. O terreno amostrado desta versão varia menos de 5 cm (há um desnível da borda do jardim a sudeste). A casa conserva a escala atual do personagem. Os outros lotes, destinos dos moradores, missões e portal leste não foram deslocados.

![Peças-fonte renderizadas no Blender](estudio.webp)

Abra **Olaria-do-Santuario.blend** no Blender. As quatro coleções editáveis são forno, banca, torno e conjunto de jarras. O edifício de enxaimel reutiliza o kit de casas e os canteiros reutilizam a alameda. Para regenerar as peças e o render a partir da fonte (Blender 4.3.2):

```sh
mkdir -p /tmp/olaria
blender -b -t 2 --python-exit-code 1 -P art/olaria/atelier.py -- /tmp/olaria
cp /tmp/olaria/kit.js src/render/three/assets/olaria/PotteryKit.js
npm test
npm run build
```

A praça usa três malhas estáticas (piso, estrutura, vidros), totalizando 8.720 triângulos. As proteções e a parede são lotes separados existentes; não há luz nem atualização por frame adicionada pela praça. A mata antes livre é substituída por duas árvores de pátio.

## Verificação

Navegador Chromium com WebGL2/SwiftShader, mesma câmera e mesma semente antes e depois. Valores são chamadas de desenho / triângulos no quadro, **não FPS** e não foram medidos no PC do jogador.

| Olhando para | Antes | Depois |
| --- | ---: | ---: |
| Passagem oeste | 122 / 469.334 | 127 / 448.581 |
| Praça do forno | 111 / 483.957 | 116 / 463.264 |
| Banca de moringas | 88 / 450.815 | 92 / 430.047 |

O teste com entrada de teclado percorreu 16,95 m pela antiga muralha; a compra acrescentou uma água, descontou duas moedas no estoque/preço usados nessa sessão e continuou salva após carregar. Ler a inscrição não cobrou de novo. A ida e a volta pela porta da Casa do Oleiro, o fechamento físico e visual das outras partes da muralha e a passagem com as quatro combinações de lotes têm testes separados.
