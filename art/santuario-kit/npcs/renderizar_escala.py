"""Prancha de escala: instâncias Blender reais, frente ortográfica e cotas.
blender -b Moradores-do-Santuario.blend -t 4 -P renderizar_escala.py
"""
import bpy, json
from pathlib import Path
from mathutils import Vector
p=Path(bpy.data.filepath).parent
st=json.loads((p/'escala.json').read_text())['scaleById']
model=json.loads((p.parents[2]/'public/models/santuario/npcs.json').read_text())
scene=bpy.context.scene
chosen={'elara':(-1.8,'Elara · 1,68 m'),'hugo':(-.62,'Hugo · 1,81 m'),'ana':(.62,'Ana · 1,73 m'),'felix':(1.8,'Félix · 1,86 m')}
for o in list(scene.objects):
 if o.instance_type!='COLLECTION':continue
 id=o.instance_collection.name.split(' · ')[0]
 o.hide_render=id not in chosen
 if id not in chosen:continue
 old_x=o.location.x
 arr=list(st);i=arr.index(id);old_center=(i%7-3)*.86
 leg=o.instance_collection.name.endswith('pernas')
 scale=model[id]['scale'];rig=model[id].get('rig') or {};hipX=rig.get('hipX',.108);hipY=rig.get('hipY',.644)
 o.location=(chosen[id][0]+((-hipX if old_x<old_center else hipX)*scale if leg else 0),0,hipY*scale if leg else 0)
 o.scale=(scale,)*3
def mat(name,rgb):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
 m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*rgb,1)
 return m
gold=mat('Cotas de porta',(.75,.48,.14));light=mat('Cotas neutras',(.30,.37,.42));dark=mat('Texto',(.81,.88,.90))
def cube(name,x,y,z,size,material):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=bpy.context.object;o.name=name;o.dimensions=size;o.data.materials.append(material)
def text(name,x,z,size,material):
 cu=bpy.data.curves.new(name,'FONT');cu.body=name;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER'
 o=bpy.data.objects.new(name,cu);scene.collection.objects.link(o);o.location=(x,-.5,z);o.rotation_euler=(1.57079632679,0,0);cu.materials.append(material)
for x,label in chosen.values():text(label,x,-.16,.085,dark)
for z,label,color in [(1.68,'1,68 m · olhos Guardião',light),(1.86,'1,86 m · Guardião',light),(2.17,'2,17 m · porta residencial',gold)]:
 # dashed lines behind the geometry will not obscure silhouettes
 for i in range(25):cube(label,-2.8+i*.23,.40,z,(.12,.025,.012),color)
 text(label,0,z+.057,.081,color)
cube('piso comum',0,.35,-.025,(5.8,.025,.025),light)
text('NOVO SANTUÁRIO  /  ESCALA DE PERSONAGENS',0,2.48,.13,dark)
camera=scene.camera
camera.location=(0,-9,1.12);camera.rotation_euler=(Vector((0,0,1.12))-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO';camera.data.ortho_scale=6.05
scene.render.resolution_x=1440;scene.render.resolution_y=780;scene.render.resolution_percentage=100
scene.cycles.samples=32
scene.render.filepath=str(p/'escala-personagens.png');bpy.ops.render.render(write_still=True)
