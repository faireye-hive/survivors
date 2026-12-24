# Oficinas do Santuário — forja e olaria

Modelos **3D editáveis** (Blender 4.3.2), inspirados na direção artística do projeto. São protótipos de produção em escala métrica; não estão integrados ao jogo e não foram avaliados em tempo real. A decoração estilizada, os materiais quentes e os telhados de terracota foram modelados em geometria, e não reproduzidos por imagem plana.

- Cada oficina tem 8 m × 9 m de implantação aproximada (inclui alpendre), sala principal de 8 × 6 m externos, cerca de 44,3 m² livres de paredes estruturais, e 3,15 m de pé-direito. Mobiliário reduz a área circulável efetiva.
- Entrada lateral do comércio: abertura de 1,2 × 2,23 m, com folha de porta aberta. Baia grande: vão de 2,55 × 2,46 m antes de descontar acabamento.
- Forja: lareira de alvenaria, brasa, bigorna sobre cepo, ferramentas, bancada, barril, armário e estantes.
- Olaria: forno refratário de cúpula com boca real, peças torneadas, prateleiras, torno de oleiro, banco, bancada e vasos.
- A cobertura é uma coleção separada e removível para editar o interior. Cada edifício pode ser movido pelo objeto vazio `Origem do ativo`. A coleção `00_Atelier` contém as luzes, câmera e figuras de 1,8 m apenas para apresentação.

## Custo de geometria (protótipo, triângulos avaliados)

| Modelo | Objetos de malha | Triângulos |
|---|---:|---:|
| Forja | 1.238 | 51.228 |
| Olaria | 1.432 | 68.424 |

A contagem inclui telhas, folhas, acessórios e modificadores; não inclui cenário de estúdio. As malhas de peças repetidas são compartilhadas. Em uma futura integração, converter variantes estáticas para lotes por material e criar LODs; não carregar milhares de objetos individuais como draw calls no navegador.

## Reprodução e verificação

```sh
blender -b -t 2 --python-exit-code 1 -P modelar.py
blender -b -t 2 Oficinas-Santuario.blend --python-exit-code 1 -P checar.py
```

O segundo comando reabre o arquivo e verifica 15 raios retos na entrada, em três posições laterais e cinco alturas entre 0,25 e 1,85 m: nenhum bloqueio geométrico no trajeto da entrada até o interior das duas oficinas. Não é um teste de colisão do personagem no motor. A geometria e os renders são somente o primeiro kit de produção; ainda será necessário exportar, otimizar, integrar e testar circulação no jogo. Os renders são capturas reais do Blender; a cobertura retirada serve para demonstrar os interiores, não para representar uma cena de jogo.
