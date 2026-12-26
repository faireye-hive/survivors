# Estradas de exploração · Novo Santuário

Na primeira rodada, o viajante ganhou **34 caminhos contínuos com 1.045 m de eixos**
amostrados. São sete trechos novos, **404 m** a mais no mesmo terreno,
além do acabamento da antiga estrada da Vigia. Não são linhas fictícias
no mapa: a mesma polilinha desenha o chão e o Atlas. Os antigos portões,
o rio, a mina, as cavernas e demais destinos continuam acessíveis.

| Direção | Novos caminhos | Paragens e descobertas |
|---|---:|---|
| Poente | 69,9 m amostrados | Trilha dos Carvoeiros, Mirante do Carvoeiro, conexão com Mina do Âmbar |
| Leste | cerca de 223 m | Caminho dos Cartógrafos, Circuito da Crista, Comportas Perdidas, abrigos e aqueduto |
| Sul | cerca de 111 m | Circuito dos talhões à ponte, Pomar dos Sinos Perdidos e margem do rio |
| Norte | estrada existente | Lajes antigas, marcos, folhas e cascalho na subida da Vigia |

Os comprimentos arredondados por região são aproximações; os valores
totais acima usam as mesmas polilinhas arredondadas da física/renderização.
Não foi expandido o limite do terreno nesta etapa.

Etapa seguinte: o [Caminho do Cais do Rio](CAIS-DO-RIO.md) acrescentou
33,37 m de estrada e 6,95 m de convés físico, levando a rede a **35 vias
e 1.078,75 m de eixos**. O cais conecta a cidade ao Mar das Três Marés por
uma travessia, com porto, barco navegável e ilhas. Veja também o
[remaster do Porto da Vigia](PORTO-VIGIA-REMASTER.md). As métricas e
capturas abaixo documentam a rodada anterior.

## Carta dos Caminhos

Aproxime-se do Mirante do Carvoeiro, do Mirante dos Cartógrafos e do
Pomar dos Sinos Perdidos e pressione E (ou toque no botão da ação) para
registrar a história de cada local. Os três registros aparecem no Atlas
e no Diário, categoria Exploração. Ao completar a carta, recebe 12 moedas
uma única vez. Reler uma inscrição não produz nova recompensa.
O registro usa a carteira existente e só muda depois de salvar com sucesso.

## Comparativos reais e referências visuais

Cada guia separa a captura do jogo, a imagem conceitual gerada e a captura
real depois da implementação:

- [Poente · Carvoeiros](ESTRADAS-POENTE.md)
- [Leste · Cartógrafos, Crista e Comportas](ESTRADAS-LESTE-SANTUARIO.md)
- [Sul · Sinos Perdidos](ROTA-DOS-SINOS-PERDIDOS.md)
- [Norte · Vigia](ESTRADA-VIGIA-REMASTER.md)

## Integração e orçamento

- As fitas das 34 vias totalizam 47.264 triângulos, com normais, alturas
  e bordas suaves testadas, menos de 65 mil do limite do teste. Na
  geometria de cobertura original, apenas triângulos de capim sobre as
  estradas novas são removidos na carga por um índice espacial de 8 m;
  o GLB original e a física não são modificados.
- As margens genéricas espaçam decoração nos novos trechos em vez de
  duplicar os adereços específicos. São 114 grupos de detalhes ao longo
  da cidade, agrupados em 45 malhas, 46.084 triângulos, abaixo do
  orçamento anterior de 60 mil.
- As três rotas utilizam reservas para evitar árvores sólidas na faixa
  caminhável e manter as rotinas de fauna fora da pista. Continuam
  39 animais e 14 habitats. Não há loops de spawn novos.
- Nenhuma luz dinâmica ou textura externa nova nas rotas; cenário
  estático e lotes reutilizáveis. Não se mediu FPS no Ryzen.

## Travessia integrada

No Chromium em viewport móvel 420×780, o personagem iniciou pelo menu
real, andou até os três destinos com a simulação de colisões do jogo
(852 pontos do percurso, sem teleporte), usou os botões de toque e
releu as inscrições. A carta ficou com três marcas únicas; as moedas
passaram de 32 para 44, e após recarregar continuaram 44. Nenhum erro JS.
Os agentes também percorreram os novos circuitos estrada por estrada
no desktop. A simulação verificou toda a largura e os declives, inclusive
trechos corrigidos perto da Galeria da Várzea e do abrigo do Carvoeiro.

Durante os testes integrados, a reserva dos caminhos deslocou uma
colônia de raposas perto do selo antigo. Corrigimos a busca do habitat
para que a fauna respeite também relíquias e paragens. Os 39 animais e
14 habitats foram mantidos, com 988 candidatos avaliados (limite 1.000)
e sem mover a relíquia ou duplicar recompensas.

Suite final: **620 testes**, todos aprovados, e compilação Vite concluída.

| Carvoeiro | Cartógrafos | Sinos Perdidos |
|---|---|---|
| ![](art/carta-dos-caminhos/mirante-carvoeiro.webp) | ![](art/carta-dos-caminhos/mirante-cartografos.webp) | ![](art/carta-dos-caminhos/pomar-dos-sinos.webp) |
