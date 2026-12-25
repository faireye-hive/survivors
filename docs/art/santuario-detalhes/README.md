# Novo Santuário — detalhes urbanos

As duas imagens abaixo foram geradas como **referências conceituais**, antes da implementação. Não são capturas do jogo. A proposta mantém a planta, as proporções reais das casas, as rotas de moradores e as interações já existentes. Não pretende reproduzir a iluminação ou geometria cinematográfica pixel a pixel.

![Praça e mercado, referência](praca-conceito.webp)

Praça: barracas com tecidos, produtos, cestos e cerâmica; pedraria e detalhes na fonte; ornamentos de borda sem bloquear a circulação.

![Rua residencial e de artesãos, referência](rua-conceito.webp)

Ruas: floreiras, trepadeiras, lanças de luz em lanternas, placas simbólicas de ofícios, madeira e cerâmica. Distribuição seletiva conforme a arquitetura, não uma repetição de todos os objetos em toda casa. Escala humana, portas livres e paleta de pedra clara, terracota, madeira e verde.

Os arquivos WebP são exclusivos da documentação e não são carregados pelo jogo.

## Implementação jogável

- [Praça e fontes](../../DETALHES-PRACA-SANTUARIO.md): seis lotes decorados, quatro bancas e duas fontes, 25.136 triângulos no conjunto.
- [Fachadas](../../FACHADAS-NOVO-SANTUARIO.md): 61 peças distribuídas em 15 lotes, com detalhes próximos e silhuetas distantes; lanternas emissivas acompanham o relógio.
- Calçamento: uma estampa de relevo visual de 256², aplicada por UV sobre o próprio piso Blender, sem modificar os vértices, os índices ou a colisão. As pedras mantêm suas cores; o mapa de cor acrescenta juntas arredondadas, manchas e poros.
- Jardins baixos: 497 flores de cinco variações distribuídas nas bordas de aproximação das casas. Geometria leve de pétalas e folhas (14.748 triângulos ao todo) em 15 setores, com descarte à distância. Não são vasos sólidos; o sistema evita vias, lotes, estações e corredor de porta.

## Capturas reais no Chromium

As vistas abaixo usam o mesmo ponto de câmera em primeira pessoa, no mesmo horário de jogo, antes/depois do passe de detalhes. O menu real inicializa a cidade e as câmeras de inspeção são posicionadas em pontos caminháveis. Não houve teleporte como mecânica de jogo.

| Antes | Depois |
| --- | --- |
| ![Mercado antes](mercado-antes.webp) | ![Mercado depois](mercado-depois.webp) |
| ![Rua antes](rua-antes.webp) | ![Rua depois](rua-depois.webp) |

![Mercado depois durante o dia](mercado-dia.webp)
![Mercado no navegador móvel](mercado-mobile.webp)

## Verificações

482 testes passaram; build Vite concluído; Chromium desktop e emulação móvel, sem exceções JavaScript. Os testes preservam os corredores, acesso à fonte e feira, entradas dos imóveis, navegação dos moradores e fauna; não houve alteração de regras de jogo. Cinco câmeras finais, quatro comparadas com a versão de base no mesmo enquadramento; nas quatro amostras comuns, o máximo observado foi de 10 chamadas de desenho e 26.808 triângulos adicionais (contadores do renderizador, não FPS físico). Não foram medidas taxas de quadros no Ryzen do jogador.

Limitações: este passe realiza o conjunto de detalhes urbanos e a leitura do piso em geometria estilizada. As proporções e malhas arquitetônicas anteriores continuam; o ambiente real ainda não tem a densidade de materiais e iluminação cinematográfica da arte conceitual.
