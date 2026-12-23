import test from 'node:test';
import assert from 'node:assert/strict';
import {appendMarketProp} from '../src/render/three/assets/feira/MarketProps.js';

test('the three Blender props are distinct, bounded, and share the scenery draw batch',()=>{
 const samples=[];
 for (const name of ['Poco','Hortalicas','Herbolaria']){
  const dst=[[],[],[]];appendMarketProp(dst,name,0,0,0);
  const [p,n,c]=dst;
  assert.equal(p.length,n.length);assert.equal(c.length,p.length);assert.equal(p.length%9,0);
  assert.ok(p.every(Number.isFinite)&&c.every(v=>v>=0&&v<=1));
  const heights=p.filter((_,i)=>i%3===1), x=p.filter((_,i)=>i%3===0);
  assert.ok(Math.min(...heights)>=-.005);
  const top=Math.max(...heights);
  if(name==='Poco')assert.ok(top>2.22&&top<2.26);
  else{
    assert.ok(top>2.38&&top<2.51);
    // Front hem, not the peak: its lowest scallop must clear a standing shopper.
    const hem=[];for(let i=0;i<p.length;i+=3)if(p[i+2]>.63&&Math.abs(p[i])<.70)hem.push(p[i+1]);
    assert.ok(hem.length&&Math.min(...hem)>1.99&&Math.min(...hem)<2.10);
  }
  assert.ok(Math.max(...x)<1.06&&Math.min(...x)>-1.06);
  for(let i=0;i<n.length;i+=3)assert.ok(Math.abs(Math.hypot(n[i],n[i+1],n[i+2])-1)<1e-5);
  samples.push(p.length/9);
  const moved=[[],[],[]];appendMarketProp(moved,name,2,.25,-3);
  assert.deepEqual(moved[1],n);assert.deepEqual(moved[2],c);
  for(let i=0;i<p.length;i++)assert.equal(moved[0][i],p[i]+[2,.25,-3][i%3]);
 }
 assert.equal(new Set(samples).size,3);assert.ok(samples.reduce((a,b)=>a+b)<7100);
});
