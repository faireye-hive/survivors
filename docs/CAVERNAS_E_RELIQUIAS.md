# Cavernas e relíquias do Vale antigo

O portão sul do Novo Santuário leva ao Vale antigo. No Atlas, procure a trilha
de terra a noroeste do Vale para a **Gruta do Eco** (−16,5; −26,5 m) e o
desvio a sudeste para o **Ninho da Teia** (53; 42 m). Entre com E ou o botão
de interação. Os locais conservam a exploração e as pistas originais.

* **Gruta do Eco:** uma sentinela de cristal protege o Prisma das Águas.
  Atravesse a passagem seca a leste do lago; o relicário fica ao fundo.
  A sentinela é lenta, mas prepara um ataque circular mais largo.
  A recuperação vale 12 moedas.
* **Covil das Teias:** a Tecelã das Sombras e a **Matriarca das Teias** (196 PV,
  duas fases) guardam o Medalhão da Expedição Perdida. O relicário fica na
  galeria nordeste, separado dos casulos da expedição. A recuperação vale 30
  moedas para novas conclusões; quem recuperou antes continua com o registro
  de conclusão e não pode receber novamente.
  - **Fase 1:** investida dirigida com círculo vermelho fixo, 1,24 s de aviso.
    Recue da marca ou use guarda voltada à criatura perto do impacto.
  - **Fase 2:** com metade da vida, a carapaça racha e as veias brilham em
    violeta. A Matriarca alterna garras (círculo vermelho, 1,02 s) e onda de
    teias (círculo violeta em expansão, 1,65 s). A onda é um perigo de chão:
    atravesse o limite marcado, pois defender-se com a arma não bloqueia.
  - Depois de cada golpe há uma janela visível de recuperação. A barra de
    chefe mostra a vida e a fase quando a Matriarca se envolve na luta.
    A criatura respeita o território e as paredes do covil.

Em primeira pessoa, mire e pressione **F** para atacar, **R** para usar a
técnica da classe (ou toque nos respectivos botões). A vida do inimigo fica
visível sobre o corpo; o círculo vermelho precede a investida. Recue ou saia
do círculo para evitar o dano. Os ataques respeitam alcance, linha livre
e recarga. Se você perder quase toda a vida, retorna à entrada com 1 PV e
pode sair. As criaturas não ultrapassam o território e não renascem após
a derrota salva. É necessário derrotar os guardiões e interagir com o
relicário físico; entrar na caverna não concede a relíquia.

A derrota de cada criatura e a coleta são registros persistentes. A moeda
e a relíquia são salvas juntas; recarregar ou reler o relicário não paga
novamente. A vida parcial de um inimigo não derrotado não é persistida.

Verificação local: `node --test tests/cave-combat.test.js tests/spider-boss.test.js`.

### Matriarca: capturas e validação

Capturas reais do cliente WebGL no Chromium, com a barra do chefe e as marcas
de aviso: [fase 1 (investida)](art/boss-matriarca/fase1.webp),
[fase 2 (onda de teias)](art/boss-matriarca/fase2.webp) e
[fase 2 em celular](art/boss-matriarca/fase2-mobile.webp).

Em sessões de navegador desktop e celular separadas, um Guerreiro nível 1
saiu pelo portão sul, desarmou o selo de teia e usou a interação de entrada.
O trecho de superfície foi iniciado em uma posição de teste perto do selo;
os deslocamentos na caverna usaram o colisor do mapa. Os ataques reais do HUD
derrotaram a Tecelã e a Matriarca (196 → 84 PV, fase 2, onda evitada ao cruzar
o perímetro), coletando +30 moedas (32 → 62) sem erro JavaScript. Nenhum PV do
chefe nem registro de derrota foi injetado. O teste automatizado adicional
cobre a defesa frontal, a onda que atravessa a guarda, a derrota persistente,
o retorno seguro e a recuperação única. A colisão do núcleo da Matriarca foi
validada separadamente por teste unitário; estas capturas são da revisão
anterior à sua ligação no motor. Não são medições de desempenho em hardware
do jogador.
