# Feira do Santuário

![Feira, render do Blender](estudio.webp)

Na praça central, o poço tem cantaria em três fiadas, telhas individuais, sarilho, manivela e balde suspenso. A banca terracota vende hortaliças; a de toldo verde tem plantas, ramos secos e frascos de cerâmica. As peças substituem as bancas e o poço existentes; o ponto de mercado, as áreas de interação e as regras de compra e venda não mudaram.

![As duas bancas na câmera em primeira pessoa](no-jogo.webp)
![Poço na praça central](poco-no-jogo.webp)

## Fonte e exportação

**Feira-Santuario.blend** é a cena editável: cada objeto tem uma malha nomeada; os três conjuntos ficam nas coleções Poco, Hortalicas e Herbolaria. O estúdio e a câmera não vão para o jogo. **modelar.py** é a fonte paramétrica correspondente. Para mudar a versão distribuída ao jogo, altere as formas nessa fonte e rode, na raiz:

```sh
blender -b -t 2 -P art/feira/modelar.py -- --runtime --blend art/feira/Feira-Santuario.blend --render /tmp/feira.png
npm test
npm run build
```

O comando começa uma cena nova em modo background. Não o execute no arquivo em que está trabalhando. Edições interativas no arquivo .blend não são importadas de volta para a fonte paramétrica.

O catálogo gerado guarda vértices em milímetros, triângulos indexados e uma paleta por face. No navegador, os três modelos entram no mesmo lote opaco já usado pelo cenário; nenhum precisa de textura, material próprio, requisição de GLB ou atualização a cada quadro. O cenário da vila continua com três malhas estáticas. Na base desta mudança, passou de 33.974 a 34.196 triângulos (222 a mais no conjunto da vila). A cena editável e as três prévias acima não são importadas pelo jogo.

Validação: testes de cores/normais, escala, apoio no chão, translação e orçamento; duas capturas em primeira pessoa no Chromium/WebGL. O marcador da feira continua indicando “E · Abrir mercado” no mesmo ponto. Não foi medido FPS em hardware físico.
