# Fauna do Atlas

A **Aranha da Ruína** tem oito pernas, dois grupos de apoio alternados, pedipalpos e quelíceras azul-esverdeadas. O **Morcego sombrio** tem pavilhões auriculares, folha nasal, polegar livre e patágios curvos sustentados pelos dedos; recolhe as asas quando a rotina territorial indica sono. São as espécies existentes: o alcance de interação, as colisões, a agressividade e as recompensas continuam com os valores do jogo.

## Abrir e reproduzir

Abra `Fauna-do-Atlas.blend` no Blender 4.3 ou superior. O Outliner separa as duas espécies e o estúdio. As pernas guardam as poses em **Object Data Properties → Shape Keys**. A cena inclui câmera de retrato e iluminação; F12 renderiza os dois animais.

Da raiz do repositório:

```bash
blender -b -t 4 -P art/fauna/build.py -- /tmp/fauna-do-atlas
node --test tests/atlas-fauna.test.js tests/opponents-art.test.js
npm run build
```

O script recompõe a malha a partir das formas autorais, atualiza `src/render/three/assets/fauna/MeshData.js` e grava o arquivo Blender e um render PNG no diretório escolhido. Para alterações reproduzíveis, edite o gerador e reexporte. Mudanças feitas apenas no .blend não são lidas pelo gerador. O jogo usa a malha indexada exportada, **não** o arquivo .blend. Não há texturas ou downloads de modelos em tempo de execução.

| Espécie | Triângulos | Malhas/chamadas de desenho por animal (sem sombra/hud) |
|---|---:|---:|
| Aranha | 4.052 | 1 |
| Morcego | 2.912 | 3 (corpo e duas asas) |

As instâncias compartilham geometrias e materiais, não o movimento dos membros. Os controles de movimento reduzido suprimem a passada das pernas e diminuem o bater de asas. Não é uma medição de FPS em todo dispositivo.
