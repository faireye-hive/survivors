import {ISLES,SEA_ID,habitat} from '../world/Archipelago.js';
export function paintNauticalGuide(root,r){
  if(!root)return;
  if(r?.id!==SEA_ID){root.hidden=true;if(root.open)root.open=false;return;}
  root.hidden=false;
  const habitatNow=habitat(r.actor.x/50,r.actor.y/50);
  const bite=r.cast&&(r.cast.age<r.cast.start?'Aguarde a boia':r.cast.age<=r.cast.end?'Puxou! Recolha agora':'Escapou');
  const line=bite??((r.ashore?'Em terra':'Ao leme')+' · '+habitatNow.name);
  const title=root.firstElementChild;if(title.textContent!==line)title.textContent=line;
  const body=root.lastElementChild;
  const list=ISLES.map(i=>i.name+': '+(r.book.notes.includes(i.id)?i.animal:'fauna por observar')+' / '+(r.book.fish.includes(i.fish)?i.species:'peixe por registrar')).join('\n');
  const copy='CARTA NÁUTICA · '+r.book.fish.length+'/3 peixes\n'+list+
    '\nPilote com W/S e A/D (ou arraste o lado esquerdo). Solte para parar; E ou o botão de ação pesca ou atraca. No porto, a placa junto ao abrigo volta '+(r.cityFerryReturn?'ao Novo Santuário.':'ao vale.');
  if(body.textContent!==copy)body.textContent=copy;
}
