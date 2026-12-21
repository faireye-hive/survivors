// Surface habitats authored in metres (50 gameplay units/metre).
// Keep the main paths and doors clear; creatures belong to these pockets,
// not to the direction the player is travelling from.
export const ADVENTURE='adventure';
export const isAdventure=game=>game.mode===ADVENTURE;
export const TEMPERAMENTS=Object.freeze({
  slime:{aggressive:false},bat:{aggressive:false},spore:{aggressive:false},
  skeleton:{aggressive:true,notice:200,leash:420},
  spider:{aggressive:true,notice:170,leash:370},
  wraith:{aggressive:true,notice:230,leash:470},
  colossus:{aggressive:true,notice:300,leash:570}
});
export const TERRITORIES=Object.freeze([
  ['limo-bosque','slime',-12.5,9.5],['morcego-bosque','bat',-17,2],
  ['esporo-oeste','spore',-30,18.5],['limo-lago','slime',-25,18],
  ['esqueleto-abadia','skeleton',-39,21.5],['espectro-abadia','wraith',-47,8],
  ['morcego-pedreira','bat',-10,-31],['esqueleto-pedreira','skeleton',.5,-37],
  ['limo-mirante','slime',1,-17],['esporo-mirante','spore',11,-19],
  ['limo-rio','slime',25,-10],['morcego-rio','bat',23,6],
  ['esqueleto-cidade','skeleton',41,-19.5],['espectro-cidade','wraith',54,-16],
  ['esporo-cidade','spore',55,-6],['limo-varzea','slime',21,22.5],
  ['morcego-varzea','bat',16,31],['aranha-desfiladeiro','spider',37,48],
  ['esporo-desfiladeiro','spore',44,49],['aranha-estelas','spider',50,38],
  ['limo-campos','slime',-12,27],['morcego-campos','bat',-19,33],
  ['aranha-campos','spider',-25,40],['esqueleto-fronteira','skeleton',62,10],
  ['morcego-fronteira','bat',69,-9],['espectro-fronteira','wraith',89,24],
  ['morcego-toca','bat',-17.25,37.8],['aranha-limiar','spider',54.75,42.95],
  ['limo-campina','slime',93,-12],['esqueleto-campina','skeleton',99,14],
  ['sentinela-orc-oeste','skeleton',65.15,3.15,'orc'],
  ['sentinela-orc-sul','skeleton',77.95,18.88,'orc']
].map(([id,type,x,z,faction])=>Object.freeze({id,type,x:x*50,y:z*50,...(faction?{faction}:{})})));
export const LAIRS=Object.freeze([
  Object.freeze({id:'pedreira',x:5*50,y:-43*50,first:5}),
  Object.freeze({id:'eclipse',x:58*50,y:-25*50,first:10})
]);
