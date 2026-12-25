# Fauna do Novo Santuário — verificação no jogo

14 animais pacíficos, cinco espécies e cinco habitats. As capturas da folha mostram a saída real WebGL do jogo em Chromium, não render conceitual. O teste abriu o menu inicial, iniciou o Novo Santuário e avançou as rotinas oficiais até a primeira passada em movimento de cada espécie. A câmera foi posicionada em chão seco e acessível para visualizar a fauna; o horário de iluminação foi sincronizado ao estado da rotina. Movimento da articulação dianteira comparado em duas fases da passada, com GLB de produção carregado: 5/5.

| Espécie | População | Habitat, coordenadas m | Percurso a pé desde o nascimento* | Custo adicional na captura (chamadas / triângulos)** |
|---|---:|---|---:|---:|
| Raposa-de-luva | 2 | Bosque do Poente (-77, 25) | 106 m | 23 / 4.720 |
| Íbex-da-brasa | 3 | Altos do Noroeste (-81, -67) | 154 m | 34 / 10.824 |
| Coelho-do-prado | 3 | Prado das Tocas (-48, 63) | 101 m | 43 / 20.298 |
| Ovelha-do-vale | 3 | Pastagem do Santuário (40, 58) | 88 m | 43 / 26.214 |
| Pato-das-margens | 3 | Margem Leste do Rio (90, -34) | 130 m | 21 / 16.480 |

* Percursos calculados em grade de 1 m e reproduzidos pela movimentação real `moveInCity` com subdivisões de colisão (4 unidades internas), do ponto de nascimento até 1,42 m do centro de cada habitat. O pato é alcançável pelo percurso da ponte. Não são distâncias em linha reta.

** Diferença das métricas da renderização WebGL na mesma posição/câmera: uma renderização com grupo de animais visível e outra com esse grupo oculto. Os bebedouros estáticos permanecem em ambas. Não representa FPS do Ryzen/Radeon do jogador.

- Desktop: observação da ovelha com E, ficha de campo salva; repetição sem duplicar ficha, moedas ou XP.
- Mobile: observação do pato via botão de toque em viewport 412×780.
- Falha simulada de requisição de `rabbit.glb`: modelo procedural reconhecível e animado permanece visível. Nenhuma exceção JavaScript.
- Fora da cidade: o relógio continua avançando, mesmo estado de 14 animais preservado e retornado à sala.
- Próximo: GLB articulado, compartilhamento de geometrias e materiais por espécie. Entre 20–24 m há histerese de LOD para evitar piscar; depois LOD de uma malha por animal; além de 49 m, instância ocultada. Sombras em lote e sem novos mapas de sombra.
- Poses de Blender para os três novos animais: caminhar, observar, pastar, beber e encolher o corpo ao dormir, apoio calculado a partir do rig; raposa e íbex mantêm os modelos existentes com ajuste de passada. Patos bebem em bacias reais no solo, não nadam na área bloqueada do rio.
- Os cinco habitats possuem marcadores no Atlas; as fichas novas ficam em seção própria, preservando o diário e contratos do Vale antigo.

Limitações: as capturas são uma amostra dos cinco habitats e não uma filmagem contínua. O teste de rota exercita a colisão de movimento oficial, não simulação de teclas durante todos os metros. A fauna não ataca nem fornece loot. Não há medição de FPS do equipamento físico do jogador.
