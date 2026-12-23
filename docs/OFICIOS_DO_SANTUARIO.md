# Quem trabalha no Santuário

Siga Bento pelo portão leste de manhã: ele anda de mãos livres até a margem, lança o balde da terra firme e traz a água até a feira. Observe também o caminho de volta. Quem sai para vender leva a carga, não a ferramenta que usou para produzi-la.

![Seis atividades capturadas em primeira pessoa no jogo](art/oficios/rotinas.webp)

| Residente | Onde observar e o que muda |
| --- | --- |
| Ana, agricultora | Nos campos, planta, cuida e colhe os grãos conforme o estado da plantação. Enxada no trato da terra e foice na colheita. |
| Bento, aguadeiro | Atravessa o portão leste e trabalha de frente para o rio. A corda baixa o balde até a altura da água; na volta, ele segura o balde cheio pela alça. |
| Cira, caçadora | Vai à clareira fora do portão norte. Arma e solta o arco de frente para uma lebre visível; procura rastros quando não há caça. A carga de carne é entregue na feira. |
| Davi, coletor | Varre a rua entre 6h e 7h, depois vai à mata recolher ervas e fibras numa cesta. |
| Elsa, madeireira | Sai pelo norte; corta no cepo fixo e carrega a lenha nos dois braços a caminho da banca. |
| Félix, mineiro | Na pedreira, usa a picareta com apoio das duas mãos; o minério alimenta o comércio. |
| Gia, costureira | Costura com tecido e agulha na oficina. Entre 18h e 20h, volta para cuidar da soleira de casa com uma escova. |
| Hugo, ferreiro | Martela na bigorna fixa. A pedra de amolar fica ao lado e só é usada quando existe uma espada no lote. Produz também armaduras. |
| Inês, artesã de arcos | Na oficina de madeira, trabalha a haste com as duas mãos. Fornece arcos e flechas. |
| João, cozinheiro | Na cozinha, segura a panela e mexe o conteúdo com a colher. As refeições consomem ingredientes. |
| Lia, comerciante | Apresenta a mercadoria na banca. Uma compra ou venda exige que ela esteja lá e que as moedas e o estoque permitam. |
| Mara, mestra | Ensina junto à escola com o livro aberto e uma mão livre para apontar. As lições do jogador continuam sujeitas ao limite diário. |
| Nara, curandeira | Prepara remédio na enfermaria; o atendimento do jogador consome remédio e exige que ele precise de cura. |

## O que foi corrigido

O horário sozinho não prova que alguém chegou. Antes, a economia podia trabalhar durante o deslocamento, ferramentas ficavam coladas ao corpo, e o aguadeiro/madeireira não percorriam a margem e o bosque de onde viriam as cargas. Agora a economia conhece o posto efetivamente alcançado. A simulação, não o desenho, decide as entregas, estoque, moedas, refeições e descanso. A animação lê o estado: viajar, agir, transportar ou repousar. Um gesto não equivale a uma unidade produzida.

A caça e a madeira têm reservas pequenas que se recompõem na manhã simulada, sem criar entidades a cada visita. A lebre é uma representação da reserva desta clareira, não um novo inimigo. Não há funcionário doméstico ou varredor em tempo integral: são turnos secundários de Gia e Davi. O reparo de roupas, alunos individuais e novas casas habitáveis não foram adicionados.

## Verificação

- `node --test tests/town-occupations.test.js tests/town-choreography.test.js`: simula três dias, verifica os 13 residentes, caminhos com portões em quatro configurações, água/terra, limite de renderização, estoque e presença na banca. Também verifica que um trabalhador em trânsito não martela e que a bigorna não o segue.
- `npm test` e `npm run build`: regressões e pacote de produção.
- As imagens são capturas no navegador, do jogo em primeira pessoa, seguindo moradores reais. O observador foi posicionado nas cenas e o relógio da simulação foi avançado; as tarefas e os carregamentos não foram forçados.
- Os utensílios e braços usam três lotes compartilhados, mesmo quando mais moradores entram em cena. Até 16 pessoas visíveis em um raio de 39 m; fora de 24 m os utensílios não são desenhados e os gestos são simplificados. Não foi medido FPS num aparelho físico.
