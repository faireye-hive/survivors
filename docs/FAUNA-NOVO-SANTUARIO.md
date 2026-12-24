# Fauna do Novo Santuário

Cinco habitats terrestres com 14 habitantes fixos, em metros, na escala de
50 unidades lógicas por metro. Não há inimigos, surgimento em volta do
jogador, coleta automática, caça entre espécies, espólio, XP ou interação com
estoques dos moradores. O caderno registra somente uma ficha por espécie.

| Habitat | Espécie | Quantidade | Centro (x,z) |
|---|---|---:|---|
| Bosque do Poente | Raposa-de-luva | 2 | -77, 25 |
| Altos do Noroeste | Íbex-da-brasa | 3 | -81, -67 |
| Prado das Tocas | Coelho-do-prado | 3 | -48, 63 |
| Pastagem do Santuário | Ovelha-do-vale | 3 | 40, 58 |
| Margem Leste do Rio | Pato-das-margens | 3 | 90, -34 |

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
afastamento somente pelas arestas previstas, sem perseguição. Não há
movimento offline e o estado não precisa de gravação de coordenadas a cada
quadro. A observação por espécie persiste separadamente e não altera moedas,
XP, missões, carteira ou estoque da cidade.

## Verificação lógica

- 14 identidades únicas e 56 segmentos de rotas. Cada aresta é amostrada a
  no máximo 12,5 cm e com nove amostras de apoio (centro e contorno) por
  ponto, usando `cityWalkHeight`, inclinação da superfície, bacias, ruas,
  fachadas, muro, obstáculos e áreas privadas.
- Dois dias completos (720 s ativos), passo 0,25 s e subpasso de até
  0,125 s: todos 14 comeram, beberam pelo menos duas vezes, caminharam,
  voltaram ao abrigo, dormiram e permaneceram dentro da área validada;
  nenhum par de animais perdeu sua separação mínima.
- Teste de aproximação para cada um dos 14: fuga aumenta a distância do
  jogador, o passo continua no suporte válido e não atravessa o jogador.
- Teste de observação, ausência de bônus, persistência, distância,
  pausas e formato futuro de gravação.
- O mapa e as malhas renderizadas são tratados na integração gráfica.
  Estes testes não medem FPS no computador físico do jogador.

Executar `node --test tests/city-fauna.test.js`.
