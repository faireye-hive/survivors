# O mapa dos ausentes

Uma campanha opcional para as três classes de Crônicas do Éter. O personagem já tinha uma vida antes de chegar ao Santuário: sabia desenhar caminhos, mas não lembra quais pessoas trouxe por eles. Cada pista revela uma parte da resposta. Não há dependência das missões da feira, da fazenda ou de PRs de conteúdo planetário.

## Como começar, sem spoilers

Abra **Diário de missões → O mapa dos ausentes → Abrir a carta**. Procure a costureira Gia na zona do tear do Bairro Norte. À noite, ou se não quiser procurá-la, o **poço da praça do Bairro Norte** guarda seu bilhete (não é o poço da fazenda). Aproxime-se dos locais e pressione **E** ou o botão de ação. O diário mostra apenas a orientação atual e as páginas já recuperadas. Não há cronômetro nem combate obrigatório.

## Arco implementado (spoilers)

1. **Um nome na bainha.** Gia identifica no forro do mapa o ponto de volta que seu antigo dono usava por hábito. Examine o cristal na **Gruta do Eco**, acessível além do portão norte, *ou* a inscrição **Os que voltaram** nas **Ruínas do Pico Sem Nome**. Uma pista traz a voz de Luzia; a outra, o nome raspado por uma mão conhecida. Volte ao poço para recompor a primeira linha (12 moedas). É possível procurar a pista que faltou, mas não é necessário.
2. **A lista sob as cinzas.** Desça pela luz da cratera até a **Cidade de Cinza** e examine o **Memorial da Cidade**, na praça. A caligrafia revela que o protagonista era o cartógrafo que tentou impedir que os viajantes pagassem a travessia com seus nomes. O preço foi repartido entre as famílias. Use o elevador ou o portal da cidade para voltar; siga a subida do vulcão a noroeste e atravesse o feixe sobre a ponte.
3. **O preço da passagem.** No **Templo do Firmamento**, as três rotas têm a forma do bordado. Visitar Selene, Nimbo ou Âmbar e voltar ao templo rende uma lembrança opcional, sem exigir concluir os enigmas planetários. Pode-se retornar diretamente pelo círculo do vulcão. Entregue o mapa no poço do Santuário. No Diário, **Bordar os nomes** deixa um memorial para as famílias; **Compartilhar as rotas** transforma o pano num mapa de retorno para os viajantes. A escolha altera o bordado visível no poço, a leitura do tecido e a fala de Gia. Ambas pagam 32 moedas, uma só vez. Nenhuma impede explorar o outro conteúdo.

## Integração e limites

- Caminhos, artes e perigos existentes não são modificados. O enredo usa interações reais e não um contador de monstros ou inimigos novos. O mapa surge pela primeira vez como uma carta no Diário.
- Progresso, anotações e pagamento são salvos no mesmo registro da carteira local da vila. A história só começa se aceita. Saves antigos não precisam migrar manualmente; perder uma expedição não apaga a história.
- Compatível com os planetas originais em `main`; as visitas continuam válidas com enigmas e relíquias do PR #49. O capítulo final exige apenas o templo, não os saltos planetários.
- Por enquanto o efeito do final é visual e narrativo (tecido no poço, diálogo e Diário), não uma alteração nas rotinas de todos os moradores. Uma expansão poderá partir do memorial para reconstruir o destino de cada desaparecido ou dos mapas públicos para escoltar um viajante. Não são missões jogáveis desta versão.
- Validação: `npm test` e `npm run build`.
