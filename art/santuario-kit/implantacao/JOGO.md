# Santuário ampliado jogável

A implantação Blender foi convertida para geometria reutilizável em tempo real.
**Como acessar:** na expedição, ao nascer no Santuário antigo, olhe para a placa
"Novo Santuário" e pressione E (ou toque em "Entrar no Santuário ampliado").
A nova cidade é um mapa exterior conectado por esta passagem. O retorno fica
no portão sul, com E. Não há migração destrutiva do cenário original: os
portais, ruínas, missões, mapas e salvamentos antigos continuam disponíveis.

- Os 16 edifícios vêm dos modelos originais, com escala e posição da planta,
  e portas físicas que podem ser atravessadas sem nova tela de carregamento.
  O sobrado possui subida e descida pela escada, usando a altura dos 18 degraus.
- A muralha tem quatro portões livres, e o leito do rio só admite travessia na
  ponte. O terreno tem contorno finito e altura interpolada da mesma malha.
- O minimapa acompanha a coordenada do ator no distrito; o mapa expandido mostra
  ruas, casas, campos, rio, ponte e retorno.
- Os 12 campos usam os identificadores e o estado da fazenda existentes. Nada
  duplica colheitas ou inventários. E para limpar, plantar e colher, Q para
  trocar semente. O mercado da fazenda e a cozinha são acessíveis por interação.
- Os 13 moradores usam os horários e a economia existentes, com rotas
  calculadas na planta nova. Lia, Mara e Nara oferecem os serviços habituais;
  este distrito não cria uma segunda economia nem reinicia o relógio.
- O céu usa o mesmo relógio do Vale, com sol, lua, nuvens e sombras.

## Gerar o asset de runtime
```sh
blender -b art/santuario-kit/implantacao/Santuario-Implantacao.blend -t 5 -P art/santuario-kit/implantacao/exportar_jogo.py
mv public/models/santuario/city.glb /tmp/santuario-city-raw.glb
npx --yes @gltf-transform/cli@4.5.1 meshopt /tmp/santuario-city-raw.glb public/models/santuario/city.glb --level high --quantize-position 16
npm ci
npm test
npm run build
```

O exportador agrupa as malhas por protótipo, gera dois níveis de detalhe,
remove detalhes interiores no nível distante e divide a geometria estática
em setores. A compressão Meshopt reduziu o GLB de 62,11 MB para 10,89 MB.
O cliente carrega o GLB somente ao entrar, instância a geometria compartilhada
e limita a distância e o ângulo ativo; não cria um objeto WebGL por telha.
A sombra local usa 1024 × 1024 e apenas instâncias próximas.
Não se afirma FPS no hardware do Eliel: o teste de navegador usa software WebGL.

A lógica está em `src/world/SantuarioCity.js` e a camada visual em
`src/render/three/SantuarioCityScene.js`. As grades de collision são
derivadas das caixas conservadoras da geometria original, com resolução
de 10 cm e raio de 27 cm. A escada usa uma rampa de altura sobre os degraus
e preserva os dois pavimentos; a abertura não vira um chão invisível.
O teste de movimento confirma a entrada de cada um dos 16 imóveis,
a subida do sobrado, muro sólido, ponte, limites do mapa e mapa da fazenda.
Lotes e detalhes do arquivo artístico foram mantidos como referência.

`npm test`: 435 testes aprovados e build Vite concluído. O teste geométrico
não equivale à inspeção de todos os móveis e cenários manualmente.

## Navegador real
Chromium desktop 1280×800: E entrou no distrito, W atravessou o portal sul
(43 → 38,87 m), posição de teste junto à porta de uma residência e W para
atravessar a entrada, E retornou ao mapa antigo. Em 412×780, toque no botão
de interação abriu o distrito e o minimapa. Nenhum erro JavaScript observado.
Capturas reais: [praça](jogo/plaza.webp), [porta da casa](jogo/house.webp),
[travessia do portão](jogo/walk.webp), [celular](jogo/mobile.webp).
A praça e a posição inicial junto à casa foram selecionadas por fixture
de desenvolvimento, não percorridas integralmente a partir do portal.
Na entrada, o contador Three.js do mundo mostrou 212 chamadas / 652.642
triângulos no desktop e 138 / 606.774 no celular (antes da bússola,
inclusive passes de sombra). São contagens de render, não FPS físico.
