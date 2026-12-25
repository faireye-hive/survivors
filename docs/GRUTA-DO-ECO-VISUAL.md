# Gruta do Eco: a gruta das águas minerais

A captura inicial real mostra o corredor estreito com teto plano, paredes
retangulares, pouca variação e lago iluminado. A referência conceitual foi
gerada a partir da captura real anterior da mesma caverna (veja também
`art/aventuras-novo-santuario/eco-interior.webp`); ela não é captura do jogo.

**Antes (captura atual)**

![Entrada, antes](art/gruta-eco/antes-entrada.webp)
![Banco do lago, antes](art/gruta-eco/antes-lago.webp)

**Referência artística, não captura**

![Conceito da gruta](art/gruta-eco/conceito.webp)

**Depois (mesmas câmeras no jogo)**

![Entrada, depois](art/gruta-eco/depois-entrada.webp)
![Banco do lago, depois](art/gruta-eco/depois-lago.webp)

A versão em Three.js usa a mesma malha de navegação e geometria em bateladas
com ardósia pigmentada, abóbada irregular, estalactites altas, falhas
minerais facetadas, cristais nas bordas e no lago, ondulações estáticas,
cinco luzes sem sombras dinâmicas e lanternas quentes junto à rota. A
referência conceitual é uma direção visual, não reprodução fotorrealista.
Sem mudança de colisões, inimigo, recompensa, posição do relicário,
entradas/saídas ou persistência. Teto oculto na câmera aérea como antes.

Validação: Chromium em 1000 × 640, entrada pelo Novo Santuário
(119 passos da malha de colisão), corredor e margem do lago percorridos
pelo movimento real da caverna e retorno pelo botão de interação;
zero exceções JS. As capturas usam a câmera real e o quadro estático
para evitar sobrecarga de renderização na máquina de QA. Testes
de orçamento de malha, teto, luzes, navegação, água e retorno também
passaram. FPS no computador do usuário não medido.
