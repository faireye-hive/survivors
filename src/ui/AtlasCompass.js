const POINTS=['N','NE','E','SE','S','SO','O','NO'];
const TURN=Math.PI*2;
export function atlasHeading(yaw){
  return Number.isFinite(yaw)?((yaw%TURN+TURN)%TURN)*180/Math.PI:0;
}
export function atlasDirection(yaw){
  return POINTS[Math.round(atlasHeading(yaw)/45)%8];
}
// The oversized strip is repeated across the north seam.
export function createAtlasCompass(root){
  const doc=root.ownerDocument,track=doc.createElement('div');
  track.className='atlas-compass-track';
  track.setAttribute('aria-hidden','true');
  for(let angle=-180;angle<=540;angle+=15){
    const tick=doc.createElement('span'),major=angle%45===0;
    tick.className=major?'atlas-compass-tick atlas-compass-major':'atlas-compass-tick';
    tick.style.left=(angle+180)/7.2+'%';
    if(major)tick.textContent=POINTS[((angle/45%8)+8)%8];
    track.append(tick);
  }
  root.setAttribute('role','img');
  root.replaceChildren(track);
  let last=null,label='';
  return yaw=>{
    const bearing=Math.round(atlasHeading(yaw)*2)/2;
    if(bearing!==last){
      last=bearing;
      track.style.transform='translateX('+(-(90+bearing)/7.2)+'%)';
    }
    const next='Bússola: '+atlasDirection(yaw);
    if(next!==label){label=next;root.setAttribute('aria-label',next);}
  };
}
