# Relíquias do Arquivo do Santuário

O arquivo da guilda aceita três peças que o explorador encontra fisicamente no Novo Santuário. São histórias secundárias de recuperação, independentes das Trilhas e Galerias dos Sussurros, de compra/venda e das missões principais. As relíquias não são recursos comerciais: enquanto transportadas, ficam em uma bolsa de missões, e a entrega transfere o registro ao arquivo.

| Lugar | Coordenadas locais em metros | Peça | Pagamento |
|---|---:|---|---:|
| Parada dos antigos guardas, encosta noroeste da estrada do Poente | −80, −26 | Selo de Bronze | 9 moedas |
| Colina a nordeste do portão norte | 36, −60 | Disco do Astrolábio | 11 moedas |
| Norte da trilha oriental, depois da ponte | 102, −10 | Prisma do Farol | 12 moedas |

O jogador deve aproximar-se da peça (alcance 1,85 m, chão e linha caminhável) e interagir. O objeto aparece em sua bolsa; não recebe moedas. Depois pode retornar à guilda e subir a escada até o arquivo. A entrega cataloga as peças transportadas e paga uma única vez, inclusive após recarregar o jogo. O jogador pode levar uma, duas ou todas. A história de cada peça continua no diário. Os locais permanecem reconhecíveis após a coleta.

## Implementação

- `CityRelics.js`: catálogo, validação de alcance, normalização de ledger v1, estado disponível/carregado/entregue, transação única de carteira. Valores de salvamento futuros são preservados pelo carregador; não podem ser alterados pelo fluxo v1.
- `CityRelicsScene.js`: nove meshes leves (três por local), Culling por distância, nenhum canal de textura, luz ou animação por quadro. O sinal e a peça física desaparecem apenas quando a coleta é confirmada; a base arqueológica permanece.
- `tests/city-relics.test.js`: busca de caminho com movimento de colisão real e repetição da rota, teste de escada da guilda, economia e persistência atômicas, guardas de interação e geometria de baixo custo. A busca usa o mesmo movimento da cidade, não deslocamento instantâneo. Novas peças ficam afastadas de habitats, trilhas existentes, talhões, estações e rio.

Este conjunto é finito (três recuperações), sem respawn ou recompensa arbitrária. O arquivo também mantém sua função original quando não existem relíquias na bolsa.
