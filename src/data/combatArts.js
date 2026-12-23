// Active techniques share a class-independent mastery rank in the adventure book.
export const ARTS=Object.freeze({
 guardian:{name:'Arco solar',detail:'Varre um arco largo à sua frente.',cooldown:5,kind:'blade',damage:40,reach:148,arc:1.3},
 mage:{name:'Círculo astral',detail:'Uma onda atinge inimigos próximos em todas as direções.',cooldown:7,kind:'aura',damage:33,reach:170},
 ranger:{name:'Leque dos ventos',detail:'Três adagas atravessam a linha de frente.',cooldown:6,kind:'dagger',damage:14},
});
export const artFor=p=>ARTS[p?.classId]??ARTS.guardian;
const preference='cronicas_eter_combate_v1';
export function readAttackMode(){try{return globalThis.localStorage?.getItem(preference)==='auto'?'auto':'manual';}catch{return 'manual';}}
export function setAttackMode(game,mode){
 if(!['manual','auto'].includes(mode))return false;
 game.attackMode=mode;try{globalThis.localStorage?.setItem(preference,mode);}catch{}
 return true;
}
