// Quest progression only. Locations, movement and portal access never consult it.
import {NORTH_WELL} from './NorthDistrict.js';
export const STORY_TITLE='O mapa dos ausentes';
export const STORY_WELL=Object.freeze({x:NORTH_WELL.x*50,y:(NORTH_WELL.z+1.15)*50});
export const nearStoryWell=p=>Boolean(p)&&Math.hypot(p.x-STORY_WELL.x,p.y-STORY_WELL.y)<=68;
const planets=Object.freeze({selene:1,nimbo:2,ambar:4});
export const chapterTitles=['Um nome na bainha','A lista sob as cinzas','O preço da passagem'];
export const endings=Object.freeze({
  names:{label:'Bordar os nomes',text:'Gia estende o pano no poço. Pela primeira vez, Bento chama a irmã de Luzia em vez de “aquela que partiu”. O verso com as rotas fica sob o seu cuidado.',well:'No pano do poço: Luzia, Abel, Noemi. Abaixo de cada nome há espaço para quem se lembrar de outra pessoa.',gia:'“Hoje três famílias trouxeram linha da própria casa. Não precisei ensinar o ponto a nenhuma delas.”'},
  paths:{label:'Compartilhar as rotas',text:'Gia vira o pano e ensina o caminho. A primeira cópia vai para uma família que ainda espera alguém. Os nomes ficam bordados por dentro, para não entregar os viajantes a quem os procura.',well:'Um mapa no poço ensina a voltar: siga a abertura do templo até o círculo do vulcão. No verso, uma frase: ninguém atravessa sozinho.',gia:'“Cada viajante que sai leva um traço. Cada um que volta acrescenta uma dobra. Agora dá para achar o caminho sem pagar outro nome.”'}
});
const hints=[
 'Uma carta sem endereço veio costurada ao forro do seu mapa.',
 'Fale com Gia, a costureira do Bairro Norte. Se ela estiver dormindo, procure o bilhete preso ao poço da praça norte.',
 'Escolha uma pista: encontre a Gruta do Eco pelo Atlas do Novo Santuário e examine os cristais lá dentro, OU siga pela Trilha das Inscrições no Atlas e leia “Os que voltaram” nas Ruínas do Pico Sem Nome.',
 'Volte ao poço do Bairro Norte. O nome recuperado corresponde a uma linha do mapa.',
 'Procure a entrada da Cidade de Cinza no Atlas do Novo Santuário, ou a cratera da Estrela Caída no Vale antigo. Desça, atravesse a ponte e leia o Memorial da Cidade, na praça.',
 'Pelo portão sul, siga ao Vale antigo e suba a estrada do vulcão a noroeste. No centro da ponte, atravesse o feixe para o Templo do Firmamento.',
 'Volte ao círculo de retorno no templo, desça do vulcão e leve o mapa ao poço do Bairro Norte. Antes de voltar, você pode ouvir qualquer um dos três planetas.',
 'Abra o Diário. O tecido tem dois lados: falta decidir qual deles a vila verá.',
 'A carta chegou ao seu destino.'
];
const pages={
 gia:'Gia descostura um canto com a unha. “Não é assinatura”, diz. “É um ponto de volta. Você sempre deixava um desses para achar a gente de novo.” Na linha azul, seus dedos reconhecem um caminho que você não lembra de ter feito.',
 eco:'Uma gota bate no cristal. Em vez de eco, vem uma voz de criança: “Luzia”. Sua mão acrescenta uma curva ao mapa antes que você decida desenhá-la.',
 dao:'À luz de lado, a lacuna de “Os que voltaram” ganha contorno. Onde parecia faltar uma palavra, alguém raspou um nome: Luzia. Você reconhece as marcas da sua própria faca de cartógrafo.',
 well:'O nome encaixa na linha azul. As voltas junto ao poço não marcavam casas: contavam as pessoas que você trouxe de volta. Há uma linha a menos que no registro da Cidade de Cinza.',
 memorial:'O memorial preserva uma ordem com a sua letra: “Na volta, apaguem meu nome antes dos deles”. A cidade pagava cada travessia com a memória de alguém. Você traçou um desvio; quem retornou pelo desvio esqueceu uma pessoa diferente.',
 temple:'Sobre as nuvens, as três saídas desenham o mesmo ponto bordado por Gia. A última linha não marca outra órbita: aponta para casa. Você pode voltar agora; ninguém precisa pagar para que a passagem continue aberta.',
 home:'Gia deixa a agulha na borda do poço. “Os nomes de um lado; os caminhos do outro. Qual deles vamos mostrar para a vila?” Decida no Diário.',
 selene:'Em Selene, a linha azul do mapa desenha a letra de uma criança. Luzia também esteve aqui.',
 nimbo:'Em Nimbo, você ouve a última nota da canção que ensinava aos viajantes para não se perderem.',
 ambar:'Em Âmbar, uma marca escura no mapa revela que o calor, não a tinta, apagou as primeiras rotas.'
};
export function cleanStory(raw){
  if(raw?.version!==1||!Number.isInteger(raw.step)||raw.step<1||raw.step>8)return null;
  const step=raw.step,route=raw.route==='eco'||raw.route==='dao'?raw.route:null;
  if(step>=3&&!route||step===8&&!Object.hasOwn(endings,raw.ending))return null;
  return {version:1,step,route:step<3?null:route,second:step>=3&&raw.second===true,
    echoes:step>=6&&Number.isInteger(raw.echoes)&&raw.echoes>=0&&raw.echoes<=7?raw.echoes:0,ending:step===8?raw.ending:null};
}
export const storyState=w=>w?.quests?.mainStory??null;
export function startStory(w){
  if(!w||storyState(w))return false;
  (w.quests??={}).mainStory={version:1,step:1,route:null,second:false,echoes:0,ending:null};return true;
}
export const storyChapter=step=>step<=3?0:step<=5?1:2;
export const storyHint=step=>hints[step]??hints[0];
export function storyNotes(s){
  if(!s)return [];
  const a=[];if(s.step>=2)a.push(pages.gia);
  if(s.route)a.push(pages[s.route]);if(s.second)a.push(pages[s.route==='eco'?'dao':'eco']);
  if(s.step>=4)a.push(pages.well);if(s.step>=5)a.push(pages.memorial);
  if(s.step>=6)a.push(pages.temple);
  for(const [id,b] of Object.entries(planets))if(s.echoes&b)a.push(pages[id]);
  if(s.step>=7)a.push(pages.home);if(s.ending)a.push(endings[s.ending].text);
  return a;
}
// All rewards are applied in the same wallet transaction/record as the stage
// transition. Repeat interactions, reloads and ending double-clicks pay nothing.
export function storyEvent(w,event){
  const s=storyState(w);if(!s||s.step===8)return '';
  const bit=Object.hasOwn(planets,event)?planets[event]:0;
  if(bit&&s.step>=6&&!(s.echoes&bit)){s.echoes|=bit;return pages[event];}
  if((event==='eco'||event==='dao')&&s.step>=3&&s.route!==event&&!s.second){s.second=true;return pages[event];}
  const k=s.step;
  if(k===1&&(event==='gia'||event==='well')){s.step++;return event==='well'?'No bilhete, Gia desenhou o mesmo ponto do seu forro: “Você não assinava os mapas. Deixava esse nó para lembrar como voltar. Procure a pedra que ainda sabe seu caminho.”':pages.gia;}
  if(k===2&&(event==='eco'||event==='dao')){s.route=event;s.step++;return pages[event];}
  if(k===3&&event==='well'){if(!Number.isSafeInteger(w.coins+12))return '';w.coins+=12;s.step++;return pages.well+' +12 moedas da feira.';}
  if(k===4&&event==='memorial'){s.step++;return pages.memorial;}
  if(k===5&&event==='temple'){s.step++;return pages.temple;}
  if(k===6&&event==='well'){s.step++;return pages.home;}
  return '';
}
export function finishStory(w,ending){
  const s=storyState(w);
  if(s?.step!==7||!Object.hasOwn(endings,ending)||!Number.isSafeInteger(w.coins+32))return false;
  w.coins+=32;s.step=8;s.ending=ending;return true;
}
export function storyWellPrompt(s){
  return !s?null:({1:'Ler bilhete de Gia',3:'Comparar o mapa no poço',6:'Entregar o mapa a Gia',7:'Reler as palavras de Gia',8:'Ler o tecido da vila'})[s.step]??null;
}
