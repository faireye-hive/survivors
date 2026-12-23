# Bestiário do Vale · animais de superfície

![Estudo original no Blender: raposa e íbex](studio.webp)

**Como encontrar no jogo:** abra **Diário de missões → Caderno de fauna** para ler as pistas. No Bosque do Lago, procure o lado seco da lagoa; na estrada do Vulcão da Brasa, procure o ombro rochoso na curva do flanco oeste. Aproxime-se, mire e pressione **E** (no celular, toque em **Observar**). A primeira observação preenche a ficha e a guarda no navegador. Observar outra vez revela a atividade atual. Não dá XP, loot, dinheiro ou dano; as duas novas espécies não são domesticáveis. A domesticação do morcego pelo Andarilho não muda.

**Habitantes:** a raposa-de-luva fareja, trota, para para escutar e retorna. O íbex-da-brasa procura sal da rocha, sobe a laje, vigia o vale e retorna. Cada ciclo acontece no terreno nativo; não há enxame, perseguição, nem efeito no orçamento de monstros. As regiões sem estes habitats permanecem como antes.

**Fonte e exportação:** abra [Bestiario-do-Vale.blend](Bestiario-do-Vale.blend) no Blender para inspecionar as malhas, materiais, cabeças, patas articuladas, caudas e chifres. Cada espécie tem 11 articulações hierárquicas; a animação em Three.js usa os mesmos pivôs. [build.py](build.py) é a fonte de regeneração: executar substitui os dois GLBs gerados e recria o estudo original programático (não reexporta modificações feitas à mão no .blend).

```sh
blender -b -t 2 -P art/bestiario/build.py -- /tmp/bestiario
npm test
npm run build
```

Os GLBs entram no jogo por URLs relativas; o primeiro download só é feito perto do respectivo habitat. As duas espécies têm um morador cada, não criam materiais por quadro e ficam ocultas quando estão longe. O modo de movimento reduzido diminui a animação da cabeça, cauda e marcha, sem bloquear a descoberta.
