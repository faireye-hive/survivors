"""Reabre a cena salva, valida a geometria e gera imagens (sem OpenImageDenoise)."""
import bpy,math,json
from pathlib import Path
from mathutils import Vector
OUT=Path(__file__).resolve().parent
s=bpy.context.scene
BR=bpy.data.collections['01 · Ponte de dois arcos'];FR=bpy.data.collections['02 · Vau do bosque']
cam=s.camera
lights=[bpy.data.objects[n] for n in ('Sol suave','Preenchimento','Recorte superior')]
def setup(x):
    cam.location=(x+25,-35,26);cam.rotation_euler=(Vector((x,0,-.15))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=41
    for l,p in zip(lights,[(-12,-18,27),(14,-8,19),(5,20,20)]):
        l.location=(x+p[0],p[1],p[2]);l.rotation_euler=(Vector((x,0,0))-l.location).to_track_quat('-Z','Y').to_euler()
def metrics(c):
    n=tri=verts=0;dg=bpy.context.evaluated_depsgraph_get()
    for ob in c.all_objects:
        if ob.type!='MESH':continue
        eo=ob.evaluated_get(dg);em=eo.to_mesh();em.calc_loop_triangles()
        n+=1;tri+=len(em.loop_triangles);verts+=len(em.vertices);eo.to_mesh_clear()
    return {'objetos_malha':n,'triangulos_avaliados':tri,'vertices_avaliados':verts}
BR.hide_render=False;FR.hide_render=False
# Raise the continuous infill datum to just below the pavers (14 mm relief).
deck_mesh=bpy.data.objects['TABULEIRO · superfície contínua transitável']
for v in deck_mesh.data.vertices:
    x=v.co.x; v.co.z=.11+.84*(.5+.5*math.cos(math.pi*max(-8.8,min(8.8,x))/8.8))+.028
deck_mesh.data.update();bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
def cast(o,d,dist):return s.ray_cast(dg,Vector(o),Vector(d),distance=dist)
heights=[]
for i in range(177):
    x=-8.8+i*.1;hit,p,n,ind,ob,m=cast((x,0,5),(0,0,-1),8)
    assert hit and p.z>0, (x,p)
    heights.append(p.z)
grade=max(abs(b-a)/.1 for a,b in zip(heights,heights[1:]))
assert grade<.5,grade
arches=[]
for x in (-3.47,3.47):
    hit,p,n,ind,ob,m=cast((x,-2.65,-.56),(0,1,0),5.30)
    assert not hit,(x,ob.name if ob else None,p)
    arches.append(x)
water=cast((0,-8,4),(0,0,-1),7)
assert water[0] and -1.32<water[1].z<-1.28,water[1]
ford=[]
for i in range(13):
    x=42-5.05+i*.84;y=.13*math.sin(i*.8)
    hit,p,n,ind,ob,m=cast((x,y,3),(0,0,-1),6)
    assert hit and p.z>-1.3,(x,p)
    ford.append(round(p.z,4))
report={'Blender':bpy.app.version_string,'ponte':metrics(BR),'vau':metrics(FR),'dimensionamento':{'ponte_m':17.6,'largura_livre_m':3.7,'rio_z_m':round(water[1].z,4),'bank_z_nominal_m':.08,'declive_max_analitico':.84*math.pi/(2*8.8),'max_variacao_vertical_amostras_pavimento_10cm_m':round(grade*.1,4),'cota_max_min_pavimento':[round(max(heights),4),round(min(heights),4)],'raios_amostrados_pavimento':len(heights),'arcos_abertos_confirmados':arches,'cota_pedras_vau_m':ford},'observacao':'Triângulos brutos avaliados, antes de otimização/instancing/LOD. Teste geométrico no Blender; colisão no jogo e FPS não avaliados.'}
(OUT/'metricas.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print('VALID_OK',json.dumps(report,ensure_ascii=False),flush=True)
s.render.engine='CYCLES';s.cycles.samples=32;s.cycles.use_denoising=False;s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=2
setup(0);FR.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Ponte-e-Vau.blend'),compress=True)
s.render.filepath=str(OUT/'ponte-render.png');bpy.ops.render.render(write_still=True)
FR.hide_render=False;BR.hide_render=True;setup(42)
s.render.filepath=str(OUT/'vau-render.png');bpy.ops.render.render(write_still=True)
