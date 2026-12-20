// Local puzzle axes: "distance" points out of the temple; "across"
// runs parallel to the doorway. Convert both to actual map coordinates.
const datum=(id,axis,sign,rows,dest)=>{
  const stone=(row,i)=>{
    const [distance,across,y,alongWidth,crossWidth]=row;
    const x=axis==='x'?distance*sign:across;
    const z=axis==='x'?across:distance*sign;
    return Object.freeze({id:id+'-'+(i+1),x,z,y,
      width:axis==='x'?alongWidth:crossWidth,
      depth:axis==='x'?crossWidth:alongWidth,kind:'stone',route:id});
  };
  return Object.freeze([...rows.map(stone),Object.freeze({...stone(dest,rows.length),
    id:'gate-'+id,kind:'shrine',route:id})]);
};
export const NIMBO_PADS=datum('nimbo','x',-1,[
  [20.1,0,.28,3.8,4.1],[26.3,-1.05,.80,3.7,3.8],
  [32.45,-1.95,1.33,3.7,3.8],[38.45,-.75,.88,3.7,3.8],
  [44.5,.65,1.5,3.65,3.65],[50.57,1.8,1.93,3.65,3.7],
  [56.6,1.25,2.39,3.5,3.55],[62.55,0,2.9,3.7,3.7],
],[77,0,3.4,21,19]);
export const AMBAR_PADS=datum('ambar','x',1,[
  [20.15,0,.35,3.4,3.7],[26.05,1.35,1.02,3.25,3.65],
  [32,-.1,1.72,3.2,3.4],[37.95,-1.5,2.4,3.15,3.35],
  [43.8,-.4,1.9,3.1,3.4],[49.65,.9,2.62,3.08,3.35],
  [55.65,2.15,3.34,3.08,3.3],[61.6,.8,4.04,3.00,3.25],
  [67.45,-.35,4.72,3.02,3.20],
],[81,-.35,5.40,19,18]);
export const PLANETS=Object.freeze({
  selene:Object.freeze({id:'selene',name:'Selene',tone:'#ead6ff',level:'I',door:{x:0,z:-13.2}}),
  nimbo:Object.freeze({id:'nimbo',name:'Nimbo',tone:'#99f6f0',level:'II',door:{x:-12.15,z:0}}),
  ambar:Object.freeze({id:'ambar',name:'Âmbar',tone:'#ffd38c',level:'III',door:{x:12.15,z:0}}),
});
export const PLANET_RETURN=Object.freeze({x:0,z:8});
