# Porto da Vigia — inspeção visual

A estação portuária antiga era uma caixa com telhado e dois coqueiros de folhas planas. A captura de referência e a captura final usam a câmera de primeira pessoa sobre o mesmo cais, na posição de desembarque existente.

| Antes (jogo) | Conceito gerado (referência, não jogável) | Depois (jogo) |
|---|---|---|
| ![Antes](art/porto-vigia/antes.webp) | ![Conceito](art/porto-vigia/conceito.webp) | ![Depois](art/porto-vigia/depois.webp) |

- Abrigo fechado de pescadores com altura humana, vigas, porta, janela com venezianas, telha individual, toldo, placa, lanterna e corda. A estação continua decorativa e **não é um novo interior**.
- Cais original com cabeços, cordas e pregos; coqueiros segmentados e frondes dobradas; trilha de lajes e vegetação costeira. Preservadas as coordenadas das ilhas, limites, pontos de interação, colisões e carta náutica.
- Toda a cena marítima tem 22 meshes e 28.596 triângulos contando as instâncias, incluindo a embarcação e os animais. Novos detalhes estáticos não geram objetos a cada quadro. Não se mediu FPS em hardware do jogador.
- Captura real do renderizador no Chromium, usando posição de inspeção antes/depois, sem erro JavaScript; os testes de navegação verificam o ciclo de leme, dificuldade de pesca, desembarque, registro de espécies e retorno sem teletransportar pelo mar.
