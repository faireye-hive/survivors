# Rota de provisões do Novo Santuário

A feira, a cozinha, as oficinas e a mochila já compartilham a carteira da
cidade. Agora é possível abastecer essa economia por exploração, mesmo
começando sem uma moeda, em vez de depender só das mercadorias vendidas
pela Lia.

## Uma expedição de preparação

No Atlas expandido, os pontos disponíveis aparecem em verde-azulado; os em
repouso, em cinza. Aproxime-se do modelo, escolha a ação **E** ou toque na
ação de campo. Não há necessidade de atacar os animais ou árvores vivas.

| Lugar | Saída / direção | Recolha | Reposição (horas do vale) |
|---|---|---|---:|
| Lenha do Poente | Portão oeste, acostamento sul da estrada | 3 madeiras | 14 |
| Pedreira comunitária | Oeste, trilha norte do bosque | 3 minérios | 18 |
| Ervas da colina | Portão norte, subida curta a oeste | 3 ervas | 12 |
| Capinzal de fibras | Oeste, trilha sul da estrada | 3 fibras | 12 |
| Margem do aguadeiro | Saída leste, margem oeste do rio, ao norte da ponte | 3 águas | 6 |
| Horta comunitária | Portão sul, entre os talhões, perto do caminho central | 3 grãos | 16 |

1. Recolha lenha e minério para as oficinas ou venda-os para Lia, na feira
   da praça, quando ela estiver atendendo.
2. Recolha ervas e água. Vá à **Mesa de provisões**, no passeio a sudoeste
   da botica da Nara (x=33, z=-5,5 m), e prepare um remédio com 2 ervas e
   1 água. O serviço não cobra moedas: o custo são os ingredientes.
3. Na horta comunitária, recolha os grãos. Leve 2 grãos e 1 água à
   Cozinha do João para preparar o caldo. Inaugure a cozinha com a primeira
   sopa gratuita, caso ainda não tenha servido. Depois, guarde três
   refeições para a aventura ou compartilhe com a mesa comunitária.
4. Abra **B → Mochila**, selecione **Usar +12 PV** numa refeição ou
   **Usar +25 PV** num remédio. O estoque diminui uma unidade; a vida
   nunca passa do máximo. A ação é desabilitada se estiver com vida cheia,
   vencido, caindo ou voando.
5. Retorne à feira para vender excedentes (preços e estoques são os do
   mercado compartilhado). Nenhuma recompensa pode ser simplesmente recolhida
   novamente no mesmo ponto até o prazo terminar.

Um dia no vale dura seis minutos de simulação ativa. O leito de reposição
é contabilizado no relógio da própria cidade; não usa hora real nem cresce
enquanto o jogo está fechado. Cada sítio tem uma reserva pequena, sem
impactar os rebanhos ou desmatar o bosque. A disponibilidade, os itens e o
registro da próxima reposição são gravados juntos na carteira do jogador;
se o navegador rejeitar a gravação, nem o item nem a reserva mudam.

A horta comunitária é uma fonte curta de grãos da economia de aventura; os
talhões do cultivo pessoal continuam plantáveis, com seus próprios
temporizadores, celeiro e moedas de fazenda. Não se fundem duas carteiras
existentes para evitar crédito duplicado. Uma ponte entre o celeiro pessoal
e a carteira é um próximo passo, com uma migração/recibo idempotente.

## Verificações

- Rotas até os sete pontos a partir do nascimento, com as colisões reais.
- Coleta, reposição, salvamento, falha de gravação, limite da bolsa,
  impossibilidade de colher em outras salas, consumo e venda sem duplicar.
- Modelos 3D leves, sem luzes adicionais ou colisões novas.
