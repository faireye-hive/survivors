# Banhos e porões do Novo Santuário

Atualização das 13 casas habitáveis (9 térreas e 4 sobrados, excluindo a Guilda); as oficinas continuam com seus modelos próprios. Os dois modelos originais reutilizáveis recebem banhos de época no antigo depósito do térreo. As quatro paredes, abertura para o corredor, portas externas, altura e pavimento superior permanecem. A tina oval de madeira com água, lavatório de cerâmica, sanitário seco de madeira, azulejos, toalhas e veneziana de privacidade são malhas Blender. A navegação é recalculada a partir dos volumes reais para impedir atravessar os móveis. A escotilha fechada de madeira e ferro pertence ao corredor, não ao banheiro.

O porão é um interior dedicado compartilhado (instância por acesso, não um teleporte ao Vale antigo), com 6,6 × 7,45 m, paredes de alvenaria, piso de pedra, vigas, prateleiras, mantimentos, barris, sacos e escada de 15 degraus com corrimão. Na escotilha pressione **E** ou o botão de ação. Desça e explore; para voltar, suba a escada e pressione E. O regresso devolve o personagem à posição e câmera na casa de origem. Não é possível sair a partir do piso distante da escada. Não existem recompensas repetíveis ou registros de economia adicionados pelo porão.

## Reproduzir

Da raiz do repositório, usando Blender 4.3.2:

```sh
blender -b art/santuario-kit/implantacao/Santuario-Implantacao.blend -t 2 -P art/santuario-kit/interiores/exportar.py
npx --yes @gltf-transform/cli@4.5.1 meshopt /tmp/city-houses-raw.glb public/models/santuario/houses.glb --level high --quantize-position 16
node --test tests/city-housing.test.js tests/santuario-city.test.js
```

O exportador reaproveita o bake e o rasterizador da cidade original; não altera o arquivo-base. São somente duas novas malhas de perto (30.496 e 77.467 triângulos antes da compressão), sem instâncias adicionais de construções ou geometria de detalhe à distância. GLB comprimido 1.82 MB. A luz do porão é local e não usa mapas de sombras; a cena somente é criada quando o jogador entra. As vistas em `docs/art/casas-habitaveis/inspecao/` são renders dos mesmos modelos GLB e da mesma cena Three.js do jogo, com câmeras de inspeção separadas e corte de paredes/forro em algumas vistas; não são referências conceituais nem capturas do HUD.

O porão é uma cena separada por escotilha, não um buraco contínuo no terreno do Santuário. As torneiras, o vaso e os mantimentos são decoração estática, não um simulador de higiene nem uma segunda fonte de recursos.
