// Data and save validation stay independent of world geometry and quest imports.
export const PROLOGUE_TITLE='Prólogo · A carta sem endereço';
export const PROLOGUE_REWARD=8;
export const PROLOGUE_ROUTES=Object.freeze({
 vigia:Object.freeze({name:'A inscrição da vigia',action:'Pelo norte · recuperar a inscrição',
  objective:'Saia pelo portão norte do Novo Santuário e siga a via central até o Marco da Antiga Vigia, na margem oeste. Limpe o musgo com E.',
  done:'Na inscrição da vigia, a rosa dos ventos parece dobrada no mesmo lugar que o desenho da carta.',
  dialogue:'Elara: “O marco foi erguido na época em que ainda se sabia voltar da serra. Se a inscrição sobreviveu, poderá nos contar quem traçou este mapa.”'}),
 selo:Object.freeze({name:'O selo do bosque',action:'Pelo oeste · recuperar um sinete',
  objective:'Pelo portão oeste, procure as pedras de cobre na encosta noroeste da estrada do Poente. Recupere o Selo de Bronze com E e entregue-o no arquivo do andar superior da guilda.',
  done:'O selo catalogado no arquivo traz uma folha e três estrelas, iguais às marcas do envelope.',
  dialogue:'Elara: “O sinete do bosque foi perdido durante a última expedição. Se o catalogarmos, talvez a carta encontre seu dono.”'})
});
export const knownPrologueRoute=route=>typeof route==='string'&&Object.hasOwn(PROLOGUE_ROUTES,route);
export function cleanPrologue(raw){
 if(raw?.version!==1||!(raw.route===null||knownPrologueRoute(raw.route))||typeof raw.done!=='boolean'||raw.done&&!knownPrologueRoute(raw.route))return null;
 return {version:1,route:raw.route,done:raw.done};
}
