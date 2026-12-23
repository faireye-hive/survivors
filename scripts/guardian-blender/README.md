# Guardião — ateliê Blender

Exportação reproduzível a partir da **mesma malha procedural jogável** (incluindo a edição atlas e as suas juntas rígidas). O arquivo .blend é uma cópia editável dessa malha com cores de vértice, iluminação e cinco câmeras. Não contém rig de armature/skin weights; mover as juntas pai move as peças correspondentes. Vértices duplicados com atributos idênticos são unidos e triângulos degenerados com índices repetidos são omitidos na transferência para o Blender. Não é uma malha reconstruída a partir da imagem conceitual. O jogo não depende do Blender.

Na raiz do repositório, com Node.js, dependências instaladas e Blender 4.3:

```bash
node scripts/guardian-blender/export.mjs /tmp/guardian/guardian.json
blender -b -t 4 --python scripts/guardian-blender/studio.py -- /tmp/guardian/guardian.json /tmp/guardian --render
```

Abra `/tmp/guardian/guardian.blend`. A coleção 01 contém o modelo com juntas independentes; a coleção 02 contém o cenário de apresentação. Use Material Preview para ver a pintura e selecione uma câmera para inspecionar frente, perfil, costas e retrato. Alterações no .blend não são importadas automaticamente pela build web. Sem `--render`, gera somente a cena editável.

Com Pillow instalado, também é possível montar uma ficha de quatro ângulos a partir dos PNGs reais, sem alterações na geometria nem na pintura:

```bash
python3 scripts/guardian-blender/sheet.py /tmp/guardian
```

O arquivo resultante é `guardian-turnaround.png`. Para uma prévia rápida, use `--samples 24` no comando do Blender; o padrão é 96 amostras em Cycles.
