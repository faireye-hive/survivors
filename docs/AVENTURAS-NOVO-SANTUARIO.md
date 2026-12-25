# O Vale e o Novo Santuário: primeira integração das aventuras

O Novo Santuário era um mapa 3D novo, mas quase toda a exploração
original estava em outro mapa, acessível pelo portão sul. Esta etapa
traz **seis entradas físicas e seis ramais** ao espaço onde o jogador
nasce, conectando às mesmas cavernas e ambientes do Vale.
Naquela etapa havia 21 vias externas e cerca de 473 m de eixos.
As expansões posteriores acrescentaram outras rotas sem substituir o
circuito original. Abra o Atlas maior para localizar as entradas e
caminhe até elas. Pressione E ou toque na ação quando chegar.

| Destino | A partir da cidade | O que você encontra |
|---|---|---|
| Gruta do Eco | Norte, após o marco, desvio para oeste | Lago de cristais, guardião e relíquia |
| Ninho da Teia | Leste, após a ponte, desvio para sul | Guardiã e Matriarca de duas fases |
| Entrada da Várzea | Saída leste, antes da ponte, desvio para sul | Galeria do Contrabandista |
| Entrada do Barranco | Depois da ponte, desvio para sul | Outra boca da mesma galeria; atravesse por baixo do rio |
| Furna das Três Brasas | Oeste, estrada do Poente, desvio ao sul | Dragão adulto, filhotes e missão de observação |
| Sumidouro da Estrela Caída | Sul, caminho dos talhões do Poente | Cidade subterrânea, lava, memorial e posto misterioso |
| Serra de Brasa | Portão norte, estrada da Vigia, ramal sinalizado | Passo da serra, subida, ponte sobre lava, templo e três planetas |

A pequena fenda desta primeira etapa foi substituída pelo
[Sumidouro da Estrela Caída](SUMIDOURO-NOVO-SANTUARIO.md), uma cratera
modelada com relevo deprimido e queda automática ao pisar. A cratera antiga
continua acessível pelo Vale.

Todos os interiores são instâncias já existentes, usando as mesmas
identidades da história, descobertas, relíquias, combates e saves. A
saída de quem entrou pelo Novo Santuário retorna à boca correspondente
nesse mapa, inclusive a outra margem do túnel. Quem entrar pelo Vale
antigo permanece no circuito antigo. Não há cópias de loot nem XP.
A história e o Diário apontam para as entradas novas.

## Capturas reais

![Gruta do Eco, entrada](art/aventuras-novo-santuario/eco-entrada.webp)
![Gruta do Eco, interior](art/aventuras-novo-santuario/eco-interior.webp)
![Ninho da Teia, entrada](art/aventuras-novo-santuario/teia-entrada.webp)
![Ninho da Teia, interior](art/aventuras-novo-santuario/teia-interior.webp)
![Furna das Três Brasas](art/aventuras-novo-santuario/tres-brasas-entrada.webp)
![A família de dragões](art/aventuras-novo-santuario/tres-brasas-interior.webp)
![Saída leste do túnel para o Novo Santuário](art/aventuras-novo-santuario/atalho-saida-leste.webp)
![Sumidouro de acesso à Cidade de Cinza](art/sumidouro/desktop-trilha.webp)
![Cidade de Cinza, ambiente existente](art/aventuras-novo-santuario/meteor-interior.webp)
![Atlas atualizado](art/aventuras-novo-santuario/atlas-migrado.webp)

![Acesso à Gruta no celular](art/aventuras-novo-santuario/eco-mobile.webp)
![Saída da galeria no celular](art/aventuras-novo-santuario/atalho-mobile.webp)

## Verificação

- 565 testes aprovados e compilação Vite.
- 77 destinos do Novo Santuário conectados a partir do ponto de
  nascimento, incluindo os 71 anteriores e os seis acessos. A antiga
  auditoria do Vale mantém 49 destinos.
- Na sessão de teste Chromium desktop, iniciou-se pelo menu real e
  traçou-se o percurso pelas colisões normais da cidade. O herói entrou
  na Gruta do Eco, no Ninho da Teia, na Galeria (atravessou até o outro
  lado), na Furna e na Cidade de Cinza; voltou ao Novo Santuário por
  cada saída real. Também em mobile touch (420×780), percorreu a entrada da Gruta e o túnel até o outro lado, usando o botão real. Sem erros JavaScript.
- Testes cruzados verificam as mesmas relíquias/estado de combate,
  acessos antigos e novos, retorno dos dois lados da galeria,
  conservação das 39 faunas e das rotas anteriores.
- Modelos de entrada adicionam 10.703 triângulos estáticos, sem sombras
  dinâmicas. Não se mediu o FPS no computador do jogador.
- O teste não foi uma nova luta completa contra cada boss: a fase
  de combate da Matriarca foi validada no ciclo anterior.

## Expansões posteriores

- [Serra de Brasa](SERRA-DE-BRASA.md): acesso pelo norte, passo para uma região
  serrana separada, subida de 139 m, ponte e feixe para o templo existente
  com as rotas de Selene, Nimbo e Âmbar.
- As [Ruínas do Dao e o Arquivo da Chuva](PICO-NOVO-SANTUARIO.md) e as
  [expedições da Abadia, Cisternas, Estelas e Mina](EXPEDICOES-NOVO-SANTUARIO.md)
  já têm entradas no Novo Santuário, incluindo os atalhos subterrâneos.

## Ainda no Vale antigo: próximos estágios de migração

1. Portos, mar e ilhas: cais e rotas de barco na geografia da nova região.
2. Vilas dos orcs e dos elfos, fortalezas, minigames, torre e poleiro
   da Águia do Poente; migrar as populações e seus papéis.
3. Conectar a geografia em uma expansão contínua por regiões, com
   limites naturais e carregamento modular, não sobrepor duas cidades.

O mapa antigo continua preservado durante a migração; esta não é a
última etapa.
