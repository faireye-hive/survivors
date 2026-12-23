# O sino que não tocou

Abaixo da cratera da Estrela Caída, alguém acusou a barqueira Zefa de deixar o cais sem tocar o sino. O sino está inteiro. Então por que não houve sinal?

![A torre na Cidade de Cinza; captura real do jogo](o-sino-que-nao-tocou.webp)

## Começar sem spoilers

Depois de descer à Cidade de Cinza, examine com **E** ou com o botão de toque a torre baixa, à esquerda no mirante de chegada. Procure o pano azul. A investigação ficará no **Diário**, onde é possível reler as pistas. Não é preciso aceitar nada antes pelo menu.

A praça, o memorial, as saídas e “O mapa dos ausentes” continuam funcionando independentemente deste episódio. Não há combate, limite de tempo ou penalidade por deixar a investigação para outra visita.

<details>
<summary>Etapas, desfechos e serviços (spoilers)</summary>

1. Leia a acusação no mirante e veja o badalo abafado.
2. Examine a maca na ilha do Cais Petrificado, a oeste, e a tala conservada no Jardim das Brasas, a leste. A ordem não importa. Os nós no cabo explicam como as viagens continuaram sem sino; o bilhete explica por que Zefa fez isso. Nenhum dos dois vestígios prova quem voltou.
3. Retorne à torre: a segunda marca no pano confirma a ligação e resta uma única catraca em condições de uso.
4. Leve-a a um dos locais. A primeira interação **explica** a instalação e o que será perdido; a segunda **confirma definitivamente**. Afastar-se cancela a confirmação. As duas escolhas rendem dez moedas, uma vez, e o serviço instalado permanece nas próximas visitas:
   - **Cais:** a barca suspensa leva e traz entre o estaleiro e o mirante. O transporte acontece ao acionar o cabo: é uma troca de posição com a barca no desembarque, sem cutscene ou simulação de veículo em movimento.
   - **Jardim:** um condensador e um catre devolvem até 20 de vida por descida. Descansar com a vida cheia não usa o curativo daquela visita. Esse serviço não faz a antiga barca voltar a operar.

![A embarcação antes e depois da restauração](cais-antes-e-depois.webp)
![A enfermaria vista no telefone](posto-do-jardim.webp)

</details>

## Implementação e regressão

- `src/world/CinderBell.js`: estado versionado e transições, retentativa segura em falha de gravação, serviços e falas. A etapa e o prêmio são gravados juntos no registro existente da carteira (`quests.cinderBell`), separado do estado da campanha principal. Não usa um gerador de contratos.
- `src/render/three/assets/CinderBell.js`: modelagem procedural original do sino oco, da maca, da catraca, do carro pelo cabo e do condensador. Um lote de desenho adicional, trocado só quando o serviço ou o desembarque muda; sem download de texturas.
- `node --test tests/cinder-bell.test.js tests/cinder.test.js`: ambos os desfechos, duas ordens de investigação, nova visita, confirmação cancelada, gravação indisponível e acesso ao restante da área.
- `npm test && npm run build` para validar o projeto. Os dois desfechos também foram percorridos em Chromium com WebGL por software: teclado em 1080×680 e toque em 390×844, com duas recargas em cada caminho. Não são medições de FPS em hardware físico.
