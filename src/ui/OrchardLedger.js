import {ORCHARD_STALL,orchardRequirements,orchardTreeHint} from '../world/Orchard.js';

// Accessible fallback allows the whole loop with no WebGL. In the running
// game this same ledger points to real trees and the packing table instead.
export function createOrchardLedger({initial,act,remote}){
  function el(tag,text,cls){
    const node=document.createElement(tag);if(text)node.textContent=text;if(cls)node.className=cls;return node;
  }
  const root=el('section',null,'sz-panel');root.setAttribute('aria-label','Pomar da cooperativa');
  const head=el('p','06 · Cultura perene','sz-kicker'),title=el('h2','Pomar da cooperativa');
  root.append(head,title,el('p','Siga o caminho do portão sul até a banca listrada, depois dos talhões. Enxerte uma árvore uma vez; ela volta a dar frutos. A colheita madura espera por você.','sz-note'));
  const list=el('ul',null,'sz-list'),records=new Map();
  function row(id,label,icon,work){
    const node=el('li',null,'sz-row'),badge=el('span',icon,'sz-medallion'),description=el('div',null,'sz-detail'),note=el('span',null,'sz-note');
    badge.setAttribute('aria-hidden','true');description.append(el('strong',label),note);
    const button=el('button',null,'sz-button sz-button--row');button.type='button';button.addEventListener('click',work);
    node.append(badge,description);if(remote)node.append(button);
    list.append(node);records.set(id,{note,button});
  }
  let latest;
  for(const t of initial.orchard.trees)row(t.id,t.name,'❧',()=>{
    const current=latest.trees.find(r=>r.id===t.id);
    act(current.stage==='bare'?'orchard:graft':'orchard:pick',t.id);
  });
  row(ORCHARD_STALL.id,ORCHARD_STALL.name,'▦',()=>act('orchard:basket',ORCHARD_STALL.id));
  root.append(list);
  return {root,update(farm){
    latest=farm.orchard;
    for(const t of latest.trees){
      const r=records.get(t.id);r.note.textContent=orchardTreeHint(t,farm.now)+' · '+latest.fruit[t.id]+' '+t.fruit+' na cesta';
      if(remote){
        r.button.textContent=t.stage==='bare'?'Enxertar':'Colher';
        r.button.setAttribute('aria-label',r.button.textContent+' · '+t.name);
        r.button.disabled=t.stage!=='ripe'&&!t.canGraft;
      }
    }
    const r=records.get(ORCHARD_STALL.id),o=latest.order;
    r.note.textContent=latest.deliveries+' cestas entregues · '+o.name+': '+orchardRequirements(o.need)+' → '+o.coins+' moedas.';
    if(remote){r.button.textContent='Entregar cesta';r.button.disabled=!o.available;}
  }};
}
