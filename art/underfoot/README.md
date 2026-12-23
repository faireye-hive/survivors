# Chão do Vale • terra, relva e junco

Abra **ChaoDoVale.blend** no Blender 4.3 para ver a bancada. A cena **01 · Estudos do chão** contém um corte de solo com uma trilha, três espécies de grama e seus materiais. A vitrine é uma cena de arte, não uma captura do jogo.

## Editar

* Na coleção **Matrizes de tufos · editar em modo local**, habilite o monitor de visibilidade e isole uma malha com a tecla de divisão numérica. Há seis originais, três próximos e três distantes. Altere as folhas no modo de edição. O pivô deve continuar no pé da planta, em metros. Mire na dobra longitudinal da folha; os pigmentos estão no atributo de cor de vértice **Pigmento**. As cópias espalhadas pela bancada compartilham a mesma malha.
* A cena **02 · Impressão das matrizes (2 m)** contém duas gravuras quadradas. Alterne a visibilidade das coleções **A · Filigrana, folhas e palha** e **B · Saibro e lascas de xisto** para editar uma de cada vez. Cada seixo tem um lado sombreado e uma face mais clara; a relva recebe marcas curvas e grupos de palha. Respeite as cópias das formas que atravessam a borda para preservar a repetição.
* O exportador renderiza as gravuras em vista ortográfica com cor linear. O PNG de 256 × 256 guarda relva em vermelho, terra em verde e palha seca em azul. O material lê as camadas com **uma** amostra por fragmento, não uma por canal. Um texel neutro mantém o chão utilizável enquanto a imagem carrega. O campo distante usa mipmaps.

## Exportar de verdade o que você editou

Na raiz do repositório:

```sh
blender -b art/underfoot/ChaoDoVale.blend -t 2 --python-exit-code 1 \
  -P art/underfoot/export.py -- "$PWD"
npm ci
npm test
npm run build
npm run dev
```

O comando exporta os **objetos atuais** da fonte para `src/render/three/assets/underfoot/herbarium.js` e `ground-plates.png`. Commitar o .blend e os dois resultados. O jogo não baixa o Blender nem o .blend.

Para regenerar **do desenho original** (sobrescreve as edições no .blend; execute numa cópia), ou fazer uma imagem da bancada:

```sh
blender -b -t 2 --python-exit-code 1 -P art/underfoot/author.py -- "$PWD" /tmp/chao-do-vale.png
```

## Integração

| Habitat | Detalhe próximo | Distante |
|---|---:|---:|
| Relva rasteira | 35 triângulos | 9 |
| Festuca de folha longa | 35 | 9 |
| Junco com duas espigas | 40 | 9 |

Mesmo limite de seis lotes instanciados e mesma distribuição/vento/LOD. Nenhuma nova luz, sombra de tufo, colisão, superfície ou amostragem de altura. A cobertura de trilhas já existente mistura a tinta de terra com o gramado. As margens reais do rio, recortes, pontes, rampas e geometria de estradas não são remodelados por esse material.

### Imagens de revisão

[Antes e depois dentro do jogo (câmera idêntica)](no-jogo.webp) • [Render do estudo no Blender](bancada.webp).
