# Correio do Vale

O Diário conta a campanha e guarda o que o jogador descobre. O **Correio** é outra coisa: bilhetes que os moradores deixam para quem atravessa a aldeia. Não substitui as missões autorais, não abre portais e não exige combate.

## Jogar

1. Comece no Santuário. Abra o **Diário de missões** pelo ícone de livro e toque em **Correio do Vale · abrir cartas**. As três famílias estão sempre representadas.
2. Abra um envelope para ler quem pediu, o motivo, o primeiro destino e as moedas oferecidas. Aceite **uma carta por vez**. A edição troca a cada oito horas **do jogo** (32 ticks da economia, cerca de dois minutos de simulação), não do celular.
3. Feche o Diário e procure o lugar indicado. **E** no teclado, ou o **botão de interação** no celular. A marca cor de lacre no Atlas/minimapa indica o próximo posto ou ruína; animais mantêm suas pistas de habitat, não um GPS em tempo real. Em primeira pessoa olhe para o ponto próximo.
4. Cartas de malote exigem retirada **antes** da entrega. Cartografia exige inspecionar de verdade dois locais na ordem, não simplesmente passar ao lado. Para fauna, observe a espécie pelo botão normal de observação e leve o esboço ao destinatário; fichas antigas não impedem novas observações.
5. Cada edição propõe um **desvio opcional**: pesar o malote, conferir outro ponto no mapa ou anotar um comportamento específico do animal. Vale três moedas adicionais; pode ignorá-lo e receber normalmente. Cartas marcadas urgentes pagam mais duas.
6. Volte a pé ao Santuário e receba pelo Diário. A última carta paga deixa um recibo com o desfecho. O crédito e o encerramento são gravados no mesmo save local da carteira. O trabalho aceito **não expira** com a troca da edição, saída do jogo ou recarga. Não há obrigações offline.
7. Para devolver uma carta sem custo, expanda **Não quero continuar esta carta** e confirme. Ela encerra apenas aquela oferta da edição; outra pode ser escolhida imediatamente. Guarde seu save do navegador para manter pagamentos e progresso.

**Exemplo:** no primeiro turno, Gia pede um pavio novo para a botica. Retire o pavio diante do tear no Bairro Norte e entregue-o na calçada da botica de Nara. Só então o Diário libera as moedas e conta o que mudou na botica.

[Quadro na partida, no desktop](art/correio/correio-desktop.jpg) · [Carta concluída no celular](art/correio/correio-concluido-mobile.jpg)

## Como funciona

| Família | O que realmente avança a carta | Exemplos |
|---|---|---|
| Malote | Interagir nos dois pontos da carta, com distância e ordem validadas | jarro para João; pavio de Gia; punções de escola; conserto da balança |
| Cartografia | Evento emitido por `Game.inspectDiscovery`, após verificar a posição | duas entradas de túnel, gruta e clareira, toca e vigia |
| Naturalismo | Ver a criatura, interagir em alcance, depois entregar um relatório | raposa no Bosque do Lago; íbex na curva alta do vulcão |

As edições são renováveis, **não histórias inéditas infinitas**: a primeira versão tem nove cartas autorais, com etapas obrigatórias, destinos, desvios combináveis e finais escritos. A pauta usa o turno, uma semente reproduzível e as reservas em relação à meta do mercado. Oferta e urgência ficam congeladas na edição publicada; o preço não muda enquanto o envelope está na mão. A simulação terrestre usa o conceito de edição relativa para continuar funcionando mesmo nos saves em que a economia recomeça de manhã.

A carteira (`cronicas_eter_town_wallet_v1`) mantém só a edição atual, máscara dos três envelopes encerrados/reservados, uma carta em andamento e o último recibo; não cresce com milhares de turnos. O código usa identificadores permitidos, só aceita ações do terreno pertinentes e não transfere materiais do celeiro nem altera as missões da campanha. Ao falhar a gravação, não promete prêmio. A persistência é para jogo local; não é uma transação distribuída de servidor.

## Escrever novas cartas e arcos

- Em `src/world/ContractCatalog.js`, crie um pedido com **autor reconhecível, motivo concreto, nome distinto e um efeito narrativo**. Reutilize locais identificáveis e confirme que a entrada é alcançável com o personagem e colisões normais. `stop:` é uma interação no ponto, `site:` só entra após inspeção real, `fauna:` exige observação real e `pose:` é um desvio que depende da animação em curso.
- Em cada par obrigatório, não use a mesma observação repetida como enchimento. Para novos comportamentos (por exemplo, reconstruir uma ponte), crie um evento validado na interação genuína do jogo; não marque completo só porque o jogador abriu o Diário. Não use a recompensa ou o item da própria missão como condição prévia.
- Para uma **campanha encadeada**, use a história principal ou `src/world/Quests.js` com flags explícitos e recompensa única; não use a rotação para esconder capítulos obrigatórios. Um bom arco pode nascer de uma dessas cartas: após o mapa da Várzea ser autenticado, os dois desenhos revelam os contornos de uma eclusa perdida.
- Outras cidades/planetas podem ter quadro, famílias e seed de região próprios. **Antes de criar a oferta**, confira desbloqueio, ponto de entrada/retorno e disponibilidade real do objetivo. Na versão atual somente o Santuário contrata; não existe carta exigindo visitar um planeta bloqueado.
- Testes: `node --test tests/town-contracts.test.js`, `npm test`, `npm run build`. Faça pelo menos uma retirada/entrega na cena de verdade, recarregue e confira que o pagamento não se repete, inclusive no celular.

