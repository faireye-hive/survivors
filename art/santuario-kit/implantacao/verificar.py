import bpy,json,sys
from pathlib import Path
from mathutils import Vector
p=Path(bpy.data.filepath).parent
plan=json.loads((p/'planta.json').read_text())
deps=bpy.context.evaluated_depsgraph_get()
# Direct ray test against the actual saved terrain mesh only, world coordinates.
o=bpy.data.objects['Terreno contínuo • 303×284 m']
maxerr=0
for lot in plan['lotes']:
 a,b,c,d=lot['limites']; z=lot['centro'][2]
 for x in (a,(a+c)/2,c):
  for y in (b,(b+d)/2,d):
   hit,pos,_,_=o.ray_cast(Vector((x,y,50)),Vector((0,0,-1)))
   assert hit,lot
   maxerr=max(maxerr,abs(pos.z-z))
 assert bpy.data.objects[lot['id']].instance_collection is not None
# report visible evaluated tree instances, file not relying on external linked collections
mesh_instances=sum(1 for i in deps.object_instances if i.object.type=='MESH' and i.is_instance)
assert not bpy.data.libraries
print('REOPENED QA terrain max difference',maxerr,'m; rendered mesh instances',mesh_instances,'libraries',len(bpy.data.libraries))
assert maxerr<.045
