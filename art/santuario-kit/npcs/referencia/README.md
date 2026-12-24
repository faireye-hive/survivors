# Elara e Hugo — interpretação 3D das fichas de personagem

Esta pasta preserva as duas fichas de referência e as malhas originais do kit. A arte do jogo reproduz as formas, feições e elementos de figurino das fichas com uma interpretação estilizada para tempo real. **Não** são as fichas 2D projetadas como planos nem cópias fotorealistas.

![Ficha original de Elara](elara-ficha.webp)
![Ficha original de Hugo](hugo-ficha.webp)

## Modelos reais e comparação

![Antes do retrabalho, modelos 3D](antes-frente.webp)
![Depois, mesma câmera ortográfica e escala](depois-frente.webp)
![Três quartos](depois-tres-quartos.webp)
![Costas](depois-costas.webp)
![Elara em detalhe](depois-elara-rosto.webp)
![Hugo em detalhe](depois-hugo-rosto.webp)

As geometrias foram refeitas de acordo com a referência:
- **Elara (1,68 m até o cabelo)**: rosto oval adulto, olhos com íris e pupilas encaixadas nas pálpebras, sobrancelhas, cabelo castanho ondulado com risca central, duas mechas laterais, ondas longas, trança meia-presa e fita verde. Sobretudo verde de corte aberto e ajustado no torso, camisa marfim com amarração, galões e bordados folha/haste, broche da rosa-dos-ventos e bolsa de couro atravessada, cintos, calça e botas com cadarços.
- **Hugo (1,81 m até o cabelo)**: rosto masculino adulto com maxilar mais quadrado, cabelo curto varrido lateralmente, barba e bigode, camisa castanha com gola aberta e mangas enroladas, avental longo marrom escuro com bolsos, suspensórios cruzados nas costas, fivelas e cinto, calça de trabalho e botas altas.
- Rosto e mãos têm superfície anatômica e dedos reais; o vestuário, cabelos, relevos, costuras, adereços e pintura discreta são malhas autorais editáveis. Não há textura de imagem 2D nem serviço de IA no runtime.

## Origem e licença anatômica

A anatomia de cabeça e mãos parte de dados **CC0 1.0 Universal** de [MakeHuman](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482), revisão fixa `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`. A malha base e os alvos de morfologia estão explicitamente abrangidos pela [licença dos ativos na revisão](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md). Texto CC0 integral: [LICENCA-CC0.md](LICENCA-CC0.md). Atribuição voluntária à equipe MakeHuman, Data Collection AB, Joel Palmius e Jonas Hauquier. Nenhum código AGPL do MakeHuman foi utilizado ou incorporado.

A geometria foi extraída de [base.obj](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj) e dos [targets](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/targets) macrodetails/caucasian-female-young, caucasian-male-young, universal-female-young-averagemuscle-minweight, universal-male-young-maxmuscle-averageweight; head/head-oval, head-square, head-age-incr; chin/chin-width-decr, chin-width-incr, chin-prominent-incr; mouth/mouth-angles-up, mouth-upperlip-volume-incr, mouth-lowerlip-volume-incr; cheek/l-cheek-bones-incr, r-cheek-bones-incr; expression/units/caucasian/mouth-corner-puller. Os pesos individuais são guardados no script de preparação e no JSON comprimido. Somente cabeça, mãos, globos oculares, pesos de cor dos lábios e pontos articulares são incluídos em `anatomia_cc0.json.gz`. O restante do corpo nu não é distribuído como malha; todos os NPCs em cena permanecem vestidos.

As fichas são referências artísticas geradas para o projeto; não foram usadas como texturas. Todos os demais elementos visuais foram modelados para o Santuário.

### Reproduzir

A base derivada já está presente em `anatomia_cc0.json.gz`, portanto não há download na execução normal do Blender:

```sh
# Opcional: regenerar a base derivada com as fontes CC0 da revisão fixa:
python3 art/santuario-kit/npcs/referencia/baixar_anatomia.py /tmp/mh-cc0
python3 art/santuario-kit/npcs/referencia/preparar_anatomia.py /tmp/mh-cc0

# Regenerar os 14 personagens com Blender 4.3.2:
blender -b -t 4 -P art/santuario-kit/npcs/modelar.py
npx --yes @gltf-transform/cli@4.5.1 meshopt public/models/santuario/npcs.glb /tmp/npcs-comprimidos.glb --level high --quantize-position 16
npx --yes @gltf-transform/cli@4.5.1 validate /tmp/npcs-comprimidos.glb
cp /tmp/npcs-comprimidos.glb public/models/santuario/npcs.glb

# Reabrir o .blend e renderizar os modelos de referência:
cd art/santuario-kit/npcs
blender -b Moradores-do-Santuario.blend -t 4 -P referencia/renderizar_referencia.py
```

### Limites do modelo

São peças rígidas articuladas pelo sistema de ofícios, não um personagem com deformação esquelética facial ou tecido simulado. Os dedos possuem curvatura de repouso, mas não animação individual. Cabelo e bordados são esculpidos em geometria estilizada, não microfios ou textura fotorreal. A fidelidade foi conferida em renders frontal, costas, perfil e três quartos. Não se afirma desempenho medido no Ryzen do jogador.
