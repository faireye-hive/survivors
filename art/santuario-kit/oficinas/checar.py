"""Read-only validation. Run: blender -b -t 2 Oficinas-Santuario.blend -P checar.py"""
import bpy,json
from mathutils import Vector
sc=bpy.context.scene
dep=bpy.context.evaluated_depsgraph_get()
result={}
for top in sc.collection.children:
 if not top.name.startswith(('01_Ferreiro','02_Olaria')): continue
 root=next(o for o in top.objects if o.type=='EMPTY')
 meshes=[o for o in top.all_objects if o.type=='MESH']
 tri=0
 for o in meshes:
  ev=o.evaluated_get(dep);m=ev.to_mesh();m.calc_loop_triangles();tri+=len(m.loop_triangles);ev.to_mesh_clear()
 hits=[]
 for x in (-.25,0,.25):
  for z in (.25,.75,1.15,1.58,1.85):
   hit,loc,*rest=sc.ray_cast(dep,Vector((root.location.x+2.20+x,-6.05,z)),Vector((0,1,0)),distance=7.50)
   if hit:hits.append((x,z,rest[-2].name,round(loc.y,3)))
 result[top.name.split(' — ')[0]]={'objects':len(meshes),'triangles':tri,'doorway_rays':15,'blocked':hits}
assert len(result)==2
assert all(not x['blocked'] for x in result.values()),result
print(json.dumps(result,ensure_ascii=False,indent=2))
