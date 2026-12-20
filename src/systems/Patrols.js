// Ambient wildlife does not use the Survival spawn budget/timer.
export const PATROL_LIMIT=3;
export const PERIMETER_LIMIT=6;
const BAND=260;
export const BOSS_STANDOFF_DISTANCE=BAND+115;
const EDGE_CLEARANCE=106;
const activationDistance=440;

export function nearestPerimeter(rects,point,max=Infinity){
  let match=null;
  for(let i=0;i<rects.length;i++){
    const r=rects[i];
    const sides=[r.left-point.x,point.x-r.right,r.top-point.y,point.y-r.bottom];
    const distance=Math.max(...sides);
    if(distance>max||(match&&distance>=match.distance))continue;
    match={index:i,distance,side:sides.indexOf(distance),rect:r};
  }
  return match;
}
export const perimeterIndex=(rects,p)=>nearestPerimeter(rects,p,BAND)?.index??-1;

function visible(g,p){
  const camera=g.renderer?.camera;
  const v=camera?.matrixWorldInverse?.elements,m=camera?.projectionMatrix?.elements;
  if(!v||!m)return Math.hypot(p.x-g.player.x,p.y-g.player.y)<380;
  // The 3D renderer maps gameplay XY to world XZ (50 world units per metre).
  // Allow some overscan so the model itself does not appear abruptly at an edge.
  for(const level of [.25,1.7]){
    const wx=p.x/50,wz=p.y/50;
    const x=v[0]*wx+v[4]*level+v[8]*wz+v[12];
    const y=v[1]*wx+v[5]*level+v[9]*wz+v[13];
    const z=v[2]*wx+v[6]*level+v[10]*wz+v[14];
    const w=-z;
    if(w>0&&Math.abs(m[0]*x)<1.21*w&&Math.abs(m[5]*y)<1.21*w)return true;
  }
  return false;
}

function orbitCorners(r){
  return [{x:r.left-EDGE_CLEARANCE,y:r.top-EDGE_CLEARANCE},
    {x:r.right+EDGE_CLEARANCE,y:r.top-EDGE_CLEARANCE},
    {x:r.right+EDGE_CLEARANCE,y:r.bottom+EDGE_CLEARANCE},
    {x:r.left-EDGE_CLEARANCE,y:r.bottom+EDGE_CLEARANCE}];
}
const ordinary=e=>!e.boss&&!e.miniBoss;
export function perimeterCounts(g,rects){
  const counts=Array(rects.length).fill(0);
  for(const e of g.enemies){
    if(e.hp<=0||!ordinary(e))continue;
    const index=perimeterIndex(rects,e);
    if(index!==-1)counts[index]++;
  }
  return counts;
}

export function updatePatrolSpawns(g,dt,rects,counts,spawn,random=Math.random){
  const near=nearestPerimeter(rects,g.player,activationDistance);
  if(!near)return;
  g.patrolTimer=(g.patrolTimer??10+random()*10)-dt;
  if(g.patrolTimer>0)return;
  g.patrolTimer=18+random()*17;
  if(counts[near.index]>=PERIMETER_LIMIT||g.enemies.filter(e=>e.hp>0&&e.patrol).length>=PATROL_LIMIT)return;
  const corners=orbitCorners(near.rect);
  for(let tryIndex=0;tryIndex<12;tryIndex++){
    const edge=Math.floor(random()*4),next=(edge+1)%4,a=corners[edge],b=corners[next],t=random();
    const position={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
    if(visible(g,position)||Math.hypot(position.x-g.player.x,position.y-g.player.y)<140)continue;
    const e=spawn(random()<.65?'slime':'bat',position);
    if(!e)return;
    const direction=random()<.5?1:-1;
    e.patrol={index:near.index,corner:direction===1?next:edge,direction,life:31+random()*18};
    counts[near.index]++;
    return;
  }
}

function steer(e,x,y,speed){
  const d=Math.hypot(x,y)||1;e.vx=x/d*speed;e.vy=y/d*speed;
}
export function peelAway(e,edge){
  const tangent=e.id%2===0?1:-1;
  if(!edge){e.vx=0;e.vy=0;return;}
  // While close to the wall, cross outwards as well as moving along it.
  const speed=e.speed*.74;
  const normal=edge.distance<BAND+70?1:.5;
  if(edge.side===0||edge.side===1)
    steer(e,(edge.side===0?-1:1)*normal,tangent*.68,speed);
  else steer(e,tangent*.68,(edge.side===2?-1:1)*normal,speed);
}

export function steerPatrol(g,e,dt,rects){
  const patrol=e.patrol;
  patrol.life-=dt;
  const rect=rects[patrol.index];
  if(!rect||patrol.life<=0){
    const edge=nearestPerimeter(rects,e);
    peelAway(e,edge);
    if((!edge||edge.distance>BAND+30)&&!visible(g,e))e.retired=true;
    return;
  }
  const corners=orbitCorners(rect);
  let aim=corners[patrol.corner];
  if(Math.hypot(aim.x-e.x,aim.y-e.y)<12){
    patrol.corner=(patrol.corner+patrol.direction+4)%4;
    aim=corners[patrol.corner];
  }
  steer(e,aim.x-e.x,aim.y-e.y,Math.max(34,e.speed*.58));
}

export function moveWithPerimeterCap(e,dt,rects,counts,exclude){
  const previous={x:e.x,y:e.y},from=ordinary(e)?perimeterIndex(rects,e):-1;
  e.x+=e.vx*dt;e.y+=e.vy*dt;
  exclude(e,previous);
  if(!ordinary(e))return;
  let to=perimeterIndex(rects,e);
  if(to===from)return;
  if(to!==-1&&counts[to]>=PERIMETER_LIMIT){
    peelAway(e,nearestPerimeter(rects,previous));
    e.x=previous.x+e.vx*dt;e.y=previous.y+e.vy*dt;
    exclude(e,previous);
    to=perimeterIndex(rects,e);
    if(to!==-1&&to!==from&&counts[to]>=PERIMETER_LIMIT){
      e.x=previous.x;e.y=previous.y;e.vx=0;e.vy=0;
      return;
    }
  }
  if(from!==-1)counts[from]--;
  if(to!==-1)counts[to]++;
}
