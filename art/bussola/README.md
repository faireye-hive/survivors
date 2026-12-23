# Bússola de campo · mão esquerda do Guardião

O modelo em [Bussola-do-Guardiao.blend](./Bussola-do-Guardiao.blend) é a fonte editável usada na primeira pessoa. Não é uma imagem aplicada sobre o HUD. A manga do Guardião é de lã oliva; as outras classes reaproveitam a mesma mão com cores próprias. Nas três classes, o norte gira no mostrador conforme a direção do mapa, enquanto a caixa permanece na mão.

| Frente, perfil e verso (Blender) | Antes e depois no jogo (mesma câmera) |
| --- | --- |
| ![Pegada e instrumentos em três ângulos](./modelo.webp) | ![Antes e depois, vistos da praça](./comparacao.webp) |

## Abrir e alterar

1. Abra o arquivo no **Blender 4.3+**. Há coleções separadas para braço/luva, caixa fixa, peças móveis e estúdio. Os cinco dedos, punho, manga, correia, rebites, agulha e marcas do mostrador são malhas selecionáveis. A pegada é estática, não uma mão com esqueleto individual por dedo.
2. Se quiser experimentar outra pose só no Blender, mova a coleção usando seu controlador **Raiz · bússola e braço**. Para rodar somente o mostrador, use **Eixo norte · girar no mostrador** no eixo local **Y** (perpendicular ao mostrador).
3. Para levar **edições manuais** ao jogo, salve o .blend com a caixa e o mostrador na pose neutra. Mantenha os nomes das coleções e use materiais existentes da paleta. Execute:

   ```sh
   blender -b art/bussola/Bussola-do-Guardiao.blend --python-exit-code 1 -P scripts/compass-blender/bake_mesh.py -- src/render/three/assets/compass/trail-compass.mesh.js
   ```

4. Alternativamente, para uma alteração procedural reproduzível no modelo do jogo, edite [atelier.py](../../scripts/compass-blender/atelier.py). A partir da raiz do projeto, gere o estúdio, o arquivo editável e a malha compactada:

   ```sh
   blender -b -t 4 --python-exit-code 1 -P scripts/compass-blender/atelier.py -- /tmp/bussola --render
   cp /tmp/bussola/Bussola-do-Guardiao.blend art/bussola/
   cp /tmp/bussola/trail-compass.mesh.js src/render/three/assets/compass/
   npm ci
   npm test
   npm run build
   npm run dev
   ```

   Omita `--render` para dispensar as fotos. A regeneração via script reconstrói a malha: ela **não** importa edições manuais feitas a um .blend anterior.
5. Inicie uma partida e use a câmera de primeira pessoa. A bússola preserva a mira e o minimapa livres em retrato e paisagem, o balanço ao andar e a opção de movimento reduzido. No modo aéreo ela não é renderizada.

## Renderização

O jogo usa os mesmos vértices do Blender, com posição, normal, cor, rugosidade e metalicidade. O cenário de estúdio, as câmeras e o arquivo .blend não vão para o navegador. A malha do punho e da caixa tem **10.970** triângulos, e o conjunto móvel, **1.164**: **duas malhas e duas chamadas de desenho**, sem baixar texturas. Conferimos a cena na posição da praça em Chromium/WebGL por software, a 1120×720 e 390×844. Isso não é uma medição de FPS no PC do jogador.
