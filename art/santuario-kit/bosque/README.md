# Bosque do Santuário — protótipo 3D editável

Modelos originais construídos em Blender 4.3.2 a partir da direção artística de carvalho, bétula, conífera, pomar e chão de floresta. Escala em metros; o pivô de cada arquivo separado é o centro da planta/rocha no nível do solo. São protótipos reais de malha (não renderizações projetadas em planos).

- `Carvalho.blend`, `Betula.blend`, `Abeto.blend`, `Macieira.blend`, `Sub-bosque.blend`, `Rochas-musgosas.blend`: três coleções de nível de detalhe por arquivo (LOD0 visível, LOD1 e LOD2 ocultos). Componentes como tronco, folhas, frutos, flores, capins, pedras e musgo permanecem separados para edição.
- `modelar.py`: fonte determinística do kit completo de estúdio e dois enquadramentos; gera `Bosque-Santuario.blend`.
- `separar.py`: extrai e valida os seis arquivos independentes, sem luzes/câmera/estúdio.
- `metricas.json`: medidas e contagem real de triângulos por versão.
- `bosque-kit.png`, `bosque-sub-bosque.png`: renders de protótipo no Cycles, não capturas do jogo.

| Modelo | Altura LOD0 | Triângulos LOD0 | LOD1 | LOD2 |
|---|---:|---:|---:|---:|
| Carvalho | 13,59 m | 42.722 | 7.572 | 1.662 |
| Bétula | 15,21 m | 61.276 | 12.560 | 1.360 |
| Abeto | 16,85 m | 72.488 | 11.982 | 432 |
| Macieira | 5,73 m | 35.378 | 7.572 | 1.494 |
| Sub-bosque | 1,04 m | 7.780 | 4.572 | 420 |
| Rochas | 2,46 m | 7.316 | 4.572 | 324 |

## Reprodução

```sh
blender -b -t 2 --python-exit-code 1 -P modelar.py
blender -b -t 1 --python-exit-code 1 -P separar.py
```

Para gerar apenas o arquivo de estúdio sem renderizar: adicione `-- --somente-modelo` à primeira linha. O render usa Cycles sem OIDN porque esta compilação não oferece o denoiser.

LOD0 é um protótipo artístico com muitas folhas individualizadas, destinado a inspeção e poucos elementos muito próximos; LOD1 e LOD2 têm geometrias substancialmente menores. LOD2 usa volumes agrupados da copa original e silhuetas de ramos no caso do abeto. A aparência em Three.js depende de exportação, materiais de dupla face nas folhas, instanciamento, distâncias de troca e otimização adicional. Ainda não houve integração ao jogo nem benchmark de FPS no hardware do usuário.
