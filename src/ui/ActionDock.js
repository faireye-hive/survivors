import {artFor} from '../data/combatArts.js';
import {canUseCombatActions,useCombatAction} from '../systems/Combat.js';

export function mountActionDock(g,root){
 const strike=root.querySelector('[data-attack]'),art=root.querySelector('[data-art]');
 function button(btn,action){btn.addEventListener('click',()=>{
   if(useCombatAction(g,action))refresh();
 });}
 button(strike,'attack');button(art,'art');
 function refresh(){
   root.hidden=!canUseCombatActions(g)||!!g.ui.miniExpanded;
   root.toggleAttribute('data-cave',Boolean(g.interior?.caveCombat));
   if(root.hidden)return;
   const a=artFor(g.player),time=Math.ceil(g.artCooldown||0);
   strike.hidden=g.attackMode!=='manual';strike.disabled=(g.interior?.caveCombat?.attackCooldown??g.weapons[0]?.cooldown??0)>0;
   art.disabled=time>0;art.title=a.detail+' Recarga: '+a.cooldown+' s.';
   const label=time?a.name+' · '+time+'s':a.name;
   if(art.lastElementChild.textContent!==label)art.lastElementChild.textContent=label;
 }
 return refresh;
}
