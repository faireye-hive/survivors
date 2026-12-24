# Atlas regional do Novo Santuário — proposta de implantação

**Estado desta versão:** o início de uma nova partida passa para a praça (0, 8 m), as galerias antigas têm uma entrada funcional na nova cidade em (10, −8 m), e o portão sul em (0, 43 m) ainda conecta ao Vale antigo. Todos os demais pontos abaixo são **projeto**, não destinos implementados no novo mapa. A cidade ocupa 96 × 80 m; a zona navegável atual é limitada a X −106…115 e Z −99…86.

![Atlas de implantação regional](atlas-regional.svg)

## Escala, relevo e rotas

Coordenadas propostas em metros, X leste e Z sul (50 unidades lógicas por metro). Extensão alvo X −330…330 e Z −300…260: aproximadamente 0,37 km², sem terreno infinito. Estradas e trilhas devem ocupar o mesmo heightfield usado pela colisão, fauna e mapa. Preservar vias da cidade, rio e ponte atuais.

| Destino | Posição proposta | Experiência e ligação |
|---|---:|---|
| Praça central | (0, 8) | Início seguro, mercado, oficinas, fonte, ensino e acesso às casas. |
| Casa da Falcoeira | (36, −31) | Sobrado nordeste: novo terraço de 6 × 5 m, parapeito, escada interior e poleiro de 3 × 3 m. |
| Galerias | (10, −8) | Tampa visível, esgoto existente; na fase final, ramais voltam a lugares geograficamente coerentes (bosque, pedreira e trilha sudeste). |
| Bosque do Lago | (−110, 25) | Trilha oeste; margens suaves, água, abrigos, ruínas pequenas e animais herbívoros. |
| Monte das Brasas | (−245, −170) | Base rochosa, encostas com vegetação diminuindo com altitude, trilha em zigue-zague, acampamento intermediário, cume vulcânico e plataforma de correntes. Raios de base 42–55 m; rampa de 10–18%, altitude e percurso calculados juntos (alvo 350–450 m de subida e ~55 m de ganho, confirmar no protótipo). |
| Cratera da Estrela Caída | (5, −160) | Depressão 18 m de raio, profundidade aproximada de 6 m; trilha descendente, objeto luminoso com entrada única, resgate/saída na borda. Reaproveitar Cinder e suas missões. |
| Pedreiras | (30, −112) | Recursos, paredões, alçapão de saída dos esgotos e pequeno abrigo. |
| Bosque dos elfos | (150, −35) | Ponte a leste, estrada ramificada, casas ao redor de árvores antigas. |
| Ruínas do Dao | (210, −95) | Terraços de escavação, inscrições quebradas, segredos, caminho elevado. |
| Charco das teias | (150, 130) | Trilha sudeste, terreno úmido, árvores mortas, animais noturnos; perigo local. |
| Fazenda | (0, 62) | 12 campos existentes; manter a mesma economia e capacidade de ampliação. |
| Porto | (60, 205) | Estrada lateral sem atravessar os campos; cais para o arquipélago existente, aves costeiras. |

A cidade e seu anel próximo são seguros. Animais comuns ocupam um habitat distante da rua, com água, comida, local de descanso e rotinas ao longo do dia. Áreas agressivas (toca de aranhas, território de orcs/dragões) ficam afastadas dos portões; perseguem apenas após intrusão no território. Não aumentar o número de entidades por onda.

## Construção em etapas

1. **Nesta PR:** início na praça, galerias acessíveis, saída temporária ao Vale anterior. O vale anterior continua com a águia no poleiro (14, 24 m) a sudeste da antiga cidade; procure o convite da falcoeira.
2. **Terreno regional:** validar planta geográfica e produzir o Blender do relevo, estrada em encosta, margens, lago e cratera; medir inclinação, passagens e distâncias à escala do personagem. Dividir o terreno em chunks; limites físicos de mar/serras.
3. **Conectar aventuras:** migrar superfícies/entradas do esgoto, cratera, vulcão e porto para o terreno contínuo, sem mudar IDs de missões, itens, planetas e diário. Atualizar pontos de retorno e mapa; manter o caminho provisório enquanto houver conteúdo não migrado.
4. **Falcoaria:** modificar realmente o sobrado com terraço caminhável e acesso por escada; reutilizar modelo e controles arcade; atualizar espaço aéreo, câmera, três correntes e pouso exato no terraço, sem levar o jogador de volta à cidade antiga. O calendário continua durante voo.
5. **Fauna e história:** posicionar habitats após validar a vegetação e rotas; conectar missões e NPCs ao novo mundo. Não replicar carteira, fazenda ou progresso.

## Verificações antes de substituir o Vale antigo

- A rota deve ser percorrível no jogo real, em primeira pessoa e via toque, incluindo entrada e saída de esgoto, cratera, cume, portal, porto e poleiro.
- Compartilhar coordenadas entre desenho, física, NPCs, bússola e minimapa. Testar declive, margens, escadas, portões, quedas e limites naturais, evitando atalhos por paredes.
- Conservar saves e o retorno após completar cada aventura; nenhum desbloqueio duplicado.
- Medir orçamento de modelos/LOD e chamadas de desenho; não confundir resultados da GPU virtual com FPS no Ryzen 4600G.

A planta é um SVG editável. Para gerar novamente a partir dos lotes atuais, execute na raiz do repositório `python3 docs/art/santuario-regiao/desenhar_atlas.py` (requer Matplotlib/NumPy). O PNG é apenas uma prévia local.

## QA deste incremento

436 testes Node e build Vite. Em Chromium com renderização por software: falha simulada ao baixar o GLB e nova tentativa pelo menu; início diretamente na praça; movimento real com W; ida e volta pelas galerias via E; retorno pelo portão sul e reentrada no distrito; início por toque (412 × 780). Os testes de navegação verificam a caminhada contínua da praça às galerias e ao portão; o teste de navegador posicionou o ator perto desses destinos para exercitar a interação sem esperar todo o percurso. Não houve erro JavaScript nesses fluxos. Não é uma medição de FPS do hardware do usuário.
