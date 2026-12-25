# Caderno de campo

Durante uma expedição, pressione **B** ou toque na **mochila**, na barra do Atlas.
A simulação para enquanto o caderno está aberto. **Esc**, **B** ou **×** fecham o painel.
A tecla **I** continua livre para a câmera em primeira pessoa.

* **Mochila:** mostra os suprimentos e moedas da carteira da feira (não confundir com o ouro da campanha). A faca e o casaco são um kit pessoal e não podem ser vendidos. Para usar equipamento melhor, visite a feira de Lia quando os artesãos tiverem fornecido espadas, arcos, armaduras ou roupas.
* **Equipar/Retirar:** há um espaço para arma e um para proteção. Equipar outra peça substitui a anterior sem descartá-la. A arma aumenta o poder dos ataques e técnicas da classe, muda o golpe básico e a arma visível em primeira pessoa; não muda a classe nem a técnica especial. A defesa reduz o dano de golpes. Uma peça em uso fica reservada: é possível vender exemplares extras, mas é preciso retirar a última antes de vendê-la. Peças aprimoradas ficam vinculadas, mesmo quando retiradas.
* **Aprimorar:** procure Hugo na forja e use a mochila para evoluir as peças usando as moedas e materiais da feira, com requisitos de nível de aventura. [Guia de progressão e raridades](PROGRESSAO-DE-EQUIPAMENTOS.md).
* **Status:** vida, poder, armadura, velocidade, nível e XP da expedição, além das habilidades de combate ativas. O equipamento é salvo no navegador junto com a carteira da feira; o nível da expedição não é uma contagem permanente.
* **Técnicas:** quando a progressão de aventura está instalada, exibe o nível permanente, XP e pontos para aprimorar as técnicas.

## Validação

`node --test tests/field-kit.test.js` cobre a leitura dos saves antigos, rejeição de itens inválidos, falha de gravação, preservação de bônus de outras fontes, troca e reserva de equipamento na feira. `npm test` roda a suíte do jogo.
