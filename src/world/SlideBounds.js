// Axis-separated movement against static bounds; player radius is in world units.
export function slide(p,nx,ny,obstacles,radius){
  const epsilon=.001;
  for(const o of obstacles){
    const l=o.left-radius,r=o.right+radius,t=o.top-radius,z=o.bottom+radius;
    if(p.y>t&&p.y<z){
      if(p.x<=l&&nx>=l)nx=Math.min(nx,l-epsilon);
      if(p.x>=r&&nx<=r)nx=Math.max(nx,r+epsilon);
    }
  }
  for(const o of obstacles){
    const l=o.left-radius,r=o.right+radius,t=o.top-radius,z=o.bottom+radius;
    if(nx>l&&nx<r){
      if(p.y<=t&&ny>=t)ny=Math.min(ny,t-epsilon);
      if(p.y>=z&&ny<=z)ny=Math.max(ny,z+epsilon);
    }
  }
  return {x:nx,y:ny};
}
