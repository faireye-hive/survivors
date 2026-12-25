# Progressão permanente de equipamento

As peças da feira já mudam o golpe básico: espada, faca ou arco. O novo
sistema permite melhorar a peça escolhida, sem reiniciar a sua expedição,
sem modificar a técnica de sua classe e sem trocar o tipo de arma.

## Como aprimorar

1. Complete descobertas, missões, colheitas ou combates até o **nível de
   aventura 2** (Caderno de campo → Técnicas). O nível temporário de uma
   expedição não é o requisito.
2. Obtenha uma espada/arco/armadura na feira de Lia, ou use a faca e o
   casaco pessoais. Adquira os materiais listados na mochila.
3. Vá até a **Forja do Hugo**, a oeste da praça do Novo Santuário
   (porta sul da forja), em horário de trabalho. Ele trabalha em geral das
   08:00 às 18:00; a presença física, inclusive o percurso e as pausas,
   determina quando o serviço está disponível.
4. Aproxime-se dele e pressione **B** (ou toque no botão da mochila).
   A ficha de cada peça mostra os bônus, a raridade e os custos da
   próxima etapa. Se todos os requisitos estiverem satisfeitos,
   pressione **Aprimorar**. Equipe ou retire a peça quando quiser.

| Graduação | Nível de aventura | Moedas | Materiais primário + secundário | Bônus total adicional |
|---|---:|---:|---:|---|
| Comum | 1 | — | — | — |
| Refinado | 2 | 6 | 1 + 1 | arma +6 pontos percentuais de poder; armadura +1 |
| Raro | 4 | 12 | 2 + 1 | arma +14 pontos percentuais de poder; armadura +2 |
| Obra-prima | 7 | 22 | 3 + 2 | arma +25 pontos percentuais de poder; armadura +3 |

Esses bônus são o total adicional ao bônus de fábrica, não acumulam
entre graduações. Ex.: espada comum +14% de poder; refinada +20%;
rara +28%; obra-prima +39%.

**Materiais:** faca, espada e couraça usam minério e couro; arco usa
madeira e fibras; casaco e gibão usam fibras e couro. Os custos são
da mesma carteira e dos mesmos bens da feira, não de um inventário
paralelo. A melhoria de uma peça consome os materiais somente quando o
save é gravado com sucesso. O custo de moedas é por etapa, não o total.

A primeira peça aprimorada de cada modelo é vinculada à mochila;
não pode ser vendida nem acidentalmente perdida numa venda em lote.
Cópias comuns excedentes ainda podem ser vendidas. É um sistema
de seis modelos pessoais com graduação, não um inventário ilimitado
de peças de raridades independentes.

O poder adicional também influencia ataques que já utilizam o poder
do personagem. Alcance, recarga, modelo de arma e técnica de classe
continuam determinados pelo sistema de combate; a graduação não concede
uma arma nova. As melhorias preservam atributos conquistados antes,
persistem na carteira local do jogo e reaplicam uma única vez após
reiniciar. Saves anteriores começam na graduação comum.

## Validação

`node --test tests/gear-progression.test.js tests/field-kit.test.js tests/equipped-combat.test.js`

A suíte cobre restrições de presença, nível, estoque e moeda, custo atômico,
troca de peças, preservação de atributos, reaplicação após recarregar,
proteção da peça vinculada e normalização de saves antigos/inválidos.

Capturas reais da interface de desenvolvimento, desktop e tela móvel de
420 × 780, com carteira de teste (espada, materiais e nível 2).
A simulação avançou até Hugo chegar à forja. O personagem atravessou a
rua e a entrada da oficina usando a função normal de movimento e
colisão da cidade; a melhoria foi executada no botão da mochila.
A espada refinada exibiu +20%, cobrou 6 moedas e 1 minério + 1 couro.
Após recarregar a página e entrar no jogo, graduação, saldo e bônus
continuaram corretos. Fora da forja, e sem nível 4 para a próxima
graduação, o botão ficou corretamente desativado.

- [Espada refinada na forja — computador](art/progressao-equipamento/forja-refinado.webp)
- [Espada refinada na forja — celular](art/progressao-equipamento/forja-mobile.webp)
