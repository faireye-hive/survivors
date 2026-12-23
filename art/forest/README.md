# Bosque do Vale · Blender

Quatro espécies originais para o vale e os arredores do povoado. O cedro tem tronco inclinado e patamares assimétricos; o abeto é alto e frio, com ramos pendentes. O carvalho forma uma copa larga sobre galhos abertos, e a bétula tem dois troncos claros, marcas na casca e folhagem âmbar. O pomar, as interações, o posicionamento e os limites dos caminhos não mudam.

**Editar:** abra `art/forest/Bosque.blend` no Blender 4.3.2 ou compatível. Altere os vértices em Edit Mode e o nó de cor Pigment de cada material. Há 4 modelos próximos e 4 silhuetas distantes (coleção oculta no ateliê). A câmera, a iluminação, o piso e os deslocamentos de exposição não vão para o jogo. O pivô de cada objeto fica no pé do tronco; aplique modificadores ou transformações de rotação/escala antes de exportar. Preserve as propriedades `survivors_species` e `survivors_lod`. Não é necessário instalar Blender para jogar ou compilar.

**Exportar suas edições**, a partir da raiz do repositório:
```sh
blender --background art/forest/Bosque.blend --python-exit-code 1 \
  --python art/forest/woodland_export.py -- src/render/three/assets/forest/WoodlandData.js
node --test tests/village-forest.test.js
npm run build
```

Para recriar os desenhos originais (não sobrescreve suas edições neste exemplo):
```sh
blender --background --python-exit-code 1 --python art/forest/grow.py -- \
  --runtime /tmp/woodland.js --blend /tmp/bosque-original.blend --render /tmp/bosque.png
```

| Espécie | Triângulos perto | Triângulos longe |
|---|---:|---:|
| Cedro | 848 | 100 |
| Abeto | 888 | 92 |
| Carvalho | 816 | 74 |
| Bétula | 830 | 66 |

O jogo expande a geometria uma vez por espécie e nível de detalhe ao criar o bosque; as árvores compartilham um único material de recorte (sem blend/transparência ordenada) e uma só textura procedural embutida de 96 × 96, e 8 lotes instanciados. A malha detalhada aparece até 20 m do centro de atualização do terreno; depois entra a silhueta simplificada, sem sombra projetada. Não há download de Blender, imagens ou um modelo separado para cada exemplar.

As copas do carvalho e da bétula preservam o sombreado suave do Blender. Sobre os grupos de folhas existem pequenos leques de folhas recortadas em relevo, em vez de blocos sólidos: o mesmo pincel procedural é embalado na cena Blender e exportado para o navegador. Galhos, troncos e agulhas de coníferas conservam as quinas. O módulo exportado ocupa cerca de 78 KiB (47 KiB gzip) para as oito malhas e o pincel juntos.
