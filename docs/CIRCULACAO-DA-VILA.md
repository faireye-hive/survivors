# Circulação da vila
O traçado das ruas usa metros (X/Z). Portas, interações e colisões do jogo usam 50 unidades por metro. A correção mantém botica, casas, oficinas, portões, lotes e interiores em seus lugares; não invalida o progresso nem muda o preço de uma expansão.

## O que mudou
- **Praça → Casa do Santuário:** antes, 1,02 m do eixo pavimentado cruzava a banca de cenouras, e a ponta do caminho entrava na fachada. As bancas continuam na praça, um pouco mais a leste. A viela agora chega pela lateral das bancas, terminando em frente à porta.
- **Praça → lavoura/oficina:** o poço e as bancas agora bloqueiam o personagem. O caminho e a rota dos moradores contornam o poço em vez de passar por dentro. O alvo de interação do mercado fica do lado do comprador.
- **Bairros:** as ruas terminam na frente das casas. Antes, havia 1,44 m de pavimento dentro da escola e 1,17 m dentro da cozinha. O acesso à carpintaria agora contorna a cozinha; o da casa Silva leva à frente, não aos fundos.
- **Mirante:** a subida começa na rua leste e permanece do lado de dentro da paliçada, mesmo sem expansão. Pedras, cores e relevo seguem o mesmo eixo. O antigo acesso entrava num trecho sem portão. As entradas de verdade não mudaram.
- **Atlas:** as duas bancas e o poço aparecem no mapa da vila nas mesmas coordenadas do cenário e de suas colisões.

## Como conferir
1. Entre como Guardião; saia da praça em direção à casa inicial, passando à esquerda da primeira banca, e aperte **E** na varanda.
2. Retorne à praça, ande em linha reta contra o poço: o personagem deve parar no contorno. Aproxime-se do balcão pelo lado da rua e aperte **E** para abrir o mercado.
3. Sem comprar lotes, vá pela rua leste e suba a trilha que começa **antes** do portão. Ela deve levar ao mirante sem esbarrar na muralha.
4. No bairro norte, siga a rua até a escola, o ramo da cozinha e o da carpintaria. São fachadas; esta alteração não cria interiores adicionais.

`node --test tests/village-circulation.test.js` verifica o eixo dos 18 caminhos a intervalos de até 5 cm, um jogador de raio 0,32 m, quatro estados de expansão, com e sem mesa da cozinha montada, as bordas de móveis e o contorno do poço pelos moradores. É um teste funcional de circulação, não um benchmark de FPS ou uma garantia para toda a largura das ruas.
