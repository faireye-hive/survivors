"""Renderizações comparáveis com a mesma câmera a partir dos modelos .blend salvos."""
import bpy,os
from mathutils import Vector
from pathlib import Path
scene=bpy.context.scene
OUT=Path(os.environ.get('NPC_RENDER_OUT',Path(bpy.data.filepath).parent/'referencia'))
OUT.mkdir(parents=True,exist_ok=True)
tag=os.environ.get('NPC_RENDER_TAG','depois')
instances=[o for o in scene.objects if o.instance_type=='COLLECTION'];assert len(instances)==56
for inst in instances:
 c=inst.instance_collection.name.split(' · ')[0];inst.hide_render=c not in ('elara','hugo')
 if not inst.hide_render:
  # Both characters are in second row; keep original hip offsets and scale.
  inst.location.x+= (2.58-.53) if c=='hugo' else (-2.58+.53)
  inst.location.z+=2.03
camera=scene.camera
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False
scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
# Slightly warmer studio than main source, consistent across before/after.
for l in scene.objects:
 if l.type=='LIGHT' and l.data.type=='AREA':l.data.energy*=.90
def render(n,loc,target,size,w=1440,h=1120):
 camera.location=loc;camera.rotation_euler=(Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=size
 scene.render.resolution_x=w;scene.render.resolution_y=h;scene.render.filepath=str(OUT/(tag+'-'+n+'.png'))
 bpy.ops.render.render(write_still=True)
render('frente',(0,-6,1.04),(0,0,.905),2.52)
if tag!='antes':
 render('tres-quartos',(3,-6,1.30),(0,0,.905),2.55)
 render('costas',(0,6,1.07),(0,0,.905),2.52)
 for c,xc,aim in [('elara',.53,1.515),('hugo',-.53,1.65)]:
  for o in instances:o.hide_render=not o.instance_collection.name.startswith(c+' · ')
  render(c+'-rosto',(xc+.75,-3.5,aim+.03),(xc,0,aim),.45,1000,1000)
  render(c+'-perfil',(xc+3.5,0,aim),(xc,0,aim),.44,1000,1000)
print('RENDER_REFERENCIAS_OK',tag,'instâncias',len(instances))
