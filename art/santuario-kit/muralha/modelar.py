"""Santuário modular ramparts, Blender 4.3.2. Metric editable collection kit."""
import bpy, math, random, json
from mathutils import Vector
from pathlib import Path
from math import sin, cos, pi
OUT=Path(__file__).resolve().parent
rng=random.Random(74)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene; scene.unit_settings.system='METRIC';scene.unit_settings.length_unit='METERS'
def mat(name,c,rough=.75,metal=0,emission=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emission:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=emission
 return m
S=[mat('Calcário / %02d'%i,(.61+v,.46+v*.9,.30+v*.8)) for i,v in enumerate((-.035,.0,.045,.07,.105,.14))]
CAP=mat('Capitel / pedra clara',(.77,.64,.47));MORT=mat('Rejunte recuado',(.37,.29,.20))
WOOD=mat('Castanho estrutural',(.24,.105,.045));WOOD_L=mat('Carvalho dourado',(.40,.20,.085));DARK=mat('Ferro patinado',(.10,.075,.05),.46,.65)
GREEN=mat('Venezianas sálvia',(.13,.22,.16));TEAL=mat('Tecido verde-petróleo',(.075,.23,.205))
# subtle procedural limestone, not photographic noise
for sm in S+[CAP]:
 nodes=sm.node_tree.nodes; links=sm.node_tree.links
 p=nodes.get('Principled BSDF');noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=8;noise.inputs['Detail'].default_value=2;noise.inputs['Roughness'].default_value=.55
 tex=nodes.new('ShaderNodeTexCoord');links.new(tex.outputs['Geometry'] if 'Geometry' in tex.outputs else tex.outputs['Object'],noise.inputs['Vector'])
 ramp=nodes.new('ShaderNodeValToRGB');base=sm.diffuse_color[:3]
 ramp.color_ramp.elements[0].position=.15;ramp.color_ramp.elements[0].color=(*(v*.83 for v in base),1)
 ramp.color_ramp.elements[1].position=.85;ramp.color_ramp.elements[1].color=(*(min(1,v*1.10) for v in base),1)
 links.new(noise.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs['Color'],p.inputs['Base Color'])
 bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.10;bump.inputs['Distance'].default_value=.028;links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],p.inputs['Normal'])
GOLD=mat('Latão',(.72,.40,.085),.4,.57);GLASS=mat('Luz âmbar',(.98,.56,.115),.3,0,.85)
TILES=[mat('Telha terracota %d'%i,(.51+a,.195+a*.53,.09+a*.32)) for i,a in enumerate((-.08,-.025,.03,.08,.13))]
GROUND=mat('Fundo estúdio',(.50,.44,.39));LINEN=mat('Linho',(.76,.66,.47));SKIN=mat('Pele',(.63,.40,.235))
COLS={};BUFS={};BATCH={};ROOT=None;ACTIVE=None
# Mesh buffers per semantic group rather than one object per brick; every brick is an independently editable island.
class Batch:
 def __init__(self,name,collection,root):
  self.name=name;self.collection=collection;self.root=root;self.v=[];self.f=[];self.mi=[];self.mats=[]
 def add(self,verts,faces,material):
  k=len(self.v);self.v.extend(verts);self.f.extend(tuple(k+i for i in face) for face in faces)
  if material not in self.mats:self.mats.append(material)
  self.mi.extend([self.mats.index(material)]*len(faces))
 def make(self):
  if not self.f:return
  mesh=bpy.data.meshes.new(self.name);mesh.from_pydata(self.v,[],self.f);mesh.update()
  ob=bpy.data.objects.new(self.name,mesh);self.collection.objects.link(ob);ob.parent=self.root
  for m in self.mats:mesh.materials.append(m)
  for p,i in zip(mesh.polygons,self.mi):p.material_index=i
  return ob
def group(name):
 key=(ACTIVE,name)
 if key not in BUFS:BUFS[key]=Batch(name,COLS[ACTIVE],ROOT)
 return BUFS[key]
def add(name,verts,faces,m):group(name).add(verts,faces,m)
def box(name,loc,dim,m,bevel=.025,angle=0):
 # Bevel x/y corners and all horizontal edges, 4 rings of 8 points; no modifiers/temp meshes.
 w,d,h=dim
 if min(w,d,h)<=0:return
 c=max(0,min(bevel,w*.23,d*.23,h*.23));a=w/2;b=d/2;t=h/2
 ring=[(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)]
 verts=[]
 for z,scale in [(-t,.0),(-t+c,1),(t-c,1),(t,.0)]:
  for x,y in ring:
   if not scale:
    x*=max(.0,1-c*2/w);y*=max(.0,1-c*2/d)
   xx=x*cos(angle)-y*sin(angle);yy=x*sin(angle)+y*cos(angle)
   verts.append((loc[0]+xx,loc[1]+yy,loc[2]+z))
 faces=[tuple(range(7,-1,-1)),tuple(range(24,32))]
 for r in range(3):
  for i in range(8):faces.append((r*8+i,r*8+(i+1)%8,(r+1)*8+(i+1)%8,(r+1)*8+i))
 add(name,verts,faces,m)
def beam(name,a,b,w,d,m):
 # True rotated cuboid, slightly chamfered 2d corners by normal placement.
 a=Vector(a);b=Vector(b);v=b-a;z=v.normalized();q=z.to_track_quat('Z','Y')
 vts=[tuple((a+b)/2+q@Vector((x*w/2,y*d/2,k*v.length/2))) for k in (-1,1) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))]
 add(name,vts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m)
def cyl(name,loc,r,h,m,axis='z',n=12,r2=None):
 q=Vector({'z':(0,0,1),'x':(1,0,0),'y':(0,1,0)}[axis]).to_track_quat('Z','Y')
 pts=[tuple(Vector(loc)+q@Vector((rr*cos(2*pi*i/n),rr*sin(2*pi*i/n),z))) for z,rr in ((-h/2,r),(h/2,r2 or r)) for i in range(n)]
 faces=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 add(name,pts,faces,m)
def sphere(name,loc,r,m,n=10):
 pts=[(loc[0],loc[1],loc[2]-r)]
 for z in (-.5,.0,.5):
  rr=r*math.sqrt(1-z*z)
  pts.extend((loc[0]+rr*cos(i*2*pi/n),loc[1]+rr*sin(i*2*pi/n),loc[2]+z*r) for i in range(n))
 pts.append((loc[0],loc[1],loc[2]+r))
 faces=[(0,1+(i+1)%n,1+i) for i in range(n)]
 for k in range(2):
  for i in range(n):faces.append((1+k*n+i,1+k*n+(i+1)%n,1+(k+1)*n+(i+1)%n,1+(k+1)*n+i))
 for i in range(n):faces.append((1+2*n+i,1+2*n+(i+1)%n,1+3*n))
 add(name,pts,faces,m)
def asset(name,offset,desc):
 global ACTIVE,ROOT
 ACTIVE=name;c=bpy.data.collections.new(name);scene.collection.children.link(c);COLS[name]=c
 ROOT=bpy.data.objects.new(name+' / origem de implantação',None);c.objects.link(ROOT);ROOT.location=offset;ROOT.empty_display_type='ARROWS';ROOT.empty_display_size=.5;ROOT['description']=desc;ROOT['unit']='m'
 return ROOT
def stonebox(name,loc,dim,m=None,bevel=.022,angle=0):box(name,loc,dim,m or rng.choice(S),bevel,angle)
def brick_face(x0,x1,z0,z1,y,th=.15,axis='x',course=.43,bw=.82,exclude=None,name='Alvenaria / blocos'):
 # Body/core remains a separate structural mesh. The fascia blocks have realistic 8mm mortar joints.
 rows=math.ceil((z1-z0)/course)
 actual=(z1-z0)/rows
 for i in range(rows):
  lo=z0+i*actual+.006;hi=z0+(i+1)*actual-.006
  p=x0-(bw/2 if i%2 else 0)
  while p<x1-.001:
   a=max(x0,p)+.008;b=min(x1,p+bw)-.008
   if b>a and (not exclude or exclude(a,b,lo,hi)):
    loc=((a+b)/2,y,(lo+hi)/2) if axis=='x' else (y,(a+b)/2,(lo+hi)/2)
    d=(b-a,th,hi-lo) if axis=='x' else (th,b-a,hi-lo)
    stonebox(name,loc,d,bevel=.017)
   p+=bw
def banner(x,y,z,scale=1):
 # Front is -Y. Real fabric silhouette, stitched border and compass motif.
 w=.70*scale;h=1.40*scale
 poly=[(-w/2,0),(w/2,0),(w/2,-h*.78),(0,-h),(-w/2,-h*.78)]
 def face(name,p,m,delta=0):add(name,[(x+u,y+delta+.026*cos(u/(w/2)*pi),z+v) for u,v in p],[tuple(range(len(p)))],m)
 face('Bandeiras / tecido',poly,TEAL)
 # Gold stripe constructed as face strips that hug fabric.
 for a,b in zip(poly,poly[1:]+poly[:1]):
  v=Vector((b[0]-a[0],b[1]-a[1]));n=Vector((-.018*scale*v.y/v.length,.018*scale*v.x/v.length))
  face('Bandeiras / debrum',[a,b,(b[0]+n.x,b[1]+n.y),(a[0]+n.x,a[1]+n.y)],GOLD,-.07)
 for k in range(4):
  A=k*pi/2; r=.19*scale; c=-h*.43; pts=[]
  for u,v in [(0,.05*scale),(-.061*scale,r*.56),(0,r),(.061*scale,r*.56)]:pts.append((u*cos(A)-v*sin(A),c+u*sin(A)+v*cos(A)))
  face('Bandeiras / rosa de bússola',pts,GOLD,-.08)
 cyl('Bandeiras / haste', (x,y,z+.045),.043*scale,w+.24*scale,GOLD,axis='x')
 for s in (-1,1):sphere('Bandeiras / finial',(x+s*(w/2+.14*scale),y,z+.045),.076*scale,GOLD)
def lantern(x,y,z,scale=1):
 # brass bracket, four glazed amber panes
 beam('Lampião / suporte',(x,y+.26*scale,z+.32*scale),(x,y,z+.32*scale),.054*scale,.06*scale,GOLD)
 beam('Lampião / haste',(x,y,z+.32*scale),(x,y,z+.19*scale),.05*scale,.05*scale,GOLD)
 box('Lampião / vidro',(x,y,z),(.22*scale,.22*scale,.31*scale),GLASS,.012*scale)
 for u in (-1,1):
  for v in (-1,1):beam('Lampião / moldura',(x+u*.12*scale,y+v*.12*scale,z-.18*scale),(x+u*.12*scale,y+v*.12*scale,z+.18*scale),.028*scale,.027*scale,DARK)
 for h in (-.18,.18):box('Lampião / aro',(x,y,z+h*scale),(.27*scale,.27*scale,.065*scale),GOLD,.015)
 cyl('Lampião / cobertura',(x,y,z+.24*scale),.20*scale,.125*scale,DARK,n=4,r2=.03*scale)
def wall_piece(length=6,depth=2.0,front=True,x=0,y=0,ang=0):
 # orientation optionally transform by 90°; grouping is local coordinates with insertion offset
 begin=len(BUFS);sizes={k:len(v.v) for k,v in BUFS.items() if k[0]==ACTIVE}
 # body, lower plinth, cornice, walkable deck level 4.2m
 box('Muro / núcleo',(0,0,1.94),(length,depth,3.88),MORT,.025)
 box('Muro / soco',(0,0,.13),(length,depth+.19,.26),CAP,.035)
 box('Muro / cornija',(0,0,3.99),(length,depth+.24,.24),CAP,.045)
 box('Muro / adarve',(0,0,4.13),(length,depth,.14),CAP,.014)
 for s in (-1,1):
  brick_face(-length/2,length/2,.29,3.85,s*(depth/2+.037),th=.11)
  box('Parapeito / rodapé',(0,s*(depth/2-.15),4.48),(length,.30,.56),S[2],.035)
  for i in range(round(length/.90)):
   u=-length/2+(i+.5)*length/round(length/.90)
   stonebox('Parapeito / merlões',(u,s*(depth/2-.15),4.98),(.52,.38,.58),CAP,.037)
 # top flagstones
 for i in range(round(length/.65)):
  u=-length/2+(i+.5)*length/round(length/.65)
  box('Adarve / lajes',(u,0,4.206),(length/round(length/.65)-.013,depth-.66,.045),rng.choice(S),.009)
 # transform only new vertices for this piece
 for k,b in BUFS.items():
  if k[0]!=ACTIVE:continue
  for j in range(sizes.get(k,0),len(b.v)):
   u,v,z=b.v[j];b.v[j]=(x+u*cos(ang)-v*sin(ang),y+u*sin(ang)+v*cos(ang),z)
def pillar(x,y,height=5.33,dim=.78):
 stonebox('Pilares / sapata',(x,y,.18),(dim+.16,dim+.16,.36),CAP,.038)
 for j in range(math.ceil((height-.58)/.48)):
  h=(height-.58)/math.ceil((height-.58)/.48)
  stonebox('Pilares / fiadas',(x,y,.36+(j+.5)*h),(dim,dim,h-.012),rng.choice(S),.018)
 box('Pilares / capitel',(x,y,height-.10),(dim+.17,dim+.17,.23),CAP,.035)
# Row 1. Local axes +x along wall, +y interior. Design origins are centered at ground.
asset('01 Muro reto • 6 m',(-8,0,0),'Comprimento 6 m; plataforma 4,2 m; profundidade 2 m')
wall_piece()
for x in (-2.66,2.66):
 pillar(x,-.86,5.40,.64);banner(x,-1.21,3.71,.84)
asset('02 Canto • 90°',(0,0,0),'Módulos ortogonais 5 m; conexão adarve em nível 4,2 m')
wall_piece(5,2,x=-.5,y=0)
wall_piece(4,2,x=1.0,y=3.0,ang=pi/2)
# fill connector corner where two modules align, pillar at outside corner near bend
for u,v in [(-2.66,-.86),(1.66,-.86),(1.84,4.62)]:pillar(u,v,5.40,.63)
banner(-2.66,-1.21,3.65,.80);banner(1.66,-1.21,3.65,.80)
asset('03 Torre da guarda',(8,0,0),'Torre 4,2 × 4,2 m, adarve 4,2 m, guarita sob telhado')
# Tower square shell: walls 2.05m to east/west, openings at z=2.9 for front/back and lateral, actual door at rear.
def tower_wall(axis,y,L=4.2,h=5.45,opening=(-.48,.48,2.64,3.78),rear=False):
 x0,x1=-L/2,L/2
 a,b,lo,hi=opening
 def seg(aa,bb,zz,hh):
  if bb-aa<=0 or hh-zz<=0:return
  if axis=='x':box('Torre / panos de parede',((aa+bb)/2,y,(zz+hh)/2),(bb-aa,.35,hh-zz),MORT,.015)
  else:box('Torre / panos de parede',(y,(aa+bb)/2,(zz+hh)/2),(.35,bb-aa,hh-zz),MORT,.015)
 seg(x0,a,0,h);seg(b,x1,0,h);seg(a,b,0,lo);seg(a,b,hi,h)
 for sign in (-1,1):brick_face(x0,x1,.27,h-.16,y+sign*.18,th=.10,axis=axis,exclude=lambda A,B,Z,H:(B<a+.008 or A>b-.008 or H<lo+.008 or Z>hi-.008),bw=.72)
tower_wall('x',-2.0)
tower_wall('x',2.0,opening=(-.57,.57,0,2.18))
tower_wall('y',-2.0,L=3.9)
tower_wall('y',2.0,L=3.9)
for u in (-1,1):
 for v in (-1,1):pillar(u*1.91,v*1.91,5.54,.52)
box('Torre / laje base',(0,0,.06),(4.40,4.40,.12),CAP,.018)
box('Torre / laje mirante',(0,0,4.20),(4.62,4.62,.24),CAP,.045)
# balcony extends to side panels, true parapet
for s in (-1,1):
 for axis in ('x','y'):
  center=(0,s*2.2,4.62) if axis=='x' else (s*2.2,0,4.62)
  dim=(4.62,.28,.60) if axis=='x' else (.28,4.62,.60)
  box('Torre / parapeito mirante',center,dim,S[2],.024)
  for u in (-1.65,-.55,.55,1.65):
   loc=(u,s*2.2,5.14) if axis=='x' else (s*2.2,u,5.14)
   dim=(.60,.38,.52) if axis=='x' else (.38,.60,.52)
   box('Torre / merlões',loc,dim,CAP,.035)
 for u in (-1.60,-.55,.55,1.60):
  # corbels under cornice
  beam('Torre / modilhões',(u,s*2.12,3.68),(u,s*2.32,4.12),.23,.28,CAP)
# Upper watch cabin, timber frame and ribbon windows
for x in (-1.25,1.25):
 for y in (-1.25,1.25):box('Torre / pilares cabine',(x,y,6.17),(.19,.19,1.64),WOOD,.025)
for s in (-1,1):
 for z in (5.57,6.93):
  box('Torre / travessas cabine',(0,s*1.25,z),(2.62,.20,.16),WOOD,.015)
  box('Torre / travessas cabine',(s*1.25,0,z),(.20,2.62,.16),WOOD,.015)
 for u in (-.92,0,.92):
  box('Torre / janela luminosa',(u,s*1.26,6.22),(.60,.12,.86),GLASS,.02)
  box('Torre / esquadria',(u,s*1.34,6.22),(.042,.05,.88),WOOD,.008)
  box('Torre / esquadria',(u,s*1.34,6.22),(.62,.05,.05),WOOD,.008)
# lower window sill, shutters front/side
for x in (-.71,.71):box('Torre / venezianas',(x,-2.22,3.18),(.36,.10,1.06),GREEN,.017)
box('Torre / vidro inferior',(0,-2.0,3.18),(.88,.09,1.04),GLASS,.015)
for x in (-.30,0,.30):box('Torre / caixilho',(x,-2.08,3.18),(.05,.06,1.04),WOOD,.009)
for z in (2.86,3.5):box('Torre / caixilho',(0,-2.09,z),(.9,.06,.052),WOOD,.007)
box('Torre / peitoril',(0,-2.25,2.62),(1.25,.43,.14),CAP,.017)
# Pyramid hip roof, real individual tiles by sloping rows, each trapezoid face 3d thick.
def hip_roof(z0,peak,half):
 for rot in (0,pi/2,pi,3*pi/2):
  def xyz(u,v,z):return (u*cos(rot)-v*sin(rot),u*sin(rot)+v*cos(rot),z)
  add('Telhado / base', [xyz(-half,-half,z0),xyz(half,-half,z0),xyz(0,0,peak)],[(0,1,2)],WOOD)
  n=7
  for row in range(n):
   t0=row/n;t1=(row+1)/n;w0=half*(1-t0);w1=half*(1-t1);N=max(1,math.ceil(2*w0/.37))
   for i in range(N):
    a=i/N;b=(i+1)/N
    p0=(-w0+2*w0*a+.006,-w0,z0+(peak-z0)*t0+.04);p1=(-w0+2*w0*b-.006,-w0,z0+(peak-z0)*t0+.04)
    p2=(-w1+2*w1*b-.003,-w1,z0+(peak-z0)*t1+.10);p3=(-w1+2*w1*a+.003,-w1,z0+(peak-z0)*t1+.10)
    P=[xyz(*p) for p in (p0,p1,p2,p3)]
    add('Telhado / telhas sobrepostas',P+[ (a,b,c-.047) for a,b,c in P],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],rng.choice(TILES))
  beam('Telhado / beiral',xyz(-half,-half,z0),xyz(half,-half,z0),.16,.15,WOOD)
 for x in (-half,half):
  for y in (-half,half):beam('Telhado / rincões',(x,y,z0+.06),(0,0,peak+.09),.14,.13,TILES[-1])
hip_roof(6.98,8.32,1.86)
cyl('Torre / mastro',(0,0,8.92),.046,1.2,GOLD);sphere('Torre / terminal',(0,0,9.56),.104,GOLD)
# horizontal waving flag and diamond
pts=[(0,-.02,9.48),(1.4,-.02,9.44),(1.12,.10,9.18),(1.40,.15,8.99),(0,-.02,9.14)]
add('Torre / estandarte',pts,[(0,1,2,3,4)],TEAL)
banner(0,-2.30,2.45,.78)
# Row 2: gate houses and staircase. Real clear arches, ring blocks; no backing surface through hole.
def archgate(width,opening,depth,baseheight,spring,archth=.32):
 r=opening/2;outer=r+archth;h=baseheight
 # two masonry solids at sides, plus custom segmented upper spandrels above true arch.
 for s in (-1,1):
  side=(width-opening)/2;xx=s*(r+side/2)
  box('Portal / pilastras estruturais',(xx,0,spring/2),(side,depth,spring),S[1],.016)
  box('Portal / soco',(xx,0,.15),(side+.05,depth+.16,.30),CAP,.04)
 # radial spandrel strips close from inner arch to horizontal top, only above curved opening.
 n=18
 for i in range(n):
  a=pi*i/n;b=pi*(i+1)/n
  xa=r*cos(a);xb=r*cos(b);za=spring+r*sin(a);zb=spring+r*sin(b)
  q=[(xa,-depth/2,za),(xb,-depth/2,zb),(xb,-depth/2,h),(xa,-depth/2,h),(xa,depth/2,za),(xb,depth/2,zb),(xb,depth/2,h),(xa,depth/2,h)]
  add('Portal / arco estrutural',q,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],S[1])
 # rectangular infill beyond spring line where sides remain.
 for s in (-1,1):
  side=(width-opening)/2;xx=s*(r+side/2);box('Portal / alçado lateral',(xx,0,(spring+h)/2),(side,depth,h-spring),S[1],.018)
 # face courses around opening: blocks excluded if any overlap interior or arch ring, leaving clean real voussoirs.
 def outside(a,b,z0,z1):
  nearest=0 if a<=0<=b else min(abs(a),abs(b))
  if z0<spring and nearest<outer:return False
  if z0>=spring and nearest**2+(z0-spring)**2<outer**2:return False
  return True
 for s in (-1,1):
  brick_face(-width/2,width/2,.33,h-.12,s*(depth/2+.045),th=.12,exclude=outside,course=.40,bw=.78,name='Portal / blocos')
  for u in (-1,1):
   for i in range(math.ceil(spring/.41)):
    dh=spring/math.ceil(spring/.41);box('Portal / ombreiras',(u*(r+archth/2),s*(depth/2+.08),(i+.5)*dh),(archth, .28,dh-.013),S[(i+2)%len(S)],.018)
  # true masonry arch joints
  for i in range(n):
   a=pi*i/n+.009;b=pi*(i+1)/n-.009
   Y=s*(depth/2+.20);Y2=s*(depth/2-.085)
   q=[(q*cos(t),Y,spring+q*sin(t)) for t,q in ((a,r),(a,outer),(b,outer),(b,r))]
   q += [(x,Y2,z) for x,y,z in q]
   add('Portal / aduelas',q,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],CAP if i%3==0 else S[4+i%2])
 # Horizontal cornice & adarve. Height can be gate deck above arch, wall at generic 4.2.
 box('Portal / cornija',(0,0,h-.06),(width+.19,depth+.24,.21),CAP,.027)
 for x in (-width/2+.35,width/2-.35):pillar(x,-depth/2+.16,h+.84,.54)
def gable_roof(w,d,z0,peak):
 # ridge along x, tiles repeated over two slopes, roof overhang actual thickness and raw timber
 for s in (-1,1):
  verts=[(-w/2,0,peak),(w/2,0,peak),(w/2,s*d/2,z0),(-w/2,s*d/2,z0)]
  add('Guarita / tabuleiro do telhado',verts,[(0,1,2,3)],WOOD)
  rows=math.ceil(d/2/.32);cols=math.ceil(w/.42)
  for j in range(rows):
   t0=j/rows;t1=(j+1)/rows;y0=s*d/2*t0;y1=s*d/2*t1;zA=peak-(peak-z0)*t0+.04;zB=peak-(peak-z0)*t1+.10
   for i in range(cols):
    l=-w/2+w*i/cols+.008;r=-w/2+w*(i+1)/cols-.008
    p=[(l,y0,zA),(r,y0,zA),(r,y1,zB),(l,y1,zB)]
    add('Guarita / telhas',p+[(x,y,z-.06) for x,y,z in p],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],rng.choice(TILES))
  beam('Guarita / beiral',(-w/2,s*d/2,z0),(w/2,s*d/2,z0),.15,.17,WOOD)
 for x in (-w/2,w/2):
  for s in (-1,1):beam('Guarita / empena',(x,s*d/2,z0),(x,0,peak),.17,.19,WOOD)
 for j in range(math.ceil(w/.38)):
  n=math.ceil(w/.38);box('Guarita / cumeeiras',(-w/2+(j+.5)*w/n,0,peak+.075),(w/n-.007,.22,.15),TILES[-1],.029)
asset('04 Portão principal • vão 4 m',(-10,14,0),'Vão real de 4 m × 2,65 m no arranque do arco; passagem sem piso bloqueando; guarita de madeira.')
archgate(8.2,4,2.45,5.35,2.65,.41)
# Open guard room with actual deck, posts, rails, diagonal braces, deep terracotta roof.
box('Guarita / assoalho',(0,0,5.42),(6.30,2.78,.20),WOOD,.018)
for x in (-2.95,-.98,.98,2.95):
 for y in (-1.27,1.27):
  box('Guarita / pilares',(x,y,6.49),(.21,.21,2.12),WOOD,.018)
for y in (-1.27,1.27):
 for zz in (5.81,7.54):box('Guarita / viga horizontal',(0,y,zz),(6.20,.18,.18),WOOD,.016)
 for x in (-1.96,0,1.96):
  box('Guarita / guarda-corpo',(x,y,5.85),(1.82,.13,.67),WOOD_L,.015)
  beam('Guarita / travamento cruzado',(x-.72,y-.055,5.57),(x+.72,y-.055,6.14),.10,.11,WOOD)
  beam('Guarita / travamento cruzado',(x+.72,y-.06,5.57),(x-.72,y-.06,6.14),.10,.11,WOOD)
 for x in (-2.95,-.98,.98,2.95):
  for s in (-1,1):
   if abs(x+s*.45)<3.1:beam('Guarita / mãos francesas',(x,y,7.03),(x+s*.48,y,7.52),.13,.13,WOOD)
for x in (-2.95,2.95):
 box('Guarita / viga lateral',(x,0,7.53),(.18,2.61,.20),WOOD,.017)
 for y in (-1.27,1.27):
  beam('Guarita / mão francesa lateral',(x,y,7.03),(x,y*.64,7.52),.13,.13,WOOD)
gable_roof(6.85,3.25,7.62,8.8)
# parapets left/right roof sides, floor platform visible behind
for s in (-1,1):
 for y in (-.92,.92):
  box('Portal / parapeito lateral',(s*3.62,y,5.72),(.83,.34,.72),CAP,.028)
for x in (-3.27,3.27):banner(x,-1.41,4.54,.86)
for x in (-2.65,2.65):lantern(x,-1.64,3.33,1.1)
# central shield crest on solid keystone panel
shield=[(-.39,-1.46,5.29),(.39,-1.46,5.29),(.36,-1.46,4.93),(0,-1.46,4.69),(-.36,-1.46,4.93)]
# top arch opening extends 4.65; badge bottom 4.69, not in passage.
add('Portal / brasão de pedra',shield,[(0,1,2,3,4)],CAP)
for k in range(4):
 a=k*pi/2;pts=[]
 for u,v in ((0,.04),(-.07,.13),(0,.25),(.07,.13)):pts.append((u*cos(a)-v*sin(a),-1.485,5.04+u*sin(a)+v*cos(a)))
 add('Portal / brasão verde',pts,[(0,1,2,3)],TEAL)
asset('05 Portão secundário • vão 1,8 m',(0,14,0),'Vão real 1,8 m; 2,15 m até arranque, 3,05 m de altura no centro.')
archgate(4.4,1.8,1.65,3.98,2.15,.28)
for x in (-1.55,-.55,.55,1.55):box('Portal / merlões',(x,-.63,4.33),(.57,.40,.60),CAP,.032)
for x in (-1.52,1.52):banner(x,-1.025,2.91,.74);lantern(x,-1.12,3.35,.8)
cyl('Portal / mastro',(0,.05,4.85),.041,1.03,GOLD);sphere('Portal / terminal',(0,.05,5.39),.084,GOLD)
add('Portal / bandeira',[(0,.05,5.27),(1.21,.05,5.25),(.96,.12,5.02),(1.22,.18,4.86),(0,.05,4.91)],[(0,1,2,3,4)],TEAL)
asset('06 Escada • adarve 4,2 m',(7,14,0),'24 espelhos de 17,5 cm, 28 cm de piso, 2,2 m de largura, patamar superior.')
n=24;rise=.175;tread=.28;w=2.2;length=n*tread;y0=-length/2
# heavy side walls stepped/sloping; treads span genuinely level flat surfaces.
for i in range(n):
 y=y0+(i+.5)*tread;h=(i+1)*rise
 core_h=h-.084; box('Escada / estrutura',(0,y,core_h/2),(w,tread,core_h),S[2],.007)
 box('Escada / piso',(0,y,h-.042),(w+.045,tread-.006,.084),S[4 if i%3==0 else 2],.015)
 for s in (-1,1):
  # dressed limestone side profile; each course reaches step top
  for z0 in [k*.44 for k in range(math.ceil(h/.44))]:
   hh=min(.43,h-z0)
   if hh>.01:stonebox('Escada / face lateral',(s*(w/2+.065),y,z0+hh/2),(.15,tread-.012,hh),bevel=.012)
for s in (-1,1):
 x=s*(w/2-.08)
 for i in (0,6,12,18,23):
  y=y0+(i+.5)*tread;z=(i+1)*rise
  box('Escada / postes',(x,y,z+.45),(.12,.12,.90),WOOD,.018);sphere('Escada / finial',(x,y,z+.95),.078,GOLD)
 beam('Escada / corrimão',(x,y0+.04,.89),(x,y0+(n-.10)*tread,4.95),.13,.115,WOOD_L)
 box('Escada / sapata',(x,y0+.06,.11),(.32,.30,.22),CAP,.025)
box('Escada / patamar',(0,y0+length+.38,2.10),(w+.12,.76,4.20),S[2],.032)
for j in range(4):
 box('Escada / lajes patamar',(-w/2+(j+.5)*w/4,y0+length+.38,4.231),(w/4-.012,.74,.062),CAP,.012)
# finish meshes and counts
for b in BUFS.values():b.make()
# Studio, scale marker silhouettes 1.8 m, visible only as render objects. Each sheet separate vis.
studio=bpy.data.collections.new('07 Estúdio e escala • não exportar');scene.collection.children.link(studio)
def studio_obj(obj):
 for c in list(obj.users_collection):c.objects.unlink(obj)
 studio.objects.link(obj);return obj
def simple_cube(name,loc,d,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m);return studio_obj(o)
# metric human standing at main gate entrance (1.8m)
def marker(x,y):
 for s in (-1,1):
  simple_cube('Escala / bota',(x+s*.12,y-.055,.09),(.20,.30,.18),WOOD)
  simple_cube('Escala / perna',(x+s*.12,y,.53),(.145,.15,.73),WOOD_L)
 simple_cube('Escala / casaco',(x,y,1.12),(.44,.28,.50),TEAL)
 for s in (-1,1):simple_cube('Escala / braço',(x+s*.28,y,1.24),(.12,.15,.46),TEAL)
 bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.15,location=(x,y,1.65));o=bpy.context.object;o.name='Escala / cabeça';o.data.materials.append(SKIN);studio_obj(o)
marker(-10,11.6)
floor=simple_cube('Estúdio / fundo',(0,7,-.18),(180,180,.24),GROUND)
def light(name,pos,power,size,color,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);studio.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
lights=[
 light('Key',(-12,-14,23),6800,7,(1,.83,.64),(0,6,3)),
 light('Fill',(14,-4,15),1800,9,(.79,.88,1),(0,7,3)),
 light('Rim',(4,21,20),3200,8,(1,.90,.73),(0,7,4))]
world=bpy.data.worlds.new('Mundo de estúdio');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.55,.60,.67,1);world.node_tree.nodes['Background'].inputs[1].default_value=.43
camdata=bpy.data.cameras.new('Câmera');cam=bpy.data.objects.new('Câmera',camdata);studio.objects.link(cam);scene.camera=cam;camdata.type='ORTHO'
def camera(pos,target,scale):
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();camdata.ortho_scale=scale
scene.render.engine='CYCLES';scene.cycles.samples=40;scene.cycles.use_denoising=False;scene.render.resolution_x=1440;scene.render.resolution_y=960;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.view_settings.view_transform='AgX'
# Ensure normals recalculated consistently for mesh islands, without altering dimensions.
import bmesh
for c in COLS.values():
 for o in c.objects:
  if o.type=='MESH':
   bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(o.data);bm.free();o.data.update()
# Actual geometry audits: no geometry within a traversable prism in the arched gates; compare minimum headroom with head height.
audit={}
for name,c in COLS.items():
 meshes=[o for o in c.objects if o.type=='MESH']
 for o in meshes:o.data.calc_loop_triangles()
 audit[name]={'mesh_objects':len(meshes),'vertices':sum(len(o.data.vertices) for o in meshes),'triangles':sum(len(o.data.loop_triangles) for o in meshes),'dimensions_m':[round(max(v.co[i] for o in meshes for v in o.data.vertices)-min(v.co[i] for o in meshes for v in o.data.vertices),3) for i in range(3)],'origin_offset_m':list(c.objects[0].location)}
 print(name,audit[name])
# Raycast using BVH for clear floor-level passage, no collisions on z=0.15..2.1.
from mathutils.bvhtree import BVHTree
for name in ('04 Portão principal • vão 4 m','05 Portão secundário • vão 1,8 m'):
 c=COLS[name];V=[];F=[]
 for o in c.objects:
  if o.type!='MESH':continue
  ix=len(V);V.extend(v.co for v in o.data.vertices);F.extend(tuple(ix+i for i in p.vertices) for p in o.data.polygons)
 bvh=BVHTree.FromPolygons(V,F,all_triangles=False)
 width=4 if name.startswith('04') else 1.8
 tests=0
 for k in range(11):
  x=(k/10-.5)*(width-.26)
  for z in (.12,.5,1.1,1.8,2.1):
   got=bvh.ray_cast(Vector((x,-4,z)),Vector((0,1,0)),8)[0];tests+=1
   if got is not None:raise RuntimeError(f'Passagem bloqueada {name} {x,z,got}')
 audit[name]['clearance_rays']=tests;audit[name]['clear_width_m']=width
# Store clean editable file with all models visible. Camera gives general arrangement.
camera((16,-38,33),(0,8,3.8),34.0)
scene['module_wall_deck_m']=4.2;scene['prototype_only']='Editable concept assets, not integrated with game'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Muralhas-do-Santuario.blend'),compress=True)
(OUT/'metricas.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2))
# first sheet row 1. Move camera only and hide other models and marker; floor remains.
for i,(name,c) in enumerate(COLS.items()):c.hide_render=(i>=3)
for o in studio.objects:
 if o.name.startswith('Escala'):o.hide_render=True
camera((11,-27,18),(0,.9,3.6),25.5)
scene.render.filepath=str(OUT/'muralha-modulos.png')
import sys
if '--second-only' not in sys.argv:bpy.ops.render.render(write_still=True)
# second sheet.
for i,(name,c) in enumerate(COLS.items()):c.hide_render=(i<3)
for o in studio.objects:
 if o.name.startswith('Escala'):o.hide_render=False
camera((9,-14,16),(-1.6,14,4.1),27.2)
# Reposition illumination so gate group is equally lit.
for o,pos in zip(lights,[(-12,0,22),(14,10,15),(4,30,20)]):
 o.location=pos;o.rotation_euler=(Vector((0,14,3.8))-o.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath=str(OUT/'portoes-e-escada.png');bpy.ops.render.render(write_still=True)
print('MURALHA_OK')
