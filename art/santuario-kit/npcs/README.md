# Moradores do Santuário — modelos Blender

Coleção original de habitantes adultos de fantasia medieval estilizada, em metros. São 14 identidades fixas (não escolhidas aleatoriamente): os 13 moradores da economia mais Elara, recepcionista da guilda Rosa dos Ventos. Visuais são estilizados para o jogo, não modelos fotorrealistas.

![Ficha frontal de todos os habitantes](moradores.webp)
![A mesma ficha, vista em três quartos](moradores-3-4.webp)

Da esquerda para a direita: **Ana, Bento, Cira, Davi, Elsa, Félix, Gia** na fila de cima; **Hugo, Inês, João, Lia, Mara, Nara, Elara** na fila de baixo. Os penteados e peças são malhas geométricas, não texturas sobre um quadrado. Chapéu, capacete, touca, tranças, ondas, coques, barba, aventais, cintos, bolsas e adornos distinguem as ocupações.

## Elara e Hugo — versão baseada nas fichas

Elara e Hugo receberam nova modelagem de anatomia, roupas, cabelo e mãos com base nas fichas geradas para o projeto. Abra [a documentação, fichas, licença CC0 e comparação antes/depois](referencia/README.md). Os outros doze moradores continuam com os mesmos modelos.

![Antes do retrabalho](referencia/antes-frente.webp)
![Depois do retrabalho](referencia/depois-frente.webp)

## Editor e exportação

1. Abrir `Moradores-do-Santuario.blend` (Blender 4.3.2 ou superior). A cena tem iluminação, câmera e uma ficha de 14 moradores, em 56 instâncias de 42 coleções autorais de montagem e 8 coleções de membros de Elara/Hugo. As coleções contêm malhas editáveis independentes de rosto esculpido, orelhas, olhos, penteados, vestuário e pernas.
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

- Cada ID possui `npc_<id>_upper` (tronco/cabeça), `npc_<id>_full` (tronco/cabeça/braços neutros), `npc_<id>_leg` (perna/clona-se o par por deslocamento), com versão `_far` simplificada, 92 nós no total (84 de corpo/pernas mais 8 peças específicas de braços e mãos). Frente +Z, vertical +Y em glTF, unidade metro. Torso/frente no referencial do ponto de apoio; a perna tem pivô no quadril, com o chão local em y = −0,644 m. Para os 12 modelos anteriores, a manga encontra o braço do rig em x = ±0,255, y = 1,32 m. Elara e Hugo têm malhas `_sleeve`, `_forearm`, `_hand_l`, `_hand_r` e pivôs próprios em `npcs.json` (quadril 0,82 e 0,89 m). As mãos e mangas preservam os encaixes de ofícios.
- Cores por vértice, normals, um material branco e uma malha por parte. Sem bitmaps, dependências externas, esqueleto duplicado ou lógica de economia. O runtime usa o rig de ofícios e seus objetos de mão com as cores em `npcs.json`; o modelo `full` é a base neutra para usos sem pose articulada. Os membros são partes separadas, não uma deformação esquelética complexa; preservam o sistema de animação existente.
- Malhas próximas dos 12 modelos anteriores: 10.776–14.026 triângulos por tronco, 704 por perna; distantes 3.009–3.924 por tronco e 280 por perna. Elara e Hugo têm cerca de 30 mil por tronco na proximidade e 8,2–8,4 mil no LOD distante; as mãos anatômicas são aproximadamente 3.240 triângulos cada. O pacote inteiro comprimido pesa 2,96 MB. O conjunto inclui as duas versões de tronco e os LODs, que são selecionados no jogo e não desenhados simultaneamente. O asset está comprimido com Meshopt e quantização de posição, sem textura nem custo de animação esquelética nova.
- Validação: exportação glTF e reabertura da cena no Blender, malhas presentes em todas as 42 coleções, renders frontal e lateral reais. O validador glTF reporta zero erros e zero avisos, apenas notas informativas (EXT_meshopt_compression não é validada pelo validador, buffer potencialmente não usado). O carregador do jogo é quem verifica a decodificação efetiva. Não há medição de FPS no Ryzen físico.

## Escala física dos moradores (v2)

A cabeça anatômica da base autoral fica a 1,793 m; a altura visível inclui
cabelo, touca ou chapéu. Antes, o fator de escala era derivado do hash
do identificador e alguns moradores chegavam perto de 2 m com adereços.
Agora `escala.json` define um fator individual para cada adulto, aplicado
uniformemente em torno dos pés ao tronco, pernas e rig de ofícios, inclusive
no LOD distante e no fallback. O arquivo Blender mostra essas mesmas
estaturas nas instâncias; as coleções editáveis continuam nas coordenadas
base de rig. Para os 12 modelos anteriores o campo `height` informa a estatura sem adereços. Para Elara e Hugo, a geometria já foi construída na altura final até o cabelo (1,68 m e 1,81 m), com `scale=1` e rig individual; `escala.json` continua servindo ao fallback legado. Não se aplica a escala duas vezes.

O Guardião mede 1,86 m até o cabelo e seu ponto de vista está em 1,68 m.
A menor porta residencial do Novo Santuário tem abertura nominal de 2,17
m, a do sobrado/guilda 2,28 m, e o balcão da recepção tem tampo a 1,06 m
do piso-base. O ferreiro Hugo e a madeireira Elsa conservam fator 1 para
preservar o encaixe de suas ferramentas com as estações fixas. Todos
os moradores têm os pés no chão na pose neutra; não se alteram os
tamanhos do jogador, portas, colisão, velocidade nem economia.

As medidas abaixo vêm dos limites das malhas GLB efetivamente decodificadas,
incluindo o fator exibido pelo jogo. O limite visível é aproximado em pose
neutra, não o máximo de uma ferramenta levantada durante o trabalho.

| Morador | Antes, até cabelo/chapéu (m) | Agora, até cabeça sem adereço (m) | Agora, até cabelo/chapéu (m) |
|---|---:|---:|---:|
| Ana | 1.91 | 1.69 | 1.73 |
| Bento | 1.91 | 1.79 | 1.81 |
| Cira | 1.77 | 1.70 | 1.72 |
| Davi | 1.67 | 1.76 | 1.77 |
| Elsa | 1.82 | 1.79 | 1.82 |
| Félix | 1.97 | 1.81 | 1.86 |
| Gia | 1.77 | 1.65 | 1.67 |
| Hugo | 1.81 | 1.773 | 1.81 |
| Inês | 1.87 | 1.72 | 1.74 |
| João | 1.75 | 1.74 | 1.80 |
| Lia | 1.77 | 1.69 | 1.70 |
| Mara | 1.72 | 1.65 | 1.72 |
| Nara | 1.87 | 1.70 | 1.72 |
| Elara | 1.80 | 1.642 | 1.68 |

Validação: `node --test tests/npc-art.test.js tests/human-scale.test.js`.
A calibragem de escala v2 foi preservada; v3 acrescentou somente as duas geometrias detalhadas e seus pivôs individuais. O pacote comprimido passou para 2,96 MB. Nenhuma medição
de FPS foi realizada no computador do usuário.

![Comparação ortográfica dos modelos Blender, com cotas do jogador e da porta](escala-personagens.webp)

A prancha é um render das instâncias Blender calibradas, não uma captura
da cidade nem um modelo de porta. Os traços indicam as dimensões medidas
do jogo. Regenerar com `blender -b Moradores-do-Santuario.blend -t 4 -P renderizar_escala.py`
a partir da pasta do kit.

## Integração dos modelos de referência (v3)

Os dois novos rigs usam medidas de quadril e ombro próprias, solução de
dois segmentos de braço com punho separado da palma, rotação do punho
para o cabo do martelo e apoio de pelo menos uma sola durante o passo.
Os objetos profissionais partem da mão efetivamente solucionada, sem
deslocar a bigorna nem o alvo do golpe. As identidades, escalas e
rotinas dos outros doze moradores permanecem intactas; a economia
continua com a mesma origem e o fallback continua disponível.

Verificação da versão comprimida final: 451 testes aprovados, build Vite
concluído e testes de navegador em WebGL com os 14 moradores carregados.
Foram verificadas a interação de teclado e toque de Elara, os ofícios de
Hugo, a alteração de matrizes durante o passo, o Vale antigo e a
recuperação de falha de rede do GLB. As 72 malhas dos outros doze
moradores conservam contagem de triângulos/vértices e limites; 67 tiveram
digest de posições/cores idêntico (todas as próximas), com pequenas
variações apenas em cinco LODs distantes. As paletas dos doze são
idênticas. Nenhuma medição de FPS no computador físico do jogador.

SHA-256 do GLB: `17cc73939ddb4b6109d497f8f8c73e05686240222c2b28c56032dd7f097a2364`.
