"""Rebuild near house meshes with fitted medieval bathrooms and cellar hatch.

Run from the original city .blend, preserving outdoor geometry:
blender -b art/santuario-kit/implantacao/Santuario-Implantacao.blend -t 2 -P art/santuario-kit/interiores/exportar.py
The raw GLB is written to /tmp; compress as documented in README.
"""
import bpy, math, json
from pathlib import Path
from mathutils import Vector
from math import pi, sin, cos
root=Path(__file__).resolve().parents[3]
# Share the authoritative city mesh baker and navigation rasterizer without
# running the original scene/terrain exporter.
source=root/'art/santuario-kit/implantacao/exportar_jogo.py'
code=source.read_text().split('assets={};instances=[];nav={};all_assets=')[0]
namespace={'__file__':str(source)}
exec(compile(code,str(source),'exec'),namespace)
bake=namespace['bake'];nav_grid=namespace['nav_grid'];output=namespace['output']
def material(name, color, rough=.8,metal=0):
 m=bpy.data.materials.new('Banho • '+name);m.diffuse_color=(*[(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in color],1)
 return m
oak=material('Carvalho',(.61,.36,.18));dark=material('Madeira escura',(.31,.18,.09));cream=material('Calcário',(.82,.73,.60));tile=[material('Lajota '+str(i),c) for i,c in enumerate(((.64,.38,.26),(.76,.53,.36),(.67,.43,.29),(.80,.62,.45)))];metal=material('Latão',(.70,.48,.20));iron=material('Aro de ferro',(.24,.25,.22));teal=material('Cerâmica azul',(.21,.48,.45));linen=material('Linho',(.93,.86,.72));water=material('Água',(.29,.57,.56));shadow=material('Escuro',(.10,.08,.06));glass=material('Vidro leitoso',(.97,.77,.40))
def mesh(c,n,verts,faces,m):
 me=bpy.data.meshes.new(n);me.from_pydata(verts,[],faces);me.update();me.materials.append(m)
 o=bpy.data.objects.new(n,me);c.objects.link(o);return o
def box(c,n,xyz,d,m,rot=0):
 x,y,z=[v/2 for v in d]
 verts=[(a,b,c) for c in (-z,z) for a,b in ((-x,-y),(x,-y),(x,y),(-x,y))]
 faces=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 o=mesh(c,n,verts,faces,m);o.location=xyz;o.rotation_euler.z=rot;return o
def cone(c,n,xyz,r1,r2,depth,m,v=16,open_top=False):
 verts=[(r*cos(i*2*pi/v),r*sin(i*2*pi/v),z) for r,z in ((r1,-depth/2),(r2,depth/2)) for i in range(v)]
 faces=[tuple(reversed(range(v)))]+([] if open_top else [tuple(range(v,v*2))])+[(i,(i+1)%v,(i+1)%v+v,i+v) for i in range(v)]
 o=mesh(c,n,verts,faces,m);o.location=xyz;return o
def ring(c,n,xyz,outer,inner,m,nseg=24,yscale=1,xscale=1):
 verts=[(xyz[0]+r*cos(i*2*pi/nseg)*xscale,xyz[1]+r*sin(i*2*pi/nseg)*yscale,xyz[2]) for r in (outer,inner) for i in range(nseg)]
 faces=[(i,(i+1)%nseg,(i+1)%nseg+nseg,i+nseg) for i in range(nseg)]
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(n,mesh);c.objects.link(o);o.data.materials.append(m);return o
def bath(c,x,y):
 # Oval wooden tub, open water interior and iron bands.
 for i in range(28):
  a=2*pi*i/28;u=x+.53*cos(a);v=y+.78*sin(a)
  # Staves remain a watertight oval silhouette without thousands of pieces.
  ang=math.atan2(.78*cos(a),-.53*sin(a))
  box(c,'Aduela oval da tina',(u,v,.36),(.17,.095,.67),oak if i%3 else dark,ang)
 cone(c,'Fundo da tina',(x,y,.08),.50,.50,.07,dark).scale.y=1.48
 cone(c,'Água da tina',(x,y,.57),.459,.459,.012,water,32).scale.y=1.52
 for z in (.19,.50,.69):
  ring(c,'Aro superior / banda de ferro',(x,y,z),.59,.48,iron if z<.69 else oak,32,1.47)
def basin(c,x,y):
 # Washstand, carved stone bowl with water surface, ceramic jug and linen.
 for dx in (-.29,.29):
  for dy in (-.22,.22):box(c,'Pé do lavatório',(x+dx,y+dy,.4),(.10,.10,.80),dark)
 box(c,'Mesa do lavatório',(x,y,.83),(.78,.67,.12),oak)
 cone(c,'Bacia cerâmica',(x-.13,y,.99),.12,.25,.23,teal,24,open_top=True)
 ring(c,'Borda da bacia',(x-.13,y,1.109),.255,.218,cream)
 cone(c,'Água da bacia',(x-.13,y,1.047),.21,.21,.012,water,24)
 cone(c,'Jarro de água',(x+.24,y+.12,1.06),.10,.12,.27,teal);cone(c,'Gargalo',(x+.24,y+.12,1.22),.07,.075,.10,teal)
 box(c,'Sabão',(x+.23,y-.17,.93),(.13,.09,.06),linen)
def privy(c,x,y):
 # Period wooden enclosed dry privy; seat with materially distinct aperture.
 box(c,'Banco sanitário',(x,y,.25),(.81,.72,.50),dark)
 box(c,'Assento sanitário',(x,y,.53),(.88,.78,.10),oak)
 cone(c,'Abertura escura',(x,y,.585),.22,.22,.013,shadow,24)
 ring(c,'Borda sanitário',(x,y,.6),.29,.205,oak,24)
 box(c,'Painel sanitário',(x,y+.36,1.11),(.89,.12,1.09),oak)
 box(c,'Porta frontal do compartimento',(x,y-.365,.24),(.70,.07,.39),oak)
 box(c,'Puxador de latão',(x+.25,y-.42,.25),(.09,.04,.06),metal)
def make_bath(c,name):
 res=name=='residencia';minx,maxx=(-4.25,-1.09) if res else (-5.74,-1.85)
 # Remove only rear-left storage furniture. Other rooms, doors and roof remain.
 old=[o for o in c.all_objects if o.type=='MESH' and o.matrix_world.translation.x < -1 and o.matrix_world.translation.y > 1 and o.matrix_world.translation.z < 2.7 and any('Mobília' in k.name for k in o.users_collection)]
 for o in old:bpy.data.objects.remove(o,do_unlink=True)
 new=bpy.data.collections.new('Banho e escotilha • '+name);c.children.link(new)
 # Tile floor laid over existing boards, retaining an unobstructed original doorway.
 left=minx+.10;right=maxx-.07;front=.78;back=4.75
 n=math.ceil((right-left)/.36);m=math.ceil((back-front)/.36)
 for i in range(n):
  for j in range(m):
   dx=(right-left)/n;dy=(back-front)/m
   box(new,'Lajota terracota',(left+(i+.5)*dx,front+(j+.5)*dy,.052),(dx-.013,dy-.013,.026),tile[(i*5+j*3)%4])
 # Wainscot on solid room portions, no wall over existing door/windows.
 for i in range(math.ceil((right-left)/.42)):
  dx=(right-left)/math.ceil((right-left)/.42)
  box(new,'Rodapé de azulejo',(left+(i+.5)*dx,4.80,.22),(dx-.014,.07,.36),teal if i%2 else cream)
 bath(new,minx+.73,2.10 if res else 2.27)
 basin(new,maxx-.48,4.27)
 privy(new,minx+.73,4.13)
 # Towel rack above the wash stand with linen draped safely above floor.
 for z in (1.45,1.53):box(new,'Suporte toalha',(maxx-.48,4.64,z),(.56,.09,.045),metal)
 box(new,'Toalha de linho',(maxx-.48,4.62,1.28),(.47,.04,.41),linen)
 # Frosted internal shutter across back-left window provides privacy.
 x=-2.65 if res else -4.35
 for i in range(5):box(new,'Veneziana de privacidade',(x-.43+i*.215,4.78,1.55),(.20,.05,1.03),cream)
 # Gently glowing lantern, mounted clear above the entrance.
 x=maxx-.40;y=2.03 if res else 2.93
 box(new,'Base lanterna',(x,y,2.25),(.23,.23,.07),iron)
 box(new,'Vidro âmbar lanterna',(x,y,2.42),(.17,.17,.27),glass)
 box(new,'Tampa lanterna',(x,y,2.60),(.24,.24,.07),iron)
 # Cellar has separate scene; closed, traversable hatch in hallway, not fake open hole.
 hx,hy=(0,3.65) if res else (0,-3.15)
 box(new,'Moldura do alçapão',(hx,hy,.059),(1.02,1.35,.055),dark)
 for i in range(6):box(new,'Tábuas de alçapão',(hx-.40+i*.16,hy,.094),(.15,1.18,.035),oak if i%2 else dark)
 for d in (-.39,.39):box(new,'Cinta de ferro',(hx,hy+d,.12),(.88,.055,.022),iron)
 box(new,'Pega embutida',(hx+.26,hy,.126),(.2,.10,.035),metal)
 print('FURNITURE',name,len(old),len(new.objects),flush=True)
 bpy.context.view_layer.update()
nav={}
for c in [bpy.data.collections['Fonte • Residência'],bpy.data.collections['Fonte • Sobrado']]:
 name='residencia' if 'Residência' in c.name else 'sobrado'
 make_bath(c,name)
 o,tris=bake(name+'__near',list(c.all_objects),c.instance_offset,.43)
 nav[name]={'ground':nav_grid(c,0)}
 if name=='sobrado':nav[name]['upper']=nav_grid(c,3.12)
 print('QUADS',name,tris,flush=True)
bpy.ops.object.select_all(action='DESELECT')
for o in output.objects:o.select_set(True)
bpy.context.view_layer.objects.active=next(iter(output.objects))
bpy.ops.export_scene.gltf(filepath='/tmp/city-houses-raw.glb',export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT',export_vertex_color='ACTIVE',export_animations=False,export_texcoords=False)
(root/'src/world/CityHousing.nav.json').write_text(json.dumps(nav,separators=(',',':')))
print('EXPORT HOUSING',flush=True)
