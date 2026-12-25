# Bairros vivos do Novo Santuário

A cidade ganhou pequenos espaços de convivência, jardins residenciais e
detalhes em pedra e madeira, sem diminuir a largura das ruas nem trocar as
casas existentes. A escala continua em metros, com portas e interiores
habitáveis.

## O que mudou

- **Seis quintais:** cercas baixas de madeira e pedra, aberturas largas
  permanentes, caminhos de lajes, canteiros de malvas, rosas, ervas e flores.
  Quatro jardins laterais e dois pátios de entrada, incluindo o da botica.
- **Cinco bancos e seis floreiras:** junto à fonte, ao mercado, no recanto
  do viajante e no Jardim do Sol. Bancos de madeira com perfis de pedra
  ou ferro; vasos com plantas tridimensionais. São mobiliário físico,
  não uma nova mecânica de sentar.
- **Quatro recantos públicos:** três áreas pavimentadas e o Jardim do Sol,
  ao lado da fonte sul. Terraço com três degraus de 12 cm e rampa
  alternativa; a câmera acompanha a altura real. Muretas retêm as bordas.
- **Rosa dos Ventos:** mosaico de pedra no cruzamento central, aproximadamente
  4,54 m de diâmetro. Ele é plano, não bloqueia a rua e fica visível ao
  nascer na praça.

A decoração é construída em lotes de geometria estática com materiais
compartilhados. Os seis quintais, quatro recantos e mosaico usam onze meshes
novas ao todo e aproximadamente 49,5 mil triângulos em todo o conjunto,
com culling por distância nas áreas exteriores e sem novas luzes ou
sombras dinâmicas. Não se mediu FPS no Ryzen do jogador.

## Comparativo real no jogo

As capturas foram feitas no Chromium, usando os mesmos pontos e a mesma
direção da câmera em duas versões do jogo. Nenhum dos exemplos abaixo
é imagem conceitual.

### Praça ao nascer
**Antes**

![Praça antes](art/bairros-vivos/antes-nascimento.webp)

**Depois**

![Praça depois](art/bairros-vivos/depois-nascimento.webp)

### Jardim do Sol — degraus, rampa e canteiros
**Antes**

![Jardim do Sol antes](art/bairros-vivos/antes-jardim-sol.webp)

**Depois**

![Jardim do Sol depois](art/bairros-vivos/depois-jardim-sol.webp)

### Bancos junto à fonte
**Antes**

![Fonte antes](art/bairros-vivos/antes-praca-bancos.webp)

**Depois**

![Fonte depois](art/bairros-vivos/depois-praca-bancos.webp)

### Jardins e cercas das casas
**Antes**

![Jardim lateral antes](art/bairros-vivos/antes-jardim-casa.webp)

**Depois**

![Jardim lateral depois](art/bairros-vivos/depois-jardim-casa.webp)

**Antes**

![Bairro norte antes](art/bairros-vivos/antes-bairro-norte.webp)

**Depois**

![Bairro norte depois](art/bairros-vivos/depois-bairro-norte.webp)

**Antes**

![Entrada da casa antes](art/bairros-vivos/antes-cerca-casa.webp)

**Depois**

![Entrada da casa depois](art/bairros-vivos/depois-cerca-casa.webp)

### Mosaico da Rosa dos Ventos
**Antes**

![Cruzamento antes](art/bairros-vivos/antes-mosaico.webp)

**Depois**

![Cruzamento depois](art/bairros-vivos/depois-mosaico.webp)

## Verificação de circulação

- **586 testes aprovados** e build Vite concluído. Os 81 destinos do Novo
  Santuário e os 49 marcos do Vale antigo continuam conectados; as 16 entradas
  dos lotes e rotinas dos 13 moradores continuam acessíveis, com os 39
  animais existentes preservados.
- No Chromium desktop (1280×720) e mobile touch (420×780), iniciamos pelo
  menu real e percorremos ruas e quintais pela função de movimento e colisão
  do jogo. Subimos os três degraus (alturas do ator .375, .495, .615 m),
  descemos a rampa, atravessamos a abertura da cerca e entramos na residência
  sem atravessar as paredes. Visitamos também o interior de um jardim lateral.
  Sem erros JavaScript nas duas sessões. Não usamos teleporte nem medimos
  duração de uma caminhada humana.

![Subida ao terraço](art/bairros-vivos/depois-terraco-subida.webp)
![Entrada preservada da casa](art/bairros-vivos/depois-casa-porta.webp)
![Dentro do jardim lateral](art/bairros-vivos/depois-quintal-interior.webp)
![Jardim do Sol no celular](art/bairros-vivos/mobile-jardim-sol.webp)
![Cerca da casa no celular](art/bairros-vivos/mobile-cerca-casa.webp)
![Interior da casa no celular depois de passar pela cerca](art/bairros-vivos/mobile-casa-porta.webp)
