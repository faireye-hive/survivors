# Auditoria de animação — Novo Santuário

Capturas reais do jogo em Chromium (WebGL2 por software, resolução 960×700). Cada pose foi obtida simulando o relógio, deslocamento, presença no posto e economia oficiais, na ordem de atualização do jogo. A câmera foi posicionada em piso acessível para observar cada morador, e os demais foram ocultados somente na captura; o estado, posto e horário do personagem fotografado não foram inventados. A caça de Cira representa a nova fase natural de mira, não uma presa inserida manualmente. As matrizes das instâncias visíveis foram comparadas em dois tempos, separados por 0,31 s, verificando que cada ofício anima; a folha de contato contém recortes das capturas, não arte conceitual.

| Morador | Hora (dia 1) | Posto e ferramenta/ação | Movimento verificado |
|---|---|---|---|
| Ana | 08:00 | Canteiro comunitário: enxada, plantas | Balanço, agachamento e dois braços |
| Bento | 07:30 | Margem seca do rio: vara, corda, balde | Alcança água abaixo da margem e levanta o balde |
| Cira | 08:30 | Clareira: arco e presa visível | Recolhe corda e mira antes da captura |
| Davi | 09:00 | Bosque: ervas, cesta | Inclina/agacha e alterna coleta |
| Elsa | 09:30 | Bosque: machado e cepo | Golpe a duas mãos e recuperação |
| Félix | 08:00 | Pedreira: picareta e rocha | Golpe a duas mãos e recuperação |
| Gia | 09:15 | Tecelagem: tecido e agulha | Alterna a mão de costura |
| Hugo | 10:45 | Forja: martelo, pinça e bigorna | Martela; pose distinta na afiação quando autorizada |
| Inês | 11:15 | Carpintaria: haste de flecha | Manipula e trabalha a haste |
| João | 14:30 | Cozinha: panela e colher | Mexe a colher no recipiente |
| Lia | 08:15 | Mercado: pacote e moeda | Gesto de entrega/recebimento |
| Mara | 11:15 | Escola: livro aberto | Alterna leitura e gesto de ensino |
| Nara | 16:15 | Enfermaria: almofariz, pilão e ervas | Tritura o remédio |
| Elara | 09:00 | Recepção da guilda: livro e pena | Escreve no livro |

**14/14 animações ativas** no estado natural de trabalho, sem exceções de JavaScript. Interação com Elara verificada pela tecla E no desktop e pelo botão de toque no viewport 412×780. Bloqueando a requisição do GLB em uma segunda execução, o fallback procedural de Elara permaneceu visível e animado. Os testes unitários exercitam o GLB real dos 14 NPCs, transição LOD, fallback, contato de pés durante passos, mãos, alcance do balde, ferramentas e movimento reduzido; os antigos habitantes e a movimentação de viagem compartilham a infraestrutura, mas essa folha não é uma filmagem contínua de seus trajetos na cidade anterior.

As animações são cinemáticas procedurais de estilo estilizado, não captura de movimento ou simulação de dedos/tecidos. A tela móvel representa verificação funcional de interação e carregamento, não dimensionamento de desempenho no hardware do jogador. Não há medição de FPS de Ryzen ou Radeon integrada.

![Capturas dos 14 moradores](profissoes-contato.webp)
