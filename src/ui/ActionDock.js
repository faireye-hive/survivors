import {activeWeapon} from '../data/activeWeapon.js';
import {artFor} from '../data/combatArts.js';
import {staminaOf,GUARD_COST,DODGE_COST} from '../systems/AdventureDefense.js';
import {canUseCombatActions,useCombatAction} from '../systems/Combat.js';

export function mountActionDock(g,root){
 const strike=root.querySelector('[data-attack]'),art=root.querySelector('[data-art]'),guard=root.querySelector('[data-guard]'),dodge=root.querySelector('[data-dodge]'),stamina=root.querySelector('[data-stamina]'),number=root.querySelector('[data-stamina-number]');
 function button(btn,action){btn.addEventListener('click',()=>{
   if(useCombatAction(g,action))refresh();
 });}
 button(strike,'attack');button(art,'art');if(guard)button(guard,'guard');if(dodge)button(dodge,'dodge');
 function refresh(){
   root.hidden=!canUseCombatActions(g)||!!g.ui.miniExpanded;
   root.toggleAttribute('data-cave',Boolean(g.interior?.caveCombat));
   if(root.hidden)return;
   const a=artFor(g.player),time=Math.ceil(g.artCooldown||0),w=activeWeapon(g),defending=g.player.guardPose>0,evading=g.player.dodgePose>0,busy=defending||evading,
    attacking=(g.interior?.actor.attackPose??g.player.attackPose??0)>0,energy=staminaOf(g.player);
   if(stamina)stamina.value=energy;if(number)number.textContent=Math.floor(energy);
   strike.hidden=g.attackMode!=='manual';strike.disabled=busy||!w||(g.interior?.caveCombat?.attackCooldown??w?.slot.cooldown??0)>0;
   const attackLabel=w?.id==='bow'?'Disparar':w?.kind==='bolt'?'Conjurar':'Atacar';
   if(strike.lastElementChild.textContent!==attackLabel)strike.lastElementChild.textContent=attackLabel;
   strike.title=(w?.name??'Arma')+' · '+attackLabel+' na mira (F ou clique esquerdo)';
   art.disabled=busy||time>0;art.title=a.detail+' Recarga: '+a.cooldown+' s.';
   const label=time?a.name+' · '+time+'s':a.name;
   if(art.lastElementChild.textContent!==label)art.lastElementChild.textContent=label;
   if(guard){guard.disabled=busy||attacking||energy<GUARD_COST||(g.player.guardCooldown||0)>0;guard.title='Guarda frontal · '+GUARD_COST+' de fôlego (G ou clique direito)';guard.lastElementChild.textContent=defending?'Guardando':energy<GUARD_COST?'Sem fôlego':g.player.guardCooldown>0?'Recarga':'Defender';}
   if(dodge){dodge.disabled=busy||attacking||energy<DODGE_COST||(g.player.dodgeCooldown||0)>0;dodge.title='Esquiva · '+DODGE_COST+' de fôlego (C)';dodge.lastElementChild.textContent=evading?'Esquiva!':energy<DODGE_COST?'Sem fôlego':g.player.dodgeCooldown>0?'Recarga':'Esquivar';}
 }
 return refresh;
}
