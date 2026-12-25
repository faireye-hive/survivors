# Fauna do Novo Santuário

Quatorze habitats terrestres com 39 habitantes distribuídos por afinidade ecológica, em metros, na escala de
50 unidades lógicas por metro. Não há inimigos, surgimento em volta do
jogador, coleta automática, caça entre espécies, espólio, XP ou interação com
estoques dos moradores. O caderno registra somente uma ficha por espécie.

| Habitat | Espécie | Quantidade | Centro (x,z) | Fundamento |
|---|---|---:|---|---|
| Bosque do Poente | Raposa-de-luva | 2 | -68, 13 | 4 árvores próximas, sub-bosque |
| Altos do Noroeste | Íbex-da-brasa | 3 | -84, -64 | 8,54 m de altura, inclinação 16,4% |
| Prado das Tocas | Coelho-do-prado | 3 | -51, 60 | gramado plano e 2 árvores próximas |
| Pastagem do Santuário | Ovelha-do-vale | 3 | 40, 61 | área aberta, inclinação 4,2% |
| Margem Leste do Rio | Pato-das-margens | 3 | 90, -31 | 16,91 m do eixo do rio |
| Mata das Sombras | Raposa-de-luva | 2 | -96, -24 | 9 árvores próximas, sub-bosque |
| Colinas do Norte | Íbex-da-brasa | 2 | -15, -88 | 9,54 m de altura, inclinação 18,1% |
| Margem Meridional | Pato-das-margens | 3 | 86, 54 | 19,32 m do eixo do rio |
| Patos do Jardim Sul | Pato-das-margens | 3 | 7, 15.5 | faixa verde entre praça e pomar |
| Coelhos do Jardim Sul | Coelho-do-prado | 3 | -9, 16 | faixa verde com abrigo de pomar |
| Patos do Jardim Norte | Pato-das-margens | 3 | -6.3, -11.9 | faixa verde junto à praça |
| Coelhos do Jardim Norte | Coelho-do-prado | 3 | 6.3, -11.9 | faixa verde junto à praça |
| Rebanho da Horta Oeste | Ovelha-do-vale | 3 | -38, 50 | pasto próximo ao portão sul |
| Prado do Portão Norte | Coelho-do-prado | 3 | 12, -54 | clareira exterior, perto da saída |

Os oito habitats anteriores estavam todos fora da muralha; a regra de
ruas excluía a cidade inteira e a distância de desenho de 49 m tornava
todos os animais invisíveis no nascimento. Agora as quatro faixas de
jardim recebem doze animais perto do jogador (seis à frente, seis atrás
da direção inicial); há dois rebanhos de ovelhas próximos da zona agrícola,
um a oeste e um a leste. A cidade mantém o trânsito livre: só coelhos e
patos podem ocupar estas faixas verdes, nem a praça pavimentada nem os
eixos viários são ocupados.

## Distribuição ecológica

As regiões nomeiam áreas do mapa, não uma coordenada rígida de criação.
`planCityFauna` compila o povoamento uma vez por carregamento do módulo a
partir da semente estável `0xE7E2026` e dos dados de árvores e sub-bosque do
cenário Blender, do relevo real e da distância do eixo do rio. Busca em uma
grade de 3 m (0,5 m nos jardins), atribui pontuação conforme as preferências de cada espécie e
seleciona o melhor local viável. A pequena variação semeada evita setores
radiais idênticos, sem mudar o povoamento entre sessões.

As preferências são: raposas perto de cobertura vegetal; íbex acima de 3 m;
coelhos em clareiras com alguma cobertura; ovelhas em terrenos abertos com
inclinação suave; patos em margens secas próximas ao rio ou jardins domésticos com bacia. Não há inferência
de IA generativa: é uma simulação procedural determinística. O plano rejeita
limites do mapa, ruas (exceto as faixas verdes dos jardins), lotes e campos privados, estações de NPCs, rochas,
troncos e margem bloqueada. Grupos de no máximo três animais não se
sobrepõem; os centros distam pelo menos a soma de seus raios de circulação
mais oito metros. A população máxima é 39, não aparece mais perto do jogador
nem cresce com o tempo. Se uma edição do mapa destruir uma região válida,
o grupo é omitido sem deslocar os IDs reservados das demais regiões.

Busca limitada a 28 centros melhor pontuados e seis orientações por região;
no mapa atual foram avaliados 844 centros (115 layouts efetivamente
testados), todos os quatorze grupos foram aprovados. Não há busca espacial de
povoamento a cada quadro. Cada layout deve aprovar a bacia e todos os
segmentos dos seus animais. Alimentos e bebedouros são recursos do próprio
habitat, nunca inventário de NPCs ou colheitas do jogador.


Cada animal possui quatro apoios próprios (beber, alimento, exploração e
abrigo) e uma escala e fase de movimento individuais. Os grupos compartilham
uma bacia rasa visível, com acessos distintos. As bacias de chuva silvestres
e o bebedouro na pastagem são elementos de cenário reais, não necessidades
resolvidas em locais aleatórios: a colisão da margem do rio existente
começa cerca de dois metros antes da água. Patos permanecem em solo seco e
bebem da bacia; ainda não nadam. Os alimentos são forragem/insetos abstratos
do habitat, não colheitas do jogador nem presas NPCs.

O relógio do vale é compartilhado, com seis minutos de simulação ativa por
dia. Cada animal se desloca, busca alimento/água de acordo com suas próprias
necessidades, inclina a cabeça ao comer/beber e repousa no abrigo conforme
sua espécie e pequenas variações horárias. A aproximação do jogador provoca
afastamento (rebanho e animais dos jardins toleram a presença humana até 1,65 m) somente pelas arestas previstas, sem perseguição. Não há
movimento offline e o estado não precisa de gravação de coordenadas a cada
quadro. A observação por espécie persiste separadamente e não altera moedas,
XP, missões, carteira ou estoque da cidade.

## Verificação lógica

- 39 identidades únicas e 156 segmentos de rotas. Cada aresta é amostrada a
  no máximo 12,5 cm e com nove amostras de apoio (centro e contorno) por
  ponto, usando `cityWalkHeight`, inclinação da superfície, bacias, ruas,
  fachadas, muro, obstáculos e áreas privadas.
- Dois dias completos (720 s ativos), passo 0,25 s e subpasso de até
  0,125 s: todos os 39 comeram, beberam pelo menos duas vezes, caminharam,
  voltaram ao abrigo, dormiram e permaneceram dentro da área validada;
  nenhum par de animais perdeu sua separação mínima.
- Teste de aproximação para cada um dos 39: fuga aumenta a distância do
  jogador, o passo continua no suporte válido e não atravessa o jogador.
- Teste de observação, ausência de bônus, persistência, distância,
  pausas e formato futuro de gravação.
- Rotas caminháveis desde o ponto inicial até os quatorze habitats, usando
  o próprio movimento com colisão do personagem. Testes da semente,
  afinidade por espécie, separação e limite populacional.
- Limite de 12 rigs articulados simultâneos, selecionados pela distância;
  animais restantes dentro de 49 m têm uma única malha simplificada, e
  além disso são ocultos. Colisão entre animais só consulta o grupo local,
  cujas áreas de circulação são separadas. Estes testes verificam o
  orçamento de desenho e simulação; não medem FPS no computador físico.

Executar `node --test tests/city-fauna.test.js tests/city-fauna-route.test.js`.


## Verificação no navegador

A entrada real no Novo Santuário foi executada em Chromium 1152 × 720
e touch 420 × 780. No nascimento, o renderer registrou 12 animais
visíveis no raio (12 rigs GLB, zero substitutos); a câmera inicial mostra
a fauna pequena nos jardins ao norte. Caminhávamos até a rua central em
z = -12 pelos métodos de movimento com colisão, olhávamos para cada jardim
e verificávamos os patos e coelhos. O percurso até o rebanho oeste foi
resolvido pela colisão real, incluindo a saída sul. Capturas do jogo,
não concept art:

- [Nascimento](art/fauna-viva/nascimento.webp)
- [Patos no jardim](art/fauna-viva/patos-jardim.webp)
- [Coelhos no jardim](art/fauna-viva/coelhos-jardim.webp)
- [Rebanho oeste](art/fauna-viva/rebanho-oeste.webp)
- [Jardim no celular](art/fauna-viva/patos-jardim-mobile.webp)

554 testes e build aprovados na branch de fauna, sem erros JavaScript no
navegador. Sem medição de FPS no computador físico; as capturas são
anteriores à integração das novas estradas.
