import {CITY_ID,nearCityKitchen} from '../world/SantuarioCity.js';
import {canCook,cleanKitchen,commitKitchenAction,kitchenTier,nearKitchen,RECIPES} from '../world/CommunityKitchen.js';
import {saveTownWallet} from '../world/TownLife.js';
import {TOWN_GOODS} from '../world/TownEconomy.js';
const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const btn=(label,fn)=>Object.assign(el('button',label),{type:'button',onclick:fn});
export function createKitchenPanel(game){
  const dlg=el('dialog','','community-kitchen'),kicker=el('small','BAIRRO NORTE  /  LIVRO DE RECEITAS'),
    title=el('h2','Cozinha do João'),sub=el('p'),body=el('div','','k-recipes'),
    notice=el('p','','k-notice'),close=btn('Fechar',()=>dlg.close());
  dlg.id='community-kitchen';title.id='kitchen-title';dlg.setAttribute('aria-labelledby',title.id);
  notice.setAttribute('role','status');const head=el('header'),intro=el('div');intro.append(kicker,title);
  head.append(intro,close);dlg.append(head,sub,body,notice);document.body.append(dlg);
  const near=()=>game.state==='playing'&&(game.interior?.id===CITY_ID?nearCityKitchen(game.interior.actor):!game.interior&&game.villageActive&&nearKitchen(game.player));
  function act(action,id){
    if(!dlg.open||!near())return;
    const r=commitKitchenAction(game.town,action,id,game.discoveries.has('eco'),saveTownWallet);
    notice.textContent=r.message;render();
    (body.querySelector('button:not(:disabled)')??close).focus();
  }
  function render(){
    const w=game.town.wallet,k=cleanKitchen(w.kitchen),echo=game.discoveries.has('eco');
    sub.textContent=['A despensa da primeira panela está abastecida. A cozinha fica aberta mesmo quando João volta para casa.',
      'Mesa inaugurada. A travessa mostra três gotas sobre uma gruta azul. Sirva uma receita sua para ganhar bancos.',
      'Bancos montados. Decifre a inscrição na Gruta do Eco e sirva a infusão para estender o toldo.',
      'O pátio ganhou um toldo. Dos campos à gruta, o bairro já conhece suas receitas.'][kitchenTier(k)];
    body.replaceChildren();
    if(k.pot){
      const r=RECIPES.find(e=>e.id===k.pot),card=el('section');
      card.append(el('small','PANELA PRONTA'),el('h3',r.name),el('p','Partilhe com o bairro para registrar a receita, ou guarde três porções na sua bolsa.'));
      card.append(btn(k.served?'Servir ao bairro':'Inaugurar a mesa',()=>act('serve')));
      if(k.served)card.append(btn('Guardar 3 refeições',()=>act('pack')));
      body.append(card);return;
    }
    for(const r of RECIPES){
      if((r.id==='welcome')===Boolean(k.served))continue;
      const card=el('section'),known=canCook(k,r,echo),cost=Object.entries(r.inputs);
      const stock=cost.map(([key,n])=>TOWN_GOODS[key].label+': '+(w.stock[key]??0)+'/'+n).join(' · ');
      card.append(el('small',!known?'INSCRIÇÃO DESCONHECIDA':k.menu&r.bit?'NO CARDÁPIO':'RECEITA'),el('h3',r.name),el('p',r.detail));
      if(cost.length)card.append(el('small',stock));
      const prep=btn('Preparar '+r.name,()=>act('prepare',r.id));prep.disabled=!known||cost.some(([key,n])=>(w.stock[key]??0)<n);
      card.append(prep);body.append(card);
    }
  }
  dlg.addEventListener('close',()=>{game.safeZoneOpen=false;game.input.reset();game.lastTick=performance.now();game.syncLook();game.updateInteractionTarget();game.ui.update(game,true);game.canvas.focus();});
  return {open(){
    if(dlg.open||!near()||game.safeZoneOpen||game.paused)return false;
    notice.textContent='';render();game.safeZoneOpen=true;game.input.reset();game.syncLook();dlg.showModal();close.focus();return true;
  }};
}
