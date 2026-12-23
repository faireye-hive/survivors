// The main menu and the village do not download the chamber or its residents.
// Approaching the cave warms this single in-flight request. Failed loads may
// be retried at the gate and never move the player into an invisible room.
let ready,request;
export const loadedDragonArt=()=>ready;
export function loadDragonArt(){
  if(ready)return Promise.resolve(ready);
  return request??=Promise.all([import('./VaultMesh.js'),import('../DragonFamily.js')]).then(([vault,family])=>{
    ready={vault:vault.default,...family};return ready;
  },error=>{request=null;throw error;});
}
