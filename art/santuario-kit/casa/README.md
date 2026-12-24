# Residência térrea habitável do Santuário

Arquivo editável `Residencia-Santuario.blend`, criado no Blender 4.3.2. Modelo real de malha, com unidades métricas e aberturas físicas, inspirado na prancha de casas habitáveis (e não nas miniaturas da primeira proposta). 9 × 10 m de área externa, entrada livre de 1,16 × 2,17 m antes do acabamento arqueado, pé-direito de 2,9 m. Figura de referência de 1,8 m, que não faz parte do ativo.

- Sala com sofá, mesa, estante e lareira; cozinha e sala de jantar; quarto; depósito; corredor central livre de 1,58 m entre paredes.
- Telhas de terracota, pilares e travessas, tijolos de calcário, janelas com caixilhos, venezianas, jardineiras e folhas modeladas. Materiais com variação procedural; não há imagens coladas como fachada.
- Coleções numeradas para base, fachada, laterais, cobertura/forro, paredes internas, mobília, jardim, escala humana e estúdio. Para editar o interior, oculte a cobertura e a fachada; a versão salva mantém tudo em posição.
- Modelo artístico: 2.008 objetos de malha e 69.550 triângulos, excluindo figura e estúdio. A versão para jogo precisará de batch/instancing, LODs, proxies físicos e descarte de interiores fora da visão.

## Reproduzir e validar

```sh
blender -b -t 3 --python-exit-code 1 -P modelar.py
blender -b Residencia-Santuario.blend -t 1 --python-exit-code 1 -P verificar.py
```

O modelo salvo foi reaberto. Teste conservador usa caixas envolventes da geometria real, altura de 0,26 a 1,8 m, raio de 0,27 m e grade de 10 cm. Todos os cinco pontos de destino (hall, sala, cozinha, depósito e quarto) são alcançáveis desde a entrada. 4.445 pontos da grade foram alcançados; métricas completas em `metricas.json`. Não é simulação de física, teste de movimento no jogo ou benchmark de FPS.

Renders reais: `residencia-exterior.webp`, `residencia-interior.webp` (corte de apresentação) e `residencia-sala.webp` (perspectiva no interior com paredes e cobertura intactas). O gerador grava os PNGs equivalentes. Render CPU do Cycles sem denoising (compilação do Blender não oferece OIDN).
