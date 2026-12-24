"""Santuário: casa familiar, 12 × 10 m, dois pavimentos. Blender 4.3+."""
import bpy, math, random, json
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
OUT=Path(__file__).resolve().parent
random.seed(2026)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.length_unit='METERS';sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.render.resolution_x=1300;sc.render.resolution_y=930;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB';sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.render.threads_mode='FIXED';sc.render.threads=1
cols={}
for n in ('01 Fundação e pisos','02 Fachada - removível','03 Laterais e fundo','04 Telhado - removível','05 Divisórias','06 Escada e balaustrada','07 Mobília térreo','08 Mobília pavimento superior','09 Jardim e detalhes','10 Escala humana','11 Estúdio'):
 c=bpy.data.collections.new(n);sc.collection.children.link(c);cols[n]=c
BASE,FRONT,WALL,ROOF,INT,STAIR,FURN,UP,GARDEN,HUMAN,STUDIO=cols.values()
def mat(name,col,rough=.8,metal=0,noise=0):
 cv=lambda a:a/12.92 if a<.04045 else ((a+.055)/1.055)**2.4
 rgb=tuple(cv(v) for v in col)
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True;n=m.node_tree.nodes;p=n.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if noise:
  t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=7;t.inputs['Detail'].default_value=2
  r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.1;r.color_ramp.elements[0].color=(*(v*.72 for v in rgb),1);r.color_ramp.elements[1].position=.9;r.color_ramp.elements[1].color=(*(min(1,v*1.15) for v in rgb),1)
  b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=noise;b.inputs['Distance'].default_value=.035;m.node_tree.links.new(t.outputs['Fac'],r.inputs[0]);m.node_tree.links.new(r.outputs[0],p.inputs['Base Color']);m.node_tree.links.new(t.outputs['Fac'],b.inputs['Height']);m.node_tree.links.new(b.outputs['Normal'],p.inputs['Normal'])
 return m
plaster=mat('Reboco cal',(.85,.73,.57),noise=.22);stone=[mat('Calcário %02d'%i,(.73+d,.60+d,.45+d),noise=.18) for i,d in enumerate((-.06,0,.04,.09,.14))];mortar=mat('Argamassa',(.42,.34,.23));timber=mat('Carvalho escuro',(.35,.185,.09),noise=.12);wood=mat('Madeira mel',(.52,.32,.15),noise=.13);dark=mat('Madeira antiga',(.23,.12,.07));green=mat('Veneziana sálvia',(.27,.43,.34),noise=.09);teal=mat('Cerâmica teal',(.11,.40,.36),.32);gold=mat('Latão',(.78,.52,.18),.38,.55);tiles=[mat('Terracota %d'%i,(.67+d,.34+d*.65,.20+d*.45),noise=.1) for i,d in enumerate((-.07,-.03,0,.045,.09))];floors=[mat('Madeira piso %d'%i,(.59+d,.43+d*.7,.26+d*.6),noise=.13) for i,d in enumerate((-.06,-.02,.04,.10))];linen=mat('Linho',(.89,.83,.68));rug=mat('Tapete jade',(.13,.30,.25));rust=mat('Tapete ferrugem',(.52,.29,.19));iron=mat('Ferro',(.15,.15,.14),.45,.64);skin=mat('Pele',(.67,.42,.25));foliage=[mat('Folhas %d'%i,(.23+d,.41+d,.10+d*.45)) for i,d in enumerate((0,.05,.10,.16))];floral=[mat('Flor creme',(.95,.88,.71)),mat('Flor lavanda',(.55,.29,.63)),mat('Flor açafrão',(.86,.54,.14))];soil=mat('Terra',(.24,.14,.08));glass=mat('Vidro âmbar',(.88,.52,.18),.30)
p=glass.node_tree.nodes.get('Principled BSDF');p.inputs['Emission Color'].default_value=(.85,.36,.05,1);p.inputs['Emission Strength'].default_value=.32
fire=mat('Brasa',(.92,.23,.035));p=fire.node_tree.nodes.get('Principled BSDF');p.inputs['Emission Color'].default_value=(1,.13,.018,1);p.inputs['Emission Strength'].default_value=1.3
meshcache={}
def mesh(name,verts,faces,m,col):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();me.materials.append(m);o=bpy.data.objects.new(name,me);col.objects.link(o);return o
def box(name,loc,dim,m,col,rot=(0,0,0),bevel=.022):
 d=tuple(round(float(v),5) for v in dim);b=min(bevel,min(d)*.18);key=(d,m.name,b)
 if key not in meshcache:
  x,y,z=(v/2 for v in d);xm=x-b;ym=y-b
  rings=[]
  for zz,q in ((-z,b*.6),(-z+b,0),(z-b,0),(z,b*.6)):
   a=x-q;h=y-q;k=max(.001,b-q)
   rings.extend([(a-k,h,zz),(-a+k,h,zz),(-a,h-k,zz),(-a,-h+k,zz),(-a+k,-h,zz),(a-k,-h,zz),(a,-h+k,zz),(a,h-k,zz)])
  faces=[tuple(reversed(range(8))),tuple(range(24,32))]
  for j in range(3):
   for i in range(8):faces.append((j*8+i,j*8+(i+1)%8,(j+1)*8+(i+1)%8,(j+1)*8+i))
  me=bpy.data.meshes.new(name);me.from_pydata(rings,[],faces);me.update();me.materials.append(m);meshcache[key]=me
 o=bpy.data.objects.new(name,meshcache[key]);col.objects.link(o);o.location=loc;o.rotation_euler=rot;return o
def beam(name,a,b,w,d,m,c):
 v=Vector(b)-Vector(a);o=box(name,(Vector(a)+Vector(b))/2,(w,d,v.length),m,c);o.rotation_mode='QUATERNION';o.rotation_quaternion=v.to_track_quat('Z','Y');return o
def cyl(name,loc,r,depth,m,c,n=12,r2=None):
 key=('cyl',r,depth,m.name,n,r2)
 if key not in meshcache:
  R=r if r2 is None else r2
  vs=[(rr*cos(i*2*pi/n),rr*sin(i*2*pi/n),zz) for rr,zz in ((r,-depth/2),(R,depth/2)) for i in range(n)]
  fs=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
  me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update();me.materials.append(m);meshcache[key]=me
 ob=bpy.data.objects.new(name,meshcache[key]);c.objects.link(ob);ob.location=loc;return ob
def panel(name,a,b,low,high,coord,axis,c,m=plaster,th=.25):
 if b-a<.005 or high-low<.005:return
 p=((a+b)/2,coord,(low+high)/2) if axis=='X' else (coord,(a+b)/2,(low+high)/2)
 d=(b-a,th,high-low) if axis=='X' else (th,b-a,high-low)
 return box(name,p,d,m,c,bevel=.013)
def wall(name,a,b,pos,axis,ops,c,z=0,h=2.85,th=.27):
 x=a
 for mid,w,low,high in sorted(ops):
  l,r=mid-w/2,mid+w/2
  panel(name+' pano',x,l,z,z+h,pos,axis,c,th=th)
  panel(name+' peitoril',l,r,z,z+low,pos,axis,c,th=th)
  panel(name+' verga',l,r,z+high,z+h,pos,axis,c,th=th)
  x=r
 panel(name+' pano',x,b,z,z+h,pos,axis,c,th=th)
def course(name,a,b,coord,axis,z,row,c,openings):
 t=a-(.31 if row%2 else .05)
 while t<b:
  l,r=max(a,t),min(b,t+.58)
  if r-l>.025 and not any(l<mid+w/2+.04 and r>mid-w/2-.04 and z+.18>=lo and z-.18<=hi for mid,w,lo,hi in openings):
   panel(name,l,r,z-.13,z+.13,coord,axis,c,random.choice(stone),.14)
  t+=.60
W=12;D=10;H=3.12;UPBASE=3.12;EH=6.04;RIDGE=8.17
box('Fundação sólida',(0,0,-.18),(12.24,10.24,.36),stone[1],BASE)
box('Piso estrutural térreo',(0,0,-.035),(11.70,9.70,.07),dark,BASE)
def floorplanks(z,cut=False):
 # upper opening x [-.48,1.48], y [-1.94,2.84]
 for j in range(23):
  y=-4.83+(j+.5)*9.66/23;depth=9.66/23-.014
  for i in range(10):
   x=-5.83+(i+.5)*11.66/10;width=11.66/10-.016
   a,b=x-width/2,x+width/2;lo,hi=y-depth/2,y+depth/2
   if not cut or hi<=-1.94 or lo>=2.84 or b<=-.48 or a>=1.48:
    box('Tábua piso', (x,y,z+.017),(width,depth,.034),random.choice(floors),BASE,.0 if False else (0,0,0),.008)
   else:
    # subtract rectangular opening, split boards instead of hiding solid geometry.
    for aa,bb,ll,hh in ((a,min(b,-.48),lo,hi),(max(a,1.48),b,lo,hi),(max(a,-.48),min(b,1.48),lo,min(hi,-1.94)),(max(a,-.48),min(b,1.48),max(lo,2.84),hi)):
     if bb-aa>.012 and hh-ll>.012:box('Tábua recortada',((aa+bb)/2,(ll+hh)/2,z+.017),(bb-aa,hh-ll,.034),random.choice(floors),BASE,bevel=.008)
floorplanks(0)
# Four structural upper slab sections, actual hole in floor. Cut plane dimensions align with opening.
for a,b,l,r in [(-5.83,-.48,-4.83,4.83),(1.48,5.83,-4.83,4.83),(-.48,1.48,-4.83,-1.94),(-.48,1.48,2.84,4.83)]:
 box('Vigamento estrutural superior',((a+b)/2,(l+r)/2,UPBASE-.12),(b-a,r-l,.24),dark,BASE,bevel=.015)
floorplanks(UPBASE,True)
ops0=[(x,1.14,.90,2.18) for x in (-4.35,-2.45,2.45,4.35)]+[(0,1.34,0,2.28)]
ops1=[(x,1.16,.74,2.04) for x in (-4.35,-2.45,0,2.45,4.35)]
side=[(x,1.13,.87,2.17) for x in (-3.1,2.35)]
back=[(x,1.12,.87,2.17) for x in (-4.35,-2.45,0,2.45,4.35)]
for z,ops in ((0,ops0),(UPBASE,ops1)):
 wall('Frente',-6,6,-5,'X',ops,FRONT,z,2.85)
 wall('Fundo',-6,6,5,'X',back,WALL,z,2.85)
 wall('Lateral oeste',-4.86,4.86,-6,'Y',side,WALL,z,2.85)
 wall('Lateral leste',-4.86,4.86,6,'Y',side,WALL,z,2.85)
for row in range(3):
 z=.17+.29*row
 for a,b,pos,ax,ops,c in [(-6,6,-5.19,'X',ops0,FRONT),(-6,6,5.19,'X',back,WALL),(-4.9,4.9,-6.19,'Y',side,WALL),(-4.9,4.9,6.19,'Y',side,WALL)]:
  course('Fiada calcário',a,b,pos,ax,z,row,c,ops)
def window(x,y,z,angle,c,shutters=True):
 # window located surface, depth -y outside; preserve opening in wall.
 def p(u,v,k):return x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),z+k
 def b(name,u,v,k,d,m):return box(name,p(u,v,k),d,m,c,rot=(0,0,angle),bevel=.014)
 b('Vidro',0,0,0,(1.055,.052,1.12),glass)
 for s in (-1,1):
  b('Moldura lateral',s*.596,-.04,0,(.14,.31,1.35),stone[2])
  if shutters:
   b('Veneziana aberta',s*.86,-.15,0,(.40,.12,1.16),green)
   for h in (-.39,.30):b('Ferragem veneziana',s*.86,-.222,h,(.40,.04,.063),dark)
   for j in range(3):b('Junta veneziana',s*.86-.11+j*.11,-.217,0,(.014,.018,1.13),wood)
 for z1 in (-.66,.66):b('Verga e peitoril',0,-.05,z1,(1.44,.37,.16),stone[3])
 for u in (-.35,0,.35):b('Caixilho',u,-.06,0,(.058,.08,1.13),dark)
 for h in (-.19,.22):b('Travessa',0,-.075,h,(1.09,.07,.065),dark)
for level,ops in ((0,ops0),(UPBASE,ops1)):
 for x,w,lo,hi in ops:
  if lo>0:window(x,-5.15,level+(lo+hi)/2,0,FRONT)
 for x,w,lo,hi in back:window(x,5.15,level+(lo+hi)/2,pi,WALL)
 for y,w,lo,hi in side:
  window(-6.15,y,level+(lo+hi)/2,-pi/2,WALL);window(6.15,y,level+(lo+hi)/2,pi/2,WALL)
# Arch front portal: genuine rectangular opening, arch trim outside, open leaf.
for x in (-.80,.80):
 for i in range(5):box('Ombreira de pedra',(x,-5.20,.18+i*.36),(.24,.28,.34),random.choice(stone),FRONT)
for i in range(12):
 a=i*pi/12+.012;b=(i+1)*pi/12-.012;ri=.67;ro=.96;cz=1.78
 vertices=[(r*cos(t),-5.36,cz+r*sin(t)) for t,r in ((a,ri),(a,ro),(b,ro),(b,ri))]
 mesh('Aduela do portal',vertices+[(x,-5.08,z) for x,y,z in vertices],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],stone[i%len(stone)],FRONT)
for j in range(7):box('Folha porta aberta',(-.61,-4.83+j*.171,1.10),(.10,.165,2.20),green,FRONT)
for z in (.37,1.70):box('Trava porta',(-.55,-4.32,z),(.11,1.18,.08),dark,FRONT)
cyl('Maçaneta',(-.52,-3.78,1.10),.043,.065,gold,FRONT)
# Timber bands at floor line, vertical divisions, braces. No beam crosses portal.
for x in (-5.94,5.94):
 for y in (-4.95,4.95):
  box('Pilar de quina',(x,y,3.02),(.26,.26,6.04),timber,FRONT if y<0 else WALL)
for y,c in ((-5.18,FRONT),(5.18,WALL)):
 for z in (2.88,3.13,5.92):box('Cinta de vigas',(0,y,z),(12.12,.20,.23),timber,c)
 for x in (-5.88,-3.40,-1.43,1.43,3.40,5.88):
  for z in (1.53,4.65):box('Montante fachada',(x,y,z),(.18,.19,2.68),timber,c)
for x in (-6.17,6.17):
 for z in (2.88,3.13,5.92):box('Cinta lateral',(x,0,z),(.20,10,.23),timber,WALL)
 for y in (-4.82,-1.65,.72,4.82):
  for z in (1.54,4.66):box('Montante lateral',(x,y,z),(.18,.19,2.66),timber,WALL)
 for sign in (-1,1):
  for z in (0,UPBASE):
   beam('Diagonal de contraventamento',(x,sign*4.82,z+1.9),(x,sign*3.8,z+2.82),.16,.14,timber,WALL)
# Main roof, asphalt-like tiles independently editable. Gable front center.
half=5.38;slope=math.atan2(RIDGE-EH,half)
for s in (-1,1):
 mesh('Subtelhado',[(-6.39,0,RIDGE),(6.39,0,RIDGE),(6.39,s*half,EH),(-6.39,s*half,EH)],[(0,1,2,3)],dark,ROOF)
 for row in range(15):
  y=(row+.35)*half/15;zz=RIDGE-y*(RIDGE-EH)/half+.07
  for j in range(24):
   x=-6.32+(j+.5)*12.64/24+(row%2)*.085
   box('Telha', (x,s*y,zz),(.513,.41,.093),random.choice(tiles),ROOF,(-s*(slope+.07),0,0),.016)
 box('Beiral',(0,s*half,EH),(12.90,.19,.24),timber,ROOF)
for j in range(24):box('Cumeeira',(-6.25+(j+.5)*12.5/24,0,RIDGE+.09),(.524,.30,.17),tiles[3],ROOF,bevel=.033)
for x in (-6,6):
 mesh('Empena lateral',[(x,-5,EH),(x,5,EH),(x,0,RIDGE)],[(0,1,2)],plaster,ROOF)
 for s in (-1,1):
  beam('Viga inclinada',(x*1.035,s*5.3,EH),(x*1.035,0,RIDGE),.19,.19,timber,ROOF)
  beam('Travessa empena',(x*1.02,s*2.8,EH),(x*1.02,0,RIDGE-.16),.16,.14,timber,ROOF)
# Central vented gable, joining roof at its pitch: frontage x +-1.85, y -5.45→-3.1.
mesh('Frontão central',[(-1.83,-5.30,EH),(1.83,-5.30,EH),(0,-5.30,7.64)],[(0,1,2)],plaster,ROOF)
for s in (-1,1):
 beam('Testeira do frontão',(s*1.97,-5.4,EH),(0,-5.4,7.78),.19,.17,timber,ROOF)
 beam('Escora frontão',(s*1.6,-5.38,EH+.10),(0,-5.38,7.55),.13,.15,timber,ROOF)
 for row in range(7):
  u=(row+.5)*1.95/7
  for j in range(5):
   y=-5.42+(j+.5)*2.2/5
   # cap dips into main roof toward ridge, trimming unneeded pieces
   z=7.76-u*.84
   if z>RIDGE-abs(y)*(RIDGE-EH)/half+.045:
    box('Telha frontão',(s*u,y,z),(.32,.48,.08),random.choice(tiles),ROOF,(0,s*math.atan(.84),0),.014)
box('Dintel frontão',(0,-5.38,EH+.10),(3.71,.18,.18),timber,ROOF)
box('Montante frontão',(0,-5.38,6.82),(.17,.18,1.50),timber,ROOF)
# Chimney stack each side, stone slightly irregular colors.
for x,y in ((-4.95,.70),(4.90,1.10)):
 for j in range(6):box('Chaminé fiada',(x,y,7.72+j*.235),(.78,.78,.22),random.choice(stone),ROOF)
 box('Chaminé cornija',(x,y,9.08),(.95,.93,.16),stone[3],ROOF)
 box('Chaminé boca',(x,y,9.18),(.58,.55,.055),dark,ROOF)
# Deep covered veranda, broad real walking path, low steps.
box('Veranda superfície',(0,-6.07,-.07),(12.0,1.9,.14),stone[2],BASE)
box('Degrau inteiro',(0,-7.11,-.16),(11.80,.42,.14),stone[1],BASE)
for x in (-5.85,-3.45,-1.40,1.40,3.45,5.85):
 box('Pilar varanda',(x,-6.78,1.30),(.22,.22,2.6),timber,FRONT)
 box('Sapata',(x,-6.78,.12),(.34,.34,.24),stone[2],FRONT)
 for s in (-1,1):
  if abs(x+s*.58)<6:beam('Mão francesa',(x,-6.78,2.15),(x+s*.58,-6.78,2.55),.14,.14,timber,FRONT)
box('Viga alpendre',(0,-6.78,2.61),(12.2,.22,.24),timber,FRONT)
for row in range(6):
 y=-5.03-(row+.5)*1.95/6;z=3.05+(y+5.03)*.25
 for j in range(25):box('Telha alpendre',(-6.15+(j+.5)*12.30/25+(row%2)*.065,y,z),(.48,.37,.08),random.choice(tiles),FRONT,(math.atan(.25),0,0),.015)
# Interior partitions: 3.3 m central zone and 1.14 m real door openings.
for z in (0,UPBASE):
 for x in (-1.65,1.65):
  wall('Divisória longitudinal',-4.82,4.82,x,'Y',[(-3.15,1.16,0,2.18),(3.68,1.16,0,2.18)],INT,z,2.78,.16)
 for x in (-3.73,3.73):box('Divisória transversal',(x,.58,z+1.39),(4.05,.16,2.78),plaster,INT)
# Actual 18 treads of 0.26 m, rise 0.1733; top landing at y=2.84.
steps=18;rise=UPBASE/steps;run=4.68/steps;start=-1.84;center=.50;width=1.38
for i in range(steps):
 z=(i+1)*rise;y=start+(i+.5)*run
 box('Degrau / espelho sólido',(center,y,z/2),(width,run+.006,z),wood,STAIR,bevel=.008)
 box('Nariz degrau',(center,y-run/2+.01,z-.025),(width+.055,.065,.055),timber,STAIR,bevel=.009)
for side in (-1,1):
 x=center+side*.76
 for i in (0,4,8,12,17):
  y=start+(i+.5)*run;z=(i+1)*rise
  box('Balaústre escada',(x,y,z+.47),(.08,.08,.94),timber,STAIR)
 beam('Corrimão inclinado',(x,start+.13,rise+.94),(x,start+(17.5)*run,UPBASE+.94),.10,.095,timber,STAIR)
# Guardrails around opening at top, leave rear landing accessible. Left guard prevents falls.
for x in (-.49,1.49):
 for y in (-1.90,-.75,.40,1.55,2.72):
  box('Balaústre mezanino',(x,y,UPBASE+.49),(.085,.085,.98),timber,STAIR)
 box('Corrimão mezanino',(x,.41,UPBASE+.98),(.12,4.78,.08),wood,STAIR)
for x in (-.49,.50,1.49):box('Balaústre frontal',(x,-1.91,UPBASE+.49),(.085,.085,.98),timber,STAIR)
box('Corrimão frontal',(.50,-1.91,UPBASE+.98),(2.05,.12,.09),wood,STAIR)
# Furnished, clear rooms. Useful furniture in groups, not welded mesh.
def table(x,y,w,d,z,c,h=.76):
 box('Tampo',(x,y,z+h),(w,d,.10),wood,c)
 for a in (-1,1):
  for b in (-1,1):box('Pé da mesa',(x+a*(w/2-.13),y+b*(d/2-.13),z+h*.46),(.12,.12,h-.07),timber,c)
def chair(x,y,z,c,angle=0):
 for a in (-1,1):
  for b in (-1,1):box('Pé cadeira',(x+a*.18,y+b*.17,z+.22),(.075,.075,.43),timber,c)
 box('Assento',(x,y,z+.46),(.49,.46,.10),wood,c)
 box('Encosto',(x-.30*sin(angle),y+.30*cos(angle),z+.75),(.48,.10,.45),wood,c,(0,0,angle))
def shelf(x,y,z,c,w=1.35):
 box('Estante costas',(x,y,z+1.0),(w,.16,1.95),dark,c)
 for h in (.20,.65,1.1,1.55,1.92):box('Prateleira',(x,y-.18,z+h),(w,.46,.06),wood,c)
 for h in (.65,1.1,1.55):
  for i in range(5):box('Livro',(x-w*.35+i*w*.17,y-.15,z+h+.15),(w*.12,.24,.27),random.choice([teal,rug,linen,rust,gold]),c)
 for x1 in (x-w/2+.04,x+w/2-.04):box('Estante lateral',(x1,y-.16,z+1),(.08,.48,1.93),timber,c)
def carpet(x,y,w,d,z,c,col=rug):
 box('Tapete',(x,y,z+.055),(w,d,.026),col,c,bevel=.004)
 for sign in (-1,1):
  box('Debrum tapete',(x+sign*(w/2-.06),y,z+.073),(.047,d-.08,.017),gold,c,bevel=.003)
  box('Debrum tapete',(x,y+sign*(d/2-.06),z+.073),(w-.08,.047,.017),gold,c,bevel=.003)
def bed(x,y,z,c,wide=1.55):
 box('Estrado',(x,y,z+.31),(wide+.18,2.08,.23),timber,c)
 box('Colchão',(x,y,z+.50),(wide,1.98,.17),linen,c,bevel=.05)
 box('Cobertor',(x,y-.25,z+.62),(wide-.02,1.49,.14),rug,c,bevel=.05)
 box('Cabeceira',(x,y+1.04,z+.67),(wide+.2,.12,1.20),wood,c)
 for j in (-1,1):box('Travesseiro',(x+j*wide*.23,y+.65,z+.65),(wide*.42,.40,.14),linen,c,bevel=.046)
def cabinet(x,y,z,c):
 box('Armário',(x,y,z+1.0),(1.12,.57,1.92),wood,c)
 for s in (-1,1):
  box('Porta armário',(x+s*.28,y-.31,z+1.0),(.52,.09,1.72),timber,c)
  cyl('Puxador',(x+s*.07,y-.38,z+1.0),.035,.04,gold,c)
def hearth(x,y,z,c):
 for u in (-.54,.54):box('Ombreira lareira',(x,y+u,z+.60),(.61,.26,1.2),stone[2],c)
 box('Lareira fundo',(x-.23,y,z+.60),(.16,.91,1.20),stone[0],c)
 box('Viga lareira',(x,y,z+1.25),(.78,1.43,.16),wood,c)
 box('Chaminé interna',(x-.18,y,z+2.10),(.41,1.27,1.56),stone[1],c)
 box('Plataforma lareira',(x+.10,y,z+.08),(1.10,1.44,.15),stone[1],c)
 for j in range(4):cyl('Lenha incandescente',(x+.06,y-.34+j*.22,z+.22),.09,.28,fire,c)
# front living, kitchen/dining; storage and guest bedroom rear.
carpet(-3.80,-2.54,3.05,3.15,0,FURN);hearth(-5.64,-1.43,0,FURN)
box('Sofá',( -5.02,-3.23,.4),(.89,1.95,.5),wood,FURN,bevel=.06)
box('Sofá encosto',(-5.42,-3.23,.81),(.28,2.0,.70),wood,FURN)
for y in (-3.85,-3.25,-2.65):box('Almofada de sofá',(-4.91,y,.68),(.68,.52,.20),linen,FURN,bevel=.05)
table(-3.75,-2.94,1.32,.72,0,FURN,.48);cyl('Jarra da sala',(-3.75,-2.94,.67),.14,.28,teal,FURN,r2=.1);shelf(-3.60,.25,0,FURN)
carpet(3.80,-2.55,3.05,3.10,0,FURN,rust);table(3.86,-2.63,1.65,1.05,0,FURN)
for a,b,t in ((3.95,-3.48,pi),(3.95,-1.80,0),(4.94,-2.64,pi/2)):chair(a,b,0,FURN,t)
for j in range(3):cyl('Prato',(3.45+j*.36,-2.63,.84),.14,.045,teal,FURN)
for y in (-3.96,-1.4,-.67,-.05):
 box('Armário cozinha',(5.48,y,.44),(.67,.67,.86),green,FURN);box('Bancada',(5.48,y,.91),(.71,.73,.095),wood,FURN)
box('Fogão a lenha',(5.48,-3.20,.47),(.74,.78,.93),stone[2],FURN);box('Chapa de ferro',(5.48,-3.20,.98),(.80,.82,.08),iron,FURN);cyl('Panela ferro',(5.48,-3.22,1.15),.19,.28,iron,FURN)
for x,y in ((5.47,-1.40),(5.48,-.64)):cyl('Moringa',(x,y,1.08),.12,.28,teal,FURN,r2=.12)
shelf(-4.40,4.53,0,FURN,2.1)
for i in range(3):box('Caixa mantimentos',(-5+i*.67,2.25,.30),(.56,.65,.60),wood,FURN)
bed(4.6,3.52,0,FURN);cabinet(3.05,4.46,0,FURN)
# Upper rooms: 3 bedrooms + study separated.
for x,y in ((-4.40,-2.8),(4.40,-2.8),(4.40,3.45)):
 carpet(x,y,2.75,2.6,UPBASE,UP);bed(x+.10,y+.32,UPBASE,UP,1.52);table(x-1.24,y+.4,.5,.52,UPBASE,UP,.58);cyl('Lamparina',(x-1.24,y+.4,UPBASE+.77),.10,.27,gold,UP)
cabinet(-4.80,4.35,UPBASE,UP);shelf(-3.15,4.50,UPBASE,UP);table(-3.85,2.8,1.4,.82,UPBASE,UP);chair(-3.85,2.05,UPBASE,UP,pi)
box('Livro aberto',(-3.72,2.8,UPBASE+.84),(.42,.31,.065),linen,UP)
# Garden foliage with folded leaves and small blooms. Roof/front displays.
def leafcluster(x,y,z,c,count=26,span=.6):
 for j in range(count):
  a=random.uniform(0,2*pi);L=random.uniform(.13,.24);w=L*.48
  o=Vector((x+random.uniform(-span,span),y+random.uniform(-.11,.11),z+random.uniform(-.09,.15)))
  d=Vector((cos(a)*L,-.048,sin(a)*L));q=Vector((-sin(a)*w,-.02,cos(a)*w))
  mesh('Folha dobrada',[o,o+d*.43+q,o+d,o+d*.43-q,o+d*.5+Vector((0,-.055,0))],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],random.choice(foliage),c)
 for j in range(max(3,count//4)):
  xx=x+random.uniform(-span,span);zz=z+random.uniform(.08,.25);yy=y-.07
  for k in range(5):cyl('Pétala',(xx+.045*cos(k*2*pi/5),yy+.045*sin(k*2*pi/5),zz),.051,.035,floral[j%3],c,6)
for level,ops in ((0,ops0),(UPBASE,ops1)):
 for x,w,lo,hi in ops:
  if lo<=0:continue
  zz=level+lo-.12
  box('Jardineira',(x,-5.42,zz),(1.48,.42,.26),wood,GARDEN)
  box('Terra',(x,-5.42,zz+.14),(1.35,.34,.047),soil,GARDEN)
  leafcluster(x,-5.48,zz+.23,GARDEN,19,.6)
for x in (-5.60,5.60):
 for j in range(12):leafcluster(x+sin(j*.7)*.14,-5.20,.36+j*.23,GARDEN,5,.15)
for x in (-1.21,1.21,-5.02,5.02):
 y=-5.38
 beam('Suporte lampião',(x,-5.16,2.27),(x,y-.22,2.27),.065,.07,gold,FRONT)
 box('Lanterna vidro',(x,y-.20,2.06),(.20,.20,.34),glass,FRONT)
 for a in (-1,1):
  for b in (-1,1):box('Armação lâmpada',(x+a*.11,y-.20+b*.11,2.06),(.035,.035,.36),gold,FRONT)
 for z in (1.84,2.26):box('Tampa lâmpada',(x,y-.20,z),(.26,.26,.07),gold,FRONT)
# benches on veranda, exterior props, not in entry path.
for x in (-4.65,4.65):
 box('Banco varanda',(x,-5.77,.48),(1.58,.45,.10),wood,GARDEN)
 for u in (-.62,.62):box('Pé banco',(x+u,-5.77,.23),(.1,.38,.46),timber,GARDEN)
 cyl('Moringa',(x*.83,-5.28,.28),.23,.55,teal,GARDEN,r2=.15)
# 1.8 m scale mannequin. Artist only, not geometry.
def human(x,y,z,c):
 for s in (-1,1):
  box('Bota',(x+s*.11,y-.05,z+.09),(.19,.31,.18),dark,c);beam('Perna',(x+s*.11,y,z+.18),(x+s*.11,y,z+.89),.14,.15,timber,c)
 box('Túnica',(x,y,z+1.16),(.45,.28,.54),rug,c,bevel=.055)
 for s in (-1,1):beam('Braço',(x+s*.26,y,z+1.37),(x+s*.32,y,z+1.02),.13,.12,rug,c)
 cyl('Cabeça',(x,y,z+1.65),.133,.30,skin,c,10)
 box('Cabelo',(x,y+.02,z+1.77),(.24,.23,.10),dark,c)
 box('Cinto',(x,y,z+.93),(.46,.28,.10),dark,c)
human(.60,-7.46,0,HUMAN)
# studio
box('Piso estúdio',(0,0,-.44),(32,32,.12),mat('Fundo neutro',(.62,.54,.45)),STUDIO,.0 if False else (0,0,0),.04)
world=bpy.data.worlds.new('Mundo');sc.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.51,.52,.57,1);world.node_tree.nodes['Background'].inputs[1].default_value=.45
def area(name,loc,energy,size,color,target=(0,0,3)):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);STUDIO.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Chave',(-10,-15,17),4000,9,(1,.84,.69));area('Preenchimento',(10,-6,9),2100,10,(.76,.87,1));area('Recorte',(-2,12,17),3300,10,(1,.9,.72))
for z in (2.57,5.76):
 for x in (-3.8,3.8):
  for y in (-2.25,2.8):
   d=bpy.data.lights.new('Luz local','POINT');d.color=(1,.67,.32);d.energy=52;d.shadow_soft_size=.5;o=bpy.data.objects.new('Luz local',d);STUDIO.objects.link(o);o.location=(x,y,z)
camera_data=bpy.data.cameras.new('Câmera');camera_ob=bpy.data.objects.new('Câmera',camera_data);STUDIO.objects.link(camera_ob);sc.camera=camera_ob;camera_data.type='ORTHO'
def camera(loc,target,scale):
 camera_ob.location=loc;camera_ob.rotation_euler=(Vector(target)-camera_ob.location).to_track_quat('-Z','Y').to_euler();camera_data.ortho_scale=scale
camera((14,-29,15),(0,-.5,4.2),20.2)
sc['modelo']='Sobrado do Santuário; 12 × 10 m, pé-direito 2,85 m, 2 pavimentos'
sc['altura_livre_porta_m']=2.28;sc['largura_porta_m']=1.34;sc['altura_piso_superior_m']=UPBASE;sc['degraus']=18
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Sobrado-Santuario.blend'),compress=True)
# QA conservative actual mesh check via BVH for structural walking path.
from mathutils.bvhtree import BVHTree
def bvh(cols):
 vs=[];fs=[]
 for col in cols:
  for ob in col.objects:
   if ob.type!='MESH':continue
   off=len(vs);vs.extend(ob.matrix_world@v.co for v in ob.data.vertices);fs.extend(tuple(off+i for i in p.vertices) for p in ob.data.polygons)
 return BVHTree.FromPolygons(vs,fs,all_triangles=False)
bpy.context.view_layer.update()
structure=bvh([FRONT,WALL,INT,BASE,STAIR])
door=[]
for x in (-.29,-.10,.1,.28):
 for z in (.25,1.0,1.69,2.1):
  # doorway from porch to hall, only through wall extent
  hit=structure.ray_cast(Vector((x,-5.67,z)),Vector((0,1,0)),1.02)[0]
  door.append(hit is None)
stair=[]
for i in range(steps):
 y=start+(i+.5)*run;expect=(i+1)*rise
 for x in (center-.44,center,center+.44):
  hit=structure.ray_cast(Vector((x,y,UPBASE+1.8)),Vector((0,0,-1)),UPBASE+2.0)[0]
  stair.append(hit is not None and abs(hit.z-expect)<=.035)
stats={}
for c in (BASE,FRONT,WALL,ROOF,INT,STAIR,FURN,UP,GARDEN):
 tri=0
 for ob in c.objects:
  if ob.type=='MESH':ob.data.calc_loop_triangles();tri+=len(ob.data.loop_triangles)
 stats[c.name]={'objetos':len(c.objects),'triangulos':tri}
qa={'dimensoes_m':[12,10],'altura_piso_superior_m':3.12,'pe_direito_m':2.85,'entrada_livre_m':[1.34,2.28],'passagem_porta':{'passaram':sum(door),'total':len(door)},'escada':{'passaram':sum(stair),'total':len(stair),'subida':rise,'profundidade':run,'largura':width},'geometria':stats,'triangulos':sum(d['triangulos'] for d in stats.values()),'metodo':'Raios BVH através da entrada e verticais sobre cada degrau; não é teste do motor.'}
(OUT/'metricas.json').write_text(json.dumps(qa,ensure_ascii=False,indent=2));print('QA',qa,flush=True)
sc.render.filepath=str(OUT/'sobrado-exterior.png');bpy.ops.render.render(write_still=True)
# Real cutaway, hide facade and roof only for art display. Whole .blend saved before these edits.
FRONT.hide_render=True;ROOF.hide_render=True;GARDEN.hide_render=True;HUMAN.hide_render=True
# Hide only front-facing portions of partitions in cutaway. Their original geometry remains in file.
INT.hide_render=True
for zz in (0,UPBASE):
 for xx in (-1.65,1.65):
  for a,b in [(-4.82,-3.72),(-2.58,3.10),(4.26,4.82)]:
   box('Parede cortada (estúdio)',(xx,(a+b)/2,zz+.35),(.16,b-a,.7),plaster,STUDIO)
 for x in (-3.73,3.73):box('Divisória cortada',(x,.58,zz+.35),(4.05,.16,.7),plaster,STUDIO)
human(-.95,3.83,UPBASE,STUDIO)
camera((9,-32,14),(0,0,3.1),18.5);sc.render.filepath=str(OUT/'sobrado-corte.png');bpy.ops.render.render(write_still=True)
print('MODEL_OK',flush=True)
