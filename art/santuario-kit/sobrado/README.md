# Sobrado familiar do Santuário

Protótipo artístico tridimensional editável, modelado em escala métrica no Blender, a partir da referência de arquitetura aprovada. **Não é ainda um asset otimizado de runtime**, nem integra o motor do Survivors.

## Modelo

- Corpo do edifício: 12 × 10 m, dois pavimentos; varanda adicional na fachada.
- Altura do piso superior: 3,12 m; altura nominal das paredes/pé-direito: 2,85 m.
- Entrada física aberta de 1,34 × 2,28 m, portal de calcário e folha de porta aberta.
- Escada real de 18 degraus, 17,33 cm de subida, 26 cm de piso e 1,38 m de largura. A laje tem recorte verdadeiro para o vão; há corrimãos, balaústres e patamar.
- Térreo: sala com lareira, cozinha/refeitório, depósito e quarto de hóspedes.
- Piso superior: três quartos e estudo. A galeria lateral conecta os cômodos; as divisórias têm portas de 1,16 m.
- Fundos, laterais, fachada, cobertura, escada, mobílias, vegetação e estúdio estão separados em coleções editáveis. O arquivo principal permanece fechado; os recortes das imagens foram gerados temporariamente, **não** eliminam a geometria do .blend.
- Personagem de referência 1,8 m, câmera de estúdio e iluminação são separados dos elementos arquitetônicos.

## Reproduzir

```bash
blender -b -t 1 --python-exit-code 1 -P modelar.py
```

O script gera `Sobrado-Santuario.blend` (compressão nativa do Blender), `metricas.json` e renders PNG. O teste geométrico de BVH executado na cena modelada verifica raios através da entrada e amostras verticais no centro e nos lados de cada degrau; não simula movimento, colisão de um avatar, NPCs nem desempenho do jogo.

## Integração futura

Converter elementos repetidos para lotes de malhas instanciadas, gerar LODs de cobertura, decoração e alvenaria, criar colliders separados de paredes/escada, testar altura e raio do personagem, validar o acesso aos andares em câmera real. A contagem de triângulos em `metricas.json` inclui o modelo artístico completo (sem estúdio); não é orçamento de renderização de um jogo.

Para auditar também as rotas internas via caixas envolventes conservadoras (raio 27 cm e passo 10 cm):

```bash
blender -b Sobrado-Santuario.blend -t 1 --python-exit-code 1 -P validar.py
```

O arquivo `validacao.json` registra 6.260 amostras alcançáveis no térreo, 4.922 no pavimento superior e todos os quatro cômodos + patamar alcançáveis em cada piso. A passagem entre pisos é avaliada separadamente pelas 54 amostras de degraus BVH. Não substitui teste de colisão e movimentação no motor.
