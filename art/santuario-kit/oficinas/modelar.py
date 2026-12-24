"""Modular Sanctuary crafts shops. Blender 4.3.2, dimensions in metres.
Run: blender -b -t 2 --python modelar.py
All architecture, interiors, movable props, roof and stage are separately named.
"""
from pathlib import Path
import bpy, math, random, json
from mathutils import Vector
from math import sin, cos, pi, sqrt
OUT=Path(__file__).parent
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'; sc.unit_settings.length_unit='METERS'
rng=random.Random(324)
def collection(name,parent=None):
 c=bpy.data.collections.new(name); (parent.children if parent else sc.collection.children).link(c); return c
STAGE=collection('00_Atelier — iluminação e figuras de escala')
def material(name,rgb,rough=.8,metal=0,em=0):
 m=bpy.data.materials.new(name); m.diffuse_color=(*rgb,1);m.use_nodes=True
 p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if em:p.inputs['Emission Color'].default_value=(*rgb,1);p.inputs['Emission Strength'].default_value=em
 return m
limestone=[material('Calcário %d'%i,(.62+d,.45+d,.29+d)) for i,d in enumerate([0,.045,.08,.12,.16,-.07])]
plaster=material('Reboco cor de areia',(.81,.66,.48))
mortar=material('Junta',(.37,.28,.19))
wood=material('Carvalho castanho',(.29,.115,.042)); wood2=material('Carvalho polido',(.43,.215,.081)); wood3=material('Madeira de interior',(.19,.071,.03))
sage=material('Veneziana verde-sálvia',(.16,.27,.20))
teal=material('Cerâmica e bandeira verde-azul',(.035,.23,.225),.35)
glaze=[teal,material('Cerâmica jade',(.08,.34,.29),.4),material('Cerâmica terracota',(.58,.22,.10),.72),material('Cerâmica marfim',(.84,.69,.44),.4)]
roof=[material('Telha terracota %d'%i,(.33+d*.72,.105+.36*d,.043+.22*d)) for i,d in enumerate([-.075,0,.035,.075,.11,-.035])]
iron=material('Ferro fundido',(.11,.12,.125),.5,.55)
steel=material('Aço',(.40,.43,.44),.35,.68)
brass=material('Latão envelhecido',(.58,.33,.077),.38,.7)
glass=material('Vidro âmbar',(.72,.39,.06),.25,0,.6)
fire=material('Brasa alaranjada',(1.0,.12,.006),.6,0,6);coal=material('Carvão',(.027,.018,.014))
fire2=material('Brasa amarela',(1.0,.48,.018),.6,0,9)
dirt=material('Solo',(.24,.15,.08));linen=material('Saco linho',(.65,.52,.32))
leafs=[material('Folha %s'%i,(.10+.05*i,.21+.06*i,.045+.026*i)) for i in range(4)]
cream=material('Flor clara',(.91,.77,.49)); violet=material('Flor violeta',(.53,.22,.47))
paving=[material('Piso de pedra %i'%i,(.48+d,.36+d,.23+d)) for i,d in enumerate([0,.055,.10,.14,-.05])]
skin=material('Boneco – pele',(.59,.34,.18))
# Mesh cube cache keyed by dimensions + material; each piece is independently editable.
cache={}
def link(ob,col):
 for c in list(ob.users_collection):c.objects.unlink(ob)
 col.objects.link(ob);return ob
def box(name,loc,dim,mat,col,rot=(0,0,0),bevel=.018):
 key=(tuple(round(float(k),5) for k in dim),mat.name,round(bevel,4))
 if key in cache:
  ob=bpy.data.objects.new(name,cache[key]);col.objects.link(ob);ob.location=loc
 else:
  bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
  ob=bpy.context.object;ob.name=name;ob.dimensions=dim
  bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);ob.data.materials.append(mat)
  if bevel:
   m=ob.modifiers.new('Quinas gastas','BEVEL');m.width=min(bevel,min(dim)*.24);m.segments=1
   bpy.ops.object.modifier_apply(modifier=m.name)
  link(ob,col);cache[key]=ob.data
 ob.rotation_euler=rot;return ob
def mesh(name,v,f,mat,col):
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();me.materials.append(mat);o=bpy.data.objects.new(name,me);col.objects.link(o);return o
def cyl(name,loc,r,d,mat,col,v=16,r2=None):
 bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=d,location=loc)
 o=bpy.context.object;o.name=name;o.data.materials.append(mat);return link(o,col)
def orb(name,loc,scale,mat,col,sub=1):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=loc)
 o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(mat);return link(o,col)
def beam(name,a,b,w,depth,mat,col):
 v=Vector(b)-Vector(a);o=box(name,(Vector(a)+Vector(b))/2,(w,depth,v.length),mat,col,bevel=.025)
 o.rotation_mode='QUATERNION';o.rotation_quaternion=v.to_track_quat('Z','Y');return o
def revolve(name,x,y,z,profile,mat,col,n=20):
 # profile contains (radius,height relative to z); closed bottom and rim as appropriate.
 v=[(x+r*cos(2*pi*i/n),y+r*sin(2*pi*i/n),z+h) for r,h in profile for i in range(n)]
 f=[tuple(j*n+i for i in reversed(range(n))) for j in [0]]
 for j in range(len(profile)-1):
  for i in range(n):f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
 f.append(tuple((len(profile)-1)*n+i for i in range(n)))
 ob=mesh(name,v,f,mat,col)
 for p in ob.data.polygons:p.use_smooth=True
 return ob
def jug(x,y,z,r,mat,col):
 # open hollow turned vessel
 p=[(.54*r,0),(.83*r,.10*r),(r,.76*r),(.88*r,1.28*r),(.48*r,1.63*r),(.49*r,1.82*r),(.65*r,1.87*r),(.65*r,2.01*r),(.46*r,2.04*r),(.43*r,1.88*r),(.36*r,1.66*r),(.73*r,1.25*r),(.84*r,.76*r),(.69*r,.15*r),(.05*r,.13*r)]
 return revolve('Vaso de torno',x,y,z,p,mat,col)
def barrel(x,y,z,r,col):
 h=r*2.2
 revolve('Barril aduelas',x,y,z,[(r*.77,0),(r*.93,.2*h),(r,.5*h),(r*.93,.8*h),(r*.77,h)],wood2,col,16)
 for zz in (.12,.46,.86):
  rr=r*(.82+.15*sin(zz*pi));revolve('Aro de ferro',x,y,z+zz*h,[(rr+.025,0),(rr+.025,.035),(rr-.02,.035),(rr-.02,0)],iron,col,16)
def lantern(x,y,z,col):
 beam('Suporte de lanterna',(x,y+.34,z+.38),(x,y,z+.38),.055,.055,brass,col)
 box('Lanterna vidro',(x,y,z),(.21,.21,.30),glass,col)
 for i in (-1,1):
  for j in (-1,1):box('Metal da lanterna',(x+i*.12,y+j*.12,z),(.035,.035,.34),brass,col)
 box('Base lanterna',(x,y,z-.18),(.29,.29,.055),brass,col)
 cyl('Topo piramidal',(x,y,z+.19),.20,.12,brass,col,v=4,r2=.07)
def section(name,a,b,lo,hi,axis,coord,mat,col,t=.27):
 if b<=a or hi<=lo:return
 loc=((a+b)/2,coord,(hi+lo)/2) if axis=='X' else (coord,(a+b)/2,(hi+lo)/2)
 dims=(b-a,t,hi-lo) if axis=='X' else (t,b-a,hi-lo)
 return box(name,loc,dims,mat,col,bevel=.012)
def wall(name,a,b,axis,coord,opens,ext,col,H=3.15):
 pos=a
 for mid,w,lo,hi in sorted(opens):
  l=mid-w/2;r=mid+w/2
  section(name,pos,l,0,H,axis,coord,plaster,col);section(name,l,r,0,lo,axis,coord,plaster,col);section(name,l,r,hi,H,axis,coord,plaster,col);pos=r
 section(name,pos,b,0,H,axis,coord,plaster,col)
 # Masonry base, shallow staggered relief; never cover openings.
 for j in range(2):
  u=a-.26*(j%2)
  while u<b:
   l=max(a,u+.018);r=min(b,u+.53-.018);z0=.02+j*.25;z1=z0+.223
   if not any(l<mid+w/2+.025 and r>mid-w/2-.025 and z1>lo and z0<hi for mid,w,lo,hi in opens):section('Bloco calcário',l,r,z0,z1,axis,coord+ext*.16,rng.choice(limestone),col,t=.13)
   u+=.53
def window(x,y,angle,z,col):
 def p(u,v,h):return (x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),z+h)
 def b(n,u,v,h,d,m):return box(n,p(u,v,h),d,m,col,rot=(0,0,angle))
 b('Vidro iluminado',0,0,0,(.96,.06,1.14),glass)
 for i in (-1,1):
  b('Moldura janela',i*.56,-.01,0,(.15,.25,1.28),limestone[3]);b('Veneziana',i*.79,-.15,0,(.42,.095,1.12),sage)
  for j in range(3):b('Travessa veneziana',i*.79,-.21,-.34+j*.34,(.43,.052,.065),wood)
 for h in (-.62,.62):b('Lintel de janela',0,-.04,h,(1.29,.31,.13),limestone[3])
 b('Montante janela',0,-.04,0,(.075,.085,1.15),wood3);b('Travessa janela',0,-.06,0,(1.0,.085,.068),wood3)
 # optional flowerbox in front; local plants
 b('Jardineira janela',0,-.25,-.75,(1.08,.35,.22),wood2)
 for i in range(8):
  ob=orb('Folha da jardineira',p(-.45+i*.125,-.27,-.55),(.115,.14,.13),rng.choice(leafs),col)
  if i%2==0:orb('Flor',p(-.45+i*.125,-.32,-.43),(.065,.066,.065),cream,col)
def arch(x,y,z,ri,ro,col):
 n=13
 for i in range(n):
  a0=i*pi/n+.022;a1=(i+1)*pi/n-.022
  v=[(x+r*cos(a),y,z+r*sin(a)) for a,r in ((a0,ri),(a0,ro),(a1,ro),(a1,ri))]
  vv=v+[(x,y+.28,z) for x,y,z in v]
  mesh('Aduela arqueada',vv,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],rng.choice(limestone),col)
def signboard(x,y,z,kind,col):
 # bicolor carved icon, diamond crest
 beam('Braço letreiro',(x,y+.55,z+.46),(x,y,z+.46),.095,.10,brass,col)
 for u in (-.18,.18):beam('Corrente letreiro',(x+u,y,z+.37),(x+u,y,z+.25),.036,.036,iron,col)
 pts=[(x-.36,y,z+.23),(x+.36,y,z+.23),(x+.30,y,z-.18),(x,y,z-.38),(x-.30,y,z-.18)]
 o=mesh('Escudo do ofício',pts+[(x,y+.10,z) for x,y,z in pts],[(0,1,2,3,4),(9,8,7,6,5),(0,5,6,1),(1,6,7,2),(2,7,8,3),(3,8,9,4),(4,9,5,0)],teal,col)
 for i in range(5):beam('Borda latão', (pts[i][0],y-.018,pts[i][2]),(pts[(i+1)%5][0],y-.018,pts[(i+1)%5][2]),.037,.037,brass,col)
 if kind=='ferreiro':
  box('Emblema bigorna',(x,y-.04,z+.025),(.40,.055,.082),brass,col)
  box('Emblema bigorna',(x,y-.04,z-.055),(.18,.055,.13),brass,col)
  box('Base emblema',(x,y-.04,z-.14),(.30,.055,.045),brass,col)
 else:
  ob=orb('Emblema vaso',(x,y-.045,z-.04),(.15,.035,.17),brass,col)
  box('Boca emblema',(x,y-.05,z+.105),(.18,.045,.047),brass,col)
def bench(x,y,col,w=1.9,d=.68,z=.86):
 box('Tampo de bancada',(x,y,z),(w,d,.10),wood2,col,bevel=.035)
 for s in (-1,1):
  for t in (-1,1):box('Pé de bancada',(x+s*(w/2-.15),y+t*(d/2-.12),z/2),(.14,.14,z),wood,col)
 box('Prateleira da bancada',(x,y,.23),(w-.20,d-.12,.07),wood,col)
def shelves(x,y,col,filled=True):
 for u in (-.83,.83):box('Pés de prateleira',(x+u,y,1.02),(.095,.40,2.04),wood,col)
 for z in (.18,.76,1.37,1.98):
  box('Prateleira de carvalho',(x,y,z),(1.75,.46,.065),wood2,col)
  if filled and z<1.9:
   for u in (-.54,0,.54):jug(x+u,y,z+.045,rng.uniform(.095,.17),rng.choice(glaze),col)
def firepile(x,y,z,col):
 for i in range(13):
  r=rng.uniform(.06,.12);orb('Carvão em brasa',(x+rng.uniform(-.30,.30),y+rng.uniform(-.19,.19),z+rng.uniform(0,.08)),(r,r,r),coal if i%3 else fire,col)
 for i in range(6):
  orb('Chama estilizada',(x+rng.uniform(-.24,.24),y+rng.uniform(-.09,.09),z+.14+rng.uniform(0,.09)),(.075,.10,rng.uniform(.14,.33)),fire2 if i%2 else fire,col)
def pointlight(name,loc,energy,col):
 d=bpy.data.lights.new(name,'POINT');d.energy=energy;d.color=(1,.22,.03);d.shadow_soft_size=.65;o=bpy.data.objects.new(name,d);o.location=loc;col.objects.link(o)
# Offsets keep each workshop's own origin at floor centre via parent empty.
def build(kind,x0):
 top=collection(('01_Ferreiro' if kind=='ferreiro' else '02_Olaria')+' — 8m × 9m')
 shell=collection('Arquitetura — aberturas reais',top); roofc=collection('Telhado removível',top); furn=collection('Mobiliário interior',top); work=collection('Ofício e ferramentas',top); flora=collection('Vasos e vegetação',top)
 root=bpy.data.objects.new('Origem do ativo',None);top.objects.link(root)
 # Coordinates local; later parent group after modeling, preserving positions.
 # module interior 8×6 + porch 8×2.7m. floor z=.04, roof 5.8m.
 box('Fundação',(0,-1.38,-.12),(8.2,8.86,.24),limestone[2],shell,bevel=.045)
 for j in range(18):
  for i in range(13):
   # irregular tone tiled flooring with clear grout
   xx=-3.95+(i+.5)*7.90/13;yy=-5.72+(j+.5)*8.42/18
   box('Laje piso',(xx,yy,.025),(.585,.447,.05),rng.choice(paving),shell,bevel=.012)
 front=[(-1.65,2.55,0,2.46),(2.20,1.2,0,2.23)]
 wall('Frente',-4,4,'X',-3,front,-1,shell)
 wall('Fundo',-4,4,'X',3,[(-1.95,1.12,1,2.15),(1.95,1.12,1,2.15)],1,shell)
 for x in (-4,4):
  wall('Lateral',-2.86,2.86,'Y',x,[(-1.55,1.12,1,2.15),(1.45,1.12,1,2.15)],-1 if x<0 else 1,shell)
  for y in (-1.55,1.45):window(x+(-.15 if x<0 else .15),y,-pi/2 if x<0 else pi/2,1.575,shell)
 for x in (-1.95,1.95):window(x,3.15,pi,1.575,shell)
 # full open access 2.55m broad work bay, plus arched door 1.2m
 for x in (1.48,2.92):
  for j in range(5):box('Ombreira porta',(x,-3.20,.18+j*.34),(.24,.23,.31),rng.choice(limestone),shell)
 arch(2.20,-3.39,1.69,.61,.83,shell)
 # Door leaf truly open; coordinate clear 1.2m spans. On hinge at right jamb.
 for i in range(6):box('Porta aberta — tábua',(2.77,-2.96+(i+.5)*.18,1.08),(.085,.171,2.13),sage,shell)
 for z in (.38,1.71):box('Travessa da porta',(2.70,-2.42,z),(.075,1.1,.075),wood3,shell)
 for x in (-3.0,-.30):box('Pilar da abertura',(x,-3.15,1.33),(.22,.24,2.60),wood,shell)
 box('Verga grande abertura',(-1.65,-3.15,2.55),(3.04,.24,.21),wood,shell)
 for x in (-3.91,3.91):
  for y in (-2.91,2.91):box('Pilar de quina',(x,y,1.58),(.24,.24,3.15),wood,shell)
 for y in (-3.17,3.17):
  box('Cinta de madeira',(0,y,3.03),(8.1,.19,.19),wood,shell)
  if y>0:box('Cinta de madeira',(0,y,.62),(8.1,.19,.19),wood,shell)
  else:
   for a,b in [(-4,-2.925),(-.375,1.6),(2.8,4)]:box('Cinta frontal interrompida',((a+b)/2,y,.62),(b-a,.19,.19),wood,shell)
 for x in (-4.15,4.15):
  for z in (.62,3.03):box('Cinta lateral',(x,0,z),(.19,6.1,.19),wood,shell)
  for y in (-2.90,0,2.90):box('Montante lateral',(x,y,1.69),(.17,.17,2.15),wood,shell)
  for s in (-1,1):beam('Escora em meia madeira',(x,s*2.79,.72),(x,s*.14,2.95),.14,.10,wood,shell)
 # Gable roof (ridge front to back), top 5.65, actual gable mass and attic window.
 eave=3.12;rise=2.48;half=4.36;ridge=eave+rise
 for y in (-3.0,3.0):
  mesh('Empena rebocada',[(-4,y,eave),(4,y,eave),(0,y,ridge)],[(0,1,2)],plaster,roofc)
  for s in (-1,1):beam('Frechal inclinado',(s*4.39,y*1.11,eave),(0,y*1.11,ridge),.21,.18,wood,roofc)
  beam('Montante da empena',(0,y*1.06,eave),(0,y*1.06,ridge),.18,.18,wood,roofc)
  for s in (-1,1):
   beam('Travessa em X da empena',(s*2.4,y*1.06,3.24),(0,y*1.06,4.68),.12,.13,wood,roofc)
 # front attic decorative window in gable; no inaccessible second floor asserted
 window(.0,-3.19,0,4.11,roofc)
 slope=math.atan2(rise,half)
 for s in (-1,1):
  mesh('Subtelhado',[(0,-3.39,ridge),(0,3.39,ridge),(s*half,3.39,eave),(s*half,-3.39,eave)],[(0,1,2,3)],wood3,roofc)
  for row in range(12):
   xx=(row+.42)*half/12
   z=ridge-xx*rise/half+.06
   for j in range(13):
    yy=-3.32+(j+.5)*6.64/13+(row%2)*.075
    box('Telha cerâmica',(s*xx,yy,z),(.44,.502,.071),rng.choice(roof),roofc,rot=(0,s*slope,0),bevel=.018)
  box('Viga beiral',(s*half,0,eave),(.18,6.85,.18),wood,roofc)
 for i in range(13):box('Telha cumeeira',(0,-3.36+(i+.5)*6.72/13,ridge+.06),(.28,.51,.16),roof[3],roofc,bevel=.04)
 # Porch lean-to roof: generous 2.6 m clear height and real spacious forecourt.
 for x in (-3.65,3.65):
  box('Sapata',(x,-5.55,.20),(.42,.43,.33),limestone[3],shell)
  box('Pilar varanda',(x,-5.55,1.53),(.24,.24,2.60),wood,shell)
  beam('Escora varanda',(x,-5.55,2.08),(x,-4.85,2.84),.18,.18,wood,shell)
  beam('Escora transversal',(x,-5.55,2.08),(x- math.copysign(.72,x),-5.55,2.74),.17,.18,wood,shell)
 box('Viga frontal alpendre',(0,-5.55,2.77),(7.9,.23,.24),wood,shell)
 mesh('Forro alpendre',[(-4.1,-2.93,3.39),(4.1,-2.93,3.39),(4.1,-5.92,2.82),(-4.1,-5.92,2.82)],[(0,1,2,3)],wood3,roofc)
 for j in range(8):
  y=-2.95-(j+.42)*2.97/8; z=3.40-(abs(y)-2.95)*.57/2.97
  for i in range(16):
   box('Telha alpendre',(-4.08+(i+.5)*8.16/16+(j%2)*.06,y,z),(.50,.43,.075),rng.choice(roof),roofc,rot=(.19,0,0),bevel=.018)
 # chimney, connected height to hearth structure
 chimney_x=-3.08 if kind=='ferreiro' else 3.0
 for j in range(8):box('Chaminé calcário',(chimney_x,1.6,4.02+j*.26),(.77,.78,.249),limestone[j%6],roofc)
 box('Cornija chaminé',(chimney_x,1.6,6.07),(.95,.95,.18),limestone[3],roofc)
 box('Boca escura',(chimney_x,1.6,6.18),(.55,.55,.04),wood3,roofc)
 # threshold and awning lanterns/sign, decorative pottery
 box('Degrau soleira',(0,-5.91,-.054),(7.85,.35,.12),limestone[1],shell,bevel=.035)
 lantern(-3.31,-5.66,2.22,shell);lantern(3.32,-5.66,2.22,shell)
 signboard(-3.16,-5.96,2.74,kind,shell)
 for x in (3.2,-3.15):
  for i in range(10):
   orb('Hera na coluna',(x+sin(i*.67)*.16,-5.75,.28+i*.23),(.16,.13,.16),rng.choice(leafs),flora)
   if i%4==0:orb('Flor hera',(x+sin(i*.67)*.16,-5.83,.33+i*.23),(.072,.075,.07),cream,flora)
 jug(3.35,-5.11,.06,.26,teal,flora)
 # furnished room: large clear aisle down centre/right; shelving on rear and side
 shelves(2.50,2.55,furn,kind=='olaria')
 bench(-2.48,.85,furn,2.2,.75)
 barrel(3.26,1.6,.06,.30,furn)
 box('Armário baixo',(3.30,-.6,.45),(1.18,.60,.86),sage,furn)
 box('Tampo armário',(3.30,-.6,.92),(1.28,.65,.10),wood2,furn)
 # Signature props in open front bay, away from side doorway and central aisle.
 if kind=='ferreiro':
  # Forge hearth black recess, arched opening, rectangular chimney hood supported by side columns.
  fx=-2.22;fy=-3.78
  box('Forgeiro base',(fx,fy,.36),(1.80,1.06,.70),limestone[1],work,bevel=.035)
  box('Mesa de fogo',(fx,fy,.77),(1.92,1.16,.16),limestone[3],work)
  # open front (negative y) recess, side supports, rear & arch
  for s in (-1,1):
   for i in range(4):box('Pilar do forno',(fx+s*.69,fy,.92+i*.27),(.38,.95,.25),limestone[i%6],work)
  box('Fundo forno',(fx,fy+.45,1.32),(1.38,.18,1.12),coal,work)
  arch(fx,fy-.55,1.54,.54,.83,work);box('Coifa alvenaria',(fx,fy,2.26),(1.64,.99,.45),limestone[0],work)
  firepile(fx,fy-.16,.88,work);pointlight('Brilho da forja',(fx,fy-.43,1.1),120,work)
  # anvil on trunk: custom prismatic metal mesh tapered horn
  ax=-1.25;ay=-5.01
  cyl('Cepo da bigorna',(ax,ay,.37),.33,.72,wood2,work,v=12,r2=.30)
  box('Base bigorna',(ax,ay,.79),(.48,.37,.14),iron,work)
  box('Corpo bigorna',(ax,ay,.98),(.33,.31,.29),iron,work,bevel=.055)
  box('Face bigorna',(ax,ay,1.13),(.68,.43,.13),steel,work,bevel=.025)
  v=[(ax+.28,ay-.19,1.06),(ax+.28,ay+.19,1.06),(ax+.28,ay-.19,1.18),(ax+.28,ay+.19,1.18),(ax+.84,ay,1.12),(ax+.58,ay,1.065)]
  mesh('Corno da bigorna',v,[(0,1,3,2),(0,2,4,5),(1,5,4,3),(2,3,4),(0,5,1)],steel,work)
  box('Martelo ferro',(ax-.13,ay,1.27),(.25,.12,.13),steel,work);box('Cabo martelo',(ax-.13,ay+.23,1.27),(.065,.42,.065),wood,work)
  # tongs and hammers on wood display rack to left
  bench(-2.77,-5.03,work,1.2,.53)
  for i in range(4):
   u=-3.12+i*.24
   beam('Cabo ferramenta',(u,-5.0,.94),(u,-4.95,1.38),.051,.051,wood2,work);box('Cabeça de ferramenta',(u,-4.95,1.37),(.19,.12,.10),steel,work)
  bucket=cyl('Balde de resfriamento',(.35,-4.08,.28),.23,.48,wood2,work,v=14,r2=.30)
  revolve('Aro balde',.35,-4.08,.45,[(.30,0),(.30,.045),(.273,.045),(.273,0)],iron,work)
 else:
  # clay kiln, hollow arched door in front; dome constructed in angular quadrants to avoid fake opening
  kx=-2.35;ky=-4.08;rr=.92
  box('Sapata forno cerâmico',(kx,ky,.15),(2.12,2.05,.27),limestone[3],work,bevel=.045)
  # refractory shell around open mouth (-Y); front section omitted on lower two rings
  rings=[(.94,.29),(.99,.54),(1.00,.85),(.93,1.15),(.79,1.50),(.58,1.79),(.34,1.98),(.29,2.14)]
  for j in range(len(rings)-1):
   r,z=rings[j];r2,z2=rings[j+1]
   for i in range(28):
    a=(i/28)*2*pi; a2=(i+1)/28*2*pi;mid=(a+a2)/2
    if j<=2 and abs(((mid+pi/2+pi)%(2*pi))-pi)<.61:continue
    v=[(kx+r*cos(a),ky+r*sin(a),z),(kx+r*cos(a2),ky+r*sin(a2),z),(kx+r2*cos(a2),ky+r2*sin(a2),z2),(kx+r2*cos(a),ky+r2*sin(a),z2)]
    ob=mesh('Fiada curva do forno',v,[(0,1,2,3)],roof[(j+i)%6],work)
    mod=ob.modifiers.new('Espessura refratária','SOLIDIFY');mod.thickness=.09
  # actual arch over mouth with cream stones
  arch(kx,ky-.93,.86,.53,.75,work)
  for s in (-1,1):
   for j in range(2):box('Ombreira forno',(kx+s*.65,ky-.91,.38+j*.27),(.23,.30,.25),limestone[2+j],work)
  box('Forno plataforma',(kx,ky-.08,.32),(1.14,1.10,.12),coal,work)
  firepile(kx,ky-.44,.41,work);pointlight('Brilho forno cerâmico',(kx,ky-.93,.64),80,work)
  cyl('Tubo chaminé',(kx,ky,2.16),.28,.56,roof[5],work,v=16,r2=.24)
  cyl('Colarinho chaminé',(kx,ky,2.44),.32,.12,roof[1],work,v=16)
  # Potter’s wheel with a real stool and jars; table placed inside the broad bay
  px=-.32;py=-4.35
  cyl('Torno pé',(px,py,.38),.23,.66,wood,work,r2=.18);cyl('Torno disco',(px,py,.73),.43,.095,wood2,work,v=24)
  jug(px,py,.79,.18,glaze[2],work);cyl('Banco assento',(px+.62,py,.46),.23,.085,wood,work)
  for a in (0,2*pi/3,4*pi/3):beam('Banco perna',(px+.62+.14*cos(a),py+.14*sin(a),.44),(px+.62+.22*cos(a),py+.22*sin(a),.06),.08,.08,wood,work)
  bench(.45,-5.21,work,1.52,.58)
  for i in range(4):jug(-.14+i*.32,-5.21,.925,rng.uniform(.105,.16),rng.choice(glaze),work)
  shelves(-2.56,2.45,furn,True)
  for x,y,r in [(3.1,-4.45,.35),(3.43,-3.84,.22),(-3.09,-5.13,.24)]:jug(x,y,.055,r,rng.choice(glaze),work)
 # Finished building objects all parented to empty and physically separated on studio stage.
 for c in (shell,roofc,furn,work,flora):
  for o in c.objects:o.parent=root
 root.location.x=x0
 root['footprint_m']='8 × 9';root['door_clear_m']='1.20 × 2.23';root['wide_bay_m']='2.55 × 2.46';root['interior_floor_m2']=44.3
 root['notes']='Aberturas reais; cobertura removível no Outliner; sem integração ao jogo.'
 return top,root
F,fr=build('ferreiro',-5.8);P,pr=build('olaria',5.8)
def figure(x,y,z=.06):
 for s in (-1,1):
  box('Bota escala',(x+s*.11,y-.035,z+.10),(.18,.31,.19),wood3,STAGE)
  beam('Perna escala',(x+s*.11,y,z+.20),(x+s*.10,y,z+.86),.14,.14,wood3,STAGE)
 box('Torso escala',(x,y,z+1.13),(.45,.26,.52),teal,STAGE,bevel=.07)
 for s in (-1,1):
  beam('Braço escala',(x+s*.25,y,z+1.35),(x+s*.32,y,z+1.0),.12,.13,teal,STAGE)
  orb('Mão escala',(x+s*.32,y,z+.97),(.062,.065,.09),skin,STAGE)
 orb('Cabeça escala',(x,y,z+1.62),(.135,.125,.16),skin,STAGE,2)
 box('Cinto escala',(x,y,z+.96),(.47,.28,.075),wood3,STAGE)
figure(-5.8+1.6,-6.27);figure(5.8+1.6,-6.27)
box('Piso estúdio',(0,0,-.30),(100,100,.19),material('Fundo de estúdio',(.49,.43,.36)),STAGE,bevel=.04)
def area(name,loc,target,energy,size,rgb):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.size=size;d.color=rgb
 o=bpy.data.objects.new(name,d);o.location=loc;STAGE.objects.link(o);o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Sol suave',(-9,-16,16),(0,0,2.2),3300,11,(1,.80,.62))
area('Preenchimento',(13,-3,13),(0,0,2.1),2600,10,(.76,.88,1))
area('Luz de recorte',(1,12,16),(0,0,2.5),3500,10,(1,.87,.68))
world=bpy.data.worlds.new('Ambiente');sc.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.44,.47,.52,1);world.node_tree.nodes['Background'].inputs[1].default_value=.42
camd=bpy.data.cameras.new('Câmera catálogo');cam=bpy.data.objects.new('Câmera catálogo',camd);STAGE.objects.link(cam);sc.camera=cam;camd.type='ORTHO'
def camera(loc,focus,scale):
 cam.location=loc;cam.rotation_euler=(Vector(focus)-cam.location).to_track_quat('-Z','Y').to_euler();camd.ortho_scale=scale
camera((11,-31,10),(0,-1.1,2.6),23.3)
sc.render.engine='CYCLES';sc.cycles.samples=40;sc.cycles.use_denoising=False;sc.render.resolution_x=1400;sc.render.resolution_y=850;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
sc['prototype']='Santuário — Forja & Olaria (modelos em escala métrica, não ligados ao jogo)'
sc['scale_human']='1.8 m';sc['source']='Referência artística kit oficinas, 24 dez. 2026'
# Metrics evaluated before stage only; roof is removable, props independent.
def count(c):
 deps=bpy.context.evaluated_depsgraph_get();t=0;n=0
 for o in c.all_objects:
  if o.type!='MESH':continue
  ob=o.evaluated_get(deps);m=ob.to_mesh();m.calc_loop_triangles();t+=len(m.loop_triangles);n+=1;ob.to_mesh_clear()
 return {'objects':n,'triangles':t}
metrics={'ferreiro':count(F),'olaria':count(P)}
(OUT/'metricas.json').write_text(json.dumps(metrics,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Oficinas-Santuario.blend'),compress=True)
sc.render.filepath=str(OUT/'oficinas-render.png');bpy.ops.render.render(write_still=True)
# roof and wall reveal: optional proof showing actual interiors, not saved as destructive changes.
for c in (F,P):
 for child in c.children:
  if child.name.startswith('Telhado'):child.hide_render=True
  if child.name.startswith('Arquitetura'):
   for o in child.objects:
    if o.name.startswith(('Frente','Pilar varanda','Viga frontal','Escora varanda','Escora transversal','Lanterna','Suporte de lanterna','Braço letreiro','Corrente letreiro','Escudo do ofício','Borda latão','Emblema','Cinta frontal')):o.hide_render=True
camera((13,-25,26),(0,-.8,1.0),23.5);sc.render.resolution_x=1400;sc.render.resolution_y=920;sc.cycles.samples=32
sc.render.filepath=str(OUT/'oficinas-interior.png');bpy.ops.render.render(write_still=True)
print('OK_OFICINAS',metrics)
