# Exploração: caminhos com propósito

Esta etapa não amplia o mapa para preencher espaço vazio. Recupera a circulação existente e oferece quatro novos destinos opcionais, com objetivos concretos e registros persistentes.

## Onde ir

| Destino | Como chegar | Atividade | Recompensa única |
|---|---|---|---:|
| Paragem dos Carvoeiros | Portão oeste, acostamento sul no fim da estrada do Poente | Retirar galhos e recuperar a paragem, perto de (-92,6) m | 4 moedas |
| Marco da Antiga Vigia | Portão norte, colina a oeste da estrada | Limpar musgo, revelar inscrição em (-6,-58) m | 6 moedas |
| Malote da Travessia | Portão leste, atravesse a ponte e siga a margem | Recuperar correspondência abandonada em (98,5) m | 5 moedas |
| Galerias dos Sussurros | Escotilha do Novo Santuário → esgoto → beco oeste do corredor central | 3 limpezas, 3 criaturas territoriais e descoberta da Câmara da Lua | 18 moedas |

As três paragens aparecem como marcadores no Atlas, com a situação recuperada em verde. O Diário > Exploração lista os trabalhos, as instruções e o progresso das galerias. Use **E** (ou o botão de interação no celular) para realizar cada trabalho, reler o registro ou afugentar as criaturas com luz. Os trabalhos não consomem os produtos dos NPCs e não geram inimigos infinitos. A masmorra não é um combate convencional; criaturas guardam um território e avisam antes da reação. A rota de retorno permanece aberta.

## Evidência e detalhes

- [Auditoria dos caminhos](AUDITORIA-CAMINHOS-EXPLORACAO.md): 42 caminhos nomeados pela cadeia completa de colisão, subida do vulcão, 65 destinos urbanos, 49 marcos do Vale antigo e conexões subterrâneas existentes. Desvio da trilha sudeste contorna o poleiro da águia com a colisão intacta.
- [Trabalhos exteriores](TRABALHOS-TRILHAS-SANTUARIO.md): modelos de antes/depois, alcance, validação de acesso e gravação atômica.
- [Galerias](GALERIAS-DOS-SUSSURROS.md): mapa, comportamento e recompensa.
- As recompensas e a conclusão ficam na mesma carteira salva. Repetir a interação/recarregar não paga duas vezes.

Capturas reais em execução do jogo, não referências geradas. Nas paragens, a câmera de inspeção mostra as mudanças no objeto segurando a mesma posição; as rotas foram testadas separadamente pelo código de movimento oficial. Na masmorra, a entrada e tarefas foram executadas no navegador.

| Antes | Após limpar |
| --- | --- |
| ![Galhos](art/exploracao-santuario/carvoeiros-antes.webp) | ![Paragem recuperada](art/exploracao-santuario/carvoeiros-depois.webp) |

![Galerias dos Sussurros](art/exploracao-santuario/galerias.webp)
![Câmara da Lua](art/exploracao-santuario/camara-da-lua.webp)

## Qualidade

496 testes aprovados e build Vite. No navegador, a partida real percorreu cerca de 413 m de deslocamento por passos válidos entre as três paragens, registrou 15 moedas uma vez e preservou os recibos ao recarregar. Os testes e a navegação no navegador da masmorra confirmaram o acesso pelo esgoto, seis trabalhos, descoberta, retorno à cidade e 18 moedas salvas uma única vez. Não é uma verificação visual contínua de cada caminho da auditoria nem uma medição de FPS no Ryzen físico.
