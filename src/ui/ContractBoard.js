import {BY_CONTRACT,optionalStamp} from '../world/ContractCatalog.js';
import {inTown,openBoard,boardAction,contractStepText} from '../world/ContractActions.js';
import {letterKey,payout} from '../world/TownContracts.js';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
export function contractBoard(g,refresh){
 openBoard(g);const b=g.town.wallet.contracts,local=inTown(g),root=el('section',null,'dispatch-book');
 root.setAttribute('aria-label','Correio do Vale');
 const title=el('h3','Correio do Vale');title.tabIndex=-1;title.dataset.questFocus='dispatch';
 const header=el('header');header.append(el('small','ATLAS / DESPACHOS'),title,el('p','Cartas dos moradores. Leve uma de cada vez; o prazo é seu.'));root.append(header);
 if(!b||b.v!==1){root.append(el('p','Não foi possível abrir o registro salvo. Suas missões da campanha continuam disponíveis.'));return root;}
 root.append(el('p','Edição '+(b.cycle+1)+' · renovada a cada 8 horas do relógio da aldeia.','dispatch-edition'));
 const msg=el('p','', 'dispatch-status');msg.setAttribute('role','status');root.append(msg);
 const button=(wrap,text,op,id)=>{
   const n=el('button',text,'quest-action');n.type='button';n.disabled=!local;n.dataset.dispatchAction=op;
   n.addEventListener('click',()=>{if(boardAction(g,op,id)){refresh('dispatch');}
     else{msg.textContent='Não foi possível registrar. Confira sua posição ou reabra o Diário para atualizar.';}});
   wrap.append(n);
 };
 if(!local)root.append(el('p','Você pode consultar a carta aqui. Para aceitar, devolver ou receber, retorne a pé ao Santuário.','dispatch-note'));
 if(b.active){
   const a=b.active,s=BY_CONTRACT.get(a.id),ready=a.step===s.steps.length,card=el('article',null,'dispatch-active');
   card.append(el('small',ready?'✦ SELO COMPLETO':'▣ EM SUA BOLSA'),el('h4',s.title),el('p',s.letter),el('small',s.author+' · '+payout(a)+' moedas'));
   const l=el('ol');s.steps.forEach((k,i)=>{const n=el('li',(i<a.step?'✓ ':i===a.step?'Agora: ':'Depois: ')+contractStepText(g,k));if(i===a.step)n.setAttribute('aria-current','step');l.append(n);});card.append(l);
   card.append(el('p',a.extraDone?'✓ Selo opcional guardado (+3 moedas).':'Desvio opcional · +3 moedas: '+contractStepText(g,optionalStamp(a)),'dispatch-note'));
   if(ready)button(card,'Receber '+payout(a)+' moedas','claim',letterKey(a));
   else {const cancel=el('details');cancel.append(el('summary','Não quero continuar esta carta'));cancel.append(el('p','Devolver libera a bolsa sem custo. Esta oferta não volta na mesma edição.'));button(cancel,'Confirmar devolução','cancel',letterKey(a));card.append(cancel);}
   root.append(card);
 }else{
   for(const [i,o] of b.offers.entries()){
    const s=BY_CONTRACT.get(o.id),spent=!!(b.used&(1<<i)),d=el('details',null,'dispatch-letter'),sum=el('summary');
    sum.append(el('small',s.kind+(o.need?' · pedido urgente':'')),el('strong',s.title),el('span',spent?'Encerrada':payout(o)+' moedas'));d.append(sum);
    d.append(el('p',s.letter),el('small','Assinada por '+s.author));
    if(!spent){d.append(el('p','Primeira pista: '+contractStepText(g,s.steps[0])));button(d,'Aceitar carta','accept',letterKey({cycle:b.cycle,id:o.id}));}root.append(d);
   }
 }
 if(b.last){const s=BY_CONTRACT.get(b.last.id),r=el('details',null,'dispatch-receipt');r.append(el('summary','Último recibo · '+s.title),el('p',s.ending),el('small','Pagamento registrado: '+payout(b.last)+' moedas.'));root.append(r);}
 return root;
}
