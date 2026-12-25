import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AERIAL_SURVEY_SITES,aerialSurveyProgress,advanceAerialSurvey,beginAerialSurvey,normalizeAerialSurvey,finishAerialSurvey} from '../src/world/AerialSurvey.js';
import {AIRSPACE,ROOST,FLIGHT_MARKS,eagleAction,tickFlight} from '../src/world/SunsetFlight.js';
import {surfaceElevation} from '../src/world/Volcano.js';
import {TOWN_WALLET_KEY} from '../src/world/TownLife.js';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const create=(wallet={coins:32,stock:{}})=>{
  const values=new Map(),store={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  const g={state:'playing',villageActive:true,player:{classId:'ranger',x:ROOST.x*50,y:ROOST.z*50},town:{wallet},worldTime:0,gaze:{yaw:0,pitch:0},interactionMessageTime:0,ui:{update(){},closeInfo(){}},syncLook(){},updateInteractionTarget(){},input:{held:new Set(),v:{x:0,y:0},reset(){this.v={x:0,y:0};this.held.clear()},consumeKey:()=>false,vector(){return this.v}}};
  return {g,store};
};
function launch(g,store){assert.ok(eagleAction(g,store));for(let i=0;i<100&&g.eagleFlight.phase==='launch';i++)tickFlight(g,.04,store);assert.equal(g.eagleFlight.phase,'cruise');}
function survey(g,store,index){
  const s=AERIAL_SURVEY_SITES[index],f=g.eagleFlight,bit=1<<index;
  for(let i=0;i<1200&&!(f.surveyMask&bit);i++){
    const dx=s.x-f.x,dz=s.z-f.z,err=wrap(Math.atan2(dx,dz)-f.yaw);
    g.input.v={x:Math.max(-1,Math.min(1,-err*3)),y:Math.abs(err)<.35&&Math.hypot(dx,dz)>1.4?-.8:0};
    const dh=s.height-f.height;g.input.held=new Set(Math.abs(dh)>.3?[dh>0?'Space':'ShiftLeft']:[]);
    tickFlight(g,.04,store);
  }
  assert.ok(f.surveyMask&bit,s.name);
}
function land(g,store){
  const {homeX,homeY}=g.eagleFlight;
  assert.ok(eagleAction(g,store));
  for(let i=0;i<500&&g.eagleFlight;i++)tickFlight(g,.04,store);
  assert.equal(g.eagleFlight,null);assert.deepEqual([g.player.x,g.player.y],[homeX,homeY]);
}
test('three authored sky targets clear the finite airspace and training rings',()=>{
  for(const s of AERIAL_SURVEY_SITES){
    assert.ok(s.x-2.8>AIRSPACE.left&&s.x+2.8<AIRSPACE.right&&s.z-2.8>AIRSPACE.top&&s.z+2.8<AIRSPACE.bottom);
    assert.ok(s.height>=AIRSPACE.minHeight&&s.height<=AIRSPACE.maxHeight);
    assert.ok(Number.isFinite(surfaceElevation(s.x,s.z)));
    assert.ok(FLIGHT_MARKS.every(m=>Math.hypot(s.x-m.x,s.z-m.z)>5.6||Math.abs(s.height-m.height)>5.6));
  }
});
test('aerial observations need altitude, position, low speed and uninterrupted cruise hover',()=>{
  const s=AERIAL_SURVEY_SITES[0], f={...beginAerialSurvey({coins:32}),phase:'cruise',x:s.x,z:s.z,height:s.height+3,speed:0};
  const wait=seconds=>{for(let i=0;i<seconds*20;i++)advanceAerialSurvey(f,.05);};
  wait(2);assert.equal(f.surveyMask,0);f.height=s.height;f.x+=4;wait(2);assert.equal(f.surveyMask,0);
  f.x=s.x;f.speed=7;wait(2);assert.equal(f.surveyMask,0);f.speed=0;f.phase='return';wait(2);assert.equal(f.surveyMask,0);
  f.phase='cruise';wait(.6);f.x+=4;wait(.1);f.x=s.x;wait(.6);assert.equal(f.surveyMask,0);wait(.6);assert.equal(f.surveyMask,1);wait(2);assert.equal(f.surveyMask,1);
});
test('real arcade inputs can complete the three surveys across multiple trips, land safely and save chart coins only once',()=>{
  const {g,store}=create();launch(g,store);survey(g,store,1);
  assert.equal(g.town.wallet.coins,32);assert.equal(store.getItem(TOWN_WALLET_KEY),undefined);
  land(g,store);assert.equal(g.town.wallet.aerialSurvey.mask,2);
  const loaded=JSON.parse(store.getItem(TOWN_WALLET_KEY));assert.deepEqual(normalizeAerialSurvey(loaded.aerialSurvey),{version:1,mask:2,completed:false});
  const {g:next,store:second}=create(loaded);launch(next,second);assert.equal(next.eagleFlight.surveyMask,2);survey(next,second,2);survey(next,second,0);
  assert.equal(aerialSurveyProgress(next.town.wallet,next.eagleFlight).pending,true);assert.equal(next.town.wallet.coins,32);
  land(next,second);assert.equal(next.town.wallet.coins,48);assert.equal(aerialSurveyProgress(next.town.wallet).completed,true);
  launch(next,second);assert.equal(next.eagleFlight.surveyEnabled,false);land(next,second);assert.equal(next.town.wallet.coins,48);
});
test('failed save leaves ledger untouched and unknown schema is not replaced',()=>{
  const wallet={coins:32},f={...beginAerialSurvey(wallet),surveyMask:7};
  assert.deepEqual(finishAerialSurvey(wallet,f,()=>false),{saved:false,completed:false,count:0});
  assert.deepEqual(wallet,{coins:32});
  const future={coins:32,aerialSurvey:{version:2,mask:7}};assert.equal(finishAerialSurvey(future,f,()=>{throw Error('not reached') }),null);
});
