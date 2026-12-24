# Casa da Rosa dos Ventos — guilda do Novo Santuário

Módulo Blender editável da guilda de aventureiros (artística e jogável).
Substitui somente o sobrado-10, a noroeste da praça. É a mesma casa de 12 × 10 m:
entrada, alpendre, altura e escada de 18 degraus do modelo residencial permanecem.
A fundação, paredes, janelas, jardins, telhado e estrutura foram preservados.
A mobília anterior foi removida **apenas nesta variante**, deixando moradores e
demais sobrados inalterados.

- Fachada: estandartes verde-pinho/dourado e placa com o nome, acima da altura livre
  da porta (2,28 m), sem novos obstáculos na entrada.
- Térreo: balcão, livros e bancos de espera (oeste); mural de pedidos (leste);
  suprimentos (fundos oeste); mesa de atlas (fundos leste).
- Pavimento alto: registros, biblioteca, sala de expedições e acervo. A escada
  original continua conectando o piso alto, a 3,12 m.
- Modelo: Rosa-dos-Ventos.blend. O GLB runtime é independente da cidade;
  2 níveis de detalhe, um material e uma primitiva por nível, sem texturas externas.
  GLB compactado: 1.946.072 bytes, 97.159 triângulos perto / 24.647 longe.
  A escala do personagem e do edifício é a mesma do Santuário.

## Coordenadas

Em Blender, x=leste, y=norte e z=altura, com o centro do sobrado na origem.
No jogo, em metros, a transformação é (x-20, z+0,55, -y-13) para Three.js.
Para o simulador x/z, multiplicar as coordenadas horizontais por 50.
A porta exterior é (-20,-5,18). Alturas válidas do ator:
piso térreo=0,585 m; piso superior=3,67 m.

| Interação | Blender x,y,z | Jogo x,z (m) |
| --- | --- | --- |
| Recepção | -4,18; -2,35; 0 | -24,18; -10,65 |
| Mural | 3,80; -0,67; 0 | -16,20; -12,33 |
| Atlas | 4,12; 3,62; 0 | -15,88; -16,62 |
| Arquivo | -4,12; -1,86; 3,12 | -24,12; -11,14 |
| Escrivã | -3,30; -0,65; 0 | -23,30; -12,35 |

O quadro de colisão usa a mesma resolução 10 cm da cidade original e margem
conservadora de 27 cm em torno dos móveis e da estrutura, além da inclinação/limites
já compartilhados da escada original. Não há colisões apenas visuais de mobília:
a navegação provém do modelo exportado.

## Reproduzir

Da raiz do projeto, com Blender 4.3.2 ou compatível:

~~~sh
blender -b -t 4 -P art/santuario-kit/guilda/modelar.py -- \
  --source art/santuario-kit/sobrado/Sobrado-Santuario.blend \
  --out art/santuario-kit/guilda \
  --glb /tmp/guilda-raw.glb --no-render
cp art/santuario-kit/guilda/guilda.data.json src/world/Guild.data.json
npx --yes @gltf-transform/cli@4.5.1 meshopt /tmp/guilda-raw.glb \
  public/models/santuario/guilda.glb --level high --quantize-position 16
blender -b art/santuario-kit/guilda/Rosa-dos-Ventos.blend -t 4 \
  -P art/santuario-kit/guilda/renderizar.py
~~~

As contagens no JSON são anteriores à remoção dos degenerados pelo meshopt.
A cena contém a iluminação de estúdio para as imagens de documentação.
As imagens são renderizações reais do .blend, não capturas da partida.

## Geometria e navegação verificadas

- A navegação gerada tem 161 × 181 células por pavimento, origem [-8,-9].
- Alvos térreos recepção, mural, atlas e escada alcançáveis conservando o corredor;
  arquivo e desembarque alcançáveis no alto.
- Teste integrado com moveInCity/guildTarget, da varanda (-20,-5,0),
  por passos de 10 cm: 12.844 estados explorados, recepção em 96 passos,
  mural em 109, Atlas em 167, arquivo em 223, todos na altura correta.
- GLB compactado usa EXT_meshopt_compression e KHR_mesh_quantization;
  as matrizes de desquantização são necessárias no instanciamento.

## Vistas do modelo

[Fachada](fachada.webp) · [Térreo](terreo.webp) · [Recepção](recepcao.webp) · [Arquivo](arquivo.webp).
