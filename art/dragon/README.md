# Ninhada do Basalto

![Matriarca e filhote, render do Blender](previa.jpg)

A Matriarca tem chifres de cobre voltados para trás, escamas de ardósia verde, garganta clara e asas cor de terracota. O filhote tem crânio mais largo, íris maiores, cauda e chifres curtos e asas menos desenvolvidas. As duas malhas são distintas.

**Inspecionar o que o jogo usa:** abra `dragoes.html` a partir do mesmo servidor que serve o jogo (`npm install && npm run dev`). Arraste para girar; compare repouso, alerta, passada, voo e sono. O modelo não acompanha o cliente fora do bestiário, a menos que outro módulo do jogo o importe.

**Editar:** abra `Ninhada-do-Basalto.blend` (Blender 4.3+). A coleção de cada dragão contém sua armadura e objetos separados por função e lado. O arquivo inclui câmera e luzes (F12). As poses de comportamento são calculadas no jogo; os ossos podem ser inspecionados/posados no Blender.

Da raiz do repositório:

```bash
# Reconstruir o .blend e as malhas do jogo a partir da escultura procedural.
blender -b -t 2 --python-exit-code 1 -P art/dragon/build.py -- --render /tmp/ninhada.png

# OU editar a geometria no .blend, salvar e exportar esse .blend (sem regenerar a escultura).
blender -b art/dragon/Ninhada-do-Basalto.blend -t 2 --python-exit-code 1 -P art/dragon/build.py -- --from-blend

node --test tests/dragon-family.test.js
npm test && npm run build
```

O exportador lê os vértices e ossos em repouso, o atributo de pontos `pigment_index` e até dois grupos de peso por vértice. Preserve os nomes dos 18 ossos e os atributos das malhas ao editar. No jogo, as cores vêm da paleta em `sculpt.py`, não de uma textura externa. Os modelos têm o nariz em +Z, os pés em Y≈0 e comprimento longitudinal normalizado em 1. O arquivo .blend nunca é enviado ao navegador como dependência da cena.

| Modelo | Vértices | Triângulos | Chamadas de desenho do modelo (passe principal) |
|---|---:|---:|---:|
| Matriarca | 12.365 | 22.824 | 1 |
| Filhote | 8.114 | 14.370 | 1 |

O esqueleto é individual por ator; filhotes reutilizam geometria e material entre si. As poses alteram a rotação dos ossos, sem reconstruir vértices por quadro. O custo de sombras, cenário e HUD é adicional; a contagem não é uma medição de FPS no computador do jogador.
