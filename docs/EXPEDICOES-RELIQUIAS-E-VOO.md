# Novas aventuras: relíquias, guardiões e cartografia

O jogador encontra as expedições em **Diário > Exploração**, na seção Expedições e relíquias. Os marcadores no Atlas indicam os destinos; não se exige completar a história principal. A expansão usa a geografia já existente e preserva o voo arcade, as rotas e os pedidos anteriores.

## Seis expedições opcionais

| Objetivo | Início e conclusão | Recompensa única |
| --- | --- | --- |
| O selo da antiga estrada | Portão oeste do Novo Santuário, encosta noroeste; recolher o Selo de Bronze, entregar no arquivo da guilda | 9 moedas |
| As estrelas da serra | Portão norte, colina nordeste; recolher o Disco do Astrolábio e entregar no arquivo | 11 moedas |
| O brilho depois da ponte | Portão leste, margem norte depois da ponte; recolher o Prisma do Farol e entregar no arquivo | 12 moedas |
| Gruta do Eco | Portão sul para o Vale antigo; trilha norte, sentinela de cristal, Prisma das Águas no relicário | 12 moedas |
| Covil das Teias | Vale antigo, trilha sudeste, selo de teia no caminho, Tecelã e Matriarca das Teias, Medalhão da Expedição Perdida | 30 moedas |
| Carta Celeste do Poente | Montar no poleiro do Vale antigo; pairar sobre três marcos em altitudes diferentes e retornar ao poleiro | 16 moedas |

### Relíquias
As três peças recuperadas no chão aparecem na mochila. Não se tornam recursos comerciais, não pagam moedas ao coletar e deixam a mochila quando entregues no arquivo do andar superior da guilda. As duas relíquias das cavernas e a Carta Celeste permanecem entre os itens colecionáveis. Consulte também o [guia das relíquias da guilda](RELIQUIAS-DA-GUILDA.md).

![Disco do astrolábio na natureza](art/novas-aventuras/astrolabio.webp)
![Objetos na mochila](art/novas-aventuras/mochila.webp)
![Entrega no arquivo da Rosa dos Ventos](art/novas-aventuras/arquivo.webp)

### Combate nas cavernas
Use F (ataque) e R (técnica de classe), ou os botões equivalentes no celular. Guardiões não surgem indefinidamente; seus ataques anunciam uma área de perigo, que pode ser evitada. O relicário permanece selado até derrotar todos, e a derrota de cada guardião fica registrada. A entrada e a saída continuam utilizáveis; ao chegar a 1 PV, o aventureiro é recuado para um ponto seguro. Veja [cavernas e relíquias](CAVERNAS_E_RELIQUIAS.md).

![Sentinela e relicário no Eco](art/novas-aventuras/sentinela.webp)
![Combate das Teias no celular](art/novas-aventuras/teias-mobile.webp)

### Cartografia aérea
O poleiro fica no Vale antigo em (14, 24) m. Os controles continuam W/S, A/D, Espaço/Shift, E para retornar ao poleiro, V para trocar a câmera. No celular use o joystick e botões de altura.
A missão é independente das correntes de vento originais:
- Enseada do Rio: (33, 8,8), 12,5 m.
- Entrada do Barranco: (46,2, 23,9), 16,5 m.
- Trilha das Fendas: (37,7, 40,2), 20,5 m.

A altura é relativa ao terreno local. Solte os comandos ao chegar ao marco para pairar por pelo menos 1,1 s. O raio do encontro é 2,8 m, a tolerância vertical 2,1 m e a velocidade máxima 2,8 m/s. O progresso parcial é salvo ao pousar; as três observações e a carta pagam uma vez no pouso. Não há teleporte durante a viagem.

![Marco de cartografia em jogo](art/novas-aventuras/cartografia.webp)

## Verificação
511 testes locais e Vite build aprovados na integração, incluindo o carregador real da carteira e o catálogo de itens de aventura. Registros de versão futura são preservados. Os testes e as sessões reais de Chromium cobrem as relíquias (525 m de passos válidos entre os locais e guilda, mais escadas de 107 passos, +32 moedas uma vez), cartografia (voo com os controles existentes, três alturas, +16 moedas somente ao pousar), e combate das duas cavernas: percurso desde o Novo Santuário pelo Vale, 86 + 272 passos de 0,5 m, desativação do selo da teia, ataques F respeitando recarga, coleta, retorno à superfície e recarregamento (+12/+17 moedas uma vez). A versão móvel também foi testada com toques reais nos ataques e interação. Capturas acima são reais. As verificações de movimento utilizam as funções oficiais por passos, não teleporte de jogo; não há alegação de FPS no hardware do jogador.
