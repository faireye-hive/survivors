"""Original Blender studio: dome kiln, a ceramicist's stall and glazed vessels.
blender -b --python-exit-code 1 -P art/olaria/atelier.py -- /tmp/olaria
Produces a game packet (triangle palette, mm) and an editable, packed Blender scene.
"""
import bpy,math,random,sys,struct,base64,json
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(720);tau=math.tau
colors=['#794332','#a75f44','#be7151','#c98862','#dab588','#61493b','#3c3836','#a28e74','#bfad88','#91735b','#5b4339','#8a6145','#aa8059','#346a67','#477f7b','#80a698','#e3c592','#c59b60','#d79649','#f2bb66','#37605a','#5c8269','#75945c','#976a81','#ede1b6','#a89c7e']
def srgb(c):
 v=int(c,16)/255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
mats=[]
for s in colors:
 m=bpy.data.materials.new(s);m.diffuse_color=(*[srgb(s[i:i+2])for i in(1,3,5)],1);mats.append(m)
geo={};groups={}
def group(k):
 global key;key=k;g=bpy.data.collections.new(k);bpy.context.scene.collection.children.link(g);groups[k]=g;geo[k]=[]
def mesh(name,v,f,col):
 me=bpy.data.meshes.new(name);me.from_pydata([(x,-z,y)for x,y,z in v],[],f);me.update()
 ob=bpy.data.objects.new(name,me);groups[key].objects.link(ob);geo[key].append(ob)
 if isinstance(col,int):me.materials.append(mats[col])
 else:
  for c in dict.fromkeys(col):me.materials.append(mats[c])
  slots=list(dict.fromkeys(col))
  for p,c in zip(me.polygons,col):p.material_index=slots.index(c)
 return ob
def box(name,x,y,z,w,h,d,c):
 v=[(x+i*w/2,y+j*h/2,z+k*d/2)for j in(-1,1)for k in(-1,1)for i in(-1,1)]
 return mesh(name,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],c)
def vessel(name,x,z,rs,c,n=12,phase=0):
 # Rings may double back: the rim and dark inside are real geometry.
 v=[(x+rx*math.cos(i*tau/n+phase),y,z+rz*math.sin(i*tau/n+phase))for y,rx,rz in rs for i in range(n)]
 f=[];cs=[]
 for j in range(len(rs)-1):
  for i in range(n):
   f.append((j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n))
   cs.append(c if isinstance(c,int) else c[j%len(c)])
 return mesh(name,v,f,cs)
def stone_arc(x,y,z,r,w,thick,n,c):
 for i in range(n):
  a=(i+.033)*math.pi/n;b=(i+.967)*math.pi/n
  v=[(x+rad*math.cos(t),y+rad*math.sin(t),zz)for zz in(z-thick,z)for rad,t in((r,a),(r+w,a),(r+w,b),(r,b))]
  mesh('Adueleta do arco',v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c[i%len(c)])
def panel(name,pts,c):
 mesh(name,pts,[(0,i,i+1)for i in range(1,len(pts)-1)]+[(0,i+1,i)for i in range(1,len(pts)-1)],c)
def jug(x,z,y,h,c=13):
 r=h*.31
 vessel('Moringa vidrada',x,z,[(y+e*h,a*r,b*r)for e,a,b in [(0,.55,.55),(.07,.68,.68),(.20,1,1),(.48,1.13,1.13),(.70,.89,.89),(.82,.49,.49),(.94,.46,.46),(.96,.60,.60),(1,.58,.58),(1,.39,.39),(.87,.35,.35)]],
  [c,c+1,c,c,c+1,c,c+1,16,16,6],10)
 # Curved oval handle, hollow center. Sits in the plane of the lip.
 v=[];f=[]
 for i in range(9):
  t=i*tau/9;cx=x+r*(.80+.54*math.cos(t));cy=y+h*(.63+.20*math.sin(t))
  for j in range(4):
   u=j*tau/4;v.append((cx+math.cos(t)*math.cos(u)*r*.13,cy+math.sin(t)*math.cos(u)*r*.13,z+math.sin(u)*r*.14))
 for i in range(9):
  for j in range(4):f.append((i*4+j,((i+1)%9)*4+j,((i+1)%9)*4+(j+1)%4,i*4+(j+1)%4))
 mesh('Asa da moringa',v,f,c)
group('forno')
vessel('Sapata de pedra',0,0,[(0,1.06,.92),(.12,1.1,.95),(.28,.99,.89)], [7,8],16)
vessel('Cúpula de barro cozido',0,0,[(.27,1,.88),(.54,1.06,.9),(.84,1,.87),(1.13,.89,.83),(1.40,.71,.66),(1.60,.43,.42),(1.67,.23,.22)], [1,2,1,2,3,2],18)
vessel('Chaminé anelada',0,-.05,[(1.62,.21,.20),(1.76,.24,.22),(2.17,.18,.165),(2.19,.23,.22),(2.29,.23,.22),(2.30,.13,.13),(2.15,.13,.13)], [0,1,3,1,3,6],10)
for k in range(11):
 a=k*tau/11+.06;x=.997*math.cos(a);z=.862*math.sin(a)
 if z>.68:continue
 for j in range(2):
  vessel('Pino de consolidação',x,z,[(.27+.31*j,.060,.061),(.47+.31*j,.047,.054)],(7,9)[j],6)
panel('Boca do forno',[(.46,.25,.924),(.46,.74,.924)]+[(.46*math.cos(t*math.pi/9),.74+.46*math.sin(t*math.pi/9),.924)for t in range(1,10)]+[(-.46,.25,.924)],6)
for s in(-1,1):
 for j in range(3):box('Batente cerâmico',s*.54,.34+j*.16,.908,.145,.145,.17,3+j%2)
stone_arc(0,.74,1.005,.45,.16,.20,11,[3,4,2])
for j in range(5):box('Brasa de cerâmica',-.31+j*.145,.31+(j%3)*.028,.983,.124,.040,.032,18+j%2)
for y in (1.37,1.43):vessel('Friso esmaltado',0,0,[(y,.755,.695),(y+.037,.73,.675)],13,18)
box('Placa da guilda',.77,.60,.71,.29,.37,.04,14)
for p in [.69,.77,.85]:box('Folhas do selo',p,.64 if p==.77 else .59,.739,.037,.112,.011,24)
group('banca')
for x in(-1.58,1.58):
 for z in(-.65,.65):
  box('Pedra de sapata',x,.10,z,.29,.20,.29,7);box('Esteio de castanho',x,1.28,z,.132,2.31,.132,10)
box('Travessa de fachada',0,2.46,.64,3.37,.16,.16,11)
box('Travessa posterior',0,2.38,-.64,3.37,.15,.16,11)
for i in range(11):
 x=-1.84+i*.337;w=.34
 for zz,yy,zb,yb in [(-.83,2.44,0,2.79),(0,2.79,.84,2.50)]:
  pts=[(x,yy,zz),(x+w,yy,zz),(x+w,yb,zb),(x,yb,zb)]
  panel('Toldo em lona fiada',pts,[14,13,15,13][i%4])
 panel('Bainha festonada',[(x,2.50,.84),(x+w,2.50,.84),(x+w,2.34,.84),(x+w/2,2.24,.84),(x,2.34,.84)],14 if i%2 else 16)
box('Tampo de venda',0,.90,.34,3.09,.115,.78,12)
for i in range(12):box('Frente de ripas',-1.42+i*.257,.47,.50,.231,.76,.115,11 if i%2 else 12)
box('Prateleira posterior',0,1.20,-.39,2.91,.12,.37,11)
for i,(x,z,y,h,c)in enumerate([(-1.14,.25,.96,.47,13),(-.68,.35,.96,.55,1),(-.20,.26,.96,.45,13),(.36,.28,.96,.63,1),(.99,.26,.96,.49,13),(-.8,-.40,1.26,.61,1),(0,-.40,1.26,.58,13),(.77,-.40,1.26,.50,1)]):
 jug(x,z,y,h,c)
group('jarras')
jug(-.31,.02,0,.78,13);jug(.19,.12,0,.53,1)
group('roda')
vessel('Pé do torno',0,0,[(0,.35,.35),(.1,.37,.37),(.18,.25,.25),(.70,.15,.15),(.73,.38,.38),(.81,.38,.38)], [7,9,11,10,12],12)
jug(0,0,.81,.38,1)
# Export local metres from evaluated Blender tris, without the later studio layout.
packet={}
for k,obs in geo.items():
 idx={};xyz=[];fs=bytearray()
 for ob in obs:
  me=ob.data;me.calc_loop_triangles()
  for tri in me.loop_triangles:
   ids=[]
   for j in tri.vertices:
    v=me.vertices[j].co;p=tuple(round(a*1000)for a in(v.x,v.z,-v.y))
    if p not in idx:idx[p]=len(idx);xyz.extend(p)
    ids.append(idx[p])
   if len(set(ids))==3:fs.extend(struct.pack('<3HB',*ids,mats.index(me.materials[tri.material_index])))
 enc=lambda b:base64.b64encode(b).decode()
 packet[k]=[enc(struct.pack('<%dh'%len(xyz),*xyz)),enc(fs)]
 print(k,len(fs)//7,'triangles')
(out/'kit.js').write_text('// Original meshes generated by art/olaria/atelier.py using Blender.\nexport default '+json.dumps({'colors':colors,'models':packet},separators=(',',':'))+';\n')
for k,offs in {'forno':(-2.10,0,0),'banca':(1.65,.62,0),'jarras':(-.50,-1.40,0),'roda':(-.10,-.29,0)}.items():
 for ob in geo[k]:ob.location=offs
sc=bpy.context.scene
bpy.ops.mesh.primitive_plane_add(size=140);plane=bpy.context.object;plane.location.z=-.015;plane.data.materials.append(mats[7])
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for name,p,pow,size in [('Luz do pátio',(-4,-6,8),1250,6),('Reflexo do céu',(4,3,7),850,6)]:
 dat=bpy.data.lights.new(name,'AREA');dat.energy=pow;dat.shape='DISK';dat.size=size;ob=bpy.data.objects.new(name,dat);sc.collection.objects.link(ob);ob.location=p;aim(ob,(0,0,1))
bpy.ops.object.camera_add(location=(4.4,-9.9,4.2));sc.camera=bpy.context.object;aim(sc.camera,(0,0,1.12));sc.camera.data.type='ORTHO';sc.camera.data.ortho_scale=8.75
sc.world=bpy.data.worlds.new('Ambiente');sc.world.color=(.34,.37,.40)
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.render.resolution_x=960;sc.render.resolution_y=620;sc.render.resolution_percentage=100
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str((out/'Olaria-do-Santuario.blend').resolve()),compress=True)
sc.render.filepath=str((out/'olaria-estudio.png').resolve());bpy.ops.render.render(write_still=True)
