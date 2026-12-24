# Santuário · ateliê 3D de direção artística

Primeira etapa de materialização das referências do [PR de conceito #78](https://github.com/faireye-hive/survivors/pull/78) em malhas originais, construídas e renderizadas com Blender 4.3.2. Arquivos editáveis, scripts de reprodução e métricas. **Não carregados pelo jogo ainda.** As imagens abaixo são renders reais do Blender; não são as imagens de conceito nem capturas do jogo.

| Kit | Arquivos e reprodução |
|---|---|
| Muralha, torre, portões e escada | [Módulos de muralha](muralha/README.md) |
| Árvores adultas, pomar e sub-bosque, três LODs | [Bosque](bosque/README.md) |
| Ponte sobre rio rebaixado e vau | [Ponte e vau](rio-terreno/README.md) |
| Forja e olaria em escala habitável | [Oficinas](oficinas/README.md) |

![Muralha e torre](muralha/muralha-modulos.webp)
![Portões e escada](muralha/portoes-e-escada.webp)
![Bosque adulto](bosque/bosque-kit.webp)
![Ponte](rio-terreno/ponte-render.webp)
![Oficinas](oficinas/oficinas-render.webp)

Os arquivos WebP são cópias dos renders PNG produzidos pelos scripts; os geradores salvam PNG por padrão. Abrir os modelos no Blender com sistema métrico. Os objetos de estúdio, figuras de escala, câmeras e luzes de apresentação não entram no runtime.

## Próximos passos

Validar planta urbana, casas habitáveis e continuidade dos caminhos; simplificar e agrupar a geometria por material com LODs, criar proxies de colisão, ligar ao mundo lógico e testar circulação em primeira pessoa e no mobile. Os modelos desta etapa são densos para inspeção próxima; não há promessa de FPS em GPU integrada sem medir no hardware.
