# Mar das Três Marés

![Desembarque real no Atol das Conchas, com o barco ao lado do píer](atol-no-jogo.webp)

Expedição costeira separada do mundo exterior. **Para jogar:** saia da vila pelo leste, encontre a ponte principal e siga a margem oeste do rio cerca de oito metros para o sul, até a placa azul com vela. No Atlas expandido ela aparece como **Barca do mar**. Aperte **E** ou toque na ação para chegar ao Porto da Vigia.

| Lugar | O que procurar em terra | Peixe nas águas próximas |
| --- | --- | --- |
| Porto da Vigia (sul) | Gaivota-do-cais ao lado da marca do naturalista | Sardinha de prata |
| Atol das Conchas (noroeste) | Caranguejo-coral na areia sob os coqueiros | Budião-coral |
| Ilha do Farol Partido (nordeste) | Foca-cinzenta e inscrição junto à ruína | Garoupa de ardósia |

1. Assuma o leme na extremidade do cais. **W/S** ou **↑/↓** aceleram e dão ré; **A/D** ou **←/→** giram o leme. No celular, arraste o lado esquerdo da tela; na primeira pessoa, o lado direito olha em volta. **V** alterna a câmera.
2. Para pescar, afaste-se do cais e solte o acelerador. Use **E** ou a ação para lançar. Espere a boia mergulhar e aparecer **Puxou!**; recolha nesse intervalo. O peixe é registrado e devolvido à água. Perder o tempo não custa moedas nem vida.
3. Reduza perto da ponta de um cais para atracar. Desembarque, caminhe e examine a marca junto à fauna. A inscrição do farol revela seu segredo com dois peixes distintos na carta. Abra a aba da carta no HUD para rever os registros.
4. Para voltar, pilote até o cais do Porto da Vigia, desembarque e siga até a placa junto ao abrigo. Cada espécie, observação ou segredo novo conta uma vez para o XP de descobertas. A carta fica neste navegador; velocidade, posição do barco e pescarias em curso não são salvas.

## Arte e validação

O barco **Marola** foi modelado no Blender 4.3.2 (casco em oito linhas de bordagem, bancos, mastro, verga, vela, cordas e remos; 852 triângulos). Do diretório do projeto, `blender -b -P art/archipelago/lancha.py` reconstrói a malha de cores por vértice usada no jogo, sem baixar modelos ou carregar bibliotecas adicionais de importação. Ilhas, fauna, farol e píeres usam geometria procedural, com instâncias por tipo de peça; só quando se entra na expedição a cena é construída.

`node --test tests/archipelago.test.js` percorre as três ilhas com leme, atracação e caminhada, verifica colisões, pesca manual, registro persistente sem duplicar XP e formato futuro de save. `npm test` executa a suíte completa e `npm run build` produz a distribuição estática.

Primeira versão: três micro-habitats, pesca de observação (não comercial), sem viagem offline e sem simular um oceano contínuo junto ao mapa terrestre.
