"""Renderable, editable prototype of the real-size Sanctuary dwelling. Blender 4.3."""
import bpy, math, random, sys
from mathutils import Vector
from pathlib import Path
from math import sin, cos, pi, atan2
OUT=Path(__file__).resolve().parent
random.seed(43)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene; scene.unit_settings.system='METRIC'; scene.unit_settings.length_unit='METERS'
collections={}
def coll(name):
 c=bpy.data.collections.new(name);scene.collection.children.link(c);collections[name]=c;return c
for c in ('01_Base e piso','02_Fachada frontal','03_Laterais e fundo','04_Cobertura','05_Interior','06_Mobília','07_Jardim','08_Escala humana','09_Estúdio'):coll(c)
BASE,FRONT,WALL,ROOF,INT,FURN,GARDEN,HUMAN,STUDIO=collections.values()
def material(name,color,rough=.8,metal=0):
 m=bpy.data.materials.new(name);linear=tuple((v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4) for v in color);m.diffuse_color=(*linear,1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*linear,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 return m
cream=material('Calcário creme',(0.73,.59,.43))
plaster=material('Reboco quente',(.88,.77,.62))
stone=[material('Calcário bloco %02d'%i,(.74+d,.60+d,.43+d)) for i,d in enumerate((.0,.045,.075,.12,.15,-.025))]
mortar=material('Rejunte calcário',(.42,.34,.25))
timber=material('Castanho encerado',(.35,.19,.095));wood=material('Carvalho claro',(.52,.32,.15))
wooddark=material('Madeira antiga',(.22,.11,.055))
green=material('Verde sálvia',(.28,.43,.34))
teal=material('Cerâmica verde-azul',(.08,.38,.35),.34)
gold=material('Latão',(.66,.40,.12),.38,.61)
tile=[material('Terracota %d'%i,(.68+d,.34+d*.6,.20+d*.45)) for i,d in enumerate((-.075,-.035,.02,.07,.12))]
glass=material('Vidro âmbar',(.79,.49,.18),.22)
p=glass.node_tree.nodes.get('Principled BSDF');p.inputs['Emission Color'].default_value=(.8,.37,.06,1);p.inputs['Emission Strength'].default_value=.25
floor=[material('Piso %d'%i,(.47+d,.32+d*.8,.19+d*.6)) for i,d in enumerate((0,.04,.08,.13,-.035))]
linen=material('Linho claro',(.86,.79,.63));rug=material('Tapete verde',(.13,.27,.23))
cushion=material('Trama ocre',(.68,.42,.19));leaf=[material('Folha %d'%i,(.23+d,.40+d,.11+d*.5)) for i,d in enumerate((0,.07,.12,.18))]
flower=[material('Flores brancas',(.92,.83,.67)),material('Lavanda',(.48,.28,.62)),material('Pólen',(.9,.58,.17))]
soil=material('Terra',(.23,.15,.08));grass=material('Grama',(.32,.43,.17))
iron=material('Ferro escurecido',(.12,.11,.10),.45,.6)
skin=material('Pele',(.67,.42,.25));cloth=material('Capa do explorador',(.09,.25,.24))
def textured(m,scale,detail,strength):
 n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
 tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=scale;tex.inputs['Detail'].default_value=detail;tex.inputs['Roughness'].default_value=.63
 ramp=n.new('ShaderNodeValToRGB');base=tuple(p.inputs['Base Color'].default_value[:3])
 ramp.color_ramp.elements[0].position=.14;ramp.color_ramp.elements[0].color=(*(x*.75 for x in base),1)
 ramp.color_ramp.elements[1].position=.86;ramp.color_ramp.elements[1].color=(*(min(1,x*1.16) for x in base),1)
 l.new(tex.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],p.inputs['Base Color'])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=.035;l.new(tex.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs['Normal'],p.inputs['Normal'])
for m in [plaster,cream,*stone,*tile]:textured(m,7.0,2.0,.19)
for m in [wood,timber,wooddark,*floor]:textured(m,9.0,2.0,.12)

def link(obj,c):
 for old in list(obj.users_collection):old.objects.unlink(obj)
 c.objects.link(obj)
 return obj
# shared bevelled mesh per size, material chosen per mesh. Smooth edges, no heavy subdivision.
meshcache={}
def box(name,loc,dim,mat,c=FURN,rot=(0,0,0),bevel=.025):
 key=(tuple(round(x,5) for x in dim),mat.name,round(bevel,5))
 if key in meshcache:
  ob=bpy.data.objects.new(name,meshcache[key]);c.objects.link(ob);ob.location=loc;ob.rotation_euler=rot;return ob
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);ob=bpy.context.object;ob.name=name;ob.dimensions=dim;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);ob.data.materials.append(mat)
 if bevel:
  mod=ob.modifiers.new('Cantos gastos','BEVEL');mod.width=min(bevel,min(dim)*.23);mod.segments=1
  bpy.context.view_layer.objects.active=ob;bpy.ops.object.modifier_apply(modifier=mod.name)
 ob.rotation_euler=rot;link(ob,c);meshcache[key]=ob.data;return ob
def cyl(name,loc,r,d,mat,c=FURN,v=12,r2=None):
 bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=d,location=loc);ob=bpy.context.object;ob.name=name;ob.data.materials.append(mat);link(ob,c);return ob
def ball(name,loc,scale,mat,c=GARDEN):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(mat);return link(o,c)
def beam(name,a,b,width,depth,mat,c,bevel=.015):
 v=Vector(b)-Vector(a);o=box(name,(Vector(a)+Vector(b))/2,(width,depth,v.length),mat,c,bevel=bevel);o.rotation_mode='QUATERNION';o.rotation_quaternion=v.to_track_quat('Z','Y');return o
def mesh(name,verts,faces,mat,c):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();me.materials.append(mat);o=bpy.data.objects.new(name,me);c.objects.link(o);return o
def wall_segment(name,a,b,lo,hi,height,mat,c,axis,coord,th=.28):
 if b-a<.005 or hi-lo<.005:return
 if axis=='X':loc=((a+b)/2,coord,(lo+hi)/2);dim=(b-a,th,hi-lo)
 else:loc=(coord,(a+b)/2,(lo+hi)/2);dim=(th,b-a,hi-lo)
 return box(name,loc,dim,mat,c,bevel=.012)
def wall(name,start,end,coord,axis,openings,c,height=2.9,th=.28):
 # individually segmented actual openings for every door/window; no fake wall behind.
 x=start
 for mid,w,lo,hi,kind in sorted(openings):
  l,r=mid-w/2,mid+w/2
  wall_segment(name+' pano',x,l,0,height,height,plaster,c,axis,coord,th)
  wall_segment(name+' peitoril',l,r,0,lo,height,plaster,c,axis,coord,th)
  wall_segment(name+' verga',l,r,hi,height,height,plaster,c,axis,coord,th)
  x=r
 wall_segment(name+' pano',x,end,0,height,height,plaster,c,axis,coord,th)
 # two staggered masonry courses on the exterior, keeping open thresholds
 for row in range(3):
  step=.57;z=.17+row*.235;left=start+(row*.27-.27)
  while left<end:
   a=max(start,left);b=min(end,left+step-.024)
   if not any(a<mid+w/2+.03 and b>mid-w/2-.03 and z>=lo-.14 and z<=hi+.14 for mid,w,lo,hi,_ in openings):
    out=coord+( -.17 if (axis=='X' and coord<0) or (axis=='Y' and coord<0) else .17)
    wall_segment(name+' bloco base',a,b,z-.109,z+.109,height,random.choice(stone),c,axis,out,th=.12)
   left+=step
# floor raised 0.18 above terrain, accessible through a small step
box('Fundação', (0,0,-.13),(9.18,10.18,.26),stone[1],BASE,bevel=.045)
box('Laje estrutural',(0,0,-.035),(8.74,9.74,.07),wooddark,BASE)
for j in range(20):
 for i in range(8):
  x=-4.335+(i+.5)*1.08375;y=-4.825+(j+.5)*.4825
  box('Lajota de piso',(x,y,.017),(1.066,.465,.034),random.choice(floor),BASE,bevel=.009)
frontops=[(-2.7,1.18,.89,2.03,'window'),(0,1.16,0,2.17,'door'),(2.7,1.18,.89,2.03,'window')]
backops=[(-2.65,1.15,.89,2.03,'window'),(2.65,1.15,.89,2.03,'window')]
sideops=[(-2.55,1.15,.89,2.03,'window'),(2.55,1.15,.89,2.03,'window')]
wall('Fachada',-4.5,4.5,-5,'X',frontops,FRONT)
wall('Fundo',-4.5,4.5,5,'X',backops,WALL)
wall('Lateral oeste',-4.86,4.86,-4.5,'Y',sideops,WALL)
wall('Lateral leste',-4.86,4.86,4.5,'Y',sideops,WALL)
# opening trims and windows with glass and lattice. Each window is real glazed opening.
def window(x,y,angle,c):
 # local x along facade, depth outward in -y
 def pos(u,v,z):return (x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),z)
 def b(name,u,v,z,dim,mat,rot=0):return box(name,pos(u,v,z),dim,mat,c,rot=(0,0,angle+rot),bevel=.019)
 b('Vidro da janela',0,0,1.46,(1.05,.05,1.02),glass)
 for u in (-.58,.58):b('Batente',u,-.015,1.46,(.17,.29,1.29),stone[2])
 for z in (.86,2.06):b('Peitoril / verga',0,-.055,z,(1.42,.38,.17),stone[3])
 for u in (-.36,0,.36):b('Caixilho vertical',u,-.065,1.46,(.065,.08,1.03),wooddark)
 for z in (1.23,1.66):b('Caixilho horizontal',0,-.075,z,(1.03,.08,.075),wooddark)
 for s in (-1,1):
  b('Veneziana',s*.85,-.16,1.45,(.43,.10,1.08),green)
  for z in (1.06,1.45,1.83):b('Travessa veneziana',s*.85,-.22,z,(.43,.06,.082),timber)
  for j in range(4):b('Junta veneziana',s*.85+(-.15+j*.10),-.214,1.45,(.012,.014,1.0),wooddark)
 return pos
for mid,w,lo,hi,k in frontops:
 if k=='window':window(mid,-5.16,0,FRONT)
for mid,*_ in backops:window(mid,5.16,pi,WALL)
for mid,*_ in sideops:
 window(-4.66,mid,-pi/2,WALL);window(4.66,mid,pi/2,WALL)
# stone jambs and segmented true arch ornament, clear opening 1.16 by 2.17
for x in (-.72,.72):
 for i in range(5):box('Aduela de ombreira',(x,-5.19,.20+i*.365),(.25,.29,.34),stone[i%len(stone)],FRONT)
for i in range(11):
 a0=i*pi/11+.018;a1=(i+1)*pi/11-.018;ri=.58;ro=.84;zc=1.75
 points=[(r*cos(a),-5.34,zc+r*sin(a)) for a,r in ((a0,ri),(a0,ro),(a1,ro),(a1,ri))]
 pts=points+[(x,-5.04,z) for x,y,z in points]
 mesh('Aduela arqueada',pts,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],stone[i%len(stone)],FRONT)
# door leaf open toward inside along left jamb, full-size actual opening
for i in range(6):box('Porta aberta - prancha',(-.53,-4.91+(i+.5)*.175,1.02),(.085,.165,2.00),green,FRONT)
for z in (.36,1.68):box('Porta - travessa',(-.47,-4.39,z),(.09,1.05,.08),wooddark,FRONT)
ball('Maçaneta',(-.41,-3.98,1.03),(.045,.045,.045),gold,FRONT)
# timber belt, corner posts, gabled sides
for x in (-4.38,4.38):
 for y in (-4.85,4.85):box('Pilar de carvalho',(x,y,1.52),(.25,.25,2.94),timber,FRONT if y<0 else WALL)
for y,c in ((-5.18,FRONT),(5.18,WALL)):
 for z in (.59,2.82):
  if y<0 and z<1:
   for sign in (-1,1):box('Cinta em trecho sem porta',(sign*2.65,y,z),(3.7,.20,.22),timber,c)
  else:box('Cinta de madeira',(0,y,z),(9.0,.20,.22),timber,c)
 for x in (-4.35,-1.42,1.42,4.35):
  box('Montante',(x,y,1.76),(.17,.18,2.15),timber,c)
for x in (-4.65,4.65):
 for z in (.59,2.82):box('Cinta lateral',(x,0,z),(.20,10,.22),timber,WALL)
 for y in (-4.83,-1.17,1.17,4.83):box('Montante lateral',(x,y,1.7),(.18,.19,2.25),timber,WALL)
# Hand-crafted framing braces, never in a door or window.
for sgn in (-1,1):
 beam('Quina frontal inclinada',(sgn*4.31,-5.22,1.92),(sgn*3.57,-5.22,2.76),.17,.13,timber,FRONT)
 for a,b in [(-4.74,-3.64),(1.22,2.30),(3.73,4.74)]:
  beam('Diagonal lateral',(sgn*4.69,a,1.96),(sgn*4.69,b,2.78),.16,.14,timber,WALL)
# real pitched roof with removable collection; ridge along x
eave=2.91;ridge=4.95;half=5.36
for x in (-4.5,4.5):
 mesh('Empena',[(x,-5,eave),(x,5,eave),(x,0,ridge)],[(0,1,2)],plaster,ROOF)
 for y in (-3.7,0,3.7):beam('Madeira da empena',(x*1.03,y,eave),(x*1.03,0,ridge),.14,.13,timber,ROOF)
 for s in (-1,1):beam('Frechal inclinado',(x*1.05,s*5.3,eave),(x*1.05,0,ridge),.18,.15,timber,ROOF)
slope=math.atan2(ridge-eave,half)
for s in (-1,1):
 verts=[(-4.92,0,ridge),(4.92,0,ridge),(4.92,s*half,eave),(-4.92,s*half,eave)]
 mesh('Subtelhado',verts,[(0,1,2,3)],wooddark,ROOF)
 for row in range(14):
  y=(row+.4)*half/14; z=ridge-y*(ridge-eave)/half+.06
  for j in range(17):
   x=-4.83+(j+.5)*9.66/17+(row%2)*.10
   box('Telha terracota',(x,s*y,z),(.546,.424,.093),random.choice(tile),ROOF,rot=(-s*(slope+.10),0,0),bevel=.018)
 box('Beiral',(0,s*half,eave), (9.96,.17,.20),timber,ROOF)
for i in range(18):
 box('Cumeeira',(-4.8+(i+.5)*9.6/18,0,ridge+.08),(.54,.28,.17),tile[3],ROOF,bevel=.045)
# chimney limestone, cap and dark opening
for i in range(6):box('Chaminé fiada',(3.40,1.45,4.33+i*.23),(.68,.72,.22),stone[(i+2)%len(stone)],ROOF)
box('Chaminé cornija',(3.40,1.45,5.73),(.87,.90,.15),stone[3],ROOF)
box('Chaminé boca',(3.40,1.45,5.81),(.50,.52,.035),wooddark,ROOF)
# canopy above entrance real support braces and front step
for x in (-1.44,1.44):
 box('Pilar varanda',(x,-5.84,1.32),(.18,.18,2.64),timber,FRONT)
 box('Sapata',(x,-5.84,.11),(.31,.31,.22),stone[3],FRONT)
 beam('Mão francesa',(x,-5.84,2.15),(x,-5.29,2.65),.16,.15,timber,FRONT)
box('Viga varanda',(0,-5.85,2.68),(3.15,.20,.20),timber,FRONT)
for a in (-1,1):beam('Testeira do alpendre',(a*1.66,-6.00,2.69),(0,-6.00,3.25),.16,.14,timber,FRONT)
for s in (-1,1):
 for j in range(6):
  for i in range(3):
   u=(j+.5)*1.65/6;v=-5.93+i*.38
   box('Telha do alpendre',(s*u,v,3.23-u*.34),(.29,.43,.075),random.choice(tile),FRONT,rot=(0,s*math.atan(.34),0),bevel=.015)
box('Degrau largo',(0,-5.47,-.055),(3.37,1.06,.11),stone[2],BASE,bevel=.04)
box('Degrau inferior',(0,-6.07,-.12),(2.9,.37,.13),stone[1],BASE,bevel=.03)
# Hall 1.55m clear; actual room openings 1.1m, partition tops lower for readable cutaway.
def partition_x(x,doors):
 wall('Paredes internas',-4.72,4.72,x,'Y',[(d,1.10,0,2.15,'door') for d in doors],INT,height=2.76,th=.14)
partition_x(-.86,(-2.9,2.9));partition_x(.86,(-2.9,2.9))
for x in (-2.6,2.6):
 box('Divisória de quartos',(x,.35,1.37),(3.47,.14,2.74),plaster,INT,bevel=.01)
# Interior frames and a true ceiling, grouped with removable roof for cutaway.
for x in (-.86,.86):
 for y in (-2.9,2.9):
  for v in (-.61,.61):box('Batente interno',(x,y+v,1.075),(.19,.09,2.15),timber,INT)
  box('Verga interna',(x,y,2.20),(.19,1.29,.11),timber,INT)
  # light fixtures next to doors, attached to the hall wall.
for x in (-.78,.78):
 for y in (-1.1,1.6):
  box('Lanterna corredor',(x*.92,y,2.02),(.15,.15,.27),glass,INT)
  for z in (1.86,2.18):box('Friso lanterna interior',(x*.92,y,z),(.21,.20,.055),gold,INT)
for i in range(18):box('Forro de madeira',(0,-4.75+i*.558,2.86),(8.72,.55,.10),wood,ROOF,bevel=.008)
for y in (-3.85,-1.9,0,1.9,3.85):box('Viga interna do forro',(0,y,2.77),(8.70,.14,.18),timber,ROOF)
box('Painel de tecido no fim do corredor',(0,4.81,1.85),(.77,.05,.92),rug,INT)
box('Haste do tecido',(0,4.76,2.34),(.91,.06,.07),gold,INT)
for x in (-.28,.28):box('Borda dourada', (x,4.77,1.85),(.034,.027,.86),gold,INT)
# furniture: dining table, chairs, kitchen, stove, cabinets, bed, sofa, bookshelf, rugs
def table(x,y,w,d,h=.76):
 box('Tampo de carvalho',(x,y,h),(w,d,.09),wood,FURN)
 for u in (-1,1):
  for v in (-1,1):box('Pé mesa',(x+u*(w/2-.13),y+v*(d/2-.13),h*.46),(.10,.10,h-.07),timber,FURN)
def chair(x,y,angle=0):
 for u in (-1,1):
  for v in (-1,1):box('Pé cadeira',(x+u*.18,y+v*.17,.22),(.075,.075,.43),timber,FURN)
 box('Assento',(x,y,.45),(.49,.46,.10),wood,FURN)
 box('Encosto',(x-.31*sin(angle),y+.31*cos(angle),.73),(.48,.09,.46),wood,FURN,rot=(0,0,angle))
def shelf(x,y,w=.95):
 box('Estante costas',(x,y,.98),(w,.15,1.90),wooddark,FURN)
 for z in (.2,.65,1.12,1.59):
  box('Prateleira',(x,y-.18,z),(w,.47,.055),wood,FURN)
  for i in range(5):box('Livro',(x-w*.37+i*w*.16,y-.13,z+.14),(w*.13,.25,.25),random.choice([teal,green,cushion,linen,tile[2]]),FURN)
 for u in (-1,1):box('Estante lado',(x+u*(w/2-.04),y-.18,.98),(.08,.5,1.9),timber,FURN)
def bed(x,y):
 box('Estrado',(x,y,.37),(1.66,2.05,.23),timber,FURN)
 box('Colchão',(x,y,.53),(1.57,1.99,.15),linen,FURN,bevel=.05)
 box('Cobertor',(x,y-.24,.65),(1.55,1.5,.12),rug,FURN,bevel=.05)
 for u in (-.39,.39):box('Travesseiro',(x+u,y+.64,.68),(.66,.4,.13),linen,FURN,bevel=.06)
 box('Cabeceira',(x,y+1.02,.65),(1.70,.12,1.14),wood,FURN)
 for u in (-.7,.7):
  for v in (-.9,.9):box('Pé cama',(x+u,y+v,.16),(.09,.09,.34),timber,FURN)
def rug_rect(x,y,w,d):
 box('Tapete',(x,y,.053),(w,d,.026),rug,FURN,bevel=.008)
 for r in (-1,1):
  box('Borda de tapete',(x+r*(w/2-.06),y,.073),(.042,d-.09,.014),gold,FURN,bevel=0)
  box('Borda de tapete',(x,y+r*(d/2-.06),.073),(w-.09,.042,.014),gold,FURN,bevel=0)
rug_rect(-2.65,-2.3,2.45,3.1)
box('Sofá base',(-3.80,-2.35,.38),(.78,2.00,.48),wood,FURN)
box('Sofá costas',(-4.14,-2.35,.84),(.23,2.03,.79),wood,FURN)
for y in (-2.93,-2.36,-1.79):box('Almofada assento',(-3.72,y,.65),(.65,.53,.20),linen,FURN,bevel=.075)
for y in (-3.36,-1.33):box('Braço sofá',(-3.75,y,.7),(.76,.20,.42),wood,FURN)
table(-2.62,-2.35,1.04,.6,.45);ball('Vaso da sala',(-2.62,-2.35,.61),(.14,.14,.17),teal,FURN)
shelf(-2.60,.12,1.36)
# kitchen and eating area
rug_rect(2.64,-2.5,2.8,2.38);table(2.60,-2.52,1.48,.83)
for x,y,a in [(2.62,-3.18,pi),(2.62,-1.85,0),(3.66,-2.52,pi/2)]:chair(x,y,a)
for x in (2.22,2.60,2.98):cyl('Tigela',(x,-2.52,.84),.14,.055,teal,FURN)
for y in (-.87,-.15):
 box('Armário cozinha',(4.02,y,.46),(.63,.69,.89),green,FURN)
 box('Bancada',(4.02,y,.94),(.70,.75,.10),wood,FURN)
for i in range(4):cyl('Pote cozinha',(4.03,-.72+i*.32,1.1),.10,.29,teal if i%2 else linen,FURN,r2=.08)
# Real hearth, copper kettle, cooking tools and ceramic kitchen vessels.
fireglow=material('Brasa decorativa',(.9,.26,.045),.48)
pp=fireglow.node_tree.nodes.get('Principled BSDF');pp.inputs['Emission Color'].default_value=(1,.17,.025,1);pp.inputs['Emission Strength'].default_value=1.7
for y in (-.92,-.09):box('Lareira ombreira',(-4.05,y,.53),(.54,.25,1.06),stone[2],FURN)
box('Lareira fundo',(-4.28,-.50,.52),(.16,.76,1.07),stone[0],FURN)
box('Lareira lintel',(-4.02,-.50,1.06),(.55,1.12,.22),stone[2],FURN)
box('Lareira prateleira',(-3.99,-.50,1.22),(.68,1.21,.13),wood,FURN)
box('Hearth stone',(-3.85,-.5,.10),(.90,1.15,.15),stone[1],FURN)
for i in range(3):
 beam('Lenha lareira',(-3.94,-.72+i*.18,.24),(-3.94,-.44+i*.18,.27),.08,.08,timber,FURN,.012)
 ball('Brasa',( -3.98,-.68+i*.17,.36),(.09,.07,.17),fireglow,FURN)
cyl('Vaso sobre lareira',(-4.00,-.69,1.36),.09,.22,teal,FURN,r2=.065)
# Kitchen stove in the side of the cabinetry, kettle and cutting board.
box('Fogão de pedra',(4.02,-3.90,.45),(.70,.95,.88),stone[1],FURN)
box('Chapa de fogão',(4.02,-3.9,.92),(.74,.98,.09),iron,FURN)
cyl('Panela de ferro',(4.04,-3.73,1.1),.17,.28,iron,FURN,r2=.18)
cyl('Tampa da panela',(4.04,-3.73,1.25),.19,.055,gold,FURN)
cyl('Chaleira',(3.99,-4.09,1.06),.16,.19,gold,FURN,r2=.11)
box('Tábua de corte',(4.02,-.58,1.00),(.43,.26,.04),wood,FURN)
# bedroom storage and hall
bed(2.87,3.46);rug_rect(2.70,2.4,2.85,2.45);box('Armário quarto',(1.53,4.36,.98),(.78,.70,1.88),wood,FURN)
table(3.92,3.2,.52,.55,.59);cyl('Lamparina',(3.92,3.2,.72),.12,.27,gold,FURN)
shelf(-2.80,4.55,1.82)
for x,y in [(-3.7,3.1),(-3.1,3.7),(-2.4,3.1)]:
 box('Caixa de mantimentos',(x,y,.26),(.55,.55,.50),wood,FURN)
 for z in (.12,.40):box('Travessa de caixa',(x,y-.29,z),(.58,.055,.065),timber,FURN)
rug_rect(0,0,1.14,7.8)
# planters, foliage and outdoor brass lanterns
for x in (-2.7,2.7):
 box('Jardineira externa',(x,-5.37,.72),(1.62,.40,.23),cream,GARDEN)
 box('Terra da jardineira',(x,-5.37,.845),(1.47,.32,.06),soil,GARDEN)
 for i in range(14):
  bx=x+random.uniform(-.68,.68);by=-5.4+random.uniform(-.12,.12)
  ball('Folhagem',(bx,by,.95+random.uniform(-.02,.08)),(.16,.12,.13),random.choice(leaf),GARDEN)
  if i%2==0:
   for j in range(3):ball('Flores da janela',(bx+.04*cos(j*2*pi/3),by+.04*sin(j*2*pi/3),1.12),(.065,.07,.065),flower[i%3],GARDEN)
for x in (-4.00,3.95):
 for i in range(12):
  z=.3+i*.22;bx=x+sin(i*.6)*.22
  ball('Hera em ramo',(bx,-5.34,z),(.21,.12,.20),random.choice(leaf),GARDEN)
# lanterns geometric glow material
for x in (-1.22,1.22):
 beam('Braço lampião',(x,-5.18,2.22),(x,-5.62,2.22),.065,.07,gold,FRONT)
 box('Lanterna vidro',(x,-5.60,1.97),(.19,.19,.32),glass,FRONT)
 for u in (-1,1):
  for v in (-1,1):box('Lanterna armação',(x+u*.105,-5.60+v*.105,1.97),(.034,.034,.35),gold,FRONT)
 for z in (1.78,2.16):box('Lanterna tampa',(x,-5.6,z),(.25,.25,.07),gold,FRONT)
# Replace chunky blocky ivy/planter leaves with individually folded leaf meshes.
old=[ob for ob in GARDEN.objects if ob.name.startswith(('Hera em ramo','Folhagem'))]
for ob in old:
 center=ob.location.copy();sx=ob.scale.x;sy=ob.scale.y;sz=ob.scale.z
 ob.hide_render=True;ob.hide_viewport=True
 for j in range(8):
  angle=random.uniform(0,2*pi);length=random.uniform(.115,.21);w=length*.46
  o=Vector((center.x+random.uniform(-sx,sx),center.y+random.uniform(-sy,sy),center.z+random.uniform(-sz,sz)))
  vec=Vector((cos(angle)*length,-.047,sin(angle)*length));cross=Vector((-sin(angle)*w,-.035,cos(angle)*w))
  pts=[o, o+vec*.44+cross, o+vec+Vector((0,-.055,0)),o+vec*.44-cross,o+vec*.50+Vector((0,-.049,0))]
  mesh('Folha dobrada',pts,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],random.choice(leaf),GARDEN)
for ob in old:bpy.data.objects.remove(ob,do_unlink=True)
# two glazed pots outside
for x in (-3.75,3.8):
 cyl('Moringa base',(x,-5.34,.18),.19,.32,teal,GARDEN,r2=.26)
 cyl('Moringa corpo',(x,-5.34,.43),.26,.20,teal,GARDEN,r2=.16)
 cyl('Moringa boca',(x,-5.34,.56),.17,.075,teal,GARDEN)
# human scale comparison figure: simple articulated mannequin only in studio
def human(x,y,c=HUMAN):
 for u in (-.115,.115):
  box('Bota',(x+u,y-.055,.09),(.20,.31,.18),wooddark,c)
  beam('Perna',(x+u,y,.18),(x+u,y,.88),.145,.15,timber,c,.025)
 box('Túnica',(x,y,1.12),(.47,.28,.55),cloth,c,bevel=.08)
 for u in (-1,1):
  beam('Braço',(x+u*.27,y,1.4),(x+u*.32,y,1.05),.11,.12,cloth,c,.025)
  ball('Mão',(x+u*.32,y,1.0),(.062,.06,.085),skin,c)
 cyl('Pescoço',(x,y,1.47),.08,.13,skin,c)
 ball('Cabeça',(x,y,1.64),(.13,.12,.16),skin,c)
 ball('Cabelo',(x,y+.025,1.71),(.141,.12,.09),timber,c)
 box('Cinto',(x,y,.99),(.50,.29,.095),wooddark,c)
 return
human(.52,-6.55)
# studio slab and lights; scene is not exportable runtime geometry
box('Base do estúdio',(0,0,-.27),(24,24,.12),material('Fundo neutro',(.48,.43,.37)),STUDIO,bevel=.04)
def area(name,pos,energy,size,color):
 data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size;data.color=color;ob=bpy.data.objects.new(name,data);STUDIO.objects.link(ob);ob.location=pos;ob.rotation_euler=(Vector((0,0,1.3))-ob.location).to_track_quat('-Z','Y').to_euler()
area('Luz principal',(-8,-12,14),2600,7,(1.0,.84,.69));area('Preenchimento',(9,-3,9),1700,8,(.73,.85,1));area('Recorte',(2,9,12),2400,7,(1.0,.9,.72))
world=bpy.data.worlds.new('Ambiente');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.44,.48,.53,1);world.node_tree.nodes['Background'].inputs[1].default_value=.44
camdata=bpy.data.cameras.new('Câmera de estúdio');cam=bpy.data.objects.new('Câmera de estúdio',camdata);STUDIO.objects.link(cam);scene.camera=cam;camdata.type='ORTHO';camdata.ortho_scale=15.8
def camera(pos,target,scale):
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();camdata.ortho_scale=scale
scene.render.engine='CYCLES';scene.cycles.samples=56;scene.cycles.use_denoising=False;scene.render.resolution_x=1200;scene.render.resolution_y=850;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
camera((10,-22,9),(0,-.5,1.8),15.6)
# small practical interior lighting for actual perspective render; lights are studio-only.
for pos in [(-2.7,-2.5,2.60),(2.7,-2.5,2.60),(-2.7,3,2.60),(2.7,3,2.60),(0,0,2.67)]:
 data=bpy.data.lights.new('Luz de interior (estúdio)','POINT');data.energy=160;data.color=(1,.87,.68);data.shadow_soft_size=.35
 obj=bpy.data.objects.new('Luz de interior (estúdio)',data);STUDIO.objects.link(obj);obj.location=pos
scene['model_prototype']='Santuário / residência habitável de 9 × 10 m, não integrada ao jogo'
scene['door_clearance_m']=1.16;scene['room_height_m']=2.9;scene['player_height_m']=1.8
# Two renders: exterior and removable roof/wall cutaway. Save intact editable model.
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Residencia-Santuario.blend'),compress=True)
scene.render.filepath=str(OUT/'residencia-exterior.png');bpy.ops.render.render(write_still=True)
# Actual perspective at human eye height, no walls removed. Useful proof of interior layout.
camdata.type='PERSP';camdata.lens=23
cam.location=(-1.30,-3.05,1.68);cam.rotation_euler=(Vector((-3.60,-1.65,1.25))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.cycles.samples=72;scene.render.filepath=str(OUT/'residencia-sala.png');bpy.ops.render.render(write_still=True)
camdata.type='ORTHO';scene.cycles.samples=56
# hide roof, front wall and interior walls (only lower partition volumes shown via shortened proxies)
ROOF.hide_render=True;FRONT.hide_render=True;HUMAN.hide_render=True;GARDEN.hide_render=True
for ob in INT.objects:
 if ob.type=='MESH':
  ob.hide_render=True
# low walls cutaway preserving room boundaries, doors open
for x in (-.86,.86):
 for a,b in [(-4.72,-3.45),(-2.35,2.35),(3.45,4.72)]:
  box('Seção de parede (somente apresentação)',(x,(a+b)/2,.43),(.14,b-a,.86),plaster,STUDIO)
for x in (-2.6,2.6):box('Seção divisória',(x,.35,.43),(3.47,.14,.86),plaster,STUDIO)
# cut away right/left walls as needed; keep far wall visible. Add simple figure inside.
for ob in WALL.objects:
 if ob.location.x>4 and abs(ob.location.y)<4.95:ob.hide_render=True
human(0,-.95,STUDIO)
camera((14,-19,25),(0,0,.7),16.8);scene.render.filepath=str(OUT/'residencia-interior.png');bpy.ops.render.render(write_still=True)
print('MODEL_OK',len(bpy.data.objects),str(OUT))
