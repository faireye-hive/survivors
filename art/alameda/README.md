# Santuário • Alameda do Portão Norte

**Etapa 1, construída:** a rua e a praça da ala norte foram redesenhadas, sem mover portões, casas, poço, cozinha, fazenda nem o eixo de caminhada dos moradores. Muralhas e área de proteção permanecem iguais nesta etapa. O norte é −Z e cada metro equivale a 50 unidades lógicas.

![Mesma câmera dentro do jogo, antes e depois](rua-antes-depois.webp)

A alameda sai do jardim em (−10,37; −6,92), passa pela rosa do piso e chega ao portão em (−10; −24,14). São **17,22 m no eixo**, cerca de **107,45 m² de calçamento**, via de **4,70 m** em vez de 2,16 m, praça de **10,01 m** em vez de 7,10 m no trecho mais amplo. Afunila para 2,72 m junto à abertura existente, sem alargar falsamente a muralha. Uma única árvore foi transplantada 0,80 m, da faixa pavimentada para o jardim; a contagem da floresta inicial não muda.

| O que foi feito | O que o jogador encontra |
| --- | --- |
| Piso natural, com mapa de cor e relevo do mesmo ladrilho contínuo | Lajes de calcário com cantos gastos, variações de tamanho e rejunte irregular; não há degraus invisíveis entre pedras. |
| Galeria dos Ofícios em (−4,05; −22,90) | Pórtico lateral aberto com dois arcos de pedra, bancos, brasões e cobertura de ardósia. É abrigo aberto, não teleporte nem nova missão. |
| Jardins de borda e lanternas | Três jardineiras baixas e dois lampiões deixam livre a vista até o portão. Nenhuma luz dinâmica nova. |
| Um único plano em metros | Solo, grama, mapa, mobiliário e colisões compartilham suas coordenadas. A galeria bloqueia pilares, fundo e bancos, não toda a sua área. |

[Ver a rua em primeira pessoa](alameda-no-jogo.webp) · [Galeria no jogo](galeria-no-jogo.webp) · [Render dos módulos no Blender](atelier.webp)

## Fonte e reprodução

Abra **Alameda-do-Portao.blend** no Blender: as coleções `galeria`, `jardim` e `lanterna` têm peças independentes (aduelas, bandeiras, bancos, folhagem e armação). As texturas estão empacotadas. O terreno de apresentação e a iluminação de estúdio **não** são carregados pelo jogo. A fonte para regenerar os módulos distribuídos é `atelier.py`; não basta alterar o .blend de apresentação sem reexportar.

Reprodução testada com Blender 4.3.2; para os WebP, Python com Pillow:
```sh
mkdir -p /tmp/alameda
blender -b -t 2 --python-exit-code 1 -P art/alameda/atelier.py -- \
  --output /tmp/alameda --blend /tmp/alameda/Alameda-do-Portao.blend --render /tmp/alameda/atelier.png
cp /tmp/alameda/GatewalkKit.js src/render/three/assets/alameda/
python3 - <<'PY'
from pathlib import Path
from PIL import Image
for name in ('calcario','relevo'):
    im=Image.open(Path('/tmp/alameda')/(name+'.png')).convert('RGB')
    im.save(Path('src/render/three/assets/alameda')/(name+'.webp'),quality=90,method=6)
PY
npm test
npm run build
```

**No motor:** 662 triângulos por jardineira, 346 por lampião, 800 na galeria, 80 na rosa e 660 no chão. Os objetos são incorporados aos lotes estáticos existentes. O distrito inteiro passa de 9 malhas e 9.346 triângulos para **10 malhas e 12.364 triângulos**, contando índices. A trava separada mantém o orçamento do restante do distrito; o novo piso usa uma superfície, duas texturas 768 × 768 e nenhum laço de animação.

**Prova no navegador:** Chromium/WebGL (SwiftShader), 1040 × 670, sobre a mesma base, mesmos dois pontos de câmera, sem HUD no framebuffer. No eixo da rua: 82 chamadas/422.738 triângulos antes, 82/421.301 depois; diante da galeria: 122/433.896 antes, 124/433.801 depois. A geometria visível da cena inteira depende de recorte, terreno e vegetação. Isto não é medição de FPS nem garantia de desempenho em celular. No jogo, W foi de z=−8,50 a −24,90, cruzando o portão. Abrir a carta e interagir no poço avançou para a etapa 2. Os testes também percorrem 4 configurações dos lotes e entram pelos dois vãos da galeria.

## Próximas etapas previstas ao desenhar a alameda

**Atualização:** o primeiro bairro a oeste está implementado; veja [a Olaria e o percurso no jogo](../olaria/README.md). Os itens abaixo registram o plano original, não o resultado final.

1. **Estender a muralha para o Bairro da Olaria.** Proposta de terreno contíguo **fora do lado oeste**, x=−33,50…−21,50; z=−21…−9: **12 × 12 m, 144 m² a mais** (+14,3% sobre os 1.007,5 m² do núcleo). A sondagem a cada 0,5 m encontrou terreno plano nesse retângulo, sem reserva de marco de exploração; a trilha nomeada mais próxima passa a mais de 6 m. O portal proposto a leste (22,2; 4,5) e a fazenda ao sul ficam do outro lado. Antes de construir, repetir a sondagem sobre a versão então publicada e considerar também áreas de caça e eventos novos. Transformar o trecho hoje contínuo da muralha oeste em acesso por z≈−14; não desenhar só uma abertura falsa. Atualizar polígono protegido, segmentos físicos, grama, mapa e IA para os quatro estados de expansão, além de testar ida e volta a pé. Validar que o acesso não desemboca atrás das casas.
2. **Dar função à área nova.** Uma praça de trabalho de 5 × 6 m, forno comunitário ao fundo, duas oficinas nas bordas e uma rua de serviço de 2,2 m. Encomendas de louça e água ligam a olaria à feira; priorizar a circulação de moradores e carros, não tapar áreas vazias com objetos sólidos.
3. **Ligar os bairros, não ampliar o personagem.** Aplicar o vocabulário da alameda aos eixos da feira e das guildas; manter jardins, vielas e passagens com larguras diferentes. Repetir caminhada em primeira pessoa entre horta, cozinha, praça, novo bairro, portões e portal sob cada configuração. Capturar os mesmos locais antes/depois e medir em GPU integrada e celular antes de distribuir vegetação ou adereços pelo mapa todo.
