"""Feira do Santuário, modelagem e exportação por face, Blender 4.3+.
blender -b -t 2 -P art/feira/modelar.py -- --runtime --blend /tmp/feira.blend --render /tmp/feira.png
"""
import argparse, base64, json, math, random, struct, sys
from pathlib import Path
import bpy
from mathutils import Vector
from math import sin, cos, pi
args=argparse.ArgumentParser()
args.add_argument('--runtime',action='store_true')
args.add_argument('--blend',type=Path); args.add_argument('--render',type=Path)
args=args.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
repo=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
HEX={'umbral':'46322f','corte':'754a35','cedro':'9b6442','mel':'bf8957','claro':'d7a36e','ferro':'465054','bronze':'b28b57','cobre':'b47848','corda':'d4b783','juta':'b29569','calcario':'c9b9a2','cinza':'aea394','sombra':'958879','musgo':'888b68','agua':'44787a','reflexo':'699a97','lousa':'445964','ardosia':'536c77','azul':'607c85','esmaecido':'788b8d','sementes':'b19159','osso':'f1dbaf','creme':'e5c89a','rubi':'a65040','tomate':'bd6045','dobra':'874538','pinho':'437064','salvia':'67917a','sombra_verde':'3b6258','terra':'af6547','argila':'d78b5f','ouro':'e6ad54','cenoura':'dc8743','vermelha':'bf613c','folha':'769154','lima':'a0b569','horta':'507851','vidro':'628d80','ameixa':'745873','rotulo':'e3cca1'}
mats={}
def tolinear(s):
 a=int(s,16)/255;return a/12.92 if a<=.04045 else ((a+.055)/1.055)**2.4
def mat(key):
 if key not in mats:
  h=HEX[key]; m=bpy.data.materials.new(key)
  m.diffuse_color=(*[tolinear(h[j:j+2]) for j in (0,2,4)],1);mats[key]=m
 return mats[key]
def collection(k):
 global coll
 coll=bpy.data.collections.new(k);scene.collection.children.link(coll);return coll
def mesh(name,vs,faces,colors):
 if isinstance(colors,str): colors=[colors]*len(faces)
 data=bpy.data.meshes.new(name);data.from_pydata(vs,[],faces);data.update()
 for c in dict.fromkeys(colors):data.materials.append(mat(c))
 lookup={m.name:i for i,m in enumerate(data.materials)}
 for face,c in zip(data.polygons,colors):face.material_index=lookup[c]
 ob=bpy.data.objects.new(name,data);coll.objects.link(ob);return ob
def winding(rings):
 n=len(rings[0]); return ([p for ring in rings for p in ring],
 [tuple(reversed(range(n)))]+[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(rings)-1) for j in range(n)]
 +[tuple(range((len(rings)-1)*n,len(rings)*n))])
def lathe(name,center,profile,col,sides=8,phase=0,axis=(0,0,1)):
 quat=Vector((0,0,1)).rotation_difference(Vector(axis).normalized())
 rings=[[Vector(center)+quat@Vector((r*cos(phase+2*pi*i/sides),r*sin(phase+2*pi*i/sides),h)) for i in range(sides)] for r,h in profile]
 v,f=winding(rings);return mesh(name,v,f,col)
def bar(name,a,b,r1,col,r2=None,sides=6):
 a,b=Vector(a),Vector(b);v=b-a;return lathe(name,a,[(r1,0),(r1 if r2 is None else r2,v.length)],col,sides,pi/4,v)
def box(name,p,d,col,angle=0):
 x,y,z=p; sx,sy,sz=[i/2 for i in d]; c,s=cos(angle),sin(angle)
 pts=[(-sx,-sy),(sx,-sy),(sx,sy),(-sx,sy)]
 vs,fs=winding([[(x+a*c-b*s,y+a*s+b*c,z+h) for a,b in pts]for h in (-sz,sz)])
 return mesh(name,vs,fs,col)
def polyfront(name,outline,back,thick,col):
 # outline (x,z), CCW as seen from front (-Y). Extruded, both faces retained.
 n=len(outline);vs=[(x,y,z) for y in (back-thick,back) for x,z in outline]
 fs=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(j,j+n,(j+1)%n+n,(j+1)%n)for j in range(n)]
 return mesh(name,vs,fs,col)
def paint(name,p,col):
 x,y,z=p;lathe(name,(x,y,z),[(.017,0),(.022,.014),(.014,.024)],col,6,axis=(0,-1,0))
def plank(name,a,b,r,col):
 bar(name,a,b,r,col,sides=4)
def stone(name,angle,span,r0,r1,z0,z1,col):
 def ring(dz,outer,inner,inset):
  a,b=angle+inset,angle+span-inset;c=(a+b)/2
  return [(r*cos(t),r*sin(t),dz) for t,r in [(a,inner),(a,outer),(c,outer+.008),(b,outer),(b,inner),(c,inner-.005)]]
 rings=[ring(z0,r1,r0,0),ring(z1-.02,r1,r0,0),ring(z1,r1-.014,r0+.006,.006)] if z0>.4 else [ring(z0,r1,r0,0),ring(z1,r1-.009,r0+.004,.006)]
 vs,fs=winding(rings)
 return mesh(name,vs,fs,col)
def roofleaf(x1,x2,y1,y2,h1,h2,key):
 # overlapping hand-cut shingles, slight bevel at exposed end
 sx=.022; points=[(x1,y1,h1),(x2,y1,h1),(x2,y2*.985,h2+.009),(x2-sx,y2,h2),(x1+sx,y2,h2),(x1,y2*.98,h2+.009)]
 if y2<y1:points.reverse()
 fs=[tuple(range(6)),tuple(reversed(range(6,12)))]+[(i,i+6,(i+1)%6+6,(i+1)%6) for i in range(6)]
 return mesh('Ardósia talhada',points+[(x,y,z-.028)for x,y,z in points],fs,key)
def makewell():
 collection('Poco')
 rnd=random.Random(12)
 for tier,count in enumerate([11,12,13]):
  for i in range(count):
   c=rnd.choice(['calcario','cinza','sombra','cinza','calcario'] if tier!=2 else ['calcario','cinza','calcario','musgo'])
   span=2*pi/count; base=.014+tier*.205
   stone('Pedra de cantaria • anel '+str(tier+1),i*span+(tier%2)*.27,span-.018,.47 if tier==2 else .48,.79 if tier==2 else .738,
         base,base+(.158 if tier==2 else .204)+rnd.uniform(-.007,.006),c)
 lathe('Espelho de água',(0,0,.145),[(.512,0),(.512,.01)],'agua',20)
 for x,y,le in [(-.16,-.24,.13),(.14,.22,.085),(.20,-.26,.09)]:box('Reflexo',(x,y,.158),(le,.016,.003),'reflexo',.08)
 for d in [-1,1]:
  x=.72*d
  lathe('Sapata',(x,0,.025),[(.16,0),(.128,.24)],'sombra',6,pi/4)
  bar('Pé de carvalho',(x,0,.04),(x*.95,.01,1.79),.095,'corte',.080,6)
  bar('Ferragem',(x*.98,0,.63),(x*.98,0,.685),.102,'ferro',sides=6)
  for y in [-.35,.35]:
   plank('Mão francesa',(x,0,1.37),(x,y,1.72),.045,'cedro')
   plank('Água do telhado',(x,0,2.015),(x,y*1.54,1.65),.055,'mel')
 bar('Eixo de sarilho',(-.90,0,1.26),(.9,0,1.26),.057,'umbral',sides=8)
 lathe('Sarilho',(-.23,0,1.26),[(.082,0),(.082,.43)],'cedro',10,axis=(1,0,0))
 for i in range(7):
  bar('Volta de corda',(-.19+i*.049,0,1.26),(-.155+i*.049,0,1.26),.091,'corda',sides=9)
 bar('Corda',(0,-.08,1.26),(.015,-.08,.62),.014,'corda')
 lathe('Balde de madeira',(.015,-.08,.415),[(.076,0),(.107,.145),(.114,.156),(.103,.162),(.094,.143),(.078,.04)],'mel',10)
 lathe('Aro de balde',(.015,-.08,.45),[(.089,0),(.093,.024)],'ferro',10)
 bar('Alça',(-.077,-.08,.55),(.015,-.08,.629),.012,'ferro')
 bar('Alça',(.015,-.08,.629),(.11,-.08,.55),.012,'ferro')
 bar('Manivela',(.912,0,1.26),(.912,-.13,1.11),.034,'ferro')
 bar('Punho',(.91,-.13,1.11),(1.035,-.13,1.11),.029,'mel')
 for side in [-1,1]:
  for row in range(3):
   for i in range(7):
    width=.273;x1=-.96+i*width
    y1=side*(row*.162-.03);y2=side*((row+1)*.16+.076+rnd.uniform(-.028,.019))
    roofleaf(x1,x1+width-.007,y1,y2,2.04-abs(y1)*.61+.018*(2-row),2.04-abs(y2)*.61+.018*(2-row),rnd.choice(['ardosia','lousa','azul','ardosia','esmaecido']))
 bar('Cumeeira',(-.986,0,2.07),(.986,0,2.07),.06,'bronze',sides=6)
 for x in [-.91,.91]:lathe('Pináculo',(x,0,2.08),[(.062,0),(.037,.06),(.045,.083),(.008,.164)],'bronze',6)
AWNING_LIFT=.55 # metres; raise the canvas and hanging items, never the counter
def canopy(x,y,freq):
 # ridge at the back, concave cloth and scallops at the viewer's edge
 t=(y+.65)/1.22
 return AWNING_LIFT+1.65+.23*t+.08*sin(t*pi)-.047*cos(x*pi/1.78)+.015*sin(x*freq)
def veg(x,y,z,kind,index):
 if kind=='cenoura':
  col=['ouro','vermelha','cenoura'][index%3]
  bar('Raiz',(x-.012,y-.078,z+.005),(x+.005,y+.045,z+.058),.009,col,.041,6)
  for d in [-1,1]:bar('Rama',(x,y+.036,z+.054),(x+d*.029,y+.092,z+.095),.016,'horta' if d==-1 else 'folha',.003,3)
 else:
  lathe('Fruto',(x,y,z),[(.032,0),(.07,.039),(.064,.096),(.033,.112)],['vermelha','ouro','tomate'][index%3],7,phase=index)
def jar(x,y,z,r,h,c):
 lathe('Pote de botica',(x,y,z),[(.62*r,0),(.88*r,.08*h),(r,.47*h),(.64*r,.74*h),(.48*r,.81*h),(.49*r,.93*h),(.3*r,h)],c,8)
 lathe('Rótulo de papel',(x,y,z+.2*h),[(r*.975,0),(r*1.005,.16*h)],'rotulo',8)
def leaf(name,a,b,width,col):
 a,b=Vector(a),Vector(b);v=b-a;v.normalize()
 q=v.cross(Vector((0,-.85,.4)))
 if q.length<.01:q=v.cross(Vector((1,0,0)))
 q.normalize();mid=a.lerp(b,.47);ridge=mid+Vector((0,-.016,.009))
 vs=[a,mid-q*width,ridge,mid+q*width,b]
 fs=[(0,2,1),(0,3,2),(1,2,4),(2,3,4)]
 # leaves can be seen from below or behind.
 return mesh(name,vs,fs+[tuple(reversed(f)) for f in fs],col)
def bunch(x,y,z,seed):
 rnd=random.Random(seed)
 for i in range(6):
  a=(x,y,z);d=i*pi/3+seed; b=(x+.095*cos(d),y+.078*sin(d),z+.11+rnd.random()*.08)
  leaf('Folha com nervura',a,b,.036,['salvia','lima','horta'][i%3])
def makebooth(herbs=False):
 collection('Herbolaria' if herbs else 'Hortalicas')
 dark,bright,shade=('pinho','salvia','sombra_verde') if herbs else ('rubi','tomate','dobra')
 for x in [-.765,.765]:
  for y in [-.46,.47]:
   top=canopy(x,y,8)-.025
   bar('Montante de freixo',(x*.94,y*.93,.018),(x,y,top),.045,'cedro',.041,6)
   bar('Abraçadeira',(x,y,top-.17),(x,y,top-.14),.049,'corda',sides=6)
   plank('Contravento',(x*.97,y,top-.27),(x*.70,y,top-.035),.035,'mel')
 for y in [-.46,.47]:
  z=canopy(-.765,y,8)-.021;plank('Travessa',(-.81,y,z),(.81,y,z),.045,'corte')
 for x in [-.765,.765]:
  bar('Trilho lateral',(x,-.56,canopy(x,-.56,8)),(x,.53,canopy(x,.53,8)),.031,'mel')
 box('Volume escuro do balcão',(0,-.02,.44),(1.6,.68,.53),'umbral')
 for j in range(10):box('Frente em tábuas',((j-4.5)*.156,-.374,.46),(.147,.048,.51),['cedro','corte','cedro','mel'][j%4])
 for zz in [.235,.666]:box('Travessa do balcão',(0,-.401,zz),(1.63,.058,.056),'mel')
 for y in [-.297,-.10,.097,.294]:box('Bancada',(0,y,.735),(1.72,.19,.08),'claro' if y<-.2 else 'mel')
 # pieced woven canopy with triangular seam motifs and scalloped hem
 for i in range(9):
  a=-.90+i*.20;b=a+.20; ka=bright if i in [0,8] else (dark if i%2==0 else 'creme')
  ring=[-.65,-.41,-.04,.27,.57];vs=[]
  for y in ring:
   for x in [a,b]:vs.append((x,y,canopy(x,y,8)))
  fs=[(2*k,2*k+1,2*k+3,2*k+2)for k in range(4)]
  mesh('Pano de linho',vs,fs+[tuple(reversed(f)) for f in fs],ka)
  h0,h1=canopy(a,-.65,8),canopy(b,-.65,8);low=min(h0,h1)-.134
  polyfront('Bainha recortada',[(a,h0),(a,low+.041),(a+.043,low+.007),((a+b)/2,low-.007),(b-.043,low+.007),(b,low+.041),(b,h1)],-.645,.016,ka)
  if i%2==0:polyfront('Ponto bordado',[(a+.079,low+.061),(a+.1,low+.036),(a+.121,low+.061),(a+.10,low+.086)],-.666,.005,'osso' if not herbs else 'creme')
 for side in [-1,1]:
  x=.8*side;bar('Nó do toldo',(x,-.64,canopy(x,-.65,8)-.09),(side*.763,-.475,1.44+AWNING_LIFT),.008,'corda',sides=5)
 # centre hanging guild sigil: not literal lettering, also legible at a distance
 polyfront('Estandarte', [(-.15,.67),(-.15,.40),(0,.315),(.15,.40),(.15,.67)],-.432,.02,dark)
 if herbs:
  leaf('Folha da guilda',(-.06,-.46,.411),(.076,-.46,.618),.052,'osso')
  for x,y,z,r,h,c in [(-.59,-.23,.778,.09,.19,'terra'),(-.40,-.19,.778,.084,.24,'vidro'),(-.54,.02,.778,.091,.29,'ardosia'),(.46,-.11,.778,.12,.26,'terra'),(.62,.11,.778,.103,.21,'vidro')]:
   jar(x,y,z,r,h,c)
  box('Expositor',(0,.04,.812),(.56,.49,.064),'corte')
  for i,(x,y) in enumerate([(-.18,-.08),(0,-.11),(.19,-.07),(-.09,.14),(.10,.15)]):
   lathe('Vaso', (x,y,.842),[(.056,0),(.083,.102),(.086,.119)],'argila',7)
   bunch(x,y,.952,i)
  for x in [-.57,.56]:
   bar('Fio do ramo',(x,.29,1.778+AWNING_LIFT),(x,.29,1.52+AWNING_LIFT),.008,'corda',sides=5)
   for j in range(5):leaf('Ramo seco',(x,.29,1.53+AWNING_LIFT),(x+.072*cos(j*1.24),.29+.04*sin(j*1.25),AWNING_LIFT+1.35+.02*(j%2)),.022,'juta' if j%2 else 'salvia')
 else:
  for i in [-1,0,1]:
   x=i*.525
   box('Fundo de caixote',(x,-.025,.804),(.48,.5,.05),'corte')
   for y in [-.258,.214]:box('Ripa de caixote',(x,y,.855),(.49,.022,.105),'claro')
   for dx in [-.235,.235]:box('Ripa lateral',(x+dx,-.02,.87),(.025,.50,.14),'mel')
   for j in range(6):
    xx=x+(j%3-1)*.127; yy=-.126+(j//3)*.174
    veg(xx,yy,.843,'cenoura' if i!=0 else 'fruta',j)
  polyfront('Símbolo de cenoura', [(-.07,.43),(.051,.546),(.061,.517)],-.457,.005,'ouro')
  for i in [-1,1]:leaf('Folha do símbolo',(.043,-.467,.53),(.053+i*.038,-.467,.603),.014,'osso')
 for x in [-.725,.725]:
  for z in [.235,.666]:paint('Cravo',(x,-.438,z),'bronze')
makewell();makebooth();makebooth(True)
def export():
 # Coordinates (millimetres) and face palette; Three renders these in the
 # village's existing shadow batch, not 1 mesh/material per piece of timber.
 out={}; palette=list(mats); maxdim=32767
 for name in ('Poco','Hortalicas','Herbolaria'):
  verts={};coords=[];faces=[]; maxerror=0
  for ob in bpy.data.collections[name].objects:
   m=ob.data;m.calc_loop_triangles()
   for tr in m.loop_triangles:
    f=[]
    for i in tr.vertices:
     v=m.vertices[i].co; key=tuple(round(a*1000)for a in (v.x,v.z,-v.y))
     if key not in verts:verts[key]=len(verts);coords+=key
     assert all(abs(a)<=maxdim for a in key)
     f.append(verts[key])
    if len(set(f))==3:faces.append((*f,palette.index(m.materials[tr.material_index].name)))
  enc=lambda b:base64.b64encode(b).decode()
  out[name]={'p':enc(struct.pack('<'+'h'*len(coords),*coords)),'f':enc(b''.join(struct.pack('<HHHB',*t)for t in faces))}
  print('EXPORT',name,len(verts),'vertices,',len(faces),'triangles')
 path=repo/'src/render/three/assets/feira/catalogue.js'
 path.write_text('// Gerado no Blender por art/feira/modelar.py.\nexport default '+json.dumps({'colors':['#'+HEX[c]for c in palette],**out},separators=(',',':'))+';\n')
if args.runtime:export()
# Editable arrangement is stored separately from the immutable runtime transforms.
for name,offset in [('Poco',(-1.8,.45,0)),('Hortalicas',(.35,-.10,0)),('Herbolaria',(2.45,.62,0))]:
 for o in bpy.data.collections[name].objects:o.location=offset
if args.blend or args.render:
 from mathutils import Vector
 collection('Estúdio • somente para apresentação')
 box('Base de estúdio',(0,0,-.17),(200,200,.3),'cinza')
 def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 def lamp(name,p,e,size,clr):
  l=bpy.data.lights.new(name,'AREA');l.energy=e;l.shape='DISK';l.size=size;l.color=clr;o=bpy.data.objects.new(name,l);coll.objects.link(o);o.location=p;aim(o,(0,0,.5))
 lamp('Luz da manhã',(-3,-4,6),670,5,(1,.89,.76));lamp('Céu',(4,-1,5),440,5,(.77,.86,1));lamp('Recorte',(0,4,5),650,4,(1,.89,.74))
 camera=bpy.data.cameras.new('Câmara');co=bpy.data.objects.new('Câmara',camera);coll.objects.link(co)
 co.location=(3.7,-10.5,5.05);aim(co,(.35,.02,.96));camera.type='ORTHO';camera.ortho_scale=7.65;scene.camera=co
 scene.world=bpy.data.worlds.new('Céu suave');scene.world.color=(.25,.24,.23)
 scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False
 scene.render.resolution_x=1500;scene.render.resolution_y=820;scene.render.resolution_percentage=100
 scene.view_settings.view_transform='AgX'
 if args.blend:
  bpy.context.preferences.filepaths.save_version=0
  bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()),compress=True)
 if args.render:
  scene.render.filepath=str(args.render.resolve());bpy.ops.render.render(write_still=True)
