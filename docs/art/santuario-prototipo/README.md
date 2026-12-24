# Santuário e Vale · protótipo de direção artística

> **Estas são referências conceituais geradas para orientar a modelagem.** Não são capturas do jogo, malhas 3D prontas ou promessa de desempenho. Nenhuma mudança de mapa, colisão ou gameplay faz parte deste kit. As imagens estão em WebP na resolução original, para consulta no repositório sem adicionar peso ao runtime.

## Visão geral

A identidade visual proposta é fantasia medieval estilizada, com calcário claro, madeira castanha, telhas terracota e ardósia, portas e venezianas em verde-sálvia, cerâmica verde-azulada, metais quentes e vegetação agrupada. As silhuetas, a escala e o espaço para andar são mais importantes que excesso de ornamentos.

![Praça, fonte, mercado e muralha](00-conceito-praca.webp)
![Cidade, rio, fazendas e montanhas](00-conceito-vale.webp)

## Referência prioritária: casas habitáveis em escala humana

**A prancha abaixo substitui as proporções da primeira ficha de casas.** O personagem deve poder entrar pela porta, caminhar entre móveis, acessar os cômodos e subir escadas. Os recortes são para compreender os interiores; não representam fachadas abertas no jogo.

![Residência térrea e sobrado: exterior e interior](11-casas-habitaveis-escala-real.webp)

Metas iniciais em metros, para validar em planta e no motor:

| Elemento | Dimensão proposta |
| --- | --- |
| Personagem / altura dos olhos | 1,8 m / aprox. 1,68 m |
| Portas | altura livre 2,1–2,2 m; largura aproximada 1,0 m |
| Residência térrea | 9 × 10 m, sala, cozinha, quarto, depósito |
| Sobrado | 12 × 10 m, dois pavimentos, sala, cozinha, quartos, escada e hall |
| Pé-direito | 2,7–3,0 m, sem atravessar teto ou viga |
| Corredor | cerca de 1,3 m livres |
| Via principal / viela | 4–5 m / 1,8–2,5 m |
| Calçadas e jardins | guias baixas (aprox. 4–8 cm), acessos nivelados |
| Cidade ampliada | estudar cerca de 100 × 80 m, sem ocupar marcos existentes; dimensão ainda não aprovada em planta |

Evitar escalar a mesma miniatura para simular variedade. As oficinas e edifícios comerciais também devem ter plantas compatíveis com o trabalho e circulação de residentes. Uma planta comum pode sustentar variantes modulares, mas cada tipo deve ter entrada, mobiliário e área útil coerentes.

## Pranchas de experiência de jogo

| Cena | Prancha |
| --- | --- |
| Portão, feira, residências e oficinas | [Bairros da cidade](01-bairros-da-cidade.webp) |
| Fazenda, travessia, bosque e montanha | [Arredores](02-arredores.webp) |
| Estalagem, forja, botica, guilda | [Interiores](03-interiores.webp) |
| Manhã, noite, voo e pôr do sol | [Atmosfera e voo](04-atmosfera-e-voo.webp) |

![Bairros da cidade](01-bairros-da-cidade.webp)
![Arredores](02-arredores.webp)
![Interiores de edifícios](03-interiores.webp)
![Atmosfera com montaria voadora](04-atmosfera-e-voo.webp)

## Biblioteca modular de referências

| Categoria | Desenho |
| --- | --- |
| Tipos residenciais e edifícios | [Kit de casas](05-kit-casas.webp) **somente estética: escala superada pela prancha habitável** |
| Ferreiro, carpintaria, olaria, feira, padaria, celeiro | [Kit de oficinas](06-kit-oficinas.webp) (dimensionar de acordo com a planta) |
| Trecho reto, canto, torre, guarita, portão e escadaria | [Kit de muralha](07-kit-muralha.webp) |
| Carvalho, bétula, conífera, pomar, arbustos e solo | [Kit de bosque](08-kit-bosque.webp) |
| Rio rebaixado, ponte com arcos, vau e irrigação | [Rio e ponte](09-rio-e-ponte.webp) |
| Patamar urbano, colinas, subida e fronteira do vale | [Geografia e módulos](10-geografia-e-modulos.webp) |

![Casas: identidade estética, não medidas](05-kit-casas.webp)
![Oficinas e comércio](06-kit-oficinas.webp)
![Muralha modular](07-kit-muralha.webp)
![Bosques e vegetação](08-kit-bosque.webp)
![Rio, ponte e campos](09-rio-e-ponte.webp)
![Geografia do terreno](10-geografia-e-modulos.webp)

## Ordem proposta para implementação

1. **Planta e escala:** mapear dimensões, relevo, lotes, rotas, portas, links para interiores e marcos de exploração atuais. Escolher extensão da cidade sem colisões com outros lugares. Prototipar uma residência habitável em escala real, mobilada e navegável.
2. **Kit arquitetônico:** criar fontes editáveis no Blender, módulos reutilizáveis para pedra, vigas, telhas, portas, janelas, arcos e móveis. Validar a primeira casa por dentro/fora antes de criar outras. Preservar o estilo aprovado, não o tamanho da miniatura.
3. **Entrada e praça:** muralha com abertura real, guarita, torres e passagens desobstruídas; calçadas baixas, mercado, jardim e fonte. Conectar bairros, trabalho dos NPCs e entradas.
4. **Terreno em volta:** estrada contínua e transitável, rio abaixo do solo, ponte apoiada nas margens, trilhas, fazendas, árvores adultas e formações rochosas. Integrar geografia e mapa, com fronteiras naturais.
5. **Iluminação e desempenho:** céu sincronizado ao relógio, luz noturna legível, versões leves a distância, materiais compartilhados, agrupamento de malhas, descarte de interiores fora da visão. Não replicar densidade de detalhes cinematográfica literalmente.

## Critérios de aceitação

- Testar a escala com câmera em primeira pessoa, personagem junto a uma porta, mobiliário, degraus e escadas. Entrar e sair sem atravessar paredes, colidir com o teto ou alterar o tamanho do personagem.
- Validar o chão, a água, o mapa, a colisão e as rotas usadas por NPCs a partir da mesma planta lógica.
- Fazer comparação visual real no navegador, nas mesmas posições de câmera e horários. Distinguir arte-conceito de captura no motor.
- Medir custo de renderização e desempenho em desktop e móvel; meta de não degradar a experiência em GPU integrada, sem afirmar FPS real antes de testar o hardware.
- Usar estas pranchas como direção de arte. Não carregar nenhuma delas como fundo estático fingindo que a cena é 3D.
