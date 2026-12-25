# Caminho rural dos Sinos Perdidos

A nova estrada conecta os Talhões do Nascente, no extremo sul das
hortas, à Avenida da Ponte pela margem ocidental do rio. O percurso mede
102,85 m (polilinha de projeto, antes do arredondamento), mais um ramal
de 8,58 m para o pomar. A estrada curva organicamente, passa por marcos
de pedra e flores e oferece uma paragem de contemplação do rio.

## Antes e conceito

![Caminho, captura real anterior](art/rota-pomar/antes-estrada.webp)
![Pomar, captura real anterior](art/rota-pomar/antes-pomar.webp)

A imagem abaixo é uma referência artística gerada a partir da segunda
captura. Ela não representa uma captura do jogo.

![Conceito visual](art/rota-pomar/conceito.webp)

## Implementação real

![Caminho após a obra, câmera idêntica](art/rota-pomar/depois-estrada.webp)
![Pomar após a obra, câmera idêntica](art/rota-pomar/depois-pomar.webp)
![Paragem da margem do rio](art/rota-pomar/depois-mirante.webp)

Quatro macieiras com ramos e frutos, muro irregular interrompido por
portões, arco medieval de alvenaria sustentando um sino de bronze
antigo, placa gravada, passadiço e flores silvestres formam o novo
**Pomar dos Sinos Perdidos**. Os 39 animais nos 14 habitats existentes
permanecem disponíveis; as plantações, a cratera e os destinos antigos
não foram alterados. Árvores e pedras de origem que se sobrepõem à área
estritamente reservada são retiradas de forma consistente da renderização
e colisão. Elementos sólidos possuem colisão no espaço real; os adornos
pequenos são somente visuais.

## Navegação e desempenho

- Passe pelo portão sul, siga a Alameda das Hortas até o desvio dos
  Talhões do Nascente e acompanhe a estrada de terra que dobra no extremo
  sudeste das hortas. O ramal do pomar leva ao sino; o caminho principal
  sobe até a Avenida da Ponte, fechando o circuito.
- O teste inspeciona toda a largura da estrada em cinco pontos de cada
  seção de 25 cm e percorre a malha de colisão nos dois sentidos; corrige
  uma borda perto da Galeria da Várzea. A navegação anterior e os temas
  da margem também foram testados.
- O conjunto independente contém aproximadamente 15,2 mil triângulos
  em malhas estáticas agrupadas, sem luzes adicionais nem atualização
  por quadro. Não houve medição de FPS no hardware do jogador.
- Navegação real verificada no Chromium desktop, desde o spawn pelo
  portão sul, talhões, pomar, até a Avenida da Ponte sem erros JS. Os
  quadros estáticos da câmera real foram capturados com o jogo em
  execução local; não são montagens.
