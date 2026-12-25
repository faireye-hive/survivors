# Combate de aventura: armas na mão e defesa

O combate manual é o padrão. A mudança substitui o golpe básico da classe
pela arma escolhida no inventário, sem apagar a técnica especial de cada
classe, o nível da expedição ou os bônus de equipamento já salvos.

## Controle

1. Abra **B → Mochila**. Equipe a faca de campo inicial, uma espada comprada
   na feira ou um arco de patrulha. Retirar a arma volta à própria arma da
   classe (Lâmina solar, Fagulha arcana ou Adagas do vento).
2. Em áreas de combate, clique uma primeira vez na tela para capturar o
   mouse. **Clique esquerdo / F** ataca na direção da mira. Um golpe errado
   continua gastando sua recarga. **G / clique direito** prepara uma guarda
   frontal. **R** continua a técnica de classe. No celular há três botões.
3. Criaturas agressivas comuns do Vale anunciam o golpe antes de atacar.
   Afastar-se da área deixa o golpe terminar sem dano. A guarda dura
   0,62 s, recarga de 1,45 s: um acerto vindo pela frente sofre redução
   de 65% após a proteção/armadura. Não protege contra ataques de costas,
   esporos no chão, lava ou quedas. Enquanto guarda não ataca.
4. Os guardiões das cavernas conservam telegráficos e tesouros.
   Bosses existentes mantêm investidas e ondas mágicas; não foram
   remodelados neste incremento.

| Arma equipada | Dano base | Alcance nominal | Recarga inicial |
| --- | ---: | ---: | ---: |
| Faca de campo | 19 | 1,30 m | 0,52 s |
| Espada do ferreiro | 31 | 2,24 m | 0,83 s |
| Arco de patrulha | 27 | 12,20 m | 1,03 s |

Alcance corpo a corpo inclui o raio da criatura. Nível e poder multiplicam
os valores; a descrição na mochila mostra os números base, sem confundir
com o dano final. Na superfície, a flecha é um projétil com duração e
colisão varrida, atinge o primeiro inimigo hostil no trajeto e para no
obstáculo. Na caverna usa a resolução direcional com linha livre, adaptada
à área interna existente. Ainda não consome munição: esta etapa não muda
o estoque de flechas, a economia de farm ou os preços. A mira opera no
plano horizontal da simulação, não é um simulador de balística 3D.

## Apresentação e interface

A câmera em primeira pessoa exibe modelos originais leves da faca, espada,
arco e bastão arcano, com mão, luva, movimento de golpe e guarda. A
bússola continua na esquerda. O arco tem corda e flecha animadas. As
formas de câmera superior preservam o rig de classe e os efeitos de
combate existentes; a arte física de equipamentos no corpo visto de
fora ainda é uma próxima etapa. O HUD mostra a arma efetivamente usada,
não uma arma que está guardada.

![Equipar no inventário](art/combate-aventura/mochila-espada.webp)
![Espada](art/combate-aventura/espada-pronta.webp)
![Guarda](art/combate-aventura/guarda.webp)
![Arco no celular](art/combate-aventura/arco-mobile.webp)

## Verificação

521 testes locais e build Vite. Casos novos cobrem troca de arma sem zerar
recarga, alcance, flecha e acerto único, bloqueio frontal, janela de
recuperação, ataque comum evitável, interação pelo mouse, e geometria
da arma na câmera. Em Chromium, partindo do menu, o roteiro de teste
colocou uma espada e um arco no estoque do inventário de teste e equipou
de verdade pelas ações do caderno. Caminhou através do Novo Santuário até
o portão sul usando o movimento oficial, saiu pelo botão de interação e
posicionou o ator no ponto de entrada da Gruta do Eco para executar a
entrada real e os ataques. Em desktop e mobile, um golpe na direção errada
não causou dano, a espada reduziu a sentinela de 70 para 35 PV, a troca para
o arco causou mais 30 PV; verificou defesa e recarga. Não é uma medição
de FPS ou um teste contínuo de todo o Vale.

## Roteiro para um RPG de várias horas

O próximo incremento precisa ser testável, não apenas uma lista de modelos:

- **Combate:** melhorar animações da terceira pessoa, reações de impacto,
  atributos dos inimigos, munição opcional/crafting, tipos de dano e
  armas de progressão que não sejam apenas números maiores.
- **Chefes:** santuários, arenas e padrões próprios com pistas do cenário,
  rainha das aranhas, gigantes e dragões. Prêmios únicos, acesso por missão,
  retorno seguro e avanço salvo. Chefes com fases, sem perseguir o jogador
  através de todo o mapa.
- **Planetas:** cada um precisa de fauna, ameaças e masmorras próprias,
  objetivos, recursos e história coerente com a rota do templo.
- **Economia/jornada:** ligar missões da guilda às compras, recuperação de
  artefatos, fabricação e manutenção do equipamento, com alternativas
  pacíficas. Balancear o tempo de aquisição e recompensas em partidas
  completas, não apenas aumentar o mapa.
- **Polimento:** um roteiro de nível 1 ao primeiro chefe e de volta à vila,
  com registros, HUD, controle touch, animações e economia validados.

## Fôlego e esquiva

- **C** ou **Esquivar** no toque: impulso curto na direção do movimento; se parado, recuo em relação à mira. A direção fica fixa até terminar a esquiva. O impulso respeita as mesmas colisões do caminho normal.
- Fôlego começa em 100; guarda gasta 16, esquiva 34. A reserva recupera 24 por segundo, após 0,8 s sem usar defesa. Golpes básicos e técnicas continuam usando suas próprias recargas, sem custo de fôlego.
- A esquiva dura até 0,30 s, com recarga de 0,72 s. Evita ataques diretos e projéteis de inimigos nesse intervalo, mas não ignora fogo, esporos no chão, lava, armadilhas ou quedas. Não se esquiva enquanto ataca ou guarda; não se ataca durante o impulso.
- O medidor e o botão aparecem nas zonas de combate (exterior e cavernas com guardiões ativos); não alteram o modo clássico, o voo nem os enigmas das plataformas.

Capturas reais no Chromium: entrada do Novo Santuário, passagem pelo portão, Gruta do Eco, tecla C e toque no botão. Na caverna usamos uma posição de QA próxima ao guardião para repetir a esquiva de forma controlada.

![Esquiva e medidor no computador](art/combate-aventura/esquiva.webp)

![Botão no celular](art/combate-aventura/esquiva-mobile.webp)
