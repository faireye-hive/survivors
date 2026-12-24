"""Reopen the actual saved model and test walkable apertures and stair solids, Blender 4.3.2."""
from pathlib import Path
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import math, json
OUT=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(OUT/'Muralhas-do-Santuario.blend'))
def module(prefix):
 c=next(c for c in bpy.data.collections if c.name.startswith(prefix))
 root=next(o for o in c.objects if o.type=='EMPTY')
 V=[];F=[]
 for o in c.objects:
  if o.type!='MESH':continue
  offset=len(V)
  V.extend(root.matrix_world.inverted()@o.matrix_world@v.co for v in o.data.vertices)
  F.extend(tuple(offset+i for i in p.vertices) for p in o.data.polygons)
 return BVHTree.FromPolygons(V,F,all_triangles=False)
results={}
for key,width in [('04',4.0),('05',1.8)]:
 bvh=module(key);n=0
 for i in range(11):
  x=(i/10-.5)*(width-.26)
  for z in (.12,.5,1.1,1.8,2.1):
   hit=bvh.ray_cast(Vector((x,-4,z)),Vector((0,1,0)),8)[0]
   assert hit is None,(key,x,z,hit)
   n+=1
 results[key]={'rays_clear':n,'nominal_width_m':width}
# Every tread is 0.175 m higher and spans the three points in its width.
bvh=module('06');y0=-24*.28/2
top_count=front_count=0
for i in range(24):
 h=(i+1)*.175;y=y0+(i+.5)*.28
 for x in (-.8,0,.8):
  p=bvh.ray_cast(Vector((x,y,6)),Vector((0,0,-1)),6)[0]
  assert p and abs(p.z-h)<.015,(i,x,'tread',p,h)
  top_count+=1
  # Test the solid visible riser below its tread, not just the horizontal tops.
  front=y0+i*.28;z=(i+.5)*.175
  p=bvh.ray_cast(Vector((x,front-.02,z)),Vector((0,1,0)),.10)[0]
  assert p and abs(p.y-front)<.016,(i,x,'riser',p)
  front_count+=1
results['06']={'tread_surface_rays':top_count,'solid_riser_rays':front_count,'rise_m':.175,'tread_m':.28}
(OUT/'validacao.json').write_text(json.dumps(results,indent=2))
print('MURALHA_VALIDADA',json.dumps(results))
