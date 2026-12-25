# Novo Santuário: vida e caminhos

O jogador começa no **Novo Santuário**, não no Vale antigo. A auditoria
da versão anterior comprovou que os 21 animais habitavam oito regiões
distantes (66 a 111 m do nascimento). Nenhuma de suas rotas chegava a
30 m do jogador. A distância de renderização de 49 m tornava a praça
visualmente vazia; o mapa tampouco mostrava todos os caminhos externos.

Agora há **39 animais em 14 habitats**, incluindo 12 patos/coelhos em
quatro jardins urbanos, três novas ovelhas perto das hortas e três coelhos
próximos ao portão norte. As oito populações anteriores foram mantidas.
Os animais preservam as rotinas de comer, beber, andar e dormir, e os
patos/coelhos domésticos toleram aproximação a uma distância menor.
No nascimento os 12 animais urbanos são renderizados; alguns estão na
direção contrária à câmera ou entre os jardins. Caminhe pela praça e
vire à esquerda ou à direita para observá-los de perto.

Foram construídos 15 caminhos (cerca de 424 m de eixos de vias, incluindo
as estradas principais refeitas e os novos ramais), com textura de
terra compactada, bordas suaves, placas e o mesmo traçado no Atlas.
As saídas ligam a pedreira, bosque, vigia, astrolábio, passagem do rio,
farol, provisões e hortas. Nenhuma estrada atravessa o leito do rio:
a ponte existente continua sendo a travessia.

## Antes e depois: capturas reais da mesma posição

| Antes | Depois |
| --- | --- |
| ![Praça antes](art/santuario-vivo/praca-antes.webp) | ![Praça depois](art/santuario-vivo/praca-depois.webp) |
| ![Estrada norte antes](art/santuario-vivo/estrada-norte-antes.webp) | ![Estrada norte depois](art/santuario-vivo/estrada-norte-depois.webp) |

![Patos no jardim](art/santuario-vivo/patos-na-praca.webp)

![Atlas da região com estradas e habitats](art/santuario-vivo/atlas-depois.webp)

## Testes

558 testes passaram e o build Vite concluiu. Teste cruzado verificou que
as trajetórias dos 39 animais, incluindo suas dimensões, ficam fora
das novas faixas das estradas. A suíte das estradas percorre as vias
com as colisões e verifica altura, largura, terrenos agrícolas, margem do
rio e declives. A suíte da fauna valida dois dias simulados de rotinas.

Navegador real: inicio pelo menu, nascimento, ambos os jardins, caminhada
pelas vias norte e oeste, sem erros JS, e 12 animais visíveis no renderer
desde a praça. Testes separados em mobile e desktop incluem caminhadas
às quatro saídas, rebanho, jardins e layout do mapa. A renderização usa
limite de 12 rigs animados simultâneos, com malhas simplificadas para
animais distantes, sem novas luzes. Não se mediu FPS no Ryzen do jogador.

Mais detalhes: [Fauna](FAUNA-NOVO-SANTUARIO.md) · [Estradas](ESTRADAS-NOVO-SANTUARIO.md).
