"""Conferência de perfil em uma reabertura do arquivo Blender original.
blender -b Moradores-do-Santuario.blend -t 4 -P renderizar.py
"""
import bpy,json
from mathutils import Vector
from pathlib import Path
scene=bpy.context.scene
scale=json.loads((Path(bpy.data.filepath).parent/'escala.json').read_text())['scaleById']['elara']
instances=[o for o in scene.objects if o.instance_type=='COLLECTION']
assert len(instances)==56, len(instances)
assert len({o.instance_collection.name for o in instances})==42
for o in instances:
 assert len(o.instance_collection.objects)>0
 o.hide_render=not o.instance_collection.name.startswith('elara')
 if not o.hide_render:
  o.location.x-=3*.86
  o.location.z+=2.03
cam=scene.camera
cam.data.ortho_scale=.73
scene.render.resolution_x=900;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.cycles.samples=32
scene.cycles.use_denoising=False
for name,loc in [('elara-retrato',(1.70,-3.2,1.67)),('elara-perfil',(3.2,0,1.60))]:
 cam.location=(loc[0],loc[1],loc[2]*scale)
 cam.rotation_euler=(Vector((0,0,1.56*scale))-cam.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=str(Path(bpy.data.filepath).parent/(name+'.png'))
 bpy.ops.render.render(write_still=True)
print('EDITABLE_SOURCE_OK',len(instances),'instances',sum(len(c.objects) for c in {o.instance_collection for o in instances}),'pieces')
