# Zona Segura — primeira versão

A Zona Segura complementa a expedição; não é uma nova partida e não troca o
perfil de combate. Por enquanto há uma fazenda persistente no Santuário,
acessível pelo menu ou dentro das fortalezas. Plantio, colheita, mercado e compras de terras podem ser iniciados ao caminhar
no mapa. O painel completo continua disponível, inclusive quando o navegador
não consegue iniciar o 3D. O cenário procedural de referência tem praça,
poço, oficina de madeira e ardósia, mercado e quatro canteiros em etapas.

## Ciclo jogável

- Um canteiro livre e onze talhões a limpar. Trigo: 18 s, duas unidades a quatro moedas cada.
  Cenoura: 32 s, duas unidades a sete moedas cada. Sementes são gratuitas.
- Duas encomendas repetíveis consomem quatro unidades da cultura correspondente
  e pagam mais por unidade que a venda avulsa.
- Irrigação: 35 moedas; encurta os novos plantios em 35%. Ajudante: 55 moedas;
  recolhe cada cultura pronta uma vez, sem plantar de novo.
- Prado fértil: 70 moedas; rende uma unidade extra por colheita. Mirante:
  110 moedas; melhora a cobertura. Os dois terrenos também recebem plantio.
- Torre sentinela: 65 moedas. Com pelo menos um lote novo, permite resolver
  três desafios crescentes no painel. O jogador inicia cada desafio; uma
  defesa insuficiente não consome recursos. No Santuário, a torre também soma
  oito pontos de defesa à resolução de incursões da expedição (não adiciona
  um modelo 3D nem projéteis).
- Moedas da vila e ouro de combate são separados. Uma primeira venda de trigo
  pode acontecer cerca de 18 segundos após o plantio, sem depender de combate.

## Estado e integração

`src/storage/Farm.js` aplica as regras e prepara os dados exibidos. O estado
versionado da fazenda fica em `farm` no save existente da campanha. A
fazenda preserva os dados da campanha; o combate não substitui o estado
persistente da fazenda por um snapshot antigo. Compras e recompensas só são
confirmadas se o navegador aceitar a gravação. O modo offline calcula
maturidade de cultivos por prazo; não faz simulação por minuto nem agenda
ataques. Não há backend nem sincronização entre dispositivos.

## O que acrescentar depois

1. **Produção e logística:** moinho (trigo → farinha → pão), estoques por
   edifício e ajudantes com atribuições distintas. Testar escolha entre
   venda imediata e produto processado, não apenas margem maior.
2. **Expedição e pesquisa:** recuperar plantas e projetos em ruínas; oferecer
   caminho sem combate para as melhorias básicas por encomendas.
3. **Defesas jogáveis:** mostrar cobertura das torres e transformar as
   defesas voluntárias em ondas presenciais. Manter a retirada sem perda da
   fazenda e nunca executar ataques offline.
4. **Longa duração:** setores com solo, água e acesso diferentes, contratos
   rotativos e cadeias de produção que mudam as escolhas. Não adicionar
   crescimento ilimitado de atributos por porcentagem.

## Perímetro e arte

O Santuário começa com 1.625 × 775 unidades (32,5 × 15,5 m). O bairro
a oeste acrescenta 5 m de largura, com três casas decorativas, uma fonte
e ruas de pedra ligadas ao pátio. A casa original e a oficina continuam
com interiores próprios. A compra do Prado amplia a borda leste em 335 unidades; a do
Mirante amplia a borda norte em 220 unidades. Paredes, portões, colisões e
proteção usam os mesmos limites. A leste, a passagem para a próxima região
acompanha a expansão sem ficar presa dentro do terreno.

As trilhas do Vale têm territórios fixos: criaturas neutras ficam perto
do abrigo; as agressivas detectam o jogador apenas de perto e desistem ao
sair do território ou alcançar uma zona protegida. Muralhas e fazenda
continuam bloqueando criaturas e projéteis. Não há ondas em torno do jogador;
fazenda, comércio e expansão seguem independentes do combate.

## Chão do Santuário

O centro da praça fica no nível original. Há uma plataforma baixa de cultivo
(+0,42 m), o Prado sobe +0,22 m e o Mirante chega a +2,10 m, com uma trilha
ascendente pela encosta a leste. Caminhos de pedra e terra seguem o relevo;
canteiros, personagens, efeitos e bases das muralhas usam a mesma altura.
A guia de pedra acompanha as bordas da rua e os lotes inteiros da casa e
da oficina. Os quintais sobem só 4,5 cm; a guia fica a até 7,4 cm do chão
e baixa nas entradas. Os portões e canteiros de cultivo mantêm suas cotas.
O relevo é local ao Santuário, sem mudar interações, limites da área
protegida ou os dados gravados da campanha.

## Árvores

O bosque mistura quatro silhuetas procedurais: cedro largo, abeto alto,
carvalho assimétrico e bétula dourada. A escala, rotação e tonalidade
variam deterministamente dentro de cada espécie. Os troncos usam a altura
do terreno e evitam caminhos e portões. Cada espécie é renderizada em
lotes, com malhas simplificadas e sem projetar sombras à distância.

## Pedras

Formações decorativas em camadas contornam a subida do Mirante e aparecem
na borda do bosque, junto de blocos menores com incrustações de musgo e
líquen. As bases acompanham o relevo e as áreas reservadas a caminhos,
canteiros e portões ficam livres. As novas pedras não são minérios,
não alteram a coleta e são renderizadas em três lotes estáticos.

## Grama

A relva baixa da vila, as folhas mais largas na sombra e o capim alto
na borda usam lâminas curvas e cores diferentes, no lugar de cones.
Os tufos acompanham o relevo, ficam fora dos caminhos e propriedades e
usam malhas simplificadas de longe. A brisa é apenas visual e respeita a
preferência do navegador por reduzir movimento.

## Muralha do Santuário

A escala usa o Guerreiro de aproximadamente 2,22 unidades de render como
referência. A parede chega a 1,74 até o coroamento, a 2,14 nos merlões e
a 2,70 nos pilares dos portões. A base tem 0,72 de espessura e afina para
0,55 no corpo. Pedras assentadas em fiadas e pilares facetados dão relevo
às faces e esquinas. No leste, a guarita coberta fica sobre o portão; a
grade está erguida, com pelo menos 2,54 m de altura livre. O portão sul
continua aberto e o caminho oeste contorna o perímetro ampliado.

## Visão em primeira pessoa

A partida começa pela visão do personagem. Use **V** ou o ícone da câmera
para voltar à vista de cima; a escolha fica salva no navegador. Na vista
em primeira pessoa, **WASD** e as setas movem em relação à direção da
câmera. Clique no cenário para olhar com o mouse. Se o navegador não
permitir prender o ponteiro, arraste o mouse no cenário, ou use **J/L**
para virar e **I/K** para olhar para cima ou para baixo.

No celular, arraste à esquerda para andar e à direita para olhar, mesmo
com os dois dedos apoiados. **E** e os botões de ação continuam
servindo para plantar, colher e interagir. O foco da interação favorece
o que está à frente. Pausar, trocar de câmera ou abrir a Zona Segura solta
o ponteiro. A aparência do herói e o combate automático não mudaram.

## Entrar nos prédios

Aproxime-se da porta da casa ou do vão da oficina e pressione **E** ou
toque em **Entrar**. Cada interior tem uma cena própria para manter a
escala da fachada e dar espaço para circular. Móveis grandes têm
colisão. O ciclo da expedição não avança lá dentro; as colheitas
continuam calculadas pelo relógio do save.

**V** alterna entre os olhos do personagem e a vista de cima com o teto
e a parede da entrada retirados. Use **E** junto à saída ou **Voltar à
vila** para retornar ao mesmo ponto da entrada. Na oficina, a bancada
e a bigorna também dão acesso ao painel de melhorias existente.

### Fazenda do Portão Sul

A fazenda fica no mesmo mapa, além da muralha sul, e continua protegida.
Caminhe pelo portão sul para chegar aos 12 talhões. Em um save novo, apenas
o primeiro está limpo. Aproxime-se do capim alto, das pedras ou do toco e use
**E** ou toque em **Remover**; a limpeza é permanente e não custa moedas.
Pressione **E** novamente para plantar e volte quando o cultivo estiver pronto.
Prado e Mirante seguem sendo expansões da vila. Plantios de saves anteriores
foram realocados para os novos talhões sem perder o tempo de crescimento.
Sem WebGL, a limpeza também funciona pelo painel da Zona Segura.

### Esgoto do Santuário

A tampa marcada perto do poço da praça abre com **E** ou um toque em
**Descer ao esgoto**. Lá embaixo, há galerias conectadas, encruzilhadas,
canaletas e escadas marcadas por luzes. A câmera em primeira pessoa tem
um minimapa; **V** troca para a vista geral. Ao chegar a uma escada, use
**Subir** para voltar à praça ou sair no Bosque Oeste, nas Pedreiras do
Norte ou na Trilha do Sudeste. As saídas externas levam de volta à área
normal de exploração, sem criar novas regiões ou alterar a campanha.
Não há inimigos dentro do esgoto neste estágio; a expedição retoma na
superfície. Não é possível saltar para uma saída sem chegar à escada.

### Ramal de terra, gruta e casa abandonada

Na parte sudoeste do esgoto, o novo ramal curva para uma abertura castanha
no fim dos tijolos. Aproxime-se e use **Seguir pelo ramal de terra**. Atravesse
a galeria de terra e a ponte de madeira sobre o lago. No centro da ilha há
um alçapão que dá acesso a uma casa abandonada. A porta de saída devolve você
ao mesmo ponto da ilha. A galeria de terra leva de volta ao ramal do esgoto.
As três escadas que levam à superfície continuam funcionando. A água é um
limite físico: use a ponte, não há natação. **V** mostra o terreno por cima.

### Vulcão da Brasa (superfície)

O maciço fica a noroeste do Santuário, no mapa da superfície. A saída do
esgoto para o **Bosque Oeste** deixa você mais perto da subida. Siga o losango
laranja no minimapa até o começo da trilha de cinzas, marcada por balizas.
A estrada de cinzas sobe a encosta com curvas abertas e piso nivelado na
largura. A subida vence mais de 18 m e fica plana na chegada, já de frente
para a ponte de correntes. A ponte leva ao feixe luminoso da plataforma central.
A lava e as encostas continuam intransponíveis. A trilha vulcânica fica
protegida das criaturas da superfície.

### Templos do Firmamento

Pise na luz no centro da ponte do Vulcão da Brasa. Ela leva ao salão do
primeiro templo. Saia pelo arco à frente para ver o céu e a trilha de pedras.
Use **Espaço** ou **Pular** no celular. Aproxime-se da borda, aponte para a
próxima pedra e mantenha a direção enquanto estiver no ar. Uma queda no vazio
encerra a partida; o progresso permanente continua salvo.

O salão agora liga três **rotas independentes**; não é preciso desbloquear
uma para tentar a próxima. As placas indicam direção e dificuldade:

| Saída | Destino | Desafio |
| --- | --- | --- |
| Norte | I · Selene | Sete pedras largas, com saltos mais curtos |
| Oeste | II · Nimbo | Oito pedras, mudanças de direção e desníveis |
| Leste | III · Âmbar | Nove pedras estreitas, vãos longos e subidas mais altas |

No fim da rota, interaja com o cristal para descer na superfície do mundo.
O cristal de chegada retorna ao salão inicial; o cristal dourado ao sul
do salão retorna ao vulcão. Cair no percurso continua encerrando a partida.

### Vale das Ruínas

Três novas trilhas no mapa de superfície preservam a vila, a fazenda, as
saídas do esgoto e o vulcão. Cada marco tem uma entrada com **E** ou toque:

- **Abadia do Sino:** siga do Bosque Oeste pelas árvores até as ruínas.
  Na cripta, a corrente de ar indica uma parede falsa. A passagem leva à
  margem oeste da caverna do lago. Abre dos dois lados após a descoberta.
- **Cidade Afundada:** cruze a ponte a leste da vila, vire ao norte e siga o
  aqueduto. A válvula esvazia as cisternas e abre a passagem para a casa
  abandonada. A grade para as Estelas se abre pelo lado do túnel.
- **Desfiladeiro das Estelas:** use o vau perto da saída sudeste e siga os
  monólitos até a descida. A inscrição indica a ordem dos três selos;
  errar não custa vida. A passagem termina nas cisternas.

**V** mostra a planta dos novos interiores. Portas de saída voltam ao
destino indicado; não é preciso abrir todas as passagens para chegar a
uma ruína. Os atalhos descobertos persistem no navegador, em um registro
separado da campanha e da fazenda. O rio corre em um leito escavado: a
água fica cerca de 1,1 m abaixo das margens de terra. A ponte cruza acima
das duas margens, e o vau desce por pedras em uma faixa rasa. Fora dessas
passagens a água bloqueia a travessia; não há natação.

#### Trilhas do Vale

Os três destinos agora têm caminhos diferentes também na superfície:

- **Bosque do Lago → Abadia:** relevo arredondado, tronco caído, lagoa
  cercada por pedras e a trilha que passa pela saída oeste do esgoto.
- **Margens do Aqueduto → Cidade Afundada:** ponte, remanso junto ao rio
  e uma subida irregular entre as pedras caídas do aqueduto.
- **Trilha das Fendas → Estelas:** siga da fazenda pela encosta até o vau
  do sudeste. Do outro lado, o caminho contorna as fendas do desfiladeiro.

As rotas preservam as entradas anteriores. A água, o entulho e as bordas
das fendas bloqueiam o movimento, mas não causam morte instantânea: siga
a trilha para contornar. As lagoas e fendas aparecem no minimapa quando
estão ao alcance.

#### Vegetação do Vale

A relva é gerada em três alturas: baixa na vila, folhas curvas em tufos
misturados à relva nas trilhas, e capim com espigas em partes da margem.
A distribuição é estável pela seed e acompanha a altura do terreno.
As trilhas usam a mesma curva que delimita o crescimento; a água,
travessias, entradas, escotilhas e canteiros ficam livres. Cada tipo
tem uma versão distante simplificada, com até seis lotes de instâncias
no total. A opção de movimento reduzido imobiliza o vento.

### Mapa e localização

A seta mostra a posição e a direção do herói, com o norte sempre para
cima. O minimapa de arredores acompanha o jogador; o botão **Mapa**
abre uma vista fixa do Santuário e da fazenda (ou do Vale, fora da vila).
Portões, muros, trilhas e travessias usam as coordenadas do cenário.
Ao entrar em um interior, o mapa usa a planta e as coordenadas locais,
não a posição em que o personagem deixou a superfície.

As estradas externas usam a cor do próprio terreno, não faixas de malha
sobrepostas. O Bosque tem terra marcada pelo percurso e lanternas de madeira;
as Margens do Aqueduto têm lajes gastas e marcos de pedra; as Fendas têm terra
avermelhada, placas de sinalização e um vau com descida mais suave. Há uma nova
ligação do Bosque à estrada de cinza do Vulcão, cujo traçado e ponte de correntes
permanecem no mesmo lugar. O minimapa e a reserva de vegetação usam as mesmas
linhas das estradas; rios, fendas e obstáculos conservam suas colisões.
