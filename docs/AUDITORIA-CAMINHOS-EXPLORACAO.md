# Auditoria dos caminhos de exploração

## Método e correção

O teste anterior de trilhas não aplicava toda a cadeia de colisão de
`Game.step()`: em especial, omitia a base sólida do poleiro da Águia do Poente.
A trilha sudeste pintada sobre o relevo passava por dentro do volume do
poleiro, perto de (13,17;25,09) m. Mudamos **só a curva dessa trilha** para
desviar ao sul do poleiro, pelo ponto (13,8;26,75), reaproveitando a mesma fonte
de caminhos usada pela geometria, vegetação e minimapa. O poleiro continua
sólido; o jogador ainda chega caminhando ao convite pelo bordo da trilha,
em aproximadamente (14,2;26,1). A borda da trilha passa a 1,856 m do
centro do poleiro (maior que o semieixo sólido de 1,48 m mais 0,32 m de raio).

## Cobertura reproduzível

`node --test tests/authored-route-audit.test.js` percorre os caminhos usando
subpassos de até 8 unidades lógicas (50 unidades = 1 m), a cadeia real de
movimento do Vale e a navegação física da cidade, em vez de teleportar entre
pontos. Verificações:

- 15 caminhos nomeados do Vale: oeste/Abadia, leste/Cidade Afundada,
  sudeste/Estelas, vulcão/Contrafortes e ramais das Três Brasas, Toca dos
  Musgos, Gruta do Eco, Clareira dos Elfos, Posto dos Orcs, Ninho da Teia,
  Entradas da Várzea e do Barranco, Ruínas do Vigia, Pico Sem Nome e cratera.
- 18 ruas autorais do Santuário antigo e nove caminhos da Vila dos Orcs:
  42 rotas no total; subida completa do vulcão até a cabeceira da ponte
  exercitada separadamente.
- Novo Santuário: expansão da malha de passos de 1 m desde o nascimento,
  mais de 34 mil células amostradas alcançáveis, todos os 65 destinos
  alcançados a menos de 0,6 m. São 16 soleiras, 12 campos, oito habitats,
  dez estações dos moradores, oito paradas dos contratos, fonte e entrada
  das galerias, quatro portões, ponte e quatro pontas das vias externas.
  Testes existentes também confirmam passagem *dentro* dos 16 imóveis,
  escadas do sobrado, interior da guilda e colisão de portas/muros.
- Vale antigo: movimento na malha amostral de meio metro a partir de
  (15,100) unidades lógicas, limitado a [-125,90] × [-72,5,75] m. A procura
  alcança os 49 marcos de interesse definidos no teste: 15 inícios de
  trilha, três entradas de ruínas, dez descobertas, quatro portas, três
  escotilhas externas, barca, cratera, acesso ao Novo Santuário, poleiro
  e dez locais da Vila dos Orcs. Cratera e feixe do vulcão não são
  tratados como corredores livres no limite da procura.
- Rede do esgoto: as quatro saídas e o ramal de terra são caminháveis
  desde o nascimento. Caverna do Lago Silencioso: ligação do esgoto à
  casa abandonada e à passagem da Abadia alcançáveis sem pisar no lago.
  Furna das Três Brasas, Gruta do Eco, Covil das Teias e Galeria do
  Contrabandista têm todos os seus acessos conectados às respectivas
  regiões; as duas saídas da galeria são alcançáveis.
- Testes existentes de `valley.test.js`, `cave.test.js`,
  `sewer.test.js`, `exploration.test.js`, `cinder.test.js`,
  `archipelago.test.js`, `celestial.test.js` e `planet-expeditions.test.js`
  exercitam as passagens da Abadia/Cisterna/Estelas com condições de
  desbloqueio, ponte subterrânea e volta à superfície, passarelas da
  Cidade de Cinza, velejar a todas as três ilhas e saltos às três rotas
  celestiais. Não mudamos as regras desses desafios.

## O que cada região já oferece e lacunas

| Região | Atividade existente na base auditada | Espaço para enriquecer |
| --- | --- | --- |
| Novo Santuário, ruas e portões | moradores, comércio, guilda, painel de missões, campos e fauna observável | os caminhos externos norte/oeste/leste têm poucos objetivos exploratórios; incluir ruínas e recuperações locais |
| Bosque e Contrafortes | observação de fauna, Abadia (enigma e atalho), Ruínas do Vigia, Furna dos dragões (observação) | recuperar acampamentos e descobrir vestígios sem transformar a fauna em horda |
| Norte e leste do Vale | Gruta do Eco, clareira élfica, inscrições Dao, Arquivo da Chuva, Cidade Afundada, Cidade de Cinza | objetivos específicos de cada gruta, criaturas próprias e tarefas de restauro |
| Sudeste | Toca, Ninho das Teias, duas entradas do túnel, fendas, Estelas, montaria | masmorras com guardiões locais, não perseguição infinita |
| Posto e Vila dos Orcs | povoado hostil, profissões e trilhas internas | desafios ou objetivos de aproximação coerentes com a facção |
| Galerias e lago subterrâneo | quatro saídas, ramal, casa da ilha, atalhos de ruínas | os túneis são transitáveis mas têm pouca atividade; encontros territoriais, vestígios e limpeza da infraestrutura |
| Mar e planetas | pesca e observação nas ilhas, três expedições com riscos e puzzles | novos segredos sob as ruínas, tarefas diferentes por habitat |

As escotilhas remotas do Vale antigo são saídas da rede e não possuem
ação de descida na superfície nesta base: não são atalhos bidirecionais.
Quem desce pelo Novo Santuário retorna à cidade pela escada da vila;
as três saídas remotas continuam levando ao Vale antigo (mapa separado).
Os novos destinos/atividades de exploração que acompanhem esta auditoria
devem manter a geometria, os caminhos, o retorno ao mapa anterior e
a economia persistente. Recompensas únicas não podem duplicar ao recarregar.

**Limites:** testes determinísticos de movimento/collision no código do
jogo, não uma reprodução visual contínua em navegador dos 42 trajetos,
nem garantia de todas as posições do terreno procedural. Foi verificável
a conectividade das rotas explicitamente listadas nesta base; as malhas
amostrais podem deixar lacunas entre as amostras. Não há medição de FPS
no computador do jogador. O desvio do poleiro altera apenas um ponto do
plano da trilha, sem trocar as malhas dos edifícios nem os dados de save.
