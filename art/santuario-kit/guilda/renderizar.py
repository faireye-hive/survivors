"""Renderizações reais do arquivo editável.
blender -b art/santuario-kit/guilda/Rosa-dos-Ventos.blend -t 4 -P art/santuario-kit/guilda/renderizar.py
"""
import bpy, math, sys
from mathutils import Vector
from pathlib import Path
OUT=Path(bpy.data.filepath).resolve().parent
WANTED=set(sys.argv[sys.argv.index("--")+1:]) if "--" in sys.argv else set()
sc=bpy.context.scene
def col(n):return next(c for c in sc.collection.children if c.name.startswith(f'{n:02} '))
def bounds(o):
    pts=[o.matrix_world@Vector(v) for v in o.bound_box];return [min(p[i] for p in pts) for i in range(3)],[max(p[i] for p in pts) for i in range(3)]
sc.render.resolution_x=1200;sc.render.resolution_y=930;sc.render.resolution_percentage=100;sc.cycles.samples=24;sc.render.threads=4;sc.render.image_settings.file_format='PNG'
cam=sc.camera
fill_data=bpy.data.lights.new('Preenchimento do registro',type='AREA');fill_data.energy=220;fill_data.shape='DISK';fill_data.size=2.5;fill_data.color=(1,.92,.82);fill=bpy.data.objects.new('Preenchimento do registro',fill_data);sc.collection.objects.link(fill);fill.hide_render=True
def render(name,loc,target,scale,perspective=False):
    if WANTED and name not in WANTED:return
    cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type='PERSP' if perspective else 'ORTHO'
    if perspective:
        cam.data.lens=23;fill.hide_render=False;fill.location=Vector(loc)+Vector((0,0,.15));fill.rotation_euler=(Vector(target)-fill.location).to_track_quat('-Z','Y').to_euler()
    else:fill.hide_render=True;cam.data.ortho_scale=scale
    sc.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True)
render('fachada',(12,-26,11),(0,-.65,4.1),20.2)
for o in list(col(11).objects):
    if o.type=='LIGHT' and o.data.type=='POINT':o.data.energy=95
render('recepcao',(-2.26,-4.36,1.60),(-4.18,-1.48,1.28),1,True)
render('mural',(2.28,-3.85,1.64),(3.80,.20,1.66),1,True)
for n in (2,4,9,12):col(n).hide_render=True
# Upper floor cutaway: preserve upper rooms, hide roof, original facades and upper outer
# walls toward the view. Ground is still present beneath the true stair opening.
for o in col(3).objects:
    aa,bb=bounds(o); cx=(aa[0]+bb[0])/2;cy=(aa[1]+bb[1])/2
    if aa[2]>=2.9 and (cx>5.4 or cy<-4.5):o.hide_render=True
render('arquivo',(9,-18,19),(0,0,2.75),20.8)
# Lower floor cutaway: remove upper elements visually only.
col(8).hide_render=True
for n in (1,3,5,6):
    for o in col(n).objects:
        aa,bb=bounds(o)
        if aa[2]>2.72 or o.name.startswith(('Corrimão mezanino','Balaústre mezanino')):o.hide_render=True
render('terreo',(9,-15,16),(0,0,.6),18.4)
