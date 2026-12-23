# O céu do Santuário

![A mesma partida vista de manhã, de dia, ao entardecer e à noite](art/ceu/ciclo.webp)

O sol nasce a leste e se põe a oeste. Repare na cor das copas e na sombra dos muros, não só no céu: a luz da manhã é mais quente, o alto do céu abre para azul durante o dia e o luar ainda permite seguir as trilhas à noite. O rio e as lagoas também escurecem. As estrelas surgem ao anoitecer e as nuvens as atenuam. A lua é um disco ilustrado com relevo sugerido e fase fixa, não um calendário lunar astronômico.

**Quando acontece:** cada hora equivale a 15 segundos de jogo ativo; o dia completo dura 6 minutos. O relógio é o da economia local (intervalo já simulado + fração do próximo). A feira mostra a hora do Vale; o cronômetro da expedição continua representando a duração da partida. A programação dos orcs e do sono dos monstros territoriais lê o mesmo tempo. Não há nova progressão econômica offline.

**Salvar e voltar:** a hora e sua fração ficam no armazenamento local a cada 30 segundos de simulação e também nas saídas normais, pausa e ao ocultar a página na navegação. Fechar à noite não cria um amanhecer nem dá recompensas. Se o navegador for encerrado abruptamente antes de uma gravação, pode voltar ao último intervalo salvo. O calendário não transforma os estoques temporários de cada sessão em um save completo da economia.

**Outros mundos:** o tempo do Vale segue enquanto se explora uma instância. Casas, esgoto, gruta, oceano, templo e planetas conservam a direção de arte que lhes é própria em vez de receber o céu terrestre.

**Custo e reprodução:** uma cúpula de 728 triângulos, um lote de 520 estrelas só quando necessário, um mapa de ruído de 128×128 reutilizado e nenhuma luz, captura de reflexão ou sombra extra. A luz ambiente e a névoa mudam no máximo dez vezes por segundo; o mapa de sombra existente é reutilizado e atualizado até oito vezes por segundo (imediatamente depois de um deslocamento grande). A câmera acompanha cada quadro. O modo de movimento reduzido deixa as nuvens paradas. `node --test tests/valley-sky.test.js` verifica o ciclo, retomada e isolamento das instâncias; `npm test` e `npm run build` validam o jogo. Não se trata de medição de FPS em GPU física.
