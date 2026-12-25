import {activeWeapon} from '../data/activeWeapon.js';
import {artFor} from '../data/combatArts.js';
import {canUseCombatActions,useCombatAction} from '../systems/Combat.js';

export function mountActionDock(g,root){
 const strike=root.querySelector('[data-attack]'),art=root.querySelector('[data-art]'),guard=root.querySelector('[data-guard]');
 function button(btn,action){btn.addEventListener('click',()=>{
   if(useCombatAction(g,action))refresh();
 });}
 button(strike,'attack');button(art,'art');if(guard)button(guard,'guard');
 function refresh(){
   root.hidden=!canUseCombatActions(g)||!!g.ui.miniExpanded;
   root.toggleAttribute('data-cave',Boolean(g.interior?.caveCombat));
   if(root.hidden)return;
   const a=artFor(g.player),time=Math.ceil(g.artCooldown||0),w=activeWeapon(g),defending=g.player.guardPose>0;
   strike.hidden=g.attackMode!=='manual';strike.disabled=defending||!w||(g.interior?.caveCombat?.attackCooldown??w?.slot.cooldown??0)>0;
   const attackLabel=w?.id==='bow'?'Disparar':w?.kind==='bolt'?'Conjurar':'Atacar';
   if(strike.lastElementChild.textContent!==attackLabel)strike.lastElementChild.textContent=attackLabel;
   strike.title=(w?.name??'Arma')+' · '+attackLabel+' na mira (F ou clique esquerdo)';
   art.disabled=defending||time>0;art.title=a.detail+' Recarga: '+a.cooldown+' s.';
   const label=time?a.name+' · '+time+'s':a.name;
   if(art.lastElementChild.textContent!==label)art.lastElementChild.textContent=label;
   if(guard){guard.disabled=(g.player.guardCooldown||0)>0||(g.interior?.actor.attackPose??g.player.attackPose??0)>0;guard.lastElementChild.textContent=defending?'Guarda ativa':g.player.guardCooldown>0?'Recarga':'Defender';}
 }
 return refresh;
}
