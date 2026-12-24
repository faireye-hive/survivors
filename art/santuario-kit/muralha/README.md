# Muralhas do Santuário — kit de modelagem

**Protótipo em Blender 4.3.2, não importado no jogo.** Seis modelos em escala métrica, com materiais editáveis e os blocos de pedra como ilhas de malha independentes agrupadas por função. A paleta e o motivo da rosa de bússola seguem a prancha do Santuário: calcário creme, madeira castanha, telha terracota, verde-petróleo e latão.

| Módulo | Medida nominal | Triângulos |
|---|---|---:|
| Muro reto | 6 m × 2 m; adarve a 4,20 m | 12.310 |
| Canto de 90° | conexão de duas paredes, adarve a 4,20 m | 18.910 |
| Torre da guarda | base 4,2 × 4,2 m; topo do mastro 9,66 m | 41.720 |
| Portão principal | largura do vão 4 m, arranque do arco a 2,65 m | 18.037 |
| Portão secundário | largura do vão 1,8 m, arranque do arco a 2,15 m | 8.313 |
| Escada | 24 espelhos de 17,5 cm, piso de 28 cm, largura de 2,2 m | 20.124 |

Cada coleção tem um objeto vazio de origem para implantação. Os deslocamentos das coleções servem só para organização no estúdio. A coleção de luzes e personagem comparativo de 1,8 m não deve ser exportada com a arquitetura.

**Verificação**: 55 raios por cada portão atravessam a malha no sentido da passagem, em 11 posições laterais e 5 alturas entre 0,12 m e 2,10 m. O arquivo salvo também foi reaberto e verificado por `validar.py`: 72 raios verticais confirmaram a superfície dos 24 degraus em três posições laterais, e 72 raios longitudinais confirmaram os espelhos sólidos. Isso comprova abertura sem parede invisível e geometria contínua na escada; não é um teste de navegação ou de colisão dentro do motor. O caminho em cima do muro fica entre os dois parapeitos. A torre tem entrada posterior real, mas a circulação vertical interna ainda precisa ser planejada quando o local for integrado ao mundo.

A densidade de malha é de protótipo artístico próximo; é preciso criar LODs, simplificar partes não visíveis, agrupar materiais e definir colisores de baixo custo antes do runtime. Não afirma desempenho em GPU integrada ou que o player já pode percorrer o adarve dentro do jogo.

## Reproduzir
```sh
blender -b -t 2 --python-exit-code 1 -P modelar.py
blender -b -t 1 --python-exit-code 1 -P validar.py
```
Saídas: `Muralhas-do-Santuario.blend`, `metricas.json`, `muralha-modulos.png`, `portoes-e-escada.png`. O arquivo Blender salvo mantém todos os módulos visíveis; os dois renders isolam as linhas do kit. O Cycles executa por CPU, sem exigir pacote externo de denoising.
