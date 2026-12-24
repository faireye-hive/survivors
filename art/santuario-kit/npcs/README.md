# Moradores do Santuário — modelos Blender

Coleção original de habitantes adultos de fantasia medieval estilizada, em metros. São 14 identidades fixas (não escolhidas aleatoriamente): os 13 moradores da economia mais Elara, recepcionista da guilda Rosa dos Ventos. Visuais são estilizados para o jogo, não modelos fotorrealistas.

![Ficha frontal de todos os habitantes](moradores.webp)
![A mesma ficha, vista em três quartos](moradores-3-4.webp)

Da esquerda para a direita: **Ana, Bento, Cira, Davi, Elsa, Félix, Gia** na fila de cima; **Hugo, Inês, João, Lia, Mara, Nara, Elara** na fila de baixo. Os penteados e peças são malhas geométricas, não texturas sobre um quadrado. Chapéu, capacete, touca, tranças, ondas, coques, barba, aventais, cintos, bolsas e adornos distinguem as ocupações.

![Elara em três quartos](elara-retrato.webp)
![Elara de perfil](elara-perfil.webp)

## Editor e exportação

1. Abrir `Moradores-do-Santuario.blend` (Blender 4.3.2 ou superior). A cena tem iluminação, câmera e uma ficha de 14 moradores, em 56 instâncias de 42 coleções autorais. As coleções contêm malhas editáveis independentes de rosto esculpido, orelhas, olhos, penteados, vestuário e pernas.
2. Para editar um componente, no Outliner selecione a vista **Blender File > Collections** e vincule a coleção desejada à cena, ou selecione uma instância e use **Object > Apply > Make Instances Real** para editar cópias locais. As coleções originais estão no arquivo; não há bibliotecas externas.
3. Para regenerar todos os modelos, na raiz do repositório:

```sh
blender -b -t 4 -P art/santuario-kit/npcs/modelar.py
npx --yes @gltf-transform/cli@4.5.1 meshopt public/models/santuario/npcs.glb /tmp/npcs-comprimidos.glb --level high --quantize-position 16
npx --yes @gltf-transform/cli@4.5.1 validate /tmp/npcs-comprimidos.glb
cp /tmp/npcs-comprimidos.glb public/models/santuario/npcs.glb
```

O script também recria a ficha de renders e o .blend editável. Para reabrir e renderizar retrato e perfil:

```sh
cd art/santuario-kit/npcs
blender -b Moradores-do-Santuario.blend -t 4 -P renderizar.py
```

## Contrato de integração

- Cada ID possui `npc_<id>_upper` (tronco/cabeça), `npc_<id>_full` (tronco/cabeça/braços neutros), `npc_<id>_leg` (perna/clona-se o par por deslocamento), com versão `_far` simplificada, 84 nós no total. Frente +Z, vertical +Y em glTF, unidade metro. Torso/frente no referencial do ponto de apoio; a perna tem pivô no quadril, com o chão local em y = −0,644 m. A manga encontra o braço do rig em x = ±0,255, y = 1,32 m.
- Cores por vértice, normals, um material branco e uma malha por parte. Sem bitmaps, dependências externas, esqueleto duplicado ou lógica de economia. O runtime usa o rig de ofícios e seus objetos de mão com as cores em `npcs.json`; o modelo `full` é a base neutra para usos sem pose articulada. Os membros são partes separadas, não uma deformação esquelética complexa; preservam o sistema de animação existente.
- Malhas próximas: 10.776–14.026 triângulos por tronco, 704 por perna. Distantes: 3.009–3.924 por tronco, 280 por perna. O conjunto inclui as duas versões de tronco e os LODs, que são selecionados no jogo e não desenhados simultaneamente. O asset está comprimido com Meshopt e quantização de posição, sem textura nem custo de animação esquelética nova.
- Validação: exportação glTF e reabertura da cena no Blender, malhas presentes em todas as 42 coleções, renders frontal e lateral reais. O validador glTF reporta zero erros e zero avisos, apenas notas informativas (EXT_meshopt_compression não é validada pelo validador, buffer potencialmente não usado). O carregador do jogo é quem verifica a decodificação efetiva. Não há medição de FPS no Ryzen físico.
