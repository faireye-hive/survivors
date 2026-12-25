# Validação do ciclo inicial

Os seis incrementos foram desenvolvidos e testados separadamente, depois
integrados e testados juntos. Foi corrigida uma dependência circular entre
normalização de missões e a geometria do mundo, além de preservar os novos
pontos de provisões durante a integração do mapa.

## Testes finais

- 553 testes automatizados, todos aprovados; compilação Vite concluída.
- Testes cruzados: coleta de madeira/fibras, aprimoramento do arco e história
  na mesma carteira; golpe direto da Matriarca respeita esquiva, teia no chão não.
- Chromium desktop (1152×720) e mobile touch (420×780), sem erros JavaScript.
- Desktop: menu real, equipar faca, bloquear aprimoramento longe da forja,
  marcar destino no mapa; percurso com colisões reais do nascimento até a
  guilda, escolha do norte, coleta de três ervas sem duplicação, marco da vigia,
  volta para Elara e avanço na fonte com Gia. Recompensas: saldo 32 → 46.
  Passagem real pelo portão sul e entrada da Gruta do Eco; cenário de teste
  posiciona o herói perto da entrada externa e do guardião para validar o
  combate, sem simular que todo o Vale foi percorrido. Faca: 70 → 50 PV do
  guardião; esquiva: 100 → 66 fôlego. Ao recarregar, equipamento, ervas e
  capítulo persistiram.
- Mobile: menu, mochila, marcador por toque e portão; fixture de Gruta do
  Eco validou quatro controles dentro da viewport e esquiva por toque.
- Validações independentes documentadas: caminhada à forja e melhoria da
  espada; seis pontos de coleta e remédio; combate da Matriarca em duas fases
  e recompensa de 30 moedas; Atlas em três dimensões de tela.
- Não se testou um playthrough completo de duas horas nem se mediu FPS no
  Ryzen do jogador. O build ainda informa chunks grandes; otimização adiante.

## Capturas reais da integração

![Marco da antiga vigia](art/primeira-aventura/prologo-vigia.webp)
![Coleta das ervas](art/primeira-aventura/ervas-na-trilha.webp)
![Esquiva no celular](art/primeira-aventura/esquiva-mobile-integrada.webp)
