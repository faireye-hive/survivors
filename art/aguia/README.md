# Águia do Poente

![Águia esculpida no Blender](aguia.jpg)

## Onde encontrar e como voar

Saia pelo portão sul da vila e procure a bandeira verde-azulada **do lado de fora do canto sudeste da cerca das fazendas**, na clareira do Poleiro do Poente (14 m leste, 24 m sul da origem do mapa). Aproxime-se da pedra pela grama. O **Andarilho** pode montar diretamente; **Guerreiro** e **Arcanista** primeiro leem o convite da falcoeira no mesmo lugar. Não é preciso matar animais, gastar moedas ou comprar equipamento.

| Ação | Teclado | Toque |
|---|---|---|
| Ler o convite / montar | E, ao lado da águia | Botão de interação |
| Avançar / recuar (solte para pairar) | W/S ou setas ↑/↓ | Joystick para cima/baixo |
| Virar, inclusive parado | A/D ou setas ←/→; mouse na primeira pessoa | Joystick para os lados |
| Ganhar / perder altura (10–23 m) | Espaço/Shift (ou Q/C) | Subir/Descer, 2 m por toque |
| Alternar visão pela sela / câmera atrás da ave | V | Botão de câmera |
| Voltar e desmontar em segurança | E durante o voo | Botão **Pousar** |

A ave tem **voo arcade livre dentro do vale**: você escolhe a direção, a velocidade e a altura, e pode pairar soltando os comandos. Não há uma trajetória forçada nem tempo-limite. O HUD indica a corrente dourada mais próxima; passe perto das três em qualquer ordem, e tente novamente se errar. Uma vez nas bordas do vale (X 7–50 m, Z 5–49 m), vire para dentro; não há queda ou perda de vida ao tocar o limite. E retorna automaticamente ao poleiro e devolve o personagem ao ponto onde montou, de qualquer distância. O convite e o melhor resultado ficam salvos; uma altura temporária nunca é gravada. Recarregar a página não deixa o personagem preso no ar. Não é voo livre entre planetas, nem um atalho para entrar em ruínas ou templos. O relógio dos moradores e do céu continua durante o voo.

![Voo no jogo, câmera em terceira pessoa](voo.jpg)

## Fonte e revisão

- Abra `Aguia-do-Poente.blend` no Blender 4.3+ para editar a escultura, inspecionar as penas e o esqueleto de nove ossos, ou renderizar a cena com F12.
- Corpo, cabeça, dedos, bico, garras, arreios, sela, penas de cobertura, rêmiges primárias/secundárias e cauda são geometria autoral. A ave não usa o modelo do dragão.
- O jogo carrega a malha quando a área do poleiro entra em alcance; a montaria usa uma malha esquelética indexada de **14.776 triângulos**. O cenário, sombra, HUD e jogador têm custos adicionais. Não se trata de uma medição de FPS no dispositivo do jogador.

Da raiz do repositório:

```bash
# Reconstrução da escultura, do .blend e da malha do motor.
blender -b -t 2 --python-exit-code 1 -P art/aguia/build.py -- --render /tmp/aguia.png

# Reexportar a geometria em repouso depois de editar o .blend manualmente.
blender -b art/aguia/Aguia-do-Poente.blend -t 2 --python-exit-code 1 -P art/aguia/build.py -- --from-blend

npm install
npm test && npm run build
npm run dev
```

Para reexportar edições, preserve o nome associado à propriedade `bone` de cada objeto, o atributo inteiro de cor `ink` por vértice e os pivôs definidos em `build.py`. As poses em tempo real ficam em `EagleArt.js`. O Blender não é necessário para jogar.

