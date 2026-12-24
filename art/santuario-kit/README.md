# Santuário · ateliê 3D de direção artística

Primeira etapa de materialização das referências do [PR de conceito #78](https://github.com/faireye-hive/survivors/pull/78) em malhas originais, construídas e renderizadas com Blender 4.3.2. Arquivos editáveis, scripts de reprodução e métricas. **Não carregados pelo jogo ainda.** As imagens abaixo são renders reais do Blender; não são as imagens de conceito nem capturas do jogo.

| Kit | Arquivos e reprodução |
|---|---|
| Residência térrea 9 × 10 m, sala, cozinha, quarto e depósito | [Casa habitável](casa/README.md) |
| Sobrado 12 × 10 m, dois pavimentos com escada | [Sobrado habitável](sobrado/README.md) |
| Muralha, torre, portões e escada | [Módulos de muralha](muralha/README.md) |
| Árvores adultas, pomar e sub-bosque, três LODs | [Bosque](bosque/README.md) |
| Ponte sobre rio rebaixado e vau | [Ponte e vau](rio-terreno/README.md) |
| Forja e olaria em escala habitável | [Oficinas](oficinas/README.md) |

![Residência térrea](casa/residencia-exterior.webp)
![Planta física da residência](casa/residencia-interior.webp)
![Sobrado de dois pavimentos](sobrado/sobrado-exterior.webp)
![Sobrado com escada e cômodos](sobrado/sobrado-corte.webp)
![Muralha e torre](muralha/muralha-modulos.webp)
![Portões e escada](muralha/portoes-e-escada.webp)
![Bosque adulto](bosque/bosque-kit.webp)
![Ponte](rio-terreno/ponte-render.webp)
![Oficinas](oficinas/oficinas-render.webp)

Os arquivos WebP são cópias dos renders PNG produzidos pelos scripts; os geradores salvam PNG por padrão. Abrir os modelos no Blender com sistema métrico. Os objetos de estúdio, figuras de escala, câmeras e luzes de apresentação não entram no runtime.

## Próximos passos

Validar implantação das casas habitáveis na planta urbana e continuidade dos caminhos; detalhar os demais edifícios (guilda, botica, estalagem, carpintaria, padaria) e a geografia de colinas; simplificar e agrupar a geometria por material com LODs, criar proxies de colisão, ligar ao mundo lógico e testar circulação em primeira pessoa e no mobile. Os modelos desta etapa são densos para inspeção próxima; não há promessa de FPS em GPU integrada sem medir no hardware.
