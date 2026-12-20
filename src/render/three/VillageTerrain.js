import * as T from 'three';
import {villageElevation} from '../../world/VillageElevation.js';
import {villagePathCoverage} from './VillageScenery.js';

const X0=-28,X1=32,Z0=-24,Z1=22;
// Denser only across the Mirante corridors, so the path's analytic height and
// the rasterized hillside stay near each other without an overly large mesh.
function axis(start,end,fineStart,fineEnd,coreStart,coreEnd){
  const result=[];
  for(let at=start;at<=end;){
    result.push(at);
    at+=at>=coreStart&&at<coreEnd?.125:at>=fineStart&&at<fineEnd?.25:.50;
  }
  return result;
}
const XS=axis(X0,X1,3,16,7.5,10.5),ZS=axis(Z0,Z1,-14,1,-10.75,-7.25);
const GRID_X=XS.length-1,GRID_Z=ZS.length-1;
const c=(v)=>new T.Color(v);
const MOSS=c('#718753'),SUN_GRASS=c('#9a9b51'),DARK_GRASS=c('#526b40'),SOIL=c('#a27e57');
const ROCK=c('#856f70'),ROCK_LIGHT=c('#b29a83'),STONE_MOSS=c('#74834b');
const LEGACY_GROVE=c('#334d3f'),LEGACY_MEADOW=c('#5a7250');
const HILL={x:7,z:-9.36};
const RAMP=[[11.9,.1],[12.65,-2.8],[11.6,-5.7],[9.65,-7.6],[7.6,-9.35]];
const FADE=4.5;
const fract=x=>x-Math.floor(x);
const smooth=(a,b,v)=>{const t=T.MathUtils.clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
const hash=(x,z,seed=0)=>fract(Math.sin(x*117.71+z*57.83+seed*32.49)*40903.821);
function noise(x,z,seed=0){
  const a=Math.floor(x),b=Math.floor(z),tx=smooth(0,1,x-a),tz=smooth(0,1,z-b);
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(a,b,seed),hash(a+1,b,seed),tx),
    T.MathUtils.lerp(hash(a,b+1,seed),hash(a+1,b+1,seed),tx),tz);
}
const edgeFade=(x,z)=>smooth(0,FADE,Math.min(x-X0,X1-x,z-Z0,Z1-z));
function rampDist(x,z){
  let d2=Infinity;
  for(let i=1;i<RAMP.length;i++){
    const [a,b]=RAMP[i-1],[c,d]=RAMP[i],u=c-a,v=d-b;
    const t=T.MathUtils.clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1);
    d2=Math.min(d2,(x-a-u*t)**2+(z-b-v*t)**2);
  }
  return Math.sqrt(d2);
}
function surface(x,z){
  const h=villageElevation(x,z);
  const d=.16;
  const dx=(villageElevation(x+d,z)-villageElevation(x-d,z))/(2*d);
  const dz=(villageElevation(x,z+d)-villageElevation(x,z-d))/(2*d);
  const slope=Math.hypot(dx,dz);
  const nearHill=Math.hypot((x-HILL.x)/4.9,(z-HILL.z)/4.2)<1.22;
  const ramp=rampDist(x,z);
  const exposure=smooth(nearHill?.25:.23,nearHill?.70:.45,slope);
  return {h,slope,nearHill,ramp,exposure};
}
function soilColor(x,z,p,f,target,rock){
  const n=noise(x*.51,z*.51,1);
  const wide=noise(x*.13,z*.13,2);
  const grain=noise(x*1.84,z*1.84,8);
  const honey=smooth(.17,.78,wide*.57+n*.43);
  target.copy(MOSS).lerp(DARK_GRASS,.42*(1-honey)).lerp(SUN_GRASS,honey*.70);
  // Sparse, broad stains underneath the grass break up the large flat patches.
  target.lerp(SOIL,smooth(.59,.92,.54*n+.29*wide+.17*grain)*.36);
  const pathFactor=Math.max(villagePathCoverage(x,z),p.nearHill||z<-.35?1-smooth(.44,.76,p.ramp):0);
  if(p.nearHill){
    const band=Math.sin((p.h+noise(x*1.2,z*1.4,9)*.16)*22.8);
    const freckles=noise(x*2.12,z*2.12,12);
    rock.copy(ROCK).lerp(ROCK_LIGHT,.32+band*.19+freckles*.27);
    rock.lerp(STONE_MOSS,smooth(.73,.90,n)*.45);
    target.lerp(rock,p.exposure*(1-pathFactor*.87));
  } else if(p.h>.06){
    target.lerp(SOIL,p.exposure*.60);
  }
  target.lerp(SOIL,pathFactor*.72);
  target.multiplyScalar(.91+grain*.13+n*.05);
  if(f<1){
    rock.copy(LEGACY_MEADOW).lerp(LEGACY_GROVE,smooth(.19,.79,wide)*.65);
    rock.multiplyScalar(.91+n*.20);
    target.lerp(rock,1-f);
  }
}
function mark(mesh){
  mesh.userData.ownGeometry=true;mesh.userData.ownMaterial=true;return mesh;
}
function createSurface(){
  const pos=[],col=[],indices=[],target=new T.Color(),rock=new T.Color();
  for(let j=0;j<=GRID_Z;j++)for(let i=0;i<=GRID_X;i++){
    const inner=i>0&&i<GRID_X&&j>0&&j<GRID_Z;
    const x=XS[i]+(inner?(hash(i,j,14)-.5)*(XS[i+1]-XS[i])*.28:0);
    const z=ZS[j]+(inner?(hash(i,j,15)-.5)*(ZS[j+1]-ZS[j])*.28:0);
    const p=surface(x,z),fade=edgeFade(x,z);
    // Sink the very edge below the original continuing world. Interior is 1cm
    // below the gameplay height so feet and plots meet the relief without flicker.
    pos.push(x,p.h-.010-(1-fade)*.040,z);
    soilColor(x,z,p,fade,target,rock);col.push(target.r,target.g,target.b);
    if(i===GRID_X||j===GRID_Z)continue;
    const a=j*(GRID_X+1)+i,b=a+1,d=a+GRID_X+1,e=d+1;
    if((i+j)%2)indices.push(a,d,b,b,d,e);
    else indices.push(a,d,e,a,e,b);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  const mesh=mark(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0})));
  mesh.name='Chão do Santuário · relevo';mesh.receiveShadow=true;mesh.castShadow=false;return mesh;
}
function occupied(x,z){
  // Keep placeable fields, the plaza, the workshop and the open doors clear.
  if(x>-9.35&&x<-2.40&&z>1.4&&z<5.9)return true;
  if(x>-9.0&&x<5.6&&z>-6.75&&z<-.05)return true;
  if(x>-2.45&&x<12.8&&Math.abs(z-.2)<1.65)return true;
  if(Math.abs(x-1.5)<1.45&&z>0&&z<11)return true;
  if(Math.abs(x-14.1)<2.7&&Math.abs(z-3.6)<2.0)return true;
  if(Math.abs(x-7)<2.15&&Math.abs(z+9.36)<1.48)return true;
  if(Math.abs(x-11)<.62||Math.abs(x+11)<.62||Math.abs(Math.abs(z)-7)<.62)return true;
  return false;
}
const TUFTS=[c('#79874a'),c('#687d43'),c('#8c954b'),c('#687f52')];
const CHIPS=[c('#92816f'),c('#a08b75'),c('#77676a'),c('#a49a83')];
function createDetails(){
  const positions=[],colors=[];
  const colorPush=co=>colors.push(co.r,co.g,co.b);
  const tri=(a,b,c,co)=>{positions.push(...a,...b,...c);colorPush(co);colorPush(co);colorPush(co);};
  const chip=new T.IcosahedronGeometry(.5,0),attr=chip.attributes.position;
  for(let i=0;i<420;i++){
    const x=-21+hash(i,1,21)*44,z=-17+hash(i,2,23)*32;
    const p=surface(x,z);
    if(occupied(x,z)||villagePathCoverage(x,z)>.20||p.ramp<.77||hash(i,3,24)>.62)continue;
    const h=p.h-.022;
    if((p.nearHill&&p.exposure>.23)||hash(i,4,21)>.83){
      const w=.18+.29*hash(i,8,24),hh=.08+.15*hash(i,7,17),d=w*.80,a=hash(i,9,14)*Math.PI;
      const sn=Math.sin(a),cs=Math.cos(a),co=CHIPS[i%CHIPS.length];
      for(let j=0;j<attr.count;j+=3){
        const v=k=>{const u=attr.getX(k)*w,v=attr.getZ(k)*d;return [x+u*cs-v*sn,h+hh*.18+attr.getY(k)*hh,z+u*sn+v*cs];};
        tri(v(j),v(j+1),v(j+2),co);
      }
      continue;
    }
    if(p.slope>.50)continue;
    const co=TUFTS[i%TUFTS.length];
    for(let k=0;k<4;k++){
      const a=k*1.55+hash(i,k,32),sn=Math.sin(a),cs=Math.cos(a);
      const r=.06+.07*hash(i,k,39),hh=.09+.14*hash(i,k,41);
      tri([x+cs*.025,h,z-sn*.025],[x-cs*.025,h,z+sn*.025],[x+sn*r,h+hh,z+cs*r],co);
    }
  }
  chip.dispose();
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=mark(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1,side:T.DoubleSide})));
  mesh.name='Chão do Santuário · gramíneas e lascas';mesh.receiveShadow=true;return mesh;
}

export function createVillageTerrain(){
  const root=new T.Group();root.name='Santuário · chão em níveis';
  root.add(createSurface(),createDetails());
  return root;
}
