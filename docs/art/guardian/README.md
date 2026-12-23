# Guardião do Atlas

O Guardião é a primeira classe a receber uma modelagem dedicada baseada na ficha abaixo. O rosto, o cabelo e a roupa são volumes tridimensionais articulados: a ilustração não é usada como um plano no jogo. Compare o desenho e as capturas nas mesmas poses; o modelo é uma interpretação estilizada, não uma reprodução exata.

**Conceito original**

![Ficha ilustrada do explorador](./conceito.webp)

**Malha jogável em estúdio (Blender Cycles)**

![Frente, perfil, costas e retrato da malha real](./turnaround.webp)

**A mesma malha no navegador**

![Guardião no ateliê WebGL](./atelie.webp)

Abra `character.html` e selecione **Guerreiro**. Alterne entre frente, perfil, costas e o close do rosto; escolha **Caminhada** ou **Ataque**. A opção **Escultura neutra** permite avaliar só o volume. Na partida a bússola continua disponível na primeira pessoa e a câmera externa mostra o corpo. A espada fica na bainha durante a exploração e só aparece na mão na animação de lâmina.

O ativo inclui 15.869 triângulos e 14 malhas rígidas agrupadas por juntas; punho embainhado e espada na mão nunca são mostrados juntos. A malha mais detalhada é exclusiva do protagonista, não foi replicada pelos NPCs. Colisão, dano e demais classes não mudaram. Esses números são contagens de geometria, não medições de FPS no computador do jogador.

Para produzir o arquivo `.blend` editável, consulte o [ateliê Blender](../../../scripts/guardian-blender/README.md). O jogo continua funcionando sem Blender e sem carregar o arquivo de estúdio.
