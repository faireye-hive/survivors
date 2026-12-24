# Auditoria de presença e rotinas dos moradores

A economia continua única, com 15 segundos reais ativos por hora simulada
(6 minutos por dia), 3,75 segundos por tick e o mesmo saldo/estoque da carteira
do jogador. O mapa ativo é a autoridade para presença física. O Novo
Santuário era apenas uma projeção dos caminhos do Vale antigo: podia negociar
ou produzir enquanto o morador ainda caminhava, pois suas coordenadas reais
não eram consultadas pela economia. A revisão elimina essa divergência,
mantém a projeção do outro mapa avançando em segundo plano e reutiliza suas
rotas ao entrar/voltar, sem uma segunda economia ou dias dobrados.

## Verificação individual

Simulação de cinco dias (1.800 segundos ativos, passo 0,25 s), novo jogo
iniciado às 06:15, sem adiantar ticks nem forçar presença. Os 13 residentes
econômicos trabalharam em todos os cinco dias completos, chegaram à feira,
comeram, beberam e voltaram para casa no período de sono. Os tempos são
segundos simulados efetivamente parados executando o dever principal, não
mera intenção de chegar ao trabalho.

| Morador | Destino principal | Chegadas ao posto | Atividade observada (s) | Outros deveres |
|---|---|---:|---|---|
| Ana | campo | 5 | plantar/cuidar 292,50; colher 18,75 | levar grãos à feira |
| Bento | margem do rio | 6 | encher baldes 49,00 | transportar água; margem seca |
| Cira | clareira de caça | 7 | mira e coleta 60,00 | mira presa real por 3,75 s; captura única, transporte de carne/couro |
| Davi | mata | 5 | coleta 258,75 | varreu a rua 64,50 s, perto de casa |
| Elsa | bosque | 10 | cortar lenha 75,00 | transportar madeira |
| Félix | pedreira | 9 | mineração 288,75 | transportar minério |
| Gia | tear | 10 | costura 480,00 | arrumação da casa 91,25 s; vender roupas |
| Hugo | forja | 10 | martelar 251,25; amolar 71,25 | só afia se há lâmina existente |
| Inês | oficina de madeira | 10 | fabricar arco/flecha 97,50 | vender produção |
| João | cozinha | 10 | preparar refeições 641,25 | venda e reposição de ingredientes |
| Lia | feira | 5 | atender banca 843,75 | comércio só com presença na banca |
| Mara | escola | 10 | ensinar 176,25 | 5 registros diários de aula |
| Nara | botica | 10 | cuidar/preparar remédios 491,25 | vender remédios; serviço ao jogador |
| Elara | recepção da guilda | horário 07–20h | escrituração em posto fixo | fora do horário, bilhete e recepção fechada |

Elara tem horário próprio, mas ainda é uma NPC de serviço fixo, sem cadeia
de produção, consumo, residência ou deslocamento para outro posto. A tabela
das chegadas não inclui Elara nessa economia. Mara não possui alunos
simulados individualmente, e a cura de Nara verifica estoque/vida do jogador
quando solicitada. Outros ofícios usam lotes econômicos abstratos, não
produção física por cada golpe, sem consumir as parcelas privadas do jogador.

## Resultados

- Registros em cinco dias: produção de todos os 15 tipos de mercadoria,
  487 itens vendidos e 331 comprados por moradores; 5 aulas. Nenhuma venda,
  compra ou produção fora do posto (testes com a fotografia real da
  presença antes de cada tick).
- 7.200 passos de simulação por morador; cada deslocamento foi no máximo
  0,55 m por passo. Nenhuma colisão contra piso, muro, rio, fachada ou
  obstáculo detectada nas posições amostradas. A busca de rotas também
  valida três pontos intermediários de cada aresta de 1 m.
- 30 dias adicionais de simulação resultaram em 1.802 itens vendidos,
  1.530 comprados, 30 aulas, todos os 15 tipos produzidos e estoque
  finito; escassez pausa fabricação em vez de gerar produtos fictícios.
- Cira só inicia a mira se presente, com presa disponível e espaço na carga;
  a captura usa o tick seguinte, cancela ao sair e não repete o lote. A pose
  de arco é observável antes de desaparecer a presa; sem presa, inspeciona.
- Casas e posições na feira distintas; dormir só oculta o morador depois
  de chegar a casa. Transporte mantém carga real, inclusive itens dos
  artesãos. Bebida, alimento e remédio não são consumidos em trânsito.
- Navegação usa uma grade limitada e arrays compactos compartilhados;
  apenas destinos mudados exigem busca, e arestas/repetições são
  reutilizadas. Não mede FPS no Ryzen do usuário.
- O relógio e carteira preservam formato anterior de save. A economia
  ativa e posições continuam por sessão, não são restauradas item a item
  ao recarregar a página (comportamento anterior; sem tempo offline).
- Mantêm-se os caminhos e os testes do Vale antigo e a simulação durante
  interiores/outros estados. O teste percorre o ponto de entrada
  `Game.step` e confirma continuidade de posição e relógio ao alternar mapa.

Testes: `node --test tests/city-resident-routine.test.js` e a suíte completa
(instale as dependências com `npm ci` e execute `npm test`).

[Prancha de capturas e auditoria visual das profissões](art/npcs-auditoria/README.md).
