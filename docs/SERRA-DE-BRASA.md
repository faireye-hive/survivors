# Serra de Brasa · caminho do Novo Santuário

O caminho para os três planetas agora começa no próprio Santuário. Saia pelo portão norte, siga a estrada da Vigia até a placa da Serra de Brasa e vire para o novo ramal no alto da colina. Use **E** no arco de pedra para atravessar o passo.

- Ramal no mapa urbano: **15,36 m**, ligado à estrada existente.
- Região serrana separada: limite caminhável de 45 m ao redor do vulcão. Não é um teleporte direto ao templo.
- A estrada de entrada tem 18,50 m de comprimento, curva contínua e se une à subida reutilizada de 138,94 m.
- A subida termina no cume de 18,25 m, com ponte de correntes de 2,15 m de largura sobre a lava e feixe luminoso.
- Entre no feixe para os Templos do Firmamento e os três desafios planetários já existentes (Selene, Nimbo e Âmbar).
- Volte pelo círculo do templo, desça pela mesma estrada e use **E** no marco do passo. O retorno chega ao ramal correto no Novo Santuário (11,2; −94,5 m). A antiga rota do Vale continua disponível.
- O Atlas usa as posições reais e desenha a estrada, a ponte, o feixe e o passo. Não foram criadas moedas ou progressos planetários duplicados.

## Capturas reais do jogo

| Passo no mapa urbano | Base da Serra |
|---|---|
| ![Arco do passo](art/serra-brasa/01-passo-norte.webp) | ![Acesso à montanha](art/serra-brasa/02-serra-entrada.webp) |
| Estrada do cume | Ponte e feixe |
| ![Subida](art/serra-brasa/03-estrada-subida.webp) | ![Ponte de correntes](art/serra-brasa/04-ponte-e-feixe.webp) |
| Templo do Firmamento | Retorno pela estrada |
| ![Firmamento](art/serra-brasa/06-firmamento.webp) | ![Retorno](art/serra-brasa/07-retorno.webp) |

## Validação

- A caminhada desde o nascimento foi percorrida com os movimentos reais de colisão, incluindo toda a subida, a ponte, o feixe com transição automática, o círculo de retorno, a descida e a saída para a cidade em Chromium. Nenhum erro JavaScript no ciclo.
- Em testes, as três entradas planetárias e retornos mantêm a mesma sessão da montanha e da cidade; as restrições de proximidade, inclinação, lava, bordas e retorno foram verificadas.
- As capturas usam o motor real, não uma imagem conceitual. A navegação de QA acelera a sequência com os solvers de movimento reais do jogo e aciona os botões de interação.
- A região é uma transição explícita por arco no mapa, não um único terreno contínuo com a cidade. Os saltos e os desafios planetários não foram substituídos ou redesenhados nesta alteração. Não há medição de FPS no PC Ryzen do jogador.
