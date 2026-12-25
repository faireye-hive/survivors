import {TOWN_GOODS,marketOpen,townPrice,townTime,tradeTownGood,townService} from '../world/TownEconomy.js';
import {findTownResident,saveTownWallet} from '../world/TownLife.js';
import {availableForSale,gearRank} from '../data/equipment.js';
const reasons={refined:'A última peça aprimorada está vinculada à mochila.',equipped:'Retire o equipamento na mochila para vender esta unidade.',closed:'Está fechado agora.',stock:'Não há estoque suficiente.',gold:'Não há moedas suficientes para fechar a troca.',capacity:'Não há espaço no estoque.',already:'Você já teve uma aula hoje.',healthy:'Você já está com a vida cheia.',invalid:'Essa ação não está disponível.'};
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
const button=(text,fn,disabled=false)=>Object.assign(node('button',text),{type:'button',onclick:fn,disabled});
export function createTownMarket(game){
  const dialog=node('dialog'),heading=node('h2'),note=node('p'),notice=node('p'),list=node('div');
  dialog.id='town-market';dialog.className='town-market panel';heading.id='town-market-heading';
  dialog.setAttribute('aria-labelledby',heading.id);notice.setAttribute('role','status');list.className='town-market-list';
  const close=button('Fechar',()=>dialog.close());close.className='ghost-button';
  const head=node('header');head.append(heading,close);dialog.append(head,note,notice,list);document.body.append(dialog);
  let person;
  const near=id=>game.nearbyTownResident?game.nearbyTownResident(id):findTownResident(game.town,id,game.player);
  dialog.addEventListener('close',()=>{
    game.safeZoneOpen=false;game.lastTick=performance.now();game.input.reset();
    game.syncLook();game.updateInteractionTarget();game.ui.update(game,true);game.canvas.focus();
  });
  function render(){
    const life=game.town,e=life.economy,w=life.wallet,t=townTime(e);
    const time=[t.hour,t.minute].map(v=>String(v).padStart(2,'0')).join(':');
    heading.textContent=person.id==='lia'?'Feira do Santuário':person.name+' · '+person.title;
    note.textContent='Dia '+t.day+' · '+time+' · '+w.coins+' moedas da feira';
    list.replaceChildren();
    if(person.id==='lia'){
      if(!marketOpen(e)){list.append(node('p','A feira abre das 07:00 às 20:00.'));return;}
      if(e.onsite&&e.onsite.lia!=='market'){list.append(node('p','Lia ainda não está na banca. Volte quando ela chegar.'));return;}
      for(const [id,good] of Object.entries(TOWN_GOODS)){
        const p=townPrice(e,id),n=e.market.stock[id],held=w.stock[id]??0,row=node('section');
        row.className='town-market-row';
        const label=node('strong',good.label);label.append(node('small',n+' na feira · '+held+' na bolsa'+(availableForSale(w,id)<held?(gearRank(id,w.gearRanks)>0?' · 1 aprimorado':' · 1 em uso'):'')));
        const change=side=>{
          if(!near('lia'))return;
          const r=tradeTownGood(e,w,{side,good:id,quantity:1});
          const mission=r.ok?(game.missionEvent?.('fair:'+side)??''):'';
          if(r.ok&&!mission)saveTownWallet(w);
          notice.textContent=r.ok?(side==='buy'?'Comprou: ':'Vendeu: ')+good.label+'.'+mission:reasons[r.reason];render();
        };
        row.append(label,button('Comprar · '+p.buy,()=>change('buy'),!n||w.coins<p.buy),
          button('Vender · '+p.sell,()=>change('sell'),availableForSale(w,id)<1));list.append(row);
      }
      return;
    }
    const healing=person.id==='nara',teaching=person.id==='mara';
    if(healing||teaching){
      list.append(button(healing?'Receber tratamento · 10':'Aprender técnicas de campo · 14',()=>{
        if(!near(person.id))return;
        w.hp=game.player.hp;w.maxHp=game.player.maxHp;
        const r=townService(e,w,person.id);
        if(r.ok){
          game.player.hp=w.hp;
          // The lesson also applies immediately; normal advancement processes XP next frame.
          if(teaching)game.player.xp+=12;
          saveTownWallet(w);
        }
        notice.textContent=r.ok?(healing?'Tratamento concluído.':'Lição concluída. +12 XP.'):reasons[r.reason];render();
      }));
    }
    list.append(node('p',person.label));
  }
  return {open(resident){
    if(dialog.open||game.safeZoneOpen||!near(resident.id))return false;
    person=resident;notice.textContent='';render();game.safeZoneOpen=true;
    game.input.reset();game.syncLook();dialog.showModal();close.focus();return true;
  }};
}
