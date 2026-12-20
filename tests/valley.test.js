import test from 'node:test';
import assert from 'node:assert/strict';
import {CAVE_ID,ABANDONED_ID,caveWalkable} from '../src/world/Cave.js';
import {VALLEY_SITES,riverX,moveAtValleySurface,applyValleyAction,valleyTarget,moveInRuin,loadValley,saveValley,CAVE_SHORTCUT} from '../src/world/Valley.js';

const at=(x,z)=>({x:x*50,y:z*50});
test('river only crosses at the bridge and the ford within its banks',()=>{
  for(const z of [0,34,10,28,47]){
    const x=riverX(z),west=at(x-6,z),east=at(x+6,z);
    const a=moveAtValleySurface(west,east,16),b=moveAtValleySurface(east,west,16);
    assert.equal(a.x>x*50,z===0||z===34);
    assert.equal(b.x<x*50,z===0||z===34);
  }
});
test('all ruin divisions stay closed until their own puzzle and open along the central corridor',()=>{
  const st=loadValley();
  for(const id of Object.keys(VALLEY_SITES)){
    const start=at(0,7);
    assert.ok(moveInRuin(id,st,start,0,-850,16).y>-5*50);
  }
  applyValleyAction(st,'abbey');applyValleyAction(st,'cistern');
  for(const id of ['abbey','cistern'])assert.ok(moveInRuin(id,st,at(0,7),0,-850,16).y< -8*50);
  assert.ok(moveInRuin('abbey',st,at(4,7),0,-850,16).y>-5*50);
  assert.ok(moveInRuin('estelas',st,at(1.1,7),0,-850,16).y>-5*50);
});
test('valley route graph only advertises shortcuts after unlocked and allows both directions',()=>{
  const s=loadValley();
  assert.equal(valleyTarget(CAVE_ID,CAVE_SHORTCUT,s),null);
  assert.ok(caveWalkable(CAVE_SHORTCUT.x,CAVE_SHORTCUT.y,16));
  assert.equal(valleyTarget('abbey',at(0,-3.7),s).id,'abbey');
  applyValleyAction(s,'abbey');
  assert.equal(valleyTarget('abbey',at(0,-12),s).to,CAVE_ID);
  assert.equal(valleyTarget(CAVE_ID,CAVE_SHORTCUT,s).to,'abbey');
  assert.equal(valleyTarget('cistern',at(2.7,-3),s).id,'cistern');
  applyValleyAction(s,'cistern');
  const result=valleyTarget('cistern',at(-3.8,-12),s);
  assert.equal(result.to,ABANDONED_ID);
  assert.equal(valleyTarget(ABANDONED_ID,result.point,s).to,'cistern');
});
test('runes require sol -> estrela -> lua; clues and partial progress do not unlock the gate',()=>{
  const s=loadValley();
  assert.equal(valleyTarget('estelas',at(0,4),s).id,'clue');
  applyValleyAction(s,'sol');applyValleyAction(s,'lua');applyValleyAction(s,'estrela');assert.equal(s.estelas,false);
  assert.equal(valleyTarget('estelas',at(0,-12),s),null);
  for(const key of ['sol','estrela','lua'])applyValleyAction(s,key);
  assert.equal(valleyTarget('estelas',at(0,-12),s).to,'cistern');
  applyValleyAction(s,'cistern');
  assert.equal(valleyTarget('cistern',at(3.8,-12),s).to,'estelas');
  assert.ok(moveInRuin('estelas',s,at(1.14,7),0,-850,16).y<-8*50);
});
test('only discovered shortcuts persist, corrupted saves and blocked storage stay safe',()=>{
  let raw='';
  const io={setItem(_,v){raw=v;},getItem(){return raw;}};
  const s=loadValley(io);
  applyValleyAction(s,'abbey');applyValleyAction(s,'sol');saveValley(s,io);
  assert.deepEqual(loadValley(io),{abbey:true,cistern:false,estelas:false,sequence:[]});
  raw='bad';assert.equal(loadValley(io).abbey,false);
  raw='null';assert.equal(loadValley(io).abbey,false);
});

test('ruin arch leaves a passage but adjacent masonry is solid',()=>{
  for(const site of Object.values(VALLEY_SITES)){
    const x=site.x/50,z=site.y/50;
    const middle=moveAtValleySurface(at(x,z+4),at(x,z-1),16);
    const wall=moveAtValleySurface(at(x+1.22,z+4),at(x+1.22,z-1),16);
    assert.ok(middle.y/50<z-.5,site.id);
    assert.ok(wall.y/50>z+.65,site.id);
  }
});
