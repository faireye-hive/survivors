"""Exporta geometria reutilizável e colisão conservadora do arquivo Blender aprovado.
blender -b art/santuario-kit/implantacao/Santuario-Implantacao.blend -t 4 -P art/santuario-kit/implantacao/exportar_jogo.py
"""
import bpy,math,json,unicodedata
from mathutils import Vector
from pathlib import Path
from collections import defaultdict
ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'public/models/santuario';OUT.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
def key(n):return unicodedata.normalize('NFKD',n).encode('ascii','ignore').decode().lower().replace(' ','-')
def kind(c):return key(c.name.split(' • ')[-1])
def colors(o):
 return [tuple(m.diffuse_color) if m else (.4,.4,.4,1) for m in o.data.materials] or [(.4,.4,.4,1)]
def box(o,offset):
 pts=[o.matrix_world@Vector(v)-offset for v in o.bound_box]
 return [min(v[i] for v in pts) for i in range(3)],[max(v[i] for v in pts) for i in range(3)]
# Conservative circle clearance to model's existing meshes; 10cm cells.
def nav_grid(c,floor):
 off=c.instance_offset;step=.1;x0,y0=-8,-9;nx,ny=161,181;bits=bytearray(nx*ny);r=.27
 for o in c.all_objects:
  if o.type!='MESH':continue
  a,b=box(o,off)
  if b[2]<=floor+.26 or a[2]>=floor+1.80:continue
  for j in range(max(0,math.floor((a[1]-r-y0)/step)),min(ny,math.ceil((b[1]+r-y0)/step)+1)):
   y=y0+j*step
   for i in range(max(0,math.floor((a[0]-r-x0)/step)),min(nx,math.ceil((b[0]+r-x0)/step)+1)):
    x=x0+i*step
    if max(a[0]-x,0,x-b[0])**2+max(a[1]-y,0,y-b[1])**2<r*r:bits[j*nx+i]=1
 import base64
 packed=bytearray((len(bits)+7)//8)
 for i,b in enumerate(bits):
  if b:packed[i//8]|=1<<(i%8)
 return {'origin':[x0,y0],'step':step,'width':nx,'height':ny,'bits':base64.b64encode(packed).decode()}
# Aggregated indexed meshes, color per face, no runtime object per brick.
mat=bpy.data.materials.new('Santuario • vertex colors');mat.use_nodes=True
nt=mat.node_tree;p=nt.nodes.get('Principled BSDF');v=nt.nodes.new('ShaderNodeVertexColor');v.layer_name='Color';nt.links.new(v.outputs['Color'],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.89
output=bpy.data.collections.new('Exportação');scene.collection.children.link(output)
def bake(n,objects,offset,ratio=1,static_tile=False,far=False):
 vs=[];fs=[];cs=[];sm=[]
 for o in objects:
  if o.type!='MESH':continue
  # Far buildings retain walls, roof and porch, but not hidden furniture.
  if far and any('Mobília' in c.name or 'Mobiliário interior' in c.name or 'Divisórias' in c.name or 'Interior' in c.name for c in o.users_collection):continue
  if far and max(o.dimensions)<.18:continue
  m=o.data;m.calc_loop_triangles();cl=colors(o);start=len(vs)
  vs.extend(tuple(o.matrix_world@p.co-offset) for p in m.vertices)
  for t in m.loop_triangles:
   fs.append(tuple(start+i for i in t.vertices));cs.append(cl[min(t.material_index,len(cl)-1)]);sm.append(m.polygons[t.polygon_index].use_smooth)
 if not fs:return None,0
 mesh=bpy.data.meshes.new(n);mesh.from_pydata(vs,[],fs);mesh.update()
 ca=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER');mesh.color_attributes.active_color=ca
 for poly,c,s in zip(mesh.polygons,cs,sm):
  poly.use_smooth=s
  for i in poly.loop_indices:ca.data[i].color=c
 mesh.materials.append(mat)
 o=bpy.data.objects.new(n,mesh);output.objects.link(o)
 if ratio<.999 and len(fs)>300:
  bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
  mod=o.modifiers.new('Redução para tempo real','DECIMATE');mod.ratio=ratio
  bpy.ops.object.modifier_apply(modifier=mod.name)
 o.data.calc_loop_triangles()
 return o,len(o.data.loop_triangles)
assets={};instances=[];nav={};all_assets=[c for c in bpy.data.collections if c.name.startswith('Fonte • ')]
for c in all_assets:
 k=kind(c);objects=list(c.all_objects);near_ratio=.43 if k in ['residencia','sobrado','forja','olaria'] else .65 if k=='ponte' else .72
 near,tris=bake(k+'__near',objects,c.instance_offset,near_ratio);far,ft=bake(k+'__far',objects,c.instance_offset,.15 if k in ['residencia','sobrado','forja','olaria'] else .25,far=True)
 assets[k]={'near':tris,'far':ft}
 if k in ['residencia','sobrado','forja','olaria']:
  nav[k]={'ground':nav_grid(c,0)}
  if k=='sobrado':nav[k]['upper']=nav_grid(c,3.12)
 print('ASSET',k,tris,ft,flush=True)
# Origin coordinates remain in Blender XY; Three conversion is X,Z,-Y.
for c in scene.collection.children:
 if c==output:continue
 for o in c.objects:
  if o.instance_type=='COLLECTION' and o.instance_collection in all_assets:
   instances.append({'name':o.name,'asset':kind(o.instance_collection),'x':round(o.location.x,4),'y':round(o.location.y,4),'h':round(o.location.z,4),'r':round(o.rotation_euler.z,6),'scale':list(o.scale)})
# Static scene mesh grouping by spatial chunks (make terrain a tiled mesh).
static=[]
for c in scene.collection.children:
 if c==output or c.name.startswith(('03','04','09')):continue
 for o in c.objects:
  if o.type!='MESH' or o.name.startswith('Plantação visível'):continue
  # Tile large single meshes to bound draw distance and culling.
  m=o.data;m.calc_loop_triangles();cl=colors(o)
  tiles=defaultdict(lambda:[[],[],[],[]]); verts=[o.matrix_world@v.co for v in m.vertices]
  for t in m.loop_triangles:
   pts=[verts[i] for i in t.vertices];center=sum(pts,Vector())/3
   tile=(math.floor(center.x/24),math.floor(center.y/24))
   vs,fs,cs,sm=tiles[tile];i=len(vs);vs.extend(tuple(p) for p in pts);fs.append((i,i+1,i+2))
   cc=cl[min(t.material_index,len(cl)-1)]
   if o.name.startswith('Terreno contínuo') and t.material_index==0:
    val=.5+.20*math.sin(center.x*.12+center.y*.14)+.16*math.cos(center.y*.17-center.x*.09)
    cc=(.12+.16*val,.23+.17*val,.052+.074*val,1)
   cs.append(cc);sm.append(m.polygons[t.polygon_index].use_smooth)
  for (ix,iy),(vs,fs,cs,sm) in tiles.items():
   name=f'static_{len(static):04}';mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
   ca=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER');mesh.color_attributes.active_color=ca
   for poly,col,s in zip(mesh.polygons,cs,sm):
    poly.use_smooth=s
    for i in poly.loop_indices:ca.data[i].color=col
   mesh.materials.append(mat);ob=bpy.data.objects.new(name,mesh);output.objects.link(ob)
   static.append({'name':name,'triangles':len(fs)})
# Only output geometry selected; libraries and studio left behind.
bpy.ops.object.select_all(action='DESELECT')
for o in output.objects:o.select_set(True)
bpy.context.view_layer.objects.active=next(iter(output.objects))
bpy.ops.export_scene.gltf(filepath=str(OUT/'city.glb'),export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT',export_vertex_color='ACTIVE',export_animations=False,export_texcoords=False)
manifest={'assets':assets,'instances':instances,'static':static,'nav':nav,'totalStaticTriangles':sum(s['triangles'] for s in static)}
(ROOT/'src/world/SantuarioCity.data.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':')))
print('EXPORT',len(instances),len(static),manifest['totalStaticTriangles'],flush=True)
