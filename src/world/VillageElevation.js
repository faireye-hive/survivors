import {villageGardenRise} from './VillageGardens.js';
import {FARM_PADDOCK} from './Farmland.js';
// Metric map shared by render terrain, paths, fields, props and actors.
// No change to interaction radii, planar collisions or the campaign save.
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const shelf=(distance,inner,outer)=>1-smooth((distance-inner)/(outer-inner));
const terrace=(x,z,cx,cz,hx,hz,shoulder)=>
  shelf(Math.max(0,Math.abs(x-cx)-hx),0,shoulder)*shelf(Math.max(0,Math.abs(z-cz)-hz),0,shoulder);
export const MIRANTE_PATH=Object.freeze([
  [7.88,.10,0],[7.82,-2.28,.22],[6.43,-4.76,.65],[6.15,-7.18,1.28],[7.60,-9.35,2.10]
].map(a=>Object.freeze(a)));
function rampAt(x,z){
  let closest=Infinity,height=0;
  for(let i=1;i<MIRANTE_PATH.length;i++){
    const a=MIRANTE_PATH[i-1],b=MIRANTE_PATH[i],dx=b[0]-a[0],dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    const d=Math.hypot(x-(a[0]+t*dx),z-(a[1]+t*dz));
    if(d<closest){closest=d;height=a[2]+(b[2]-a[2])*t;}
  }
  return height*shelf(closest,.66,2.0);
}
const blend=(a,b)=>Math.max(a,b)+Math.max(0,.38-Math.abs(a-b))**2/.38*.25*smooth(Math.min(a,b)/.35);
export function baseVillageElevation(x,z){
  if(x < -26 || x > 29 || z < -30 || z > 20)return 0;
  const farm=.42*terrace(x,z,-5.65,3.67,3.56,1.92,1.27);
  const meadow=.22*terrace(x,z,14.25,3.58,2.8,2.15,1.83);
  const radial=Math.hypot((x-7.03)/4.34,(z+9.36)/3.31);
  const hill=.72*shelf(radial,.73,1.20)+.73*shelf(radial,.52,.98)+.65*shelf(radial,.41,.79);
  const lookoutBed=2.10*terrace(x,z,7.03,-9.36,2.04,1.24,1.22);
  const mirante=Math.min(2.10,blend(blend(hill,lookoutBed),rampAt(x,z)));
  const west=.56*shelf(Math.hypot((x+16.8)/6.4,(z+4.1)/7.3),.14,1);
  const south=.35*shelf(Math.hypot((x-8.8)/7.8,(z-13.2)/4.6),.19,1);
  const f=FARM_PADDOCK;
  const pasture=terrace(x,z,(f.left+f.right)/100,(f.top+f.bottom)/100,
    (f.right-f.left)/100,(f.bottom-f.top)/100,1.2);
  // Level terrace for the new houses. The existing wooded hill blends around it.
  const district=terrace(x,z,-17.05,-.83,4.58,7.27,1.35);
  const northField=.22*terrace(x,z,4.90,-25.96,1.86,1.05,1.14);
  return Math.max(northField,farm,meadow,mirante,west*(1-district)+.19*district,south*(1-pasture));
}

export const villageElevation=(x,z)=>baseVillageElevation(x,z)+villageGardenRise(x,z);
