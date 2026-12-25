# Fachadas vivas do Novo Santuário
A referência de arte de rua (dezembro de 2026) propõe jardineiras, treliças,
estandartes, lampiões de latão e letreiros. Os edifícios existentes já têm
jardineiras, hera e lampiões no alpendre frontal; duplicá-los nesses pontos
causaria interpenetrações. Este passe veste principalmente as laterais antes
vazias, na escala real dos modelos de Blender.

- Jardineiras de madeira com tábuas, folhas dobradas, flores coloridas e ramos
  pendentes, alinhadas aos peitoris laterais das residências e sobrados.
- Treliças de madeira com ramos e flores, em paredes laterais sem janelas.
- Estandartes vinho, azul e verde, com contorno dourado e rosa dos ventos.
- Lanternas com suporte curvo, estrutura de latão e vidro âmbar, sem luzes
  pontuais nem mapas de sombra adicionais; emissão acompanha o relógio do jogo.
- Placas de ofício com pictogramas independentes de fonte ou textura:
  tear, cozinha, botica, escola e oficina de madeira. Forja, olaria e guilda
  mantêm seus letreiros Blender existentes.

As 61 peças são distribuídas por 15 lotes, sem modificar modelos de casas,
portas, terreno, rotas ou estações. A guilda preserva a sua fachada própria.
Cada flor é construída em geometria leve com cor de vértice; as peças são
agregadas por lote e partilham dois materiais, com um lote detalhado até 27 m,
silhuetas e placas até 51 m. Não há objetos de colisão novos; o teste de todos
os vértices de peças abaixo de 1,9 m verifica que permanecem dentro do volume
de navegação previamente bloqueado pelo edifício. As placas e lampiões
suspensos ficam acima do nível de circulação. As peças são procedurais em
`src/render/three/SantuarioFacadeDetails.js`, editáveis sem reexportar os GLBs.
