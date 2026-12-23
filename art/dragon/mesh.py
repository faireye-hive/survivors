"""Small authoring tools for continuous, indexed organic surfaces.
Coordinates here are Three.js axes: +Y up and +Z toward the snout.
"""
import math
from mathutils import Vector
from itertools import pairwise

def vec(v): return Vector(v)
def blend(a,b,t): return a*(1-t)+b*t
def spline(values,i,t):
    a,b=values[i],values[i+1]; pre=values[max(0,i-1)]; post=values[min(i+2,len(values)-1)]
    return a*(2*t**3-3*t*t+1)+(b-pre)*(.5*t*(t-1)**2)+b*(-2*t**3+3*t*t)+(post-a)*(.5*t*t*(t-1))

class Form:
    def __init__(self,name):
        self.name=name; self.v=[]; self.f=[]; self.p=[]; self.w=[]
    def point(self,p,pigment,bones):
        self.v.append(vec(p));self.p.append(pigment);self.w.append(bones);return len(self.v)-1
    def tri(self,a,b,c): self.f.append((a,b,c))
    def quad(self,a,b,c,d): self.f.extend(((a,b,c),(a,c,d)))

def weights_at(series,i,t):
    sums={}
    for pair,mix in ((series[i],1-t),(series[i+1],t)):
        if isinstance(pair,str): pair={pair:1}
        for name,w in pair.items(): sums[name]=sums.get(name,0)+w*mix
    return {k:v for k,v in sums.items() if v>1e-6}

def tube(name,rows,c,bones,sides=12,sub=2,axis=(1,0,0)):
    """Catmull-Rom sweep with two independently shaped cross-section radii."""
    form=Form(name); pts=[vec(r[:3]) for r in rows]; ws=[r[3] for r in rows]; hs=[r[4] if len(r)>4 else r[3] for r in rows]
    series=[bones]*len(pts) if isinstance(bones,str) or isinstance(bones,dict) else bones
    prev=None
    for j in range((len(pts)-1)*sub+1):
        i=min(j//sub,len(pts)-2); t=j/sub-i; p=spline(pts,i,t)
        tangent=(spline(pts,i,min(1,t+.015))-spline(pts,i,max(0,t-.015))).normalized()
        ref=vec(axis)
        if abs(tangent.dot(ref))>.93: ref=vec((0,1,0)) if abs(tangent.y)<.88 else vec((0,0,1))
        u=(ref-tangent*tangent.dot(ref)).normalized()
        if prev is not None and u.dot(prev)<0:u=-u
        prev=u; v=tangent.cross(u).normalized()
        w=max(.002,spline(ws,i,t));h=max(.002,spline(hs,i,t)); weight=weights_at(series,i,t)
        ring=[]
        for k in range(sides):
            a=2*math.pi*k/sides
            color=c(j/((len(pts)-1)*sub),a) if callable(c) else c
            ring.append(form.point(p+u*(w*math.cos(a))+v*(h*math.sin(a)),color,weight))
        if j>0:
            for k in range(sides): form.quad(old[k],old[(k+1)%sides],ring[(k+1)%sides],ring[k])
        else:
            cap=form.point(p,c(0,0) if callable(c) else c,weight)
            for k in range(sides):form.tri(cap,ring[(k+1)%sides],ring[k])
        old=ring
    cap=form.point(p,c(1,0) if callable(c) else c,weight)
    for k in range(sides):form.tri(cap,ring[k],ring[(k+1)%sides])
    return form

def ell(name,center,scale,c,bone,rot=(0,0,0),sides=12,rings=7):
    from mathutils import Euler
    f=Form(name);center=vec(center);R=Euler(rot).to_matrix(); bone={bone:1} if isinstance(bone,str) else bone
    def pt(x,y,z):return f.point(center+R@vec((x*scale[0],y*scale[1],z*scale[2])),c,bone)
    lo=pt(0,-1,0); mid=[]
    for j in range(1,rings):
        a=-math.pi*.5+math.pi*j/rings; m=[]
        for k in range(sides):
            b=2*math.pi*k/sides;m.append(pt(math.cos(a)*math.cos(b),math.sin(a),math.cos(a)*math.sin(b)))
        mid.append(m)
    hi=pt(0,1,0)
    for k in range(sides):
        q=(k+1)%sides;f.tri(lo,mid[0][k],mid[0][q]);f.tri(hi,mid[-1][q],mid[-1][k])
        for a,b in pairwise(mid):f.quad(a[k],b[k],b[q],a[q])
    return f

def membrane(name,wrist,rays,trailing,side,rootbone,tipbone,palette,cup=.24):
    """Wing membrane drawn as scalloped fan sectors; no texture alpha/overdraw."""
    f=Form(name); wrist=vec(wrist); ns=6; nr=7
    for sector in range(len(rays)-1):
        pa=[wrist]+[vec(p) for p in rays[sector]]
        pb=[wrist]+[vec(p) for p in rays[sector+1]]
        rows=[]
        for j in range(nr+1):
            r=j/nr
            def ray(points,q):
                i=min(int(q*(len(points)-1)),len(points)-2)
                return spline(points,i,q*(len(points)-1)-i)
            ring=[]
            for k in range(ns+1):
                t=k/ns; bow=math.sin(math.pi*t)
                # Shorten radial arc length on its curved support, rather than offsetting
                # vertices along a straight chord (which creates folded, black pockets).
                q=r-.17*trailing*bow*r**3
                edge=blend(ray(pa,q),ray(pb,q),t);edge.y+=cup*.47*bow*math.sin(math.pi*q)
                # At the inner panel a weighted root corner prevents a gap at the flank.
                anchor=(r**2*t if sector==len(rays)-2 else 0)
                w={tipbone:1-anchor,rootbone:anchor}
                color=palette[0 if k in (0,ns) else 1 if (k in (1,ns-1) or j<2) else 2]
                ring.append(f.point(edge,color,w))
            if j:
                for k in range(ns):
                    if j==1:f.tri(rows[-1][k],ring[k+1],ring[k])
                    else:f.quad(rows[-1][k],rows[-1][k+1],ring[k+1],ring[k])
            rows.append(ring)
    # Consistent winding preserves normals across steeply sloped sectors.
    if side<0:f.f=[tri[::-1] for tri in f.f]
    return f
