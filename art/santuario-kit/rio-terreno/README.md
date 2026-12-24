# Santuário • Ponte de calcário e vau do bosque

Maquetes de modelagem **reais em Blender 4.3.2**, não capturas de jogo ou imagens-conceito. Conservam o vocabulário visual do kit aprovado: calcário claro, corrimãos de cantaria, lanternas âmbar e flâmulas verde-azul, rio rebaixado, bancos rochosos, árvores e manchas de capim.

## Geometria e edição

Abra `Ponte-e-Vau.blend` em Blender. A cena usa unidades métricas. Duas coleções-raiz independentes guardam cada maquete: `01 · Ponte de dois arcos` (origem) e `02 · Vau do bosque` (deslocada +42 m em X apenas para apresentação). Cada raiz tem coleções específicas para terreno, água, rochas, caminhos, vegetação, árvores, estrutura e adereços. A segunda raiz fica desabilitada para render por padrão, mas visível na viewport. A coleção `99 · Estúdio e câmera (não exportar)` é só apresentação. Pedras e lajes têm modificadores de bevel editáveis; o capim e as flores estão em lotes separados, sem imagem colada em plano.

- Ponte: 17,6 m de comprimento, cerca de 3,7 m de largura útil, dois vãos reais em arco de cantaria. Tabuleiro com base contínua e lajes baixas; aclive analítico máximo de 15%. Pilares se apoiam no leito, não flutuam sobre a água. Parapeitos físicos ~0,8 m.
- Rio: água a −1,30 m; terreno de prado nominal +0,08 m e leito cerca de −2,03 m. Margens com taludes, pedras e pontos de referência.
- Vau: 13 pedras individuais de superfície plana a −1,01 m, atravessando a água. Principais objetos continuam editáveis; a integração de colisão e navegação é futura.

## Reprodução e verificação

```sh
blender -b -t 2 --python-exit-code 1 -P modelar.py
blender -b -t 2 Ponte-e-Vau.blend --python-exit-code 1 -P validar_e_render.py
```

`modelar.py` gera as maquetes deterministicamente e renderiza. `validar_e_render.py` reabre o arquivo, valida a geometria e renderiza novamente. Não depende de texturas externas ou OpenImageDenoise.

Os 177 raios verticais ao longo do eixo da ponte encontram superfície; as cotas medidas vão de 0,135 a 0,9924 m e a maior variação em 10 cm é 2,86 cm. Dois raios horizontais através das aberturas passam sem tocar alvenaria; a água mede −1,2974 m e as 13 lajes do vau ficam acima dela. Veja `metricas.json`.

Triângulos avaliados, incluindo bevels: ponte 72.423 (diorama inteiro), vau 30.385. A próxima etapa seria agrupar/instanciar pedras e detalhamento, LODs e superfícies de colisão simplificadas. Ainda não são ativos de runtime, não há validação de movimento no jogo ou FPS no Ryzen.
