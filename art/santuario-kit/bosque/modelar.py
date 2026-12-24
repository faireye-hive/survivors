"""Editable meter-scale woodland asset kit for Blender 4.3.
Run: blender -b -t 2 --python-exit-code 1 -P modelar.py
The collections contain meshes (not images). All models are original procedural geometry.
"""
import bpy, math, random, json, sys
from collections import defaultdict
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
O=Path(__file__).resolve().parent
rng=random.Random(20261224)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.unit_settings.system='METRIC'
S.unit_settings.length_unit='METERS'
def mat(n,c,r=.83):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*c,1);bs.inputs['Roughness'].default_value=r
 return m
BARK=[mat('Casca carvalho / %d'%i,c) for i,c in enumerate([(.21,.093,.043),(.29,.137,.061),(.38,.188,.079),(.165,.071,.034),(.44,.23,.11)])]
WHITE=[mat('Casca de bétula / %d'%i,c) for i,c in enumerate([(.77,.69,.53),(.87,.78,.63),(.68,.61,.49),(.94,.84,.70),(.16,.13,.10)])]
OAK=[mat('Carvalho folha / %d'%i,c) for i,c in enumerate([(.082,.19,.022),(.13,.28,.036),(.21,.35,.045),(.30,.43,.06),(.06,.14,.027),(.15,.26,.035)])]
BIRCH=[mat('Bétula folha / %d'%i,c) for i,c in enumerate([(.16,.29,.034),(.25,.38,.038),(.34,.43,.052),(.12,.23,.024),(.43,.48,.072)])]
PINE=[mat('Abeto ramo / %d'%i,c) for i,c in enumerate([(.035,.095,.035),(.075,.16,.048),(.10,.205,.057),(.16,.25,.074),(.05,.12,.037)])]
APPLE=[mat('Pomar folha / %d'%i,c) for i,c in enumerate([(.10,.24,.035),(.17,.32,.061),(.26,.40,.075),(.055,.16,.027)])]
GRASS=[mat('Gramínea / %d'%i,c) for i,c in enumerate([(.27,.39,.055),(.41,.51,.09),(.53,.54,.125),(.15,.31,.06)])]
ROCK=[mat('Pedra / %d'%i,c) for i,c in enumerate([(.46,.43,.365),(.55,.51,.435),(.38,.37,.33),(.62,.57,.46)])]
MOSS=[mat('Musgo / %d'%i,c) for i,c in enumerate([(.35,.41,.046),(.42,.465,.064),(.25,.36,.042)])]
FLOWER=[mat('Floração creme',(.97,.89,.73)),mat('Centro dourado',(.93,.58,.115)),mat('Lavanda',(.43,.19,.57)),mat('Flores cobre',(.87,.25,.05)),mat('Pétala clara',(.68,.36,.65))]
FRUIT=[mat('Maçã vermelha',(.65,.085,.028),.43),mat('Maçã dourada',(.81,.24,.047),.43)]
def collection(n):
 c=bpy.data.collections.new(n);S.collection.children.link(c);return c
def unit(v):
 v=Vector(v); return v.normalized() if v.length>1e-5 else Vector((0,0,1))
def rndunit():
 z=rng.uniform(-1,1);a=rng.uniform(0,2*pi);r=math.sqrt(1-z*z);return Vector((r*cos(a),r*sin(a),z))
class Mesh:
 def __init__(self,mats):self.v=[];self.f=[];self.mi=[];self.mats=mats
 def add(self,verts,faces,mi=0):
  n=len(self.v);self.v.extend([tuple(x) for x in verts]);self.f.extend([tuple(n+i for i in f) for f in faces]);self.mi.extend([mi]*len(faces) if isinstance(mi,int) else mi)
 def obj(self,name,c,offset=(0,0,0),smooth=False):
  if not self.v:return None
  m=bpy.data.meshes.new(name);m.from_pydata(self.v,[],self.f);m.update()
  for ma in self.mats:m.materials.append(ma)
  for p,i in zip(m.polygons,self.mi):p.material_index=i;p.use_smooth=smooth
  o=bpy.data.objects.new(name,m);c.objects.link(o);o.location=offset;return o
 def tube(self,pts,radii,seg=10,mat=0,ir=.12,cols=None):
  pts=list(map(Vector,pts));vs=[];fs=[];ms=[];phase=rng.random()*pi
  for i,p in enumerate(pts):
   d=unit(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)])
   up=Vector((0,0,1)) if abs(d.z)<.85 else Vector((1,0,0))
   a=unit(d.cross(up));b=unit(d.cross(a))
   for j in range(seg):
    ang=j*2*pi/seg+phase;rad=radii[i]*(1+ir*cos(j*3.7+phase)+.045*sin(i*2+j))
    vs.append(p+rad*(a*cos(ang)+b*sin(ang)))
  for i in range(len(pts)-1):
   for j in range(seg):
    fs.append((i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j));ms.append(cols[j%len(cols)] if cols else mat)
  fs.extend([tuple(reversed(range(seg))),tuple((len(pts)-1)*seg+j for j in range(seg))]);ms.extend([mat,mat]);self.add(vs,fs,ms)
 def leaf(self,p,d,length,width,mi,bend=.12):
  p=Vector(p);d=unit(d);s=unit(d.cross(Vector((0,0,1)) if abs(d.z)<.8 else Vector((0,1,0))))
  # rotate lateral direction around leaf axis; depressed margins + raised central keel.
  n=unit(d.cross(s))
  phi=rng.uniform(-.65,.65);s=unit(s*cos(phi)+n*sin(phi));n=unit(d.cross(s))
  q=p+d*length*.50
  vs=[p,q-s*width*.53-n*length*.025,p+d*length*.81-s*width*.33,p+d*length+n*length*bend,p+d*length*.81+s*width*.33,q+s*width*.53-n*length*.025,q+n*length*.075]
  self.add(vs,[(0,1,6),(1,2,6),(2,3,6),(3,4,6),(4,5,6),(5,0,6)],mi)
 def ball(self,p,r,mi,size=(1,1,1),seg=7,rings=4,rough=.12):
  p=Vector(p);v=[p+Vector((0,0,r*size[2]))];f=[]
  for i in range(1,rings):
   theta=pi*i/rings
   for j in range(seg):
    ang=2*pi*j/seg;rad=r*(1+rng.uniform(-rough,rough))
    v.append(p+Vector((rad*sin(theta)*cos(ang)*size[0],rad*sin(theta)*sin(ang)*size[1],rad*cos(theta)*size[2])))
  v.append(p-Vector((0,0,r*size[2])))
  for j in range(seg):f.append((0,1+j,1+(j+1)%seg))
  for i in range(rings-2):
   for j in range(seg):f.append((1+i*seg+j,1+(i+1)*seg+j,1+(i+1)*seg+(j+1)%seg,1+i*seg+(j+1)%seg))
  for j in range(seg):f.append((len(v)-1,1+(rings-2)*seg+(j+1)%seg,1+(rings-2)*seg+j))
  self.add(v,f,mi)
def curvepts(a,b,bow=.12,steps=5):
 a,b=Vector(a),Vector(b);v=b-a;side=unit(v.cross(Vector((0,0,1)))) if abs(unit(v).z)<.97 else Vector((1,0,0))
 return [a+v*(i/(steps-1))+side*sin(pi*i/(steps-1))*v.length*bow+Vector((0,0,sin(pi*i/(steps-1))*v.length*.07)) for i in range(steps)]
def branch(m,a,b,r,mat=0,seg=8,bow=.08):
 pts=curvepts(a,b,bow);m.tube(pts,[r*(1-i/4)**1.25+.012 for i in range(5)],seg,mat,cols=[0,1,0,2,3,1,0,3] if m.mats==BARK else None);return pts
def cluster(m,p,rad,count,leaflen,width,vertical=.67):
 p=Vector(p)
 # dense branching cloud: leaves sit on varying radial shells and overlap organically.
 for i in range(count):
  d=rndunit()
  # leaf center inside canopy, tips outward with a slight hanging curve
  q=p+Vector((d.x,d.y,d.z*vertical))*rad*rng.uniform(.25,1)
  orient=unit(Vector((d.x,d.y,d.z*.32-rng.uniform(.10,.50)))+rndunit()*.4)
  le=leaflen*rng.uniform(.74,1.22)
  m.leaf(q-orient*le*.45,orient,le,width*rng.uniform(.8,1.25),rng.randrange(len(m.mats)),bend=.06)
def roots(m,r,seed,s=1):
 for j in range(7):
  a=j*2*pi/7+rng.uniform(-.19,.19);d=Vector((cos(a),sin(a),0))
  pts=[Vector((0,0,.62*s)),d*r*.8+Vector((0,0,.32*s)),d*r*1.8+Vector((0,0,.10*s)),d*r*3.5+Vector((0,0,.012))]
  m.tube(pts,[r*.56,r*.42,r*.18,.014],8,j%len(m.mats),cols=[0,1,2,0,3,0,2,0] if m.mats==BARK else None)
def oak(c,offset=(0,0,0),lod=False,orchard=False):
 # central, tapered fluted trunk with curved scaffold branches.
 t=Mesh(BARK); l=Mesh(APPLE if orchard else OAK);fr=Mesh(FRUIT)
 h=5.1 if orchard else 12.4; r=.34 if orchard else .91
 sf=h/12.4;wr=.60 if orchard else 1.10
 roots(t,r,0,1 if not orchard else .65)
 trunk=[(0,0,0),(-.18*wr,.05*wr,.80*sf),(-.43*wr,.03,2.2*sf),(.22,.18,4.05*sf),(.66*wr,.27*wr,6.25*sf),(.42,.25,8.1*sf),(.10,.12,10.3*sf),(0,.1,11.2*sf)]
 t.tube(trunk,[r*1.25,r*.90,r*.86,r*.73,r*.54,r*.29,r*.14,.035],14 if not lod else 8,0,ir=.2,cols=[0,1,0,2,1,3,0,2,3,0,1,4,0,1])
 # branch orders with asymmetric crown, no round primitives
 for j in range(9):
  a=j*2.39996+.17*rng.random();z=(3.15+4.9*(j/8))*sf
  origin=Vector((.07*wr,.15*wr,z)); length=rng.uniform(3.1,4.45)*wr*(1-.20*j/9)
  end=origin+Vector((cos(a)*length,sin(a)*length,rng.uniform(2.25,3.15)*sf))
  path=branch(t,origin,end,r*(.54 if j<4 else .32),seg=10 if not lod else 6,bow=rng.uniform(-.13,.14))
  for k in range(4 if not lod else 3):
   b=a+(k-1.5)*.63+rng.uniform(-.35,.35);a0=path[min(3,1+k)]
   a1=a0+Vector((cos(b)*rng.uniform(1.15,1.85)*wr,sin(b)*rng.uniform(1.15,1.85)*wr,rng.uniform(.9,1.8)*sf))
   branch(t,a0,a1,r*.18,seg=6,bow=.12)
   cluster(l,a1+Vector((0,0,.35*sf)),rng.uniform(.86,1.24)*wr,16 if lod else (65 if orchard else 106),(.40 if orchard else .62),(.24 if orchard else .37))
   if orchard and not lod and k%2==0:
    for q in range(2):
     pt=a1+Vector((rng.uniform(-.55,.55),rng.uniform(-.55,.55),rng.uniform(-.25,.15)));fr.ball(pt,.095,rng.randrange(2),size=(1,1,.93),seg=7,rings=4)
  cluster(l,end+Vector((0,0,.15*sf)),1.22*wr,20 if lod else 125,.42 if orchard else .64,.25 if orchard else .40)
 for j in range(10):
  a=j*2.39996
  p=Vector((cos(a)*rng.uniform(.3,2.3)*wr,sin(a)*rng.uniform(.3,2.3)*wr,(10.7+rng.uniform(-.65,.68))*sf))
  branch(t,trunk[-3],p,r*.09,seg=6)
  cluster(l,p,.98*wr,13 if lod else 135,.41 if orchard else .58,.25 if orchard else .37)
 # twisted longitudinal bark ribs following trunk profile
 if not lod:
  for j in range(16):
   a=j*2*pi/16
   tr=[]
   for i,p in enumerate(trunk[:-2]):
    z=Vector(p);rad=[r*1.25,r*.90,r*.86,r*.73,r*.54,r*.29][i]*.92
    ang=a+sin(i*.64+j*.8)*.18+i*.07
    tr.append(z+Vector((rad*cos(ang),rad*sin(ang),0)))
   t.tube(tr,[r*.11,r*.085,r*.08,r*.07,r*.05,.014],5,2 if j%4==0 else (1 if j%2 else 3),ir=.12)
 t.obj('Tronco raízes e ramificação',c,offset,True)
 l.obj('Folhas de copa individualizadas',c,offset)
 if orchard:fr.obj('Maçãs',c,offset,True)
def birch(c,offset=(0,0,0),lod=False):
 t=Mesh(WHITE);l=Mesh(BIRCH);marks=Mesh([WHITE[-1]])
 roots(t,.24,0,.7)
 for j in range(2):
  a=-1 if j==0 else 1;h=14.5-j*1.35
  pts=[(a*.10,0,0),(a*.24,.02,1.8),(a*.45,.12,4.6),(a*.85,.28,7.8),(a*1.25,.1,10.2),(a*1.55,.1,h-1.5),(a*1.62,.2,h)]
  radii=[.29,.25,.208,.14,.10,.05,.013]
  t.tube(pts,radii,12 if not lod else 7,0,ir=.07,cols=[0,1,1,2,0,3,1,0,3,1,2,0])
  # short dark horizontal bark lenticels hugging curved trunk
  if not lod:
   for k in range(102):
    z=rng.uniform(.3,h-1.8);i=next(i for i in range(6) if pts[i][2]<=z<=pts[i+1][2])
    f=(z-pts[i][2])/(pts[i+1][2]-pts[i][2]);p=Vector(pts[i]).lerp(Vector(pts[i+1]),f);rad=radii[i]*(1-f)+radii[i+1]*f;ang=rng.uniform(0,2*pi);w=rng.uniform(.10,.62);height=rng.uniform(.023,.08)
    v=[p+Vector(((rad+.012)*cos(ang-off),(rad+.012)*sin(ang-off),dz)) for off,dz in ((w,-height*.2),(-w,-height*.45),(-w,height*.37),(w,height*.28))]
    marks.add(v,[(0,1,2,3)],0)
  for k in range(12):
   a2=k*2.39996+j*.73;z=4.0+k*.72;start=Vector((a*(.31+z*.085),.12,z));ln=(3.0*(1-k/16)+.30)*rng.uniform(.8,1.15)
   end=start+Vector((cos(a2)*ln,sin(a2)*ln,rng.uniform(1.6,2.5)))
   path=branch(t,start,end,.102*(1-k/20),seg=7,bow=.16)
   for b in range(3):
    a3=a2+(b-1)*.65;pp=path[min(b+2,4)];pp2=pp+Vector((cos(a3)*.80,sin(a3)*.80,rng.uniform(.15,.60)))
    branch(t,pp,pp2,.031,seg=5,bow=.08)
    cluster(l,pp2,.67,10 if lod else 82,.36,.21,vertical=.92)
   cluster(l,end,.78,14 if lod else 110,.37,.22,vertical=.84)
  for k in range(3):
   p=Vector(pts[-2])+Vector((rng.uniform(-.55,.55),rng.uniform(-.55,.55),rng.uniform(.10,.87)));cluster(l,p,.87,20 if lod else 110,.38,.22)
 t.obj('Bétula dupla / tronco e ramos',c,offset,True);marks.obj('Lenticelas de casca',c,offset);l.obj('Copa de folhas pendentes',c,offset)
def pine(c,offset=(0,0,0),lod=False):
 t=Mesh(BARK);l=Mesh(PINE)
 h=16.8;r=.43
 roots(t,r,0,1)
 pts=[(0,0,0),(.08,.05,1.15),(.11,.07,3.5),(.1,.17,6.5),(-.1,.2,9.8),(-.19,.16,13.3),(-.14,.05,h)]
 t.tube(pts,[r*1.15,r*.92,r*.77,r*.60,r*.4,r*.19,.012],12 if not lod else 8,1,ir=.16,cols=[0,1,2,0,3,0,2,0,1,0,3,0])
 # tapered irregular layered branches. Each spray is a central leaf keel and overlapping needles.
 for q in range(13):
  z=2.3+q*1.08;a0=q*2.39996;rad=4.0*(1-(z-2.0)/16.1)**.93
  for j in range(9 if not lod else 6):
   a=j*2*pi/(9 if not lod else 6)+a0+rng.uniform(-.14,.14);u=Vector((cos(a),sin(a),0));v=Vector((-sin(a),cos(a),0))
   ln=rad*rng.uniform(.86,1.18);origin=Vector((0,0,z));end=origin+u*ln+Vector((0,0,-.62+q*.035))
   path=branch(t,origin,end,.095*(1-q/17),seg=6,bow=.05)
   for k in range(2,11 if not lod else 8):
    p=origin+u*(ln*k/11)+Vector((0,0,-.52*k/11));factor=(1-k/14)*ln*.43
    for sign in (-1,1):
     vec=unit(u*.50+v*sign*.85+Vector((0,0,-.28)))
     spr=vec*max(.21,factor)*rng.uniform(.82,1.12)
     # lance foliage; fan-like frond shaped by multiple sculpted needles
     l.leaf(p,vec,spr.length*1.41,max(.20,spr.length*.79),rng.randrange(1,len(PINE)),.10)
     if not lod:
      l.leaf(p+u*.18,unit(vec+Vector((0,0,.37))),spr.length*1.26,max(.17,spr.length*.55),rng.randrange(len(PINE)),.15)
      for n in range(3):
       tip=p+spr*(.25+n*.30);d=unit(vec*.78+u*.35+Vector((0,0,-.27)))
       l.leaf(tip,d,spr.length*.82,max(.12,spr.length*.43),rng.randrange(len(PINE)),.085)
   for k in range(3):
    l.leaf(end-u*.45*k,unit(u+v*(k-1)*.26+Vector((0,0,-.17))),.58,.22,rng.randrange(len(PINE)),.12)
 # terminal boughs slender
 for k in range(11):
  a=k*2.4;d=Vector((cos(a),sin(a),-.8));l.leaf((-.14,.05,h-1.15+k*.10),d,.67-(k*.025),.18,rng.randrange(len(PINE)),.1)
 t.obj('Tronco e ramos de abeto',c,offset,True);l.obj('Agulhas em leques sobrepostos',c,offset)
def grass_clump(m,p,scale=1,seed=0):
 p=Vector(p)
 for k in range(18):
  a=rng.uniform(0,2*pi);u=Vector((cos(a),sin(a),0));w=Vector((-sin(a),cos(a),0));h=rng.uniform(.12,.51)*scale;reach=rng.uniform(.15,.36)*scale;x=p+u*rng.uniform(0,.035)*scale
  vs=[]
  for j in range(4):
   f=j/3;ctr=x+u*reach*f*f+Vector((0,0,h*f));half=(.042*(1-f)**.9+.002)*scale
   vs.extend((ctr-w*half,ctr+w*half))
  m.add(vs,[(j*2,j*2+1,j*2+3,j*2+2) for j in range(3)],rng.randrange(len(m.mats)))
def fern(l,p,size=1):
 p=Vector(p)
 for j in range(9):
  a=j*2.3999;u=Vector((cos(a),sin(a),0));v=Vector((-sin(a),cos(a),0));ln=rng.uniform(.45,.85)*size
  for k in range(1,11):
   f=k/11;q=p+u*ln*f+Vector((0,0,.50*size*sin(pi*f*.83)))
   w=(1-f)*ln*.19+.05*size
   for s in (-1,1):l.leaf(q,unit(u*.5+v*s),w*1.6,w*.60,rng.randrange(len(l.mats)),.03)
def flower(st,pet,p,kind=0,scale=1):
 p=Vector(p);h=rng.uniform(.20,.47)*scale;tip=p+Vector((rng.uniform(-.07,.07),rng.uniform(-.07,.07),h))
 st.tube([p,tip],[.014*scale,.009*scale],5,0)
 for q in (.32,.57):
  for s in (-1,1):st.leaf(p.lerp(tip,q),(s,.4,.3),.14*scale,.063*scale,rng.randrange(len(st.mats)))
 if kind==2:
  for i in range(7):
   a=i*2.4;d=Vector((cos(a),sin(a),0));pet.ball(tip+Vector((0,0,.015*i)) +d*.025*scale,.045*scale,2 if i%2 else 4,size=(.8,.8,1.4),seg=5,rings=3)
 else:
  for i in range(6):
   a=i*2*pi/6;d=Vector((cos(a),sin(a),.18));pet.leaf(tip+d*.012*scale,d,.085*scale,.05*scale,kind,.05)
  pet.ball(tip,.027*scale,1,size=(1,1,.5),seg=6,rings=3)
def understory(c,offset=(0,0,0),rock=False,lod=False):
 l=Mesh(OAK);gr=Mesh(GRASS);fl=Mesh(FLOWER);st=Mesh(GRASS);rr=Mesh(ROCK);mo=Mesh(MOSS);root=Mesh(BARK)
 if rock:
  for p,r,shape in [((-.60,.21,.37),.82,(1.02,.83,1.0)),((.36,.24,.62),.96,(.76,.73,1.25)),((.72,-.35,.21),.42,(1.1,.9,.85)),((-1.16,-.14,.11),.25,(1,.8,.7))]:
   rr.ball(p,r,rng.randrange(len(ROCK)),size=shape,seg=8,rings=5,rough=.14)
   for j in range(34 if not lod else 12):
    a=rng.uniform(0,2*pi);theta=rng.uniform(.0,1.04)
    q=Vector(p)+Vector((r*shape[0]*sin(theta)*cos(a),r*shape[1]*sin(theta)*sin(a),r*shape[2]*cos(theta)))*1.015
    mo.ball(q,.105 if r>.6 else .06,rng.randrange(len(MOSS)),size=(1.2,.85,.38),seg=5,rings=2)
  root.tube([(-.40,.16,.16),(-.13,-.32,.31),(.18,-.58,.21),(.70,-.86,.05)],[.13,.12,.085,.03],7,0,cols=[0,1,2,0,1,3,0])
  fern(l,(-1.05,.60,0),1.1);fern(l,(1.06,.46,0),.85)
 else:
  for i in range(7):
   a=i*2.3999;p=Vector((cos(a)*.44,sin(a)*.46,.18));end=p+Vector((cos(a)*.27,sin(a)*.27,rng.uniform(.34,.61)))
   st.tube([p,end],[.025,.012],5,0)
   cluster(l,end,.40,18 if lod else 50,.26,.15,vertical=.70)
  fern(l,(-.86,-.27,0),.85);fern(l,(.62,.38,0),.92)
 for i in range(16 if not lod else 8):
  a=i*2.3999;r=rng.uniform(.65,1.30);p=(r*cos(a),r*sin(a),0);grass_clump(gr,p,rng.uniform(.65,1.30))
 for i in range(16 if not lod else 6):
  a=i*2.3999;rad=rng.uniform(.75,1.42);flower(st,fl,(rad*cos(a),rad*sin(a),0),rng.choice([0,0,0,2,3]),rng.uniform(.8,1.3))
 for m,n,smooth in [(l,'Folhas e samambaias',False),(gr,'Touceiras de gramíneas',False),(fl,'Flores diversas',False),(st,'Caules e folhas',False),(rr,'Rochas irregulares',False),(mo,'Musgo aderido',True),(root,'Raízes expostas',True)]:m.obj(n,c,offset,smooth)
# Each near asset has playable scale and base at z=0, pivot at root. The displayed collections
# are placed in a studio layout through collection offsets; original mesh vertices remain local.
assets=[
 ('Carvalho adulto', oak,(-5.8,3.2,0),{}),
 ('Bétula dupla',birch,(5.9,3.2,0),{}),
 ('Abeto adulto',pine,(16.0,3.2,0),{}),
 ('Macieira do pomar',oak,(-4.3,-10,0),{'orchard':True}),
 ('Sub-bosque florido',understory,(3.1,-10,0),{}),
 ('Rochas musgosas e raízes',understory,(8.3,-10,0),{'rock':True}),
]
metrics={}
def evalmetric(c):
 tri=vert=0;mins=[1e6]*3;maxs=[-1e6]*3
 for o in c.objects:
  if o.type!='MESH':continue
  m=o.data;m.calc_loop_triangles();tri+=len(m.loop_triangles);vert+=len(m.vertices)
  for v in m.vertices:
   for j in range(3):mins[j]=min(mins[j],v.co[j]);maxs[j]=max(maxs[j],v.co[j])
 return {'vertices':vert,'triangulos':tri,'altura_m':round(maxs[2]-mins[2],2),'largura_m':round(maxs[0]-mins[0],2),'profundidade_m':round(maxs[1]-mins[1],2)}
def distance_asset(c,near,n,offset):
 # LOD2 volume silhouettes built from occupied cells of the real near foliage,
 # retaining position, height and species outline. Never used for close-up.
 if n=='Abeto adulto':
  b=Mesh(BARK);g=Mesh(PINE)
  b.tube([(0,0,0),(.11,.07,3.5),(.10,.17,6.5),(-.1,.2,9.8),(-.19,.16,13.3),(-.14,.05,16.8)],[.43,.33,.25,.18,.08,.012],6,0)
  for j in range(13):
   z=2.3+j*1.08;rad=4.0*(1-(z-2.0)/16.1)**.93;vs=[(0,0,z+1.05),(0,0,z-.12)];seg=14
   for k in range(seg):
    a=k*2*pi/seg+j*.2;rr=rad*(1 if k%2==0 else .69)
    vs.append((rr*cos(a),rr*sin(a),z-.58+(k%3)*.12))
   fs=[(0,2+k,2+(k+1)%seg) for k in range(seg)]+[(1,2+(k+1)%seg,2+k) for k in range(seg)]
   g.add(vs,fs,[k%len(PINE) for k in range(seg)] + [0]*seg)
  b.obj('Tronco distante',c,offset,True);g.obj('Silhueta de boughs',c,offset,False);return
 if n in ('Carvalho adulto','Bétula dupla','Macieira do pomar'):
  ma=WHITE if n=='Bétula dupla' else BARK;b=Mesh(ma)
  if n=='Bétula dupla':
   for sign in (-1,1):b.tube([(sign*.12,0,0),(sign*.4,.12,4.6),(sign*.86,.28,8),(sign*1.4,.12,12.7 if sign==1 else 13.8)],[.28,.18,.10,.015],6,1)
  else:
   h=5.5 if n.startswith('Macieira') else 12.8;r=.31 if n.startswith('Macieira') else .87
   b.tube([(0,0,0),(-.3,0,h*.15),(.1,.15,h*.34),(.4,.2,h*.63),(.0,.1,h*.9)],[r,r*.80,r*.58,r*.31,.015],7,0,cols=[0,1,2,0,1,3,0])
   for j in range(6):
    a=j*2.39996;b.tube([(0,0,h*.34),(cos(a)*h*.14,sin(a)*h*.14,h*.53),(cos(a)*h*.27,sin(a)*h*.27,h*.70)],[r*.39,r*.20,.018],5,1)
  b.obj('Tronco distante',c,offset,True)
  foliage=next(o for o in near.objects if o.name.startswith(('Folhas','Copa')))
  mats=tuple(foliage.data.materials);g=Mesh(mats);cells=defaultdict(list)
  cell=1.28 if n.startswith('Macieira') else 2.45
  for v in foliage.data.vertices:
   p=v.co;key=tuple(math.floor(x/cell) for x in p);cells[key].append(p.copy())
  for key,vs in cells.items():
   if len(vs)<30:continue
   lo=[min(v[j] for v in vs) for j in range(3)];hi=[max(v[j] for v in vs) for j in range(3)]
   p=Vector([(a+b)/2 for a,b in zip(lo,hi)]);size=[max(.24,(b-a)*.69) for a,b in zip(lo,hi)]
   g.ball(p,1.0, rng.randrange(len(mats)),size=size,seg=6,rings=3,rough=.21)
  g.obj('Copa de silhueta distante',c,offset,False);return
 # Ground assets use few volumes; detailed blades are reserved for LOD0/1.
 g=Mesh(OAK);r=Mesh(ROCK);grass=Mesh(GRASS)
 if 'Rochas' in n:
  for p,rad,shape in [((-.6,.21,.37),.82,(1.02,.83,1.0)),((.36,.24,.62),.96,(.76,.73,1.25)),((.72,-.35,.21),.42,(1.1,.9,.85))]:r.ball(p,rad,1,size=shape,seg=6,rings=3)
 else:
  for i in range(7):
   a=i*2.39996;g.ball((cos(a)*.55,sin(a)*.55,.42),.39,i%len(OAK),size=(1.15,1,.68),seg=6,rings=3)
 for j in range(7):
  a=j*2.39996;p=Vector((cos(a)*.95,sin(a)*.95,.0))
  for k in range(6):
   b=k*2*pi/6;grass.leaf(p,(cos(b),sin(b),.9),.42,.09,k%len(GRASS))
 g.obj('Massa vegetal distante',c,offset);r.obj('Rochas distantes',c,offset);grass.obj('Silhueta de capim',c,offset)
for n,fn,offset,kw in assets:
 c=collection('LOD0 / '+n);seed=rng.getstate();fn(c,offset,**kw);metrics[n]={'LOD0':evalmetric(c)}
 l=collection('LOD1 / '+n);rng.setstate(seed);fn(l,offset,lod=True,**kw);l.hide_render=True;l.hide_viewport=True;metrics[n]['LOD1']=evalmetric(l)
 d=collection('LOD2 / '+n);state=rng.getstate();distance_asset(d,c,n,offset);rng.setstate(state);d.hide_render=True;d.hide_viewport=True;metrics[n]['LOD2']=evalmetric(d)
 c['asset_scale_metros']=True;l['asset_scale_metros']=True;d['asset_scale_metros']=True
# Compact stage-specific floor and light. No studio elements are inside the asset collections.
studio=collection('Estúdio / não exportar')
flat=mat('Piso de apresentação',(.38,.34,.29))
m=Mesh([flat]);m.add([(-75,-70,-.07),(75,-70,-.07),(75,70,-.07),(-75,70,-.07)],[(0,1,2,3)]);m.obj('Piso de estúdio',studio)
def area(name,p,energy,size,col,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=col;o=bpy.data.objects.new(name,d);studio.objects.link(o);o.location=p;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Luz solar quente',(-15,-16,29),9500,11,(1,.87,.65),(3,0,5))
area('Preenchimento do céu',(22,-5,20),5500,20,(.67,.80,1),(5,0,5))
area('Contraluz de folhas',(5,18,25),8500,12,(1,.92,.73),(3,0,5))
S.world=bpy.data.worlds.new('Céu');S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(.53,.58,.65,1);S.world.node_tree.nodes['Background'].inputs[1].default_value=.32
camd=bpy.data.cameras.new('Câmera');cam=bpy.data.objects.new('Câmera',camd);studio.objects.link(cam);S.camera=cam;camd.type='ORTHO'
cam.location=(5,-49,24);cam.rotation_euler=(Vector((5,-1,6.5))-cam.location).to_track_quat('-Z','Y').to_euler();camd.ortho_scale=37.2
S.render.engine='CYCLES';S.cycles.samples=42;S.cycles.use_denoising=False;S.render.resolution_x=1400;S.render.resolution_y=880;S.render.resolution_percentage=100
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGB'
S['prototype']='Vegetação modular do Santuário; autoral, em escala métrica; não integrada ao jogo.'
S['LOD']='Coleções LOD1 e LOD2 ocultas para inspeção; LOD0 visíveis por padrão.'
(O/'metricas.json').write_text(json.dumps(metrics,ensure_ascii=False,indent=2))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(O/'Bosque-Santuario.blend'),compress=True)
if '--somente-modelo' in sys.argv:
 print('BOSQUE_OK',json.dumps(metrics,ensure_ascii=False));sys.exit(0)
S.render.filepath=str(O/'bosque-kit.png');bpy.ops.render.render(write_still=True)
# second camera view for the smaller species and floor plants.
for c in S.collection.children:
 if c.name.startswith('LOD0') and any(n in c.name for n in ('Carvalho','Bétula','Abeto')):c.hide_render=True
cam.location=(3,-27,9.0);cam.rotation_euler=(Vector((2,-10,2.1))-cam.location).to_track_quat('-Z','Y').to_euler();camd.ortho_scale=19.0
S.render.resolution_x=1300;S.render.resolution_y=700;S.render.filepath=str(O/'bosque-sub-bosque.png');bpy.ops.render.render(write_still=True)
print('BOSQUE_OK',json.dumps(metrics,ensure_ascii=False))
