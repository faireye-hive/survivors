# Vida no Vale

Cada dia dura seis minutos de jogo ativo. O Santuário tem 13 moradores:
agricultora, aguadeiro, caçadora, coletor, madeireira, mineiro, costureira,
ferreiro, artesã de arcos, cozinheiro, comerciante, mestra e curandeira.
Eles caminham entre pontos da vila, descansam, comem e bebem. A produção
consome insumos e alimenta um estoque compartilhado. Por exemplo, grãos
e carne viram refeições, e madeira e minério entram no estoque da forja.

Chegue perto de Lia e pressione E (ou toque na ação) para comprar e vender.
A feira funciona das 07h às 20h do jogo e usa moedas próprias. As compras
e o saldo da bolsa são salvos localmente; o estoque da vila, as rotinas
e os dias recomeçam com a expedição. Armas, roupas e armaduras compradas
entram na bolsa, não equipam o herói. Nara dá tratamento e Mara dá aulas
com XP quando estão trabalhando.

Os monstros territoriais têm rotinas de sono, alimentação e água. Bebem
na margem quando há água acessível; porções e fontes pequenas distantes
são simuladas. Agressivos interrompem a rotina para defender a sua área.
Neutros próximos podem ser observados. A vila orc junto ao antigo posto
tem oito moradores que abastecem o próprio estoque e se recolhem ao ver
intrusos. As sentinelas atacam e voltam ao posto sem perseguir pelo mapa.
Não há negociação com os orcs.

A economia humana usa ciclos fixos de 3,75 segundos; não tenta compensar
uma sessão suspensa com centenas de iterações. Os moradores compartilham
malhas renderizadas em lote, com limite de 16 próximos, e os orcs só
entram na cena quando o jogador se aproxima da vila.
