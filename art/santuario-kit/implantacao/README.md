# Implantação do Santuário — estudo editável em escala real

O **Santuario-Implantacao.blend** reúne os modelos do ateliê em uma maquete autônoma. O arquivo contém as coleções originais e instâncias (não são imagens em planos). O terreno foi desenhado especificamente para esta composição: não substitui ainda o mapa do jogo.

- Cidade de **96 × 80 m** (7.680 m²) sobre terreno de **303 × 284 m**.
- 16 lotes residenciais e de ofícios, com 9 residências, 5 sobrados, forja e olaria, em escala original; entradas voltadas para calçadas e ruas.
- Quatro portões de 4 m, muralha modular, torres, praça com pequenas fontes e mercado, vias principais de ~5 m, ruas de bairro ~4,6 m e becos.
- Terreno com patamares nivelados sob os edifícios, transições suaves nas ruas, prado orgânico, áreas rochosas, bosques e colinas periféricas.
- Rio em leito mais baixo, água a -1,28 m; ponte de dois arcos liga as duas margens; doze talhões ao sul da cidade.
- Arquivos .blend fonte do ateliê permanecem editáveis. Árvores de LOD1 instanciadas e sem redimensionar a arquitetura.

## Imagens do Blender

![Vista aérea](implantacao-aerea.webp)
![Praça à altura humana](implantacao-praca.webp)
![Portão e ponte](implantacao-rio.webp)

## Reproduzir

Com Blender 4.3 e todo o diretório `art/santuario-kit/` disponível:
```bash
blender -b -t 5 -P art/santuario-kit/implantacao/modelar.py
```
O script gera scene, dados de posicionamento e renders PNG. Os WebP foram obtidos a partir dos PNG.

## Verificação e próximos passos

O script testa ausência de sobreposição dos 16 limites exteriores, nivelamento sob os edifícios, e uma busca de acessibilidade planar em grade de 0,5 m com raio conservador de 0,28 m. O arquivo `planta.json` registra o resultado para 22 destinos (entradas, portões, campo e outra margem). O teste **não** é uma caminhada no jogo nem valida colisões dos móveis, árvores e demais detalhes da maquete.

O mapa atual usa 50 unidades lógicas por metro; o novo desenho é uma proposta de implantação local. Não se deve substituir fachadas nos antigos lotes nem alterar o mapa publicado sem reconciliar estradas, trilhas, rio, fazenda, cidade, portais e salvamentos. Próximo passo: importar variantes de runtime com LODs e colisores simplificados; primeiro testar um quarteirão com uma residência habitável, depois atualizar a planta geral, NPCs, minimapa e demais sistemas. Sem medição de FPS no Ryzen 4600G.

A verificação independente do arquivo salvo:
```bash
blender -b art/santuario-kit/implantacao/Santuario-Implantacao.blend -t 2 -P art/santuario-kit/implantacao/verificar.py
```
Foram verificados 144 raios verticais sobre os lotes. Diferença máxima de altura 4,3 mm no terreno triangulado; 22/22 destinos alcançáveis na grade; 56.492 pontos alcançáveis. A cena aberta novamente no Blender não depende de bibliotecas externas. Ela contém 41.833 instâncias de malha avaliadas, portanto é arquivo artístico e **não** um asset pronto para o runtime.
