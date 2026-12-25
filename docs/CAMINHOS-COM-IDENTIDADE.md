# Caminhos com identidade

Este incremento trata as quinze rotas autorais do Vale antigo e os quatro
acessos externos do Novo Santuário, sem substituir o mapa ou os modelos de
Blender. As cores continuam coerentes com o relevo, o clima e a luz do jogo.

| Caminho | Identidade |
| --- | --- |
| Oeste / Abadia | Samambaias, pedras musgosas, terra de bosque |
| Leste / Cidade Afundada | Junco, seixos claros, calçamento desgastado |
| Sudeste / Estelas | Gramíneas secas e pedra ocre |
| Contrafortes do vulcão | Basalto escuro e pequenas veias ocres |
| Três Brasas | Fragmentos cobreados e solo cinza quente |
| Toca dos Musgos | Cogumelos e terra verde-musgo |
| Gruta do Eco | Pedras azuladas, formações de cristal e solo frio |
| Elfos | Flores lilases, verde mais claro |
| Orcs | Grama seca e terra avermelhada |
| Teias | Rocha violeta e fios pálidos nas margens |
| Várzea | Cogumelos claros e terra úmida |
| Barranco | Juncos e lajes cinza-esverdeadas |
| Vigia | Pedras claras e vestígios de inscrições |
| Pico Sem Nome | Pequenas pedras rúnicas, piso marcado e claro |
| Cratera | Fragmentos violetas e aterro de cinzas |
| Novo Santuário – oeste, norte, leste, sul | Samambaias amarelas, flores lilases, juncos claros, flores douradas, respectivamente |

A textura de trilhas do Vale passa a alcançar as rotas ao norte até Z=-48 m
(antes -29 m), incluindo o caminho das inscrições do Dao. A nova textura de
cascalho do Novo Santuário usa UV do mundo nos trechos de estrada existentes,
sem gerar outro piso, sombras ou alterar a geometria do Blender. A arte
antiga das grandes pedras das Estelas também é filtrada na aproximação às
Teias: nenhuma formação é colocada sobre o corredor da trilha.

### Implementação

- 116 pequenos conjuntos decorativos no Vale e 38 nos acessos externos da
  cidade; geometria estática agrupada espacialmente em 22 e 16 malhas,
  ~35,5 mil e ~15,5 mil triângulos, respectivamente.
- Mesmas linhas visuais do Atlas; verificações de margem, terreno, entradas,
  rio, fendas, campos, poleiro e destinos de missão antes de colocar decoração.
- Não são novas paredes ou objetos de colisão; folhas e pequenas pedras têm
  proporção baixa para não prejudicar a circulação ou esconder a entrada.
  Não há nova IA, luz, animação por quadro ou uso de rede.
- O cascalho usa textura RGBA 256² compartilhada. A textura do Vale é
  gerada uma vez, com mipmaps; não há reconstrução a cada passo.

### Capturas reais

![Estrada norte](art/margens-caminhos/santuario-norte.webp)
![Bosque do Poente](art/margens-caminhos/bosque-poente.webp)
![Gruta do Eco](art/margens-caminhos/gruta-eco.webp)
![Covil das Teias](art/margens-caminhos/trilha-teias.webp)
![Pico Sem Nome](art/margens-caminhos/pico-sem-nome.webp)
![Cratera](art/margens-caminhos/cratera.webp)

### Verificação
Os testes determinísticos existentes das 42 rotas autorais continuam a
verificar a navegação, com novos testes de cobertura das 19 identidades,
distância à estrada, orçamento de malha, determinismo e cobertura do atlas.
A inspeção Chromium atravessa a cidade desde o nascimento até a estrada
norte e retorna até o portão sul usando o movimento oficial em subpassos,
entra no Vale pelo E e renderiza seis vistas diurnas em posições de captura
conhecidas. Também abre a partida em mobile. Não é um teste contínuo de
todas as rotas no navegador nem uma medição de FPS no Ryzen.

Próximo passo: dar a mesma atenção a interiores, trilhas da Vila dos Orcs,
subida inteira do vulcão, portos, ilhas e caminhos planetários. Não se deve
confundir o acabamento visual das margens com um redesign de todos os biomas.
