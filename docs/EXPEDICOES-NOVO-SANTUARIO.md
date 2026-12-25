# Novas expedições do Novo Santuário

A terceira etapa da migração, incluindo a Trilha das Inscrições do Pico Sem Nome.
Quatro novos caminhos de terra, **115,28 m** no total, conectam a região inicial
a uma masmorra inédita e a três complexos arqueológicos originais. As quatro
entradas têm geometria própria, sinalização, margens temáticas e posição real
no Atlas; não são atalhos acionados por menu.

| Local | Rota | Conteúdo |
| --- | --- | --- |
| Mina do Âmbar | Portão oeste, ramo norte da pedreira/Carvoeiro | Mina abandonada, duas galerias, cisterna, livro de turnos, três guardiões e Lente da Aurora (42 moedas) |
| Abadia do Sino | Portão norte, siga pela trilha do Astrolábio até o novo ramal | Cripta, parede rachada e passagem para o Lago Silencioso |
| Cidade Afundada | Portão leste, atravesse a ponte e siga a nova trilha sul | Cisternas, comporta, casa abandonada e atalho para Estelas |
| Desfiladeiro das Estelas | Portão sul, talhões do Poente e trilha a oeste | Inscrição e selos, passagem para as cisternas |

A **Mina do Âmbar** é terrestre e diferente do planeta Âmbar. Ela possui
54 células caminháveis, duas células inundadas, dois sentinelas de 84 PV
e o Guardião da Aurora de 140 PV. Leia o livro, use ataque, guarda,
esquiva e técnica; recupere a relíquia só após derrotar os três
guardiões. O prêmio e as derrotas têm um único registro de progresso,
sem reaparecimento de recompensa ao reentrar.

A Abadia, as Cisternas e as Estelas reutilizam os interiores e os enigmas
já existentes, inclusive os três atalhos que unem o lago, a casa e
o desfiladeiro. Quem entrou pelo Novo Santuário pode sair pela entrada
correspondente a qualquer dessas ruínas, ou pelo alçapão urbano ao retornar
pelo esgoto. As saídas do esgoto sinalizadas como Vale antigo continuam
levando àquele mapa. Os circuitos e dados antigos não foram descartados.

No Diário, aceite **Três portas subterrâneas** para registrar a resolução
dos três enigmas e recolher 26 moedas. Caso já tenha resolvido algum no
mapa antigo, revisite a câmara correspondente para registrar a etapa.
Dicas obsoletas que mandavam o jogador ao Vale antigo para locais já
integrados foram corrigidas.

## Validação

- A auditoria de percurso cobre 81 destinos no Novo Santuário (49 no
  mapa antigo), todas as quatro novas placas e 39 animais preservados.
- Os novos caminhos são avaliados ao longo de sua extensão e largura,
  com colisões e relevo real; modelos, margens e placas têm orçamento
  limitado de geometria estática. A Mina acrescenta nove lotes estáticos,
  16.260 triângulos e sete lâmpadas locais.
- Testes automatizados fazem os três enigmas, travessias nos dois sentidos,
  retorno ao novo mapa e ao mapa antigo, salvamento e recompensa da Mina
  uma única vez. Não medimos FPS na GPU Ryzen do jogador.
- O vulcão, templo, planetas, mar e vilas restantes ainda não fazem parte
  desta migração. Próximas etapas expandem essas regiões.

### Teste real no navegador
**578 testes** aprovados e build Vite concluído. Em Chromium desktop,
partindo do menu normal, percorremos os novos acessos com a função
real de movimento/colisão, abrimos a parede da abadia, acessamos o lago
e voltamos pela cripta, resolvemos os selos de Estelas, passamos às
cisternas, abrimos a comporta, retornamos por Estelas e entramos na
casa abandonada pela nova entrada oriental. A saída de cada complexo
levou ao Novo Santuário.

Na Mina, outro ensaio de navegador partiu da praça e percorreu 222 passos
de colisão até a entrada, leu o livro, venceu os três guardiões com os
botões reais de ataque e técnica e recargas normais (140 → 113 PV,
sem editar vida). Recuperou a lente, 32 → 74 moedas, sem pagar duas vezes;
retornou pela porta, reentrou e recarregou a página, preservando as 74
moedas e as três derrotas. Nenhum erro JavaScript nesse ensaio.
As rotas automatizadas usam movimento e colisão do próprio jogo, não
teleporte; não representam duração de uma sessão humana.

## Capturas reais

![Mina: entrada](art/novas-expedicoes/mina-entrada-real.webp)
![Mina: galerias e trilhos](art/novas-expedicoes/mina-trilhos.webp)
![Livro de turnos](art/novas-expedicoes/mina-livro-turnos.webp)
![Sentinela durante combate](art/novas-expedicoes/mina-sentinela-real.webp)
![Guardião da Aurora em combate próximo](art/novas-expedicoes/mina-guardiao-real.webp)
![Recompensa da Mina](art/novas-expedicoes/mina-relicario-recompensa.webp)
![Abadia do Sino](art/novas-expedicoes/abbey-entrada.webp)
![Interior da cripta](art/novas-expedicoes/abbey-interior.webp)
![Acesso ao lago subterrâneo](art/novas-expedicoes/lago-silencioso.webp)
![Trilha das Estelas](art/novas-expedicoes/estelas-entrada.webp)
![Interior das Estelas](art/novas-expedicoes/estelas-interior.webp)
![Selos abertos](art/novas-expedicoes/estelas-resolvido.webp)
![Trilha das Cisternas](art/novas-expedicoes/cistern-entrada.webp)
![Cisternas](art/novas-expedicoes/cistern-interior.webp)
![Comporta resolvida](art/novas-expedicoes/cistern-comporta.webp)
![Casa abandonada](art/novas-expedicoes/casa-abandonada.webp)

![Abadia no celular](art/novas-expedicoes/abbey-entrada-mobile.webp)
![Cripta: entrada em mobile](art/novas-expedicoes/abbey-interior-mobile.webp)
![Ação da parede por toque](art/novas-expedicoes/abbey-parede-mobile.webp)

Em mobile touch (420×780), percorremos a trilha norte até a Abadia,
abrimos a cripta pelo botão de toque, resolvemos a parede e retornamos
à superfície pelo mesmo acesso. Sem erros JavaScript no ensaio desktop
Estelas–Cisternas–Casa nem no ensaio mobile.

![Atlas aberto a partir do nascimento: quatro novas entradas](art/novas-expedicoes/atlas-expedicoes.webp)
