# Animações da fauna do Novo Santuário

As cinco espécies têm ciclos próprios, ligados à fase por distância percorrida
que já vem da simulação. A raposa trota na diagonal, o íbex e a ovelha
deslocam as quatro patas em assinaturas distintas, o pato alterna as patas e
balança o corpo e o pescoço, e os coelhos dão saltos com patas dianteiras e
traseiras coordenadas (mais altos quando fogem). A altitude extra do coelho
é exclusivamente visual, não permite ultrapassar colisões.

A transição da caminhada para observar, comer, beber e dormir usa interpolação
suave. Gestos de alimentação e banho de água inexistentes não são confundidos:
o pato permanece em terra e bica/bebe; não nada neste mapa. Cauda, orelhas,
cabeça e asas têm pequeno movimento de expectativa. A preferência de movimento
reduzido elimina saltos, balanço locomotor e gestos repetitivos.

O suporte das patas é calculado a partir dos pivôs reais do GLB, com correção
para inclinação lateral. A versão procedural usada em falha de download conta
com os mesmos ciclos. A silhueta distante continua sendo uma malha única,
sem avaliação de articulações, e os modelos fora do raio de 49 m não são
animados. Até 24 sombras simples são compartilhadas; nenhuma nova shadow map.

Os testes exercitam os cinco GLBs, 32 fases por atividade (movimento,
alimentação, repouso, observação e fuga), limites das patas, transições,
preferência de movimento reduzido, cache de geometria, LOD e fallback.
