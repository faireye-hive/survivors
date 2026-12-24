# Guilda do Novo Santuário — arquitetura das missões (proposta)

> **Primeira etapa implementada nesta PR:** guilda em escala real no sobrado-10, com recepção, mural, Atlas, arquivo superior, missão Rosa dos Ventos e o mesmo Diário da aventura; Correio e fonte da campanha têm pontos no Novo Santuário. As novas aventuras regionais abaixo continuam propostas. O Vale antigo permanece acessível pelo portão sul.

## Como usar no jogo

1. Nasça na praça. Avance até o cruzamento central, vire à esquerda (oeste) e procure o sobrado com estandartes verdes e a placa Rosa dos Ventos, a noroeste. Entre pela porta livre.
2. À esquerda, pressione **E** (toque no botão de interação em celular) junto ao balcão de Elara. A apresentação é aceita sem cobrar moedas; ela explica a guilda.
3. Feche o Diário, visite o mural no quarto da direita e a mesa do Atlas nos fundos. As três interações físicas vão marcando os objetivos.
4. Abra o Diário para receber 4 moedas uma única vez. O arquivo no piso superior é acessível pela escada e abre a História. Não há teleporte dentro da guilda.
5. Use os filtros para consultar as missões anteriores. O Correio tem pontos de retirada/entrega no Novo Santuário e no Vale antigo, com texto e marca adaptação à região. Locais externos ainda exigem passar pelo portão sul. O Diário continua abrindo fora da guilda.

[Modelo editável e guia de reprodução](../../art/santuario-kit/guilda/README.md).

## Onde fica a guilda

![Localização proposta da guilda](local-guilda.svg)

**Casa da Rosa dos Ventos**, no sobrado-10 (12 × 10 m), a noroeste da praça central. Coordenadas físicas do lote: X −20 m, Z −13 m; entrada voltada à praça em X −20, Z −5,18 m. O edifício foi remodelado em Blender, com mobília própria e sinalização. O sobrado-16 continua residencial e reservado à futura falcoeira. O caminho a partir do nascimento (0, 8 m) passa pelo cruzamento central e segue para oeste; cerca de 35 m de caminhada. Conservar o acesso à forja, às casas, à escola e ao mercado.

- Térreo: recepção e escrivã, mural de contratos, mesa com mapa regional, banco/espera, posto de entrega. Porta e corredor livres, um balcão acessível sem saltar. Placa de madeira com rosa dos ventos visível da rua. Fazer levantamento de paredes/escadas antes de alterar o modelo.
- Andar superior: arquivo de mapas e troféus, sala de expedições, balcão de relatos de descobertas. Progressão visual por capítulos, sem bloquear escadas.
- Horário: Elara atende à recepção das 07:00 às 20:00 pelo calendário existente. Fora desse período, um bilhete em seu balcão permite iniciar ou continuar a visita; mural e Atlas continuam disponíveis. O Diário continua acessível em qualquer local, inclusive no celular.
- O mural mostra **3–5 ofertas úteis** e sua origem, região, objetivos, risco, duração estimada, recompensa e pré-requisito. A recepção é a introdução, não uma obrigação para toda missão. Ações descobertas durante exploração e conversas com moradores também entram no Diário.
- A guilda administra registros e recomenda rotas; não cria uma segunda carteira nem vende acesso compulsório a cada lugar.

![Mapa mental das missões](mapa-missoes.svg)

Abra `mapa-missoes.canvas` em Obsidian Canvas para editar e reorganizar as ligações. Cores: dourado = campanha; verde = cidade/economia; azul = exploração; violeta = fauna, viagens e céu; cinza = contratos. Setas entre grupos representam recomendações de progressão; **não** tornam todas obrigatórias. A única sequência obrigatória da história existente está abaixo.

## Campanha autoral existente — O mapa dos ausentes

Não reescrever o desfecho nem invalidar saves. Estados e IDs de eventos permanecem os de `src/world/MainStory.js`.

| Etapa | Evento canônico | Experiência e futura ligação |
|---|---|---|
| 1 | `gia` OU `well` | Carta costurada ao mapa; Gia ou seu bilhete no poço. O recepcionista aponta a costureira sem avançar a etapa automaticamente. |
| 2 | `eco` OU `dao` | Gruta do Eco ou Ruínas do Pico Sem Nome revelam Luzia; a outra pista é opcional. |
| 3 | `well` | De volta ao poço, comparar o mapa (+12 moedas uma vez). |
| 4 | `memorial` | Entrar na Estrela Caída e ler memorial da Cidade de Cinza. |
| 5 | `temple` | Subir Monte das Brasas e atravessar o feixe do vulcão ao Templo do Firmamento. |
| 6 | `well` | Regressar. Selene, Nimbo e Âmbar são ecos opcionais; não são exigidos para terminar. |
| 7 | escolha `names` ou `paths` | Bordar os nomes ou compartilhar as rotas no Diário (+32 moedas uma vez). |
| 8 | encerrada | O poço muda conforme a escolha. As novas histórias podem continuar sem invalidar esse final. |

**Migração:** Gia e a fonte central agora registram os mesmos eventos; as pistas externas continuam no Vale antigo até a migração do terreno regional. Não confundir localização nova proposta com conteúdo jogável. Os portais nunca consultam rank da guilda nem a conclusão da campanha para bloquear acesso já existente.

## Primeira carteira de missões

Legenda: **E** = existente no jogo anterior/atual, reaproveitar eventos e recompensa; **P** = proposta, implementar e testar depois. Não são prêmios cumulativos por reaceitar missão. As novas recompensas são iniciais de balanceamento, não preços definitivos.

| ID | Estado | Missão · origem | Etapas e efeito | Dependência / prêmio proposto |
|---|---|---|---|---|
| carta-gia | E | O mapa dos ausentes · Gia | Seguir campanha acima; rota alternativa e escolha final | Sem requisitos de rank; prêmios próprios |
| fair | E | Primeiras trocas · Lia | Comprar e vender na feira real | 8 moedas |
| sopa | E | A primeira mesa · João | Preparar e servir | 8 moedas |
| stone | E | O que a pedra guarda · Mara | Gruta + duas inscrições Dao | 18 moedas |
| orcs | E | Além da paliçada · Conselho | Visitar posto e praça dos orcs sem obrigar combate | 24 moedas |
| dragoes | E | A terceira asa · Cartógrafos | Observar casca e parede na Furna das Três Brasas | 30 moedas |
| guild-intro | E | Rosa dos Ventos · Elara | Visite a recepção, leia o mural e consulte o Atlas; receba pelo Diário | 4 moedas, sem pré-requisitos |
| seed-garden | P | A primeira colheita · Ana | Limpar lote, plantar, colher, entregar parte da colheita | tutorial opcional; só entrega consome itens |
| broken-tool | P | Ferramenta cansada · Hugo | Diagnosticar ferramenta, levar minério/lenha, retirar reparo | fornecedor real; desconto único na próxima manutenção |
| clean-water | P | Poço sem água · Bento | Inspecionar captação, identificar obstrução, limpar e validar fluxo | após acesso às galerias; melhora serviço de água |
| lanterns | P | Luz nas vielas · Gia e Félix | Recolher materiais listados, construir e acender três lanternas | materiais debitados uma vez; rua iluminada |
| missing-worker | P | Sinais na galeria · Conselho | Seguir três marcas, encontrar trabalhador e escoltar à saída | acesso ao esgoto; desbloqueia pista da pedreira |
| flooded-gate | P | A comporta esquecida · Félix | Inspecionar níveis, resolver alavancas, liberar passagem alternativa | galeria visitada; atalho físico, não teleporte |
| trail-maps | P | Estradas do vale · Mara | Marcar dois marcos e corrigir um erro do mapa | caminho real aberto; nova rota no Atlas |
| meteor-study | P | Luz na cratera · Mara | Investigar marcas, examinar objeto, descer e retornar | cratera pronta; item de lore; o memorial é campanha separada |
| cinder-bell | E | O sino que não tocou · Cidade de Cinza | Pistas + escolha barca ou enfermaria | recompensa/serviço existentes |
| mountain-camp | P | Abrigo das brasas · Félix | Levar suprimentos ao abrigo, reparar estrutura, ponto de descanso | estrada transitável; pouso/descanso local |
| eagle-roost | P | Asas do Poente · Falcoeira | Chegar ao terraço, provar controle arcade, pousar | novo terraço e região aérea validados; manter melhor registro do voo |
| wildlife-note | P | Os habitantes do bosque · Cira | Observar duas espécies em comportamentos distintos | sem matar; diário e reputação naturalista |
| tame-bond | P | Confiança da floresta · Cira | Descobrir dieta, aproximar passivamente, acompanhar até abrigo | classe Andarilho/skill aplicável; familiar opcional |
| forest-favor | P | A ponte de raízes · elfos | Ajudar com recursos ou pesquisa, obter acesso a refúgio | aldeia implantada; rota/relação, sem tornar hostis por padrão |
| coast-ferry | P | Farol sem sinal · barqueiro | Chegar ao porto, navegar, reativar sinal | costa e barco testados; rota marítima |
| planet-selene | E/P | Sussurros de Selene · templo | Reutilizar puzzle e eco; relatos pós-campanha propostos | acesso existente, desafio de risco 1 |
| planet-nimbo | E/P | Correntes de Nimbo · templo | Reutilizar puzzle e eco; relatos novos depois | risco 2, sem bloquear Selene/Âmbar |
| planet-ambar | E/P | Cinzas de Âmbar · templo | Reutilizar puzzle e eco; ruínas propostas | risco 3 |
| village-project | P | Casa dos viajantes · guilda | Escolher projeto: estalagem ou oficina; entregar recursos em etapas | efeito visual persistente sem cobrança duplicada |
| valley-post | E | Correio do Vale · moradores | Malotes, cartografia, fauna; até três ofertas/edição | catálogo e recibos existentes; sem expiração após aceitar |

## Progressão que mantém o jogador ocupado

**Capítulo I, lar:** bairro, mercado, fazenda, ofícios, quadro e Gia. **II, primeiras trilhas:** galerias, bosque, pedreira, ruínas. **III, além do vale:** cratera/Cidade de Cinza, montanha, falcoaria e porto. **IV, firmamento:** templo, planetas, novas culturas e histórias. São recomendações de dificuldade, não travas artificiais.

- Campanha é escrita à mão; secundárias podem conectar NPCs, segredos e mudanças visuais; projetos têm resultado persistente. Cada missão indica de onde veio e por quê.
- Contratos renováveis são uma camada de rotina, não “missões infinitas” únicas. O Correio existente tem 9 cartas autorais e uma carta aceita por vez; preservar isso. Depois adicionar variações **validadas** por estoque, estação/horário, espécie e rota, com cooldown por família e histórico limitado. Nunca encher o quadro com ofertas inacessíveis ou repetidas.
- Uma expedição deve favorecer escolhas: caminho seguro, mais longo, alternativa de investigação, ou perigo voluntário. Não exigir combate de todas as classes. Tarefas de agricultores, artesãos e naturalistas recompensam habilidade/serviços, não só moedas.
- Classes oferecem maneiras diferentes (guardião abre passagem segura, mago interpreta pista, andarilho acalma animal); caminho alternativo disponível. Sem exigir comprar habilidade anterior para continuar a campanha.
- Mural e Diário têm filtros **Tudo**, **História**, **Moradores**, **Exploração**, **Correio**; Diário: disponível, em andamento, pronta para entregar, concluída. Mostrar apenas próxima etapa no mapa, ocultar segredos até descoberta. Permitir fixar 1 missão principal e 1 secundária. Não obrigar voltar à guilda para toda conclusão.

## Implementação incremental e QA

1. **Concluído:** modelar a guilda em Blender substituindo apenas o módulo sobrado-10, com entrada, escadas e balcão utilizáveis; render real em primeira pessoa. Sem mexer no terraço da falcoeira.
2. **Concluído:** colocar mural, NPC e mapa usando a mesma grade física de colisão/Atlas. Primeira entrega: `guild-intro`, visualização do Diário e as atuais missões, sem alterar a economia.
3. **Parcial:** adaptar as 5 missões existentes e a campanha ao Novo Santuário por localização real, mantendo IDs/flags/coins e caminhos do Vale antigo durante migração.
4. Adicionar 3–5 missões autorais por região quando os respectivos terrenos estiverem prontos; eventos validados por interação, posição e estado real. Escolha definitiva só após confirmação no jogo.
5. Expandir contratos/rotinas com regras de disponibilidade. Testar recarga, duas entregas consecutivas, reaceitação, navegação teclado/toque, NPC ausente e missão já concluída. Nunca guardar coordenadas transitórias em flags permanentes: salvar IDs de região/objetivo.
6. Testar ciclo de 10 dias de jogo com limite de ofertas e estoque, nenhum softlock, sem spam de monstros nem queda de performance por renderizar quadros/NPCs fora de alcance.

Referências de código: [MainStory](../../src/world/MainStory.js), [Quests](../../src/world/Quests.js), [Correio](../CORREIO_DO_VALE.md), [Atlas regional](../art/santuario-regiao/README.md), [TownEconomy](../../src/world/TownEconomy.js).

## Validação da primeira implementação

- 441 testes Node (5 novos específicos da guilda, incluindo caminhada desde praça, quatro destinos interiores, horário de Elara, recarga/pagamento único, os oito pontos urbanos do Correio e conexão da fonte com a campanha). Build Vite aprovado.
- Chromium desktop: carregamento da cidade, caminhada com W através da porta, recepção, mural, filtros, Atlas e arquivo; apresentação resgatada uma vez e mantida após recarregar. Celular em viewport 412 × 780: toque para receber a apresentação e navegar nos filtros. Sem erros JavaScript. As coordenadas usadas nos testes de navegador aproximam o personagem dos móveis; a navegação completa e escadas são verificadas pelos testes físicos separados.
- O GLB independente tem 1,95 MB e duas LODs, com uma malha e material por nível. Luzes de sala locais e sem mapa de sombra extra. Não foi medido FPS em computador Ryzen 4600G.
