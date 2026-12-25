// Coordinates in metres; only room.actor uses the engine's 50 units/metre.
export const SEA_ID='mar-das-tres-mares',SEA_NAME='Mar das Três Marés',SEA_LIMIT=43;
export const FERRY={x:29.1*50,y:8*50,range:96};
export const ISLES=[
  {id:'porto',name:'Porto da Vigia',x:0,z:23,r:8,side:-1,fish:'sardinha',species:'Sardinha de prata',animal:'Gaivota-do-cais',colour:'#89b973',lore:'As gaivotas acompanham cardumes no estuário.'},
  {id:'coral',name:'Atol das Conchas',x:-22,z:-10,r:7,side:1,fish:'budião',species:'Budião-coral',animal:'Caranguejo-coral',colour:'#9cd9ae',lore:'Os caranguejos deixam pequenos caminhos entre conchas e raízes.'},
  {id:'farol',name:'Ilha do Farol Partido',x:20,z:-22,r:7.8,side:1,fish:'garoupa',species:'Garoupa de ardósia',animal:'Foca-cinzenta',colour:'#92a6a4',lore:'As focas descansam nas plataformas de ardósia sob o farol.'},
];
const U=50,TAU=Math.PI*2,KEY='cronicas_eter_carta_nautica_v1';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
export const berth=i=>({x:i.x,z:i.z+i.side*(i.r+4.1)});
export const pierEnd=i=>({x:i.x,z:i.z+i.side*(i.r+2.25)});
export const notePoint=i=>({x:i.x-2.6,z:i.z+i.side*.6});
export const landing=i=>({x:i.x,z:i.z+i.side*(i.r+1.85)});
export const shoreRadius=(i,a)=>i.r*(1+.042*Math.sin(3*a)+.04*Math.cos(5*a));
export function landRadius(i,x,z){return Math.hypot(x-i.x,z-i.z)/shoreRadius(i,Math.atan2(z-i.z,x-i.x));}
const inPier=(i,x,z,pad=0)=>Math.abs(x-i.x)<=.86+pad&&(z-i.z)*i.side>=i.r*.65-pad&&(z-i.z)*i.side<=i.r+2.38+pad;
export function footOK(i,x,z){
  if(i.id==='porto'&&Math.abs(x-(i.x+.5))<1.91&&Math.abs(z-(i.z+1))<1.28)return false;
  if(i.id==='farol'&&Math.hypot(x-(i.x+.65),z-(i.z-1))<1.46)return false;
  return landRadius(i,x,z)<.94||inPier(i,x,z,-.12);
}
export function boatOK(x,z){return Math.abs(x)<SEA_LIMIT&&Math.abs(z)<SEA_LIMIT&&ISLES.every(i=>landRadius(i,x,z)>1.13&&!inPier(i,x,z,.82));}
export const habitat=(x,z)=>ISLES.reduce((a,b)=>Math.hypot(x-a.x,z-a.z)<=Math.hypot(x-b.x,z-b.z)?a:b);
export function groundAt(i,x,z){if(!i)return .49;const d=landRadius(i,x,z);
  if(inPier(i,x,z)&&d>.64)return .48;
  return d<.65?.67:d>.99?.03:.03+.64*(.99-d)/.34;
}
const empty=()=>({fish:[],notes:[],secret:false});
const clean=(a,valid)=>Array.isArray(a)?[...new Set(a.filter(v=>valid.includes(v)))]:[];
function unpack(raw){return {fish:clean(raw?.fish,ISLES.map(i=>i.fish)),notes:clean(raw?.notes,ISLES.map(i=>i.id)),secret:raw?.secret===true};}
function storageRef(storage){try{return storage??globalThis.localStorage;}catch{return null;}}
export function readSeaBook(storage){try{const raw=JSON.parse(storageRef(storage)?.getItem(KEY)||'null');return raw?.v===1?unpack(raw):empty();}catch{return empty();}}
export function recordSea(book,type,id,storage){
  if(type==='fish'&&ISLES.some(i=>i.fish===id)&&!book.fish.includes(id))book.fish.push(id);
  else if(type==='notes'&&ISLES.some(i=>i.id===id)&&!book.notes.includes(id))book.notes.push(id);
  else if(type==='secret'&&!book.secret&&book.fish.length>=2)book.secret=true;
  else return false;
  try{const s=storageRef(storage),old=JSON.parse(s?.getItem(KEY)||'null');
    if(!old||old.v===1){const previous=unpack(old);
      s?.setItem(KEY,JSON.stringify({v:1,fish:[...new Set([...previous.fish,...book.fish])],notes:[...new Set([...previous.notes,...book.notes])],secret:previous.secret||book.secret}));}
  }catch{}return true;
}
export const seaXPDiscoveries=book=>book.notes.length+book.fish.length+(book.secret?1:0);
export function newSeaRoom(book=readSeaBook()){
  const i=ISLES[0],p=landing(i);
  return {id:SEA_ID,time:0,hintUntil:8,actor:{x:p.x*U,y:p.z*U,vx:0,vy:0,facing:-Math.PI/2},boat:{...berth(i),yaw:0,speed:0},ashore:i.id,cast:null,book};
}
const pos=r=>({x:r.actor.x/U,z:r.actor.y/U});
const actorAt=(r,p)=>Object.assign(r.actor,{x:p.x*U,y:p.z*U,vx:0,vy:0});
export function tickSea(r,dt,stick,walk){
  dt=clamp(dt,0,.12);const p=pos(r),b=r.boat;let turn=0,x=p.x,z=p.z;
  if(r.cast){r.cast.age+=dt;if(r.cast.age>r.cast.end+.6){r.cast=null;return {miss:true,turn:0};}return {turn:0};}
  if(!r.ashore){
    turn=stick.x*dt*1.32;b.yaw=(b.yaw+turn+TAU)%TAU;
    const target=-stick.y*(stick.y>0?2.8:7.2);b.speed+=(target-b.speed)*(1-Math.exp(-dt*(target===0?4:2)));
    const nx=x+Math.sin(b.yaw)*b.speed*dt,nz=z-Math.cos(b.yaw)*b.speed*dt;
    if(boatOK(nx,nz)){x=nx;z=nz;}else b.speed=0;
    b.x=x;b.z=z;
  }else{
    const i=ISLES.find(i=>i.id===r.ashore),nx=x+walk.x*3.4*dt,nz=z+walk.y*3.4*dt;
    if(footOK(i,nx,z))x=nx;if(footOK(i,x,nz))z=nz;
  }
  r.actor.vx=(x-p.x)*U/Math.max(.001,dt);r.actor.vy=(z-p.z)*U/Math.max(.001,dt);
  r.actor.x=x*U;r.actor.y=z*U;return {turn};
}
export function seaTarget(r){
  const p=pos(r),b=r.boat,i=ISLES.find(i=>i.id===r.ashore);
  const target=(key,label)=>({kind:'sea',key,label:'E · '+label});
  if(i){
    if(dist(p,pierEnd(i))<2)return target('board','Assumir o leme');
    if(i===ISLES[0]&&dist(p,{x:3.1,z:i.z-2})<2.1)return target('home',r.cityFerryReturn?'Voltar ao Novo Santuário':'Voltar ao Vale');
    if(dist(p,notePoint(i))<2.2)return target('study',i===ISLES[2]?'Ler as pedras do farol':'Observar: '+i.animal);
    return null;
  }
  if(r.cast)return target('reel',r.cast.age<r.cast.start?'Aguardar a boia…':'Recolher a linha');
  if(Math.abs(b.speed)<2){const dock=ISLES.find(j=>dist(p,berth(j))<3.5);
    if(dock)return target('land','Atracar: '+dock.name);}
  return Math.abs(b.speed)<1.2?target('cast','Lançar a linha'):null;
}
export function seaAction(r,key,rng=Math.random,storage){
  const current=seaTarget(r);if(current?.key!==key)return null;
  const p=pos(r),b=r.boat,where=habitat(p.x,p.z);
  switch(key){
  case 'home':return {leave:true};
  case 'board':{
    const i=ISLES.find(i=>i.id===r.ashore);Object.assign(b,berth(i),{speed:0,yaw:i.side<0?0:Math.PI});actorAt(r,b);r.ashore=null;
    return {yaw:b.yaw,text:'Você está no leme. Frente e ré movem; esquerda e direita viram. Pare longe do cais para pescar.'};}
  case 'land':{const i=ISLES.find(i=>dist(p,berth(i))<3.5);if(!i)return null;
    Object.assign(b,berth(i),{speed:0});r.ashore=i.id;actorAt(r,landing(i));return {yaw:i.side<0?Math.PI:0,text:i.name+' · Desembarque. Explore a ilha a pé.'};}
  case 'study':{
    recordSea(r.book,'notes',where.id,storage);let text=where.animal+' · '+where.lore;
    if(where===ISLES[2]){if(r.book.fish.length<2)text+=' A inscrição pede o desenho de dois peixes diferentes.';
      else{recordSea(r.book,'secret',null,storage);text+=' A carta revela o nome esquecido do farol: A Terceira Maré.';}}
    return {text};}
  case 'cast':{const start=1.2+clamp(rng(),0,1)*1.4;b.speed=0;r.actor.vx=r.actor.vy=0;r.cast={age:0,start,end:start+.92,species:where};return {text:'Observe a boia. Quando ela mergulhar, recolha a linha!'};}
  case 'reel':{const c=r.cast;r.cast=null;
    if(c.age<c.start||c.age>c.end)return {text:'A linha voltou vazia. Espere a boia mergulhar e tente de novo.'};
    const first=recordSea(r.book,'fish',c.species.fish,storage);
    return {text:c.species.species+(first?' registrada na carta!':' já consta na carta.')+' Você a devolveu ao mar.'};}
  }
}
