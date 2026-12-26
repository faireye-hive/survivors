# Cais do Rio · do Novo Santuário ao Mar das Três Marés

O Cais do Rio abre a viagem marítima diretamente a partir do Novo Santuário, reutilizando o Porto da Vigia, o Atol das Conchas, a Ilha do Farol Partido, a embarcação controlável, a pesca e a Carta Náutica já existentes. A travessia do rio até o mar é uma transição de região no terminal da barca, não uma estrada decorativa nem um teleporte direto às outras ilhas.

## Como encontrar

1. Saia pelo portão leste do Novo Santuário em direção à ponte, **sem atravessá-la**. Vire para o Aguadeiro e continue pela estrada sinalizada na margem oeste.
2. O novo Caminho do Cais mede **33,37 m** amostrados, largura 2,3 m, e termina na entrada da rampa (X 61,5; Z −37 m). O Atlas mostra o cais e o nome do destino.
3. Caminhe pela rampa até a barca amarrada. O cais mede 6,95 m de comprimento e 2,90 m de largura, com 2,14 m de passagem livre; declive longitudinal máximo aproximado de 31%. Pressione **E · Embarcar para o Mar das Três Marés** no terminal.
4. Chegue ao Porto da Vigia, assuma o leme, navegue e atraque nas ilhas. Na placa junto ao abrigo do Porto, **Voltar ao Novo Santuário** devolve o jogador ao mesmo cais. A barca antiga do Vale segue funcionando com retorno ao Vale.

O estado da cidade original, o ator, o ângulo da câmera e o livro de descobertas são preservados. A referência à cidade existe somente durante a sessão no mar; não são gravadas novas entradas de save ou recompensas duplicadas. Os marcadores pessoais do Atlas são limpos ao trocar de região.

## Proposta artística

Imagem de conceito gerada e revisada a partir da captura real da margem, não uma captura da versão implementada:

![Conceito gerado do cais](art/cais-santuario/conceito.webp)

O resultado jogável usa o estilo low-poly original, madeira, placa, guarda-corpos, lanternas, abrigo, caixas e barca amarrada. O terreno, vegetação e água permanecem coerentes com o rio preexistente. A malha estática contém 2.970 triângulos em seis malhas sem WebGL, mais os dois planos de placas texturizadas na execução do navegador. Sem luz dinâmica nem alterações no GLB original. A cobertura de grama é filtrada somente sob a nova estrada e o retângulo das tábuas. A mesma função de altura orienta o desenho e a circulação; as bordas continuam bloqueadas.

## Antes e depois no jogo

| Caminho da margem: antes | Caminho da margem: depois |
|---|---|
| ![](art/cais-santuario/antes-caminho.webp) | ![](art/cais-santuario/depois-caminho.webp) |

| Margem do rio: antes | Cais implementado: depois |
|---|---|
| ![](art/cais-santuario/antes-margem.webp) | ![](art/cais-santuario/depois-margem.webp) |

Ponto de embarque acessível:

![](art/cais-santuario/depois-cais.webp)

## Verificação

As imagens comparativas foram capturadas em Chromium desktop na resolução 960 × 600, com os mesmos pontos e ângulos de câmera e movimento real de colisão desde o nascimento. As posições de referência foram (58,5, −25,5) e (60,75, −37). A qualidade visual foi revista: placa fora da faixa caminhável, barco deslocado para revelar a vista e retirada de grama das tábuas/estrada.

A sessão do navegador percorreu o cais até (67,8, −37; altura −0,525 m), acionou E no Porto, assumiu o leme, navegou até o Atol, desembarcou, observou o Caranguejo-coral e navegou de volta. O botão contextual de retorno restaurou **a mesma instância da cidade**, com deslocamento zero do ator, altura e câmera iguais, marcador pessoal limpo, ficha coral gravada uma única vez e nenhum erro JavaScript. As fotos de navegação abaixo registram esse teste da região marítima, antes do polimento visual separado do Porto.

![](art/cais-santuario/depois-barco.webp)

![](art/cais-santuario/depois-atol.webp)

13 testes direcionados de cais, arquipélago, cobertura de grama e rede de estradas foram aprovados. Os testes incluem os três destinos marítimos originais, a prevenção de duplicação de XP, o retorno da barca antiga do Vale e os limites físicos do novo cais. O percurso de retorno ao Vale antigo foi verificado por teste de interação, não por uma segunda sessão de navegador; o teste de navegação foi desktop, sem medição de FPS.

### Verificação integrada no celular

No Chromium (viewport 420 × 780, emulação touch), após integrar o
[remaster do Porto](PORTO-VIGIA-REMASTER.md), repetimos a ida desde o
nascimento até o cais, a viagem ao Atol e o retorno à mesma cidade.
Foram usados os botões reais de toque e os solucionadores de movimento e
leme, com a ficha coral persistida uma vez, deslocamento de retorno zero,
ângulo preservado e nenhum erro JavaScript.

| Caminho do Cais | Porto remasterizado | Atol das Conchas |
|---|---|---|
| ![](art/cais-santuario/mobile-caminho.webp) | ![](art/cais-santuario/mobile-porto.webp) | ![](art/cais-santuario/mobile-atol.webp) |
