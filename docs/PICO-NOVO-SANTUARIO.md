# Trilha das Inscrições — Ruínas do Pico Sem Nome
A segunda etapa da integração das aventuras do Vale. Saia pelo portão
norte do Novo Santuário e siga a placa para oeste, na Trilha das
Inscrições (cerca de 27 metros de ramal). No meio da mata há um terraço
arqueológico aberto, não um portal para o mapa antigo.

- Pátio caminhável com a mesma arte das ruínas originais, pilares
  quebrados, duas estátuas, inscrições antigas e pedras com musgo.
- As três inscrições originais: Os que voltaram, A morada na montanha e
  O Dao da pedra. A primeira também serve de alternativa à Gruta do Eco
  na história principal, quando o capítulo correspondente está ativo.
- Arquivo da Chuva: leia a gravura central, investigue os três discos
  e descubra a configuração dos canais. O sinete pode ser coletado
  uma vez; o puzzle, recompensa e descobertas têm os mesmos IDs e
  registros do Vale antigo, sem segundo pagamento.
- Atlas e Diário apontam para a nova ruína. A área original continua
  acessível no Vale antigo; não foi descartada.
- O terraço acompanha o relevo de entrada e tem a mesma altura na
  simulação e na geometria. As paredes, estátuas e postos têm
  colisão. Nenhuma mudança nos seis acessos anteriores.
- A geometria reutilizada e o terraço somam ~27,5 mil triângulos
  estáticos (sem sombras próprias), e o arquivo usa um único lote.
  A faixa de terra e a trilha não redefinem a topografia fora da área.
  Não medimos FPS no Ryzen.

## Capturas do jogo em execução

![Pátio das inscrições](art/pico-novo-santuario/trilha-e-ruinas.webp)
![Leitura de Os que voltaram](art/pico-novo-santuario/inscricao.webp)
![Exame do Arquivo da Chuva](art/pico-novo-santuario/arquivo-enigma.webp)
![Circuito aberto](art/pico-novo-santuario/arquivo-aberto.webp)
![Atlas do Novo Santuário](art/pico-novo-santuario/atlas.webp)
![Entrada no celular](art/pico-novo-santuario/entrada-mobile.webp)
![Leitura por toque](art/pico-novo-santuario/inscricao-mobile.webp)

## Testes
569 testes passaram, incluindo acesso às sete estações pelo terreno,
bloqueio de paredes, alcance de leitura, geometria do terraço, trilha
percorrível e pagamento único no mesmo registro das duas regiões.
Build Vite passou. Em Chromium desktop (1152×720), nasceu-se na praça
pelo menu real, percorreu-se o terreno usando a função de movimento e
colisão do jogo, leu-se a inscrição e resolveu-se todo o circuito pelos
botões reais, com saldo 32 → 44 moedas e sem duplicar o prêmio em nova
interação. Em mobile touch (420×780) percorreu-se a trilha e leu-se a
inscrição com o botão de interação. Sem erros JavaScript nessas sessões.
Sequência: [quatro expedições adicionais](EXPEDICOES-NOVO-SANTUARIO.md).
Ainda falta migrar a montanha, o vulcão e os planetas.
