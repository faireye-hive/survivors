# Fauna do Novo Santuário — Blender

Três modelos originais, estilizados e em escala métrica para complementar a raposa e o íbex já existentes. As referências abaixo serviram para conferir proporções e características anatômicas; nenhuma fotografia, textura, modelo externo ou material de terceiros foi incorporado. O .blend contém os componentes originais editáveis, iluminação de estúdio e uma coleção para cada espécie. O jogo utiliza GLBs decimados, com cores de vértice e pivôs articulados.

![Três animais à mesma escala, render real do Blender](ficha-real.webp)

| Modelo | Altura | Comprimento | Triângulos GLB | Malhas | Bytes |
|---|---:|---:|---:|---:|---:|
| Coelho europeu | 0,378 m (orelhas) | 0,494 m | 6.750 | 14 | 175.936 |
| Ovelha doméstica (Dorset sem chifres) | 0,843 m | 1,151 m | 8.722 | 14 | 220.372 |
| Pato-real macho | 0,491 m | 0,640 m | 8.216 | 10 | 212.576 |
| Total | — | — | 23.688 | 38 | 608.884 |

## Vistas da malha

| Espécie | Perfil | Três quartos |
|---|---|---|
| Coelho | ![Perfil](rabbit-perfil.webp) | ![Três quartos](rabbit-tres-quartos.webp) |
| Ovelha | ![Perfil](sheep-perfil.webp) | ![Três quartos](sheep-tres-quartos.webp) |
| Pato | ![Perfil](duck-perfil.webp) | ![Três quartos](duck-tres-quartos.webp) |

![Posturas de forrageamento reconstruídas da metadata](rotina-forage.webp)
![Posturas de repouso reconstruídas da metadata](rotina-sleep.webp)

## Reproduzir e editar

Blender 4.3.2. Abra `Fauna-do-Novo-Santuario.blend` e escolha a coleção desejada. Para regenerar as malhas e dados a partir do código, execute da raiz do repositório:

```sh
FAUNA_SKIP_RENDER=1 blender -b -t 2 --python art/fauna-santuario/modelar.py
blender -b art/fauna-santuario/Fauna-do-Novo-Santuario.blend -t 2 --python art/fauna-santuario/renderizar.py
```

O primeiro comando recria o .blend, os GLBs e `assets/bestiario/city-rigs.json`. O segundo reabre o arquivo real e gera PNGs de estúdio; os WebPs de documentação são conversões desses PNGs. Use `FAUNA_POSES_ONLY=1` no segundo comando para somente renderizar forrageamento e repouso. A malha-fonte não é substituída pela versão triangulada de runtime.

## Contrato de runtime

* Eixos glTF: +Y para cima, +Z apontando para a frente. Origem neutra no chão; unidades em metros.
* Cada malha exportada pertence a um pivô existente. Nomes: `Torso`, `Neck`, `Skull`, `FL/FR`, `FLK/FRK`, `Tail`. Mamíferos adicionam `HL/HR`, `HLK/HRK`, `EarL/EarR`; pato adiciona `WingL/WingR` (não usa pernas traseiras).
* `city-rigs.json` fornece os pivôs, pontos de suporte, limites e poses em Euler XYZ radianos. Inclui idle, alert, forage, drink, walkA, walkB, sleep e, conforme espécie, hop ou swim/wingSpread. O deslocamento vertical da raiz é calculado na malha-fonte articulada para apoiar a anatomia no chão. A pose de natação não usa correção de chão.
* Não há armadura skinned: o jogo anima partes rígidas e reutiliza geometria. Foi priorizada a silhueta animal e a leveza, não deformação muscular cinematográfica. Algumas costuras entre partes podem aparecer em poses muito extremas.
* Sem dependência externa em runtime. Os três GLBs passaram pelo Khronos glTF Validator com **zero erros, avisos e informações**. Os limites neutros foram verificados no Blender; o arquivo editável reabriu com as coleções e todos os pivôs. A versão de jogo pode aplicar LOD e instanciamento; testes de FPS no Ryzen 4600G não foram realizados neste computador.

## Referências anatômicas

- [University of Michigan, Animal Diversity Web — Oryctolagus cuniculus](https://animaldiversity.org/accounts/Oryctolagus_cuniculus/): tamanho, orelhas, aparência do coelho europeu.
- [The Wildlife Trusts — Rabbit](https://www.wildlifetrusts.org/wildlife-explorer/mammals/rabbit): pelagem castanha-cinza e cauda clara.
- [Oklahoma State University — Dorset sheep](https://breeds.okstate.edu/sheep/dorset-sheep): raça branca, variedade sem chifres, aspecto de lã e proporções.
- [Cornell Lab of Ornithology — Mallard identification](https://www.allaboutbirds.org/guide/Mallard/id): cabeça verde, colar branco, peito castanho, asa azul com bordas claras e pés alaranjados.

A natação/voo e o comportamento em mapa dependem das regras de movimentação do jogo. As poses fornecidas são recursos de animação, não implementação de navegação.
