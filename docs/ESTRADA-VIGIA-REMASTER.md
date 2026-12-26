# Estrada da Antiga Vigia · caminho da serra

A estrada de terra perto do portão norte tinha uma única aparência, apesar
dos ramais que chegam às ruínas, à Gruta do Eco e ao passo do vulcão.
A proposta visual partiu de uma captura real no início da subida e manteve
a mesma inclinação, a largura e os cruzamentos.

| Antes · jogo | Conceito gerado | Depois · jogo |
|---|---|---|
| ![](art/estradas-vigia/antes-vigia.webp) | ![](art/estradas-vigia/conceito.webp) | ![](art/estradas-vigia/depois-vigia.webp) |

A referência orientou um acabamento procedimental de lajes antigas
desgastadas nos dois rastros de rodas, cascalho baixo, flores e tufos.
Cinco marcos de pedra estão fora da pista, com colisão correspondente aos
modelos. A estrada conserva o mesmo perfil caminhável e o ramal até a
Serra de Brasa. As quatro zonas do mapa agora possuem paletas distintas:
Poente mineral, Vigia pedregosa, Travessia clara e Hortas douradas.

São 9.061 triângulos de piso e vegetação em dois lotes estáticos e 73
tufos, mais os cinco marcos de pedra (geometrias compartilhadas).
Nenhuma nova luz, textura ou simulação por quadro. A imagem conceitual
propõe uma densidade mais elevada que o jogo; a versão executada
preserva o estilo low-poly e evita introduzir custo excessivo.

| Vista do passo antes | Vista do passo depois |
|---|---|
| ![](art/estradas-vigia/antes-serra.webp) | ![](art/estradas-vigia/depois-serra.webp) |

O percurso real desde o nascimento foi repetido no Chromium: portão
norte e caminho da Vigia até os mesmos dois pontos, (-0,-48,24) e
(0,-77,75), com as mesmas alturas (1,129 e 6,591 m) e câmera. 301 passos
de movimento validados, sem erros JS. Testes garantem que os marcos não
invadem a pista, lajes acompanham o relevo e o piso é determinístico.
FPS no hardware do jogador não foi medido.
