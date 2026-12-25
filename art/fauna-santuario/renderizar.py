"""Reabre o .blend autoral e renderiza as malhas e os pivôs reais."""
import bpy,json,os
from pathlib import Path
from mathutils import Vector,Matrix,Euler
p=Path(bpy.data.filepath).parent;scene=bpy.context.scene
meta=json.loads((p.parents[1]/'assets/bestiario/city-rigs.json').read_text())['species']
C=Matrix(((1,0,0),(0,0,-1),(0,1,0)))
def B(v):return Vector((v[0],-v[2],v[1]))
cols={k:bpy.data.collections[k+' · fauna editável'] for k in meta}
rigs={k:{o['joint']:o for o in c.objects if 'joint' in o} for k,c in cols.items()}
for k,r in rigs.items():
 assert set(r)==set(meta[k]['jointOrigins'])
 assert all(any(ch.type=='MESH' for ch in j.children) for j in r.values())
cam=scene.camera;scene.render.engine='CYCLES';scene.cycles.samples=20;scene.cycles.use_denoising=False
scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
def render(name,loc,target,size,w=1100,h=760):
 cam.location=B(loc);cam.rotation_euler=(B(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=size
 scene.render.resolution_x=w;scene.render.resolution_y=h;scene.render.filepath=str(p/(name+'.png'))
 bpy.ops.render.render(write_still=True)
def pose(spec,name,x=0,z=0):
 r=rigs[spec];m=meta[spec]['poses'][name]
 for o in r.values():o.rotation_euler=(0,0,0)
 for k,rot in m['rotations'].items():r[k].rotation_euler=(C@Euler(tuple(rot),'XYZ').to_matrix()@C.inverted()).to_euler()
 o=r['Torso'];o.location=B(o['origin_game'])+B((x,m['rootYOffset'],z))
# shared real scale portrait
if not os.environ.get("FAUNA_POSES_ONLY"):
 render('ficha-real',(1.8,1.25,3.3),(0,.38,0),2.27,1400,900)
 for spec,c in cols.items():
  for k,oc in cols.items():oc.hide_render=k!=spec
  pose(spec,'idle');b=meta[spec]['bounds'];length=b[1][2]-b[0][2];height=b[1][1];target=(0,height*.47,(b[0][2]+b[1][2])*.5);scale=max(length,height)*1.43
  render(spec+'-perfil',(3,.66 if spec=='sheep' else .38,0),target,scale)
  render(spec+'-tres-quartos',(1.8,1.25 if spec=='sheep' else .72,2.8),target,scale)
# show all three lowering heads and again resting, using exported metadata, at shared scale
for c in cols.values():c.hide_render=False
for name in ['forage','sleep']:
 for spec,x,z in [('rabbit',-.66,.2),('sheep',.1,-.15),('duck',.65,.22)]:
  pose(spec,name,x,z);rigs[spec]['Torso'].rotation_euler.z=-.45
 render('rotina-'+name,(1.7,.85,3.5),(0,.30,0),2.27,1400,900)
print('FAUNA_EDITAVEL_OK',[(k,len(c.objects),len(rigs[k])) for k,c in cols.items()])
