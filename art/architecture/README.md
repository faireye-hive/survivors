# Atelier do Santuário

![Dois modelos originais renderizados no Blender](atelier.webp)

A **Casa do Santuário** agora tem telhas de ardósia escalonadas, meias-madeiras, janelas com chumbo, uma porta curva emoldurada por pedra e jardineiras. Três casas do Bairro Oeste reutilizam a malha com a escala, a orientação e a paleta de cada lote. A **Escola do Bairro Norte** tem fachada larga, insígnia de livro e um lanternim aberto com sino e bandeirola. A escola é um exterior; a casa conserva a entrada e a sala que já existiam.

## Editar e exportar

1. Abra [Casas-do-Santuario.blend](Casas-do-Santuario.blend) no Blender 4.3.2. A coleção **Sanctuary cottage** contém a casa; **Hall of Maps**, a escola. As partes têm nomes de ofício (alvenaria, telhado, porta, janelas, etc.). Todas as peças estão em metros. A câmera de estúdio fica fora das coleções exportadas.
2. Edite as malhas ou os objetos desejados. Use a paleta de materiais nomeados existente, aplique modificadores antes da exportação e preserve os nomes das coleções e a posição da fachada no lote. Os modelos ficam deslocados na cena apenas para a apresentação; o exportador retira esse deslocamento.
3. Para gravar as alterações da cena no jogo, na raiz do projeto:

```sh
blender -b -t 2 -P art/architecture/sanctuary_houses.py -- \
  --from-blend art/architecture/Casas-do-Santuario.blend \
  --output src/render/three/assets/SanctuaryBuildings.mesh.js
npm test
npm run build
```

4. Alternativamente, para **reconstruir o modelo original** pelo roteiro procedural (sem sobrescrever suas edições no .blend), use destinos de revisão à parte:

```sh
blender -b -t 2 -P art/architecture/sanctuary_houses.py -- \
  --output /tmp/arquitetura.mesh.js --blend /tmp/arquitetura.blend --render /tmp/arquitetura.png
```

O navegador só recebe malhas com posições milimétricas, índices e uma paleta de cores por face; não carrega o Blender, texturas nem a cena de estúdio. A montagem acrescenta os triângulos aos lotes existentes de arquitetura/luz (sem uma chamada de desenho por telha). A exportação ignora faces ocultas e os fundos de incrustações colocadas contra as paredes.

## Orçamento medido

| Setor | Antes | Depois | Malhas estáticas antes/depois |
|---|---:|---:|---:|
| Santuário + Oeste | 33.974 triângulos | 31.782 | 3 / 3 |
| Bairro Norte | 8.130 triângulos | 9.460 | 9 / 9 |
| **Total dos dois setores** | **42.104** | **41.242** | **12 / 12** |

Isso mede as malhas desses setores, não o FPS ou o custo de toda a cena. Lotes, colisão e alvos de interação continuam sendo definidos no mundo lógico, não no arquivo de arte.
