# Furna das Três Brasas

**Experimente:** abra o Diário e aceite **A terceira asa**. Na estrada de terra que liga o Santuário ao vulcão, antes do sopé, procure um marco de três dentes com veios de cobre. Siga o desvio para o norte até o pórtico (-56,5 m, -36 m) e use **E** ou o botão de interação. A casca à frente e o relevo a oeste registram as duas pistas. O objetivo não é matar um dragão. Caminhe de volta à abertura por onde entrou e resgate 30 moedas no Diário.

A matriarca, com 12,8 m do focinho à cauda em repouso, guarda dois filhotes de 2,8 m e 2,32 m. Entrar no círculo do ninho aciona um aviso de três segundos; afaste-se para cancelar. Se ficar, uma rajada leva você ao ponto seguro, sem perder vida. Nenhum dragão sai perseguindo o jogador pelo Vale. A família não é domesticável nem montável nesta versão.

![Matriarca e dois filhotes, capturados em primeira pessoa no jogo](furna-no-jogo.webp)

**Teste opcional no navegador:** com Python Playwright + Chromium instalados e as dependências npm já preparadas, execute `python scripts/test-dragon-aerie.py` ou informe o binário com `--chromium /caminho/para/chromium`. O roteiro usa o menu e o Diário reais e a tecla E; para caber num teste curto, posiciona o ator em pontos conhecidos antes das interações. Ele verifica o aviso, a saída sem dano, o resgate, a persistência após recarga e o teto na câmera aérea, e grava capturas.

## Arte

Abra **Tres-Brasas.blend** no Blender. As coleções são `Gate` (pórtico e monte rochoso), `Marker` (marco que sinaliza o desvio), `Cave` (interior, leito e pistas) e `Roof` (abóbada separável). O pórtico e o marco ficam à direita da caverna no arquivo para facilitar a edição. O jogo usa os dados compactos exportados, não carrega o arquivo .blend. Os dragões têm fonte e rig próprios em `art/dragon/`.

Na raiz do repositório, para regenerar a partir da receita determinística:

```sh
blender -b -t 1 --python-exit-code 1 --python art/aerie/build_aerie.py
npm test
npm run build
```

O comando **recria** a cena .blend e os dados JS: salve modificações manuais da cena em outra cópia antes de regenerar. O Blender gera a abóbada segundo o desenho de colisão em `src/world/DragonAerie.js`. Metros no cenário; os atores lógicos usam 50 unidades por metro. A sala e as malhas da família são baixadas quando o jogador se aproxima; se falhar, o jogador permanece na superfície. Três répteis permanentes, sem ondas nem pesquisa de caminho a cada quadro; os dois filhotes compartilham a geometria, mas cada um tem seu próprio esqueleto.

A descoberta usa o registro existente do Atlas. Os objetivos e o resgate usam a carteira do Diário, de forma compatível com saves anteriores.
