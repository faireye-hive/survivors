// The map is a finite instrument, not a list of every nearby object. Prefer
// essential labels, try multiple anchor positions and omit one rather than
// paint an unreadable pile of overlapping text (especially narrow touch screens).
const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
export function placeAtlasLabels(labels,width,height,measure,reserved=[]){
  const occupied=reserved.slice(),placed=[],h=12,edge=3,maxWidth=Math.min(132,width*.45);
  for(const item of labels.slice().sort((a,b)=>b.priority-a.priority)){
    let label=item.label;
    if(measure(label)+4>maxWidth){
      const chars=[...label];
      do{chars.pop();label=chars.join('')+'…';}while(chars.length&&measure(label)+4>maxWidth);
    }
    const w=measure(label)+4,gap=item.size+3;
    const candidates=[
      {x:item.x+gap,y:item.y-h/2},
      {x:item.x-gap-w,y:item.y-h/2},
      {x:item.x-w/2,y:item.y-gap-h},
      {x:item.x-w/2,y:item.y+gap},
      {x:item.x+gap,y:item.y-gap-h},
      {x:item.x-gap-w,y:item.y+gap}
    ];
    for(const p of candidates){
      const box={...p,w,h};
      if(p.x<edge||p.y<edge||p.x+w>width-edge||p.y+h>height-edge||occupied.some(o=>overlaps(o,box)))continue;
      occupied.push(box);placed.push({...item,label,box});break;
    }
  }
  return placed;
}
