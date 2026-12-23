"""Blender --background --factory-startup --python art/aerie/build_aerie.py

Editable original: site, vault, nest and chronology are separate collections.
Builds two compact meshes at runtime plus a separately hideable cave ceiling.
Coordinates in the authoring functions are game metres (X, vertical Y, south Z).
"""
import ast, base64, json, math, random, re, struct
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/render/three/assets/aerie'
rng = random.Random(53291)
world = (ROOT/'src/world/DragonAerie.js').read_text()
grid = ast.literal_eval(re.search(r'AERIE_GRID=Object.freeze\((\[.*?\])\)',world,re.S)[1])
CELL = 2.65
tau, sin, cos = math.tau, math.sin, math.cos
palette = ['#32363f','#414650','#53535b','#686166','#716866','#837570',
           '#565348','#615b4e','#706451','#766955','#8a795e','#ad9570',
           '#302f35','#465451','#52706d','#73a59c','#a4ccc0','#dce1bc',
           '#975a39','#c27c49','#e6a765','#ffe4a3','#24252c','#493b38',
           '#44454b','#4d4d50','#545258','#5b5959','#62605e','#767069',
           '#52635a','#607665','#727a60','#a99b83','#91a49a']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
mats = []
def linear(s):
 v=int(s,16)/255;return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
for p in palette:
 m=bpy.data.materials.new(p);m.diffuse_color=tuple(linear(p[i:i+2]) for i in (1,3,5))+(1,);mats.append(m)
sets={}
def section(zone,part):
 global curr
 key=(zone,part)
 if key not in sets: sets[key]=[[],[],[]]
 curr=sets[key]
def face(points,shade):
 verts,faces,colors=curr;idx=len(verts)
 verts.extend(points);faces.append(tuple(range(idx,idx+len(points))));colors.append(shade)
def strip(a,b,shades):
 for i in range(len(a)):
  j=(i+1)%len(a)
  face([a[i],a[j],b[j],b[i]],shades[i%len(shades)])
def column(x,z,w,d,height,shade=1,y=0,lean=(0,0),rings=6):
 # A chipped prismatic basalt column with a broken sloping crown.
 ang=rng.random()*tau;profile=[(0,.88),(.12,1),(.76,.90),(1,.72)]
 base=[rng.uniform(.9,1.11) for _ in range(rings)]
 cap=[rng.uniform(-.055,.055) for _ in base];old=None
 for j,(t,k) in enumerate(profile):
  ring=[(x+lean[0]*t+w*k*base[i]*cos(ang+tau*i/rings),y+height*(t+(cap[i] if j==3 else 0)),z+lean[1]*t+d*k*base[i]*sin(ang+tau*i/rings)) for i in range(rings)]
  if old:strip(old,ring,[max(0,min(len(palette)-1,shade+rng.choice([0,0,1]))) for _ in ring])
  old=ring
 face(ring[::-1],min(len(palette)-1,shade+1))
def boulder(x,z,w,d,h,shade,angle=0,y=0):
 n=8;angs=[angle+i*tau/n+rng.uniform(-.13,.13) for i in range(n)]
 weights=[rng.uniform(.82,1.12) for _ in range(n)];prev=None
 for j,(e,radius) in enumerate([(.00,.86),(.22,1),(.72,.81),(.94,.40)]):
  ring=[(x+w*(radius*weights[i]*cos(a)+.13*e),y+h*(e+(.04*rng.random() if j else 0)),z+d*(radius*weights[i]*sin(a)-.13*e)) for i,a in enumerate(angs)]
  if prev:strip(prev,ring,[shade+(j==3 or rng.random()<.27) for _ in ring])
  prev=ring
 face(ring[::-1],shade+1)
def shell(x,z,scale,base=0):
 # Broken sea-green eggshell with a jagged rim and visible pale interior.
 n=11;a=rng.random()*tau;prev=None
 rim=[rng.uniform(-.18,.18) for _ in range(n)]
 for level,rr in [(0,.18),(.16,.40),(.44,.48)]:
  ring=[(x+rr*scale*cos(a+i*tau/n),base+scale*(level+(rim[i] if level>.4 else 0)),z+.78*rr*scale*sin(a+i*tau/n)) for i in range(n)]
  if prev:strip(prev,ring,[14,15,14,16,15,15])
  prev=ring
 inner=[(x+.91*(xx-x),yy-.035*scale,z+.91*(zz-z)) for xx,yy,zz in ring]
 strip(ring,inner,[17]);floor=(x,base+.08*scale,z)
 for i in range(n):face([inner[i],inner[(i+1)%n],floor],16)
def chip(x,z,a,long,wide,c,y=.016):
 f=(sin(a),cos(a));s=(f[1],-f[0])
 face([(x+f[0]*long,y,z+f[1]*long),(x+s[0]*wide,y,z+s[1]*wide),(x-f[0]*long*.68,y,z-f[1]*long*.68),(x-s[0]*wide*.6,y,z-s[1]*wide*.6)],c)
def arch(cx,cz,rx,h,depth,shade):
 # Tapered silhouette, three uneven voussoir rings; opening has true depth.
 for side in [-1,1]:
  for i in range(4):column(cx+side*(rx+.40+i*.42),cz-.28*i,.64+i*.12,.59+i*.20,(h+.8)*(1-i*.17),shade+i%2,lean=(-side*.22,0))
 n=17;inner=[];outer=[]
 for i in range(n):
  a=i*math.pi/(n-1);inner.append((cx+rx*cos(a),.18+h*sin(a),cz+.12*sin(a*3)))
  outer.append((cx+(rx+.86)*cos(a),.27+(h+.74)*sin(a),cz-.07+.14*cos(a*4)))
 for i in range(n-1):
  v,w=inner[i:i+2];a,b=outer[i:i+2];rear=lambda p:(p[0],p[1],p[2]-depth)
  face([v,a,b,w],shade+1+(i%4==0));face([a,rear(a),rear(b),b],shade+2);face([v,w,rear(w),rear(v)],shade)
def flatDisc(x,z,a,b,y,c,segments=20):
 for i in range(segments):
  angle=i*tau/segments;end=(i+1)*tau/segments
  face([(x,y,z),(x+a*cos(angle),y,z+b*sin(angle)),(x+a*cos(end),y,z+b*sin(end))],c)
section('Gate','01 - Portico de basalto')
arch(0,-.5,2.05,3.5,2.4,2)
# A dark recessed silhouette behind the passage, not a freestanding black sign.
face([(-2.7,-.25,-3),(2.7,-.25,-3),(2.7,4.1,-3),(-2.7,4.1,-3)],22)
# The portal is a cleft in a hill, not a lone arch with daylight behind it.
for x,z,w,d,h in [(-3,-6.8,3.1,3.7,5.5),(-.5,-7.3,3.9,3.8,6.2),(3.1,-6.9,3.5,3.9,5.5),(-4.8,-4.3,2.3,2.8,2.7),(4.95,-3.9,2.4,2.5,2.65)]:
 boulder(x,z,w,d,h,3,rng.random());boulder(x-.35,z-.75,w*.37,d*.35,.68,30,rng.random(),y=h*.855)
for side in [-1,1]:
 for i in range(13):
  xx=side*(2.75+rng.uniform(-.15,2.3));zz=rng.uniform(-1.9,1.7);ww=rng.uniform(.24,.83)
  boulder(xx,zz,ww,ww*.76,ww*.73,rng.choice([2,3,6,30]))
flatDisc(0,-.75,2.25,2.1,.07,7)
for s in [-1,1]:
 for i in range(10):
  x=s*(2.75+rng.random()*2.3);z=rng.uniform(-2.6,.65)
  column(x,z,rng.uniform(.39,.94),.77,rng.uniform(.30,2.1),rng.choice([1,2,3]),lean=(s*.2,-.25))
section('Gate','02 - Pegadas e casca')
for j in range(6):
 a=-.34+j*.08
 for i in [-1,0,1]:chip((-.57 if j%2 else .62)+i*.13,.32+j*.60,a+i*.34,.24,.052,8,.027)
shell(2.38,.81,.96)
for j in range(8):column(-2.46+j*.17,.3+rng.random()*.7,.04,.05,.23+rng.random()*.39,14,lean=(.06,0),rings=5)

def tile(c,r):
 return 0<=r<len(grid) and 0<=c<len(grid[0]) and grid[r][c]!='.'
def coords(c,r):return ((c-(len(grid[0])-1)/2)*CELL,(r-(len(grid)-1)/2)*CELL)
section('Marker','03 - Marcos de escama')
for j in range(3):
 x=(j-1)*.27
 column(x,0,.24,.22,.81+(.52 if j==1 else j*.27),12,lean=(.1,.04),rings=5)
 for i in range(3):
  y=.3+i*.22
  face([(x-.08,y,.21),(x,y-.032,.245),(x+.08,y+.03,.22),(x+.09,y+.081,.22),(x,y+.036,.246),(x-.085,y+.08,.212)],19 if j==1 else 15)
for j in range(6):
 a=j*tau/6
 column(.41*cos(a),.28*sin(a),.16,.13,.19,5,rings=5)
section('Cave','01 - Chao estratificado')
for r,row in enumerate(grid):
 for c in range(len(row)):
  if not tile(c,r):continue
  x,z=coords(c,r);h=CELL/2
  center=(x+rng.uniform(-.6,.6),-.035,z+rng.uniform(-.6,.6))
  border=[(x-h,0,z-h),(x+h,0,z-h),(x+h,0,z+h),(x-h,0,z+h)]
  bed=int(25.2+.72*sin(x*.14)+.68*cos(z*.22));base=rng.choice([bed,bed,bed+1])
  if (x-3.4)**2+(z+3)**2<25:base=8
  for i in range(4):face([border[i],border[(i+1)%4],center],rng.choice([base,base,base+1]))
  for i in range(rng.randrange(2,6)):chip(x+rng.uniform(-1,1),z+rng.uniform(-1,1),rng.uniform(-.5,.3),rng.uniform(.06,.23),rng.uniform(.012,.039),rng.choice([7,9,10,11]))
section('Cave','02 - Orgao de basalto')
for r,row in enumerate(grid):
 for c in range(len(row)):
  if not tile(c,r):continue
  x,z=coords(c,r)
  for dx,dz in [(0,1),(0,-1),(1,0),(-1,0)]:
   if tile(c+dx,r+dz):continue
   a=x+dx*(CELL/2+.75);b=z+dz*(CELL/2+.75)
   # Collision silhouette and monumental radial strata.
   section('Cave','02 - Orgao de basalto')
   low=13
   p=(a-dz*(CELL/2+.80),-.12,b+dx*(CELL/2+.80));q=(a+dz*(CELL/2+.80),-.12,b-dx*(CELL/2+.80))
   face([p,q,(q[0],low,q[2]),(p[0],low,p[2])],1)
   for i in range(3):
    offset=(i-1)*.88;a2=a+dz*offset-dx*.58;b2=b-dx*offset-dz*.58
    column(a2,b2,rng.uniform(.62,.98),rng.uniform(.70,.96),rng.uniform(5.7,11.8),rng.choice([1,2,3,24,25]),lean=(dx*.63,dz*.63))
    boulder(a2-dx*.72,b2-dz*.72,rng.uniform(.52,1.08),rng.uniform(.68,1.18),rng.uniform(.24,1.12),rng.choice([2,3,6,13]))
    if i==1:
     column(a2-dx*.61,b2-dz*.61,.68,.79,rng.uniform(1,3.5),rng.choice([2,3,24]),lean=(-dx*.25,-dz*.25))
   section('Roof','01 - Abobada recortada')

  section('Roof','01 - Abobada recortada')
  # Shared corner heights seal every tile edge. Bend each vertex near the
  # aperture to a round skylight, not a rectangular hole or floating panels.
  def vaultpt(px,pz):
   u=(px+.6625)/5.30;v=(pz+5.30)/3.975;outer=max(abs(u),abs(v))
   amount=max(0,1-abs(outer-1)*1.5)
   norm=math.hypot(u,v) or 1
   px+=amount*(u*outer/norm-u)*5.30
   pz+=amount*(v*outer/norm-v)*3.975
   yy=7.4+4.7*math.exp(-((px/13)**2+((pz+3)/13)**2))+.53*sin(px*.43+pz*.26)+.36*cos(pz*.55)
   return (px,yy,pz)
  if not (3<=r<=5 and 5<=c<=8):
   h=CELL/2
   vs=[vaultpt(x+ox*h,z+oz*h) for ox,oz in [(-1,-1),(1,-1),(1,1),(-1,1)]]
   face(vs,rng.choice([1,2,24,25]))
   if (r+c)%3==1:
    xx,yy,zz=vaultpt(x,z)
    spike=[]
    for i in range(6):
     angle=i*tau/6;spike.append((xx+.39*cos(angle),yy+.08,zz+.35*sin(angle)))
    target=(xx+.14,yy-rng.uniform(.46,1.49),zz-.12)
    for i in range(6):face([spike[i],spike[(i+1)%6],target],2+(i%3==0))
section('Cave','03 - Leito das tres brasas')
# Nested rings of straw and basalt with intentional gaps, not a fence.
for i in range(31):
 a=tau*i/31;x=3.4+4.1*cos(a);z=-3+4.1*sin(a)
 if i%7:column(x,z,.19+rng.random()*.17,.15,.12+rng.random()*.21,rng.choice([5,9,10,18]),rings=5)
for i in range(95):
 a=rng.random()*tau;r=rng.uniform(.8,3.75)
 x=3.4+r*cos(a);z=-3+r*sin(a);chip(x,z,a+.12,.43,.038,rng.choice([8,10,11,18]),.026)
for x,z in [(1.1,-4.1),(4.2,-4.6),(-2.65,5.3)]:shell(x,z,1.38 if x<0 else .85)
section('Cave','04 - Memoria e veios de cobre')
# Exposed slab along west walkway: three feather-like etched bands.
column(-9,-3.47,1.38,.53,2.5,12,lean=(-.17,.04),rings=7)
for row in range(3):
 x0=-9.35+row*.21;y0=.62+row*.43;z0=-2.86
 for j in range(5):
  x=x0+j*.17;y=y0+j*.11
  face([(x,y,z0),(x+.13,y+.02,z0),(x+.31,y+.30,z0-.009),(x+.11,y+.17,z0)],15 if row<2 else 19)
for i in range(20):
 a=i*.93;col=18 if i%4 else 15
 column(-8.6+.6*cos(a),-3.9+.51*sin(a),.08,.12,rng.uniform(.10,.47),col,rings=5)
for xx,zz in [(-11,-5),(9,-9),(-7,3),(6,8)]:
 for i in range(5):column(xx+rng.uniform(-.67,.67),zz+rng.uniform(-.5,.5),.11,.14,rng.uniform(.34,.90),rng.choice([13,14,15]),lean=(.18,.04),rings=5)
section('Cave','05 - Saida para a luz')
arch(0,16.94,.95,2.7,.8,4)
flatDisc(0,15.9,.89,.70,.012,10)
for i in [-1,1]:column(i*1.35,16.2,.17,.17,1.05,15,rings=5)
# Assemble the editable Blender source. Runtime quantizes to centimetres, and
# shares palette indices instead of serializing repeated float triplets.
runtime={'Gate':[], 'Marker':[], 'Cave':[], 'Roof':[]}
for (zone,part),(verts,faces,colors) in sets.items():
 collection=bpy.data.collections.get(zone)
 if not collection:collection=bpy.data.collections.new(zone);scene.collection.children.link(collection)
 data=bpy.data.meshes.new(part)
 data.from_pydata([(x,-z,y) for x,y,z in verts],[],faces);data.update()
 obj=bpy.data.objects.new(part,data);collection.objects.link(obj)
 for m in mats:data.materials.append(m)
 for p,shade in zip(data.polygons,colors):p.material_index=shade
 data.calc_loop_triangles()
 for t in data.loop_triangles:
  ps=[verts[i] for i in t.vertices]
  runtime[zone].append((ps,data.polygons[t.polygon_index].material_index))
# Move the entrance collection away in the Blender workshop only.
for o in bpy.data.collections['Gate'].objects:o.location.x=31
for o in bpy.data.collections['Marker'].objects:o.location.x=25
def emit(path,keys):
 out={}
 for k in keys:
  # Indexed format: signed int16XYZ vertices; uint16 indices + pigment / face
  indices=[];pool={}
  for points,c in runtime[k]:
   tri=[]
   for p in points:
    pos=tuple(round(v*100) for v in p);tri.append(pool.setdefault(pos,len(pool)))
   indices.append((*tri,c))
  enc=lambda s:base64.b64encode(s).decode()
  out[k]=[enc(b''.join(struct.pack('<hhh',*p) for p in pool)),enc(b''.join(struct.pack('<HHHB',*f) for f in indices))]
 path.write_text('// Generated in Blender; see art/aerie/build_aerie.py.\nexport default '+json.dumps(out,separators=(',',':'))+';\n')
 print(path.name,[(k,len(runtime[k])) for k in keys])
OUT.mkdir(exist_ok=True);emit(OUT/'GateMesh.js',['Gate','Marker']);emit(OUT/'VaultMesh.js',['Cave','Roof'])
(OUT/'Palette.js').write_text('export default '+json.dumps(palette)+';\n')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/aerie/Tres-Brasas.blend'),compress=True)
