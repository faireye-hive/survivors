# Arquivo da Chuva

Nas **Ruínas do Pico Sem Nome**, procure a pedra verde vazada no centro do pátio entre as duas estátuas. Ela guarda uma pequena obra hidráulica, não uma passagem da história principal. É possível visitá-la antes ou depois de “O mapa dos ausentes” e de “O que a pedra guarda”. As inscrições originais permanecem legíveis e continuam cumprindo suas próprias funções.

![O Arquivo da Chuva no jogo](patio.webp)

## Como investigar

1. Chegue à frente da base da pedra. Use **E** ou toque no botão de interação para ler o relevo e registrá-lo no **Diário → Arqueologia**.
2. No pátio há três discos que podem ser girados separadamente. Observe os símbolos, os entalhes de contagem e o dente de cobre de cada disco. O botão também informa, por escrito, o nome da estação e da figura à qual ela aponta.
3. Volte à pedra para conferir sua hipótese. Uma tentativa incompleta mostra quantos canais já estão conduzindo água; **nenhum disco volta sozinho**. Não há combate, relógio ou requisito de precisão.
4. Quando a tampa se abrir, examine novamente o nicho. O sinete fica documentado no Diário mesmo depois de sair ou recarregar o jogo.

![Comparação do mecanismo fechado e aberto](nicho.webp)

## Para quem mantém o jogo

- Estado das válvulas, tentativas e recompensa: `src/world/RainArchive.js`. Posições e colisões usam a mesma lista de postos em `src/world/DaoRuins.js`.
- O save da carteira ganha um campo opcional `rainArchive`. Versões futuras não são regravadas pelo mecanismo; a recompensa e sua marcação são salvas juntas. Se o armazenamento recusar a gravação, os discos e moedas não mudam.
- Arte procedural original em `src/render/three/assets/RainArchive.js`: rocha de calcário com três furos de verdade, torneletes, tampa articulada e sinete. O lote de desenho só precisa atualizar os vértices quando o estado muda; sem texturas remotas ou simulação de fluidos. Com movimento reduzido, não há efeitos contínuos, como no modo normal.
- Referência visual: [pedra de estudioso com balanço e perfuração, coleção do Metropolitan Museum of Art](https://www.metmuseum.org/art/collection/search/77797). A referência orientou o perfil de montanha em miniatura e os vazios na rocha. A geometria, os desenhos, o mecanismo e o conto do sinete são novos e fictícios, não uma reprodução histórica.
- Testes: `node --test tests/rain-archive.test.js tests/dao-ruins.test.js tests/exploration.test.js`. Para a suíte do projeto, use `npm test && npm run build`.
