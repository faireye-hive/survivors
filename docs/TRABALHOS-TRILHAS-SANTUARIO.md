# Trabalhos nas trilhas do Novo Santuário

Três pontos opcionais fora da muralha reaproveitam as estradas existentes. Cada um
tem uma ação com E (ou botão de interação), uma inscrição/registro, uma pequena
recompensa única e uma mudança visível que permanece após recarregar.

| Lugar | X/Z em metros | Caminho | Trabalho | Moedas |
|---|---|---|---|---:|
| Paragem dos Carvoeiros | -92, 6 | Portão oeste, estrada do Poente, acostamento sul | Afastar galhos, reunir material e recuperar recibo | 4 |
| Marco da Antiga Vigia | -6, -58 | Portão norte, subida da colina, acostamento oeste | Retirar musgo e revelar rosa dos ventos gravada | 6 |
| Malote da Travessia | 98, 5 | Ponte leste, estrada da margem, acostamento sul | Recolher cartas e recuperar lista de reparos | 5 |

Os pontos são pequenos trabalhos e descobertas, não uma segunda economia,
não alteram a geometria da cidade nem geram inimigos infinitos. A malha de
cada local é baixa, apoiada no terreno. A sinalização dourada indica um
trabalho disponível, verde indica concluído; os três modelos mostram antes
e depois, com até dois lotes de desenho ativos por local. O conjunto de
todos os estados e sinais tem 4.332 triângulos. Materiais compartilhados,
desenho por distância, nenhum novo mapa de sombra, nenhuma dependência de
modelos ou texturas externos.

## Integração

- Estado: `normalizeCityTrail(raw.cityTrail)` no leitor da carteira (manter
  versões futuras sem reinterpretar); `{version:1,done:[...]}`.
- `cityTrailTarget(room, wallet)` junto às interações da cidade;
  `visitCityTrail(game,key,saveTownWallet)` no E/toque, mostrando
  `result.message` e retornando `result.ok`.
- `buildCityTrailWorks(room)`, `update(x,z,wallet)` antes de qualquer
  retorno antecipado do ciclo visual, `dispose()` no descarregamento.
- Atlas e Diário: `CITY_TRAIL_SITES` e `trailCompleted(wallet,id)`, usando
  coordenadas, nome, dica, moedas e `note` após a conclusão.

A carteira e a lista de trabalhos concluídos são persistidas atomicamente
no armazenamento existente. Falhar a gravação não modifica o estado local;
reler não dá moedas adicionais. O alvo usa a distância real e amostra o
chão entre o jogador e a paragem. A ação não aceita sala errada, altura
incompatível, pausa ou painel de registros.

## Verificações

`node --test tests/city-trail-works.test.js` verifica trajetos desde o
nascimento com a mesma função de movimento/colisão do jogador, distância de
habitats e campos, vértices no terreno, geometria baixa, alterações visuais
de estado, gravação falhada, reler/recarregar sem pagamento duplicado,
alvos fora de alcance, salas erradas e descarte das geometrias.
