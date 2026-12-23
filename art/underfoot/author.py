"""Author two seamless ground plates, six botanical low-poly sculpts and their Blender study.
Run with: blender -b -t 2 -P art/underfoot/author.py -- REPO [studio_png]
No addons, downloaded assets or non-Blender Python libraries.
"""
import bpy, math, random, sys
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
from functools import lru_cache
REPO=Path(sys.argv[sys.argv.index('--')+1]).resolve()
HERE=REPO/'art/underfoot'
OUT=REPO/'src/render/three/assets/underfoot'
STUDIO_OUT=Path(sys.argv[sys.argv.index('--')+2]).resolve() if len(sys.argv)>sys.argv.index('--')+2 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
def linear(q):
    return q/12.92 if q<=.04045 else ((q+.055)/1.055)**2.4
def rgb(code):
    return tuple(linear(int(code[i:i+2],16)/255) for i in (0,2,4))+(1,)
def mesh_obj(name,verts,faces,collection):
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    o=bpy.data.objects.new(name,m);collection.objects.link(o);return o
def cam(sc,name,loc,look,ortho):
    cd=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,cd);sc.collection.objects.link(o)
    o.location=loc;o.rotation_euler=(Vector(look)-o.location).to_track_quat('-Z','Y').to_euler()
    cd.type='ORTHO';cd.ortho_scale=ortho;sc.camera=o;return o
def render_settings(s,w,h,samples):
    s.render.engine='CYCLES';s.cycles.use_denoising=False;s.cycles.device='CPU';s.cycles.samples=samples
    s.render.threads_mode='FIXED';s.render.threads=2;s.render.resolution_percentage=100
    s.render.resolution_x=w;s.render.resolution_y=h;s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGB';s.render.film_transparent=False;s.render.dither_intensity=0
def set_scene(sc):bpy.context.window.scene=sc

# Both sheets occupy the exact same 2 m square. R stores the meadow drawing,
# G stores the dirt drawing. Blue is a separate sparse dry-litter/accent mask.
plate=bpy.context.scene;plate.name='02 · Impressão das matrizes (2 m)'
render_settings(plate,256,256,4);plate.view_settings.view_transform='Raw';plate.world=bpy.data.worlds.new('Placa sem luz')
plate.world.color=(0,0,0)
cam(plate,'Câmera da estampa',(0,0,4),(0,0,0),2)
@lru_cache(None)
def ink(r,g,b):
    m=bpy.data.materials.new(f'Tinta {r:.3f} {g:.3f} {b:.3f}');m.diffuse_color=(r,g,b,1);m.use_nodes=True
    t=m.node_tree;t.nodes.clear();e=t.nodes.new('ShaderNodeEmission');e.inputs['Color'].default_value=(r,g,b,1)
    t.links.new(e.outputs[0],t.nodes.new('ShaderNodeOutputMaterial').inputs['Surface']);return m
# Two authored geometry plates rendered separately, then channel-packed inside Blender.
def draw_sheet(label,kind):
    coll=bpy.data.collections.new(label);plate.collection.children.link(coll)
    rng=random.Random(204+kind);verts=[];faces=[];sw=[];materials=[]
    def poly(vertices,luma,accent=0,layer=1):
        mat=ink(round(luma,3),round(luma,3),round(accent,3))
        if mat not in materials:materials.append(mat)
        index=materials.index(mat)
        xmin=min(v[0] for v in vertices);xmax=max(v[0] for v in vertices);ymin=min(v[1] for v in vertices);ymax=max(v[1] for v in vertices)
        for ox in (-2,0,2):
            for oy in (-2,0,2):
                if xmax+ox< -1 or xmin+ox>1 or ymax+oy< -1 or ymin+oy>1:continue
                start=len(verts);verts.extend((x+ox,y+oy,.0002*layer) for x,y in vertices)
                faces.append(tuple(range(start,len(verts))));sw.append(index)
    poly([(-1,-1),(1,-1),(1,1),(-1,1)],.50,0,0)
    # Broken fields of wider brushstrokes. Each shape wraps at the tile edges.
    for i in range(118 if not kind else 142):
        x,y=[rng.uniform(-1,1) for _ in range(2)];rad=rng.uniform(.035,.16 if not kind else .12);az=rng.random()*pi
        w=rad*rng.uniform(.35,.76);pts=[]
        for k in range(8):
            a=(k+rng.uniform(-.17,.17))*2*pi/8;r=rng.uniform(.7,1.15)
            u=rad*r*cos(a);v=w*r*sin(a);pts.append((x+u*cos(az)-v*sin(az),y+v*cos(az)+u*sin(az)))
        poly(pts,rng.choice([.31,.39,.44,.55,.60,.68]),0,i+1)
    # Curved paired blades / broken straw; flatter slivers on the soil sheet.
    for i in range(130 if not kind else 43):
        x,y=[rng.uniform(-1,1) for _ in range(2)];a=.32+.9*sin(3*x+2*y)+rng.uniform(-1,1)
        for j in range(rng.choice([1,2,3]) if not kind else 1):
            aa=a+.8*j;u,v=cos(aa),sin(aa);l=rng.uniform(.025,.07);w=l*rng.uniform(.09,.19)
            f=lambda t,d:(x+l*t*u-d*v,y+l*t*v+d*u)
            poly([f(0,0),f(.45,w),f(1,w*.33),f(.56,-.2*w)],rng.choice([.29,.66,.75]),rng.choice([0,0,.55,1]) if not kind else 0,240+i)
    # Rounded pebbles, chipped upper facet and short occlusion crescent, not white speckle.
    for i in range(88 if kind else 18):
        x,y=[rng.uniform(-1,1) for _ in range(2)];a=rng.uniform(0,pi);u,v=cos(a),sin(a)
        r=rng.uniform(.009,.039 if kind else .025);w=r*rng.uniform(.38,.72)
        def f(p,q,c=1,shadow=0):
            return (x+u*p*r*c-v*q*w*c+shadow,y+v*p*r*c+u*q*w*c-shadow)
        shape=[(-1,-.2),(-.55,-.8),(.38,-1),(1,-.2),(.67,.63),(-.36,1)]
        poly([f(p,q,1.13,r*.18) for p,q in shape],.22,0,500+3*i)
        poly([f(p,q) for p,q in shape],rng.choice([.40,.58,.66]),0,501+3*i)
        poly([f(p,q) for p,q in [(-.82,-.03),(-.32,.70),(.59,.53),(.25,.14)]],rng.choice([.66,.73,.79]),0,502+3*i)
    o=mesh_obj(label,verts,faces,coll)
    for m in materials:o.data.materials.append(m)
    for p,i in zip(o.data.polygons,sw):p.material_index=i
    return coll
grass_sheet=draw_sheet('A · Filigrana, folhas e palha',0)
earth_sheet=draw_sheet('B · Saibro e lascas de xisto',1)
import importlib.util
sys.dont_write_bytecode=True
spec=importlib.util.spec_from_file_location('underfoot_export',HERE/'export.py');exporter=importlib.util.module_from_spec(spec);spec.loader.exec_module(exporter)
im=exporter.sheets(plate,grass_sheet,earth_sheet,OUT/'ground-plates.png')
grass_sheet.hide_render=False;earth_sheet.hide_render=True;earth_sheet.hide_viewport=True

s=bpy.data.scenes.new('01 · Estudos do chão');set_scene(s);render_settings(s,1240,720,64)
s.cycles.use_denoising=False;s.view_settings.view_transform='AgX'
def collection(n):
    c=bpy.data.collections.new(n);s.collection.children.link(c);return c
src=collection('Matrizes de tufos · editar em modo local')
swatch=collection('Estudo · borda da trilha')
def mat(n,h):
    m=bpy.data.materials.new(n);m.diffuse_color=rgb(h);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=rgb(h);bs.inputs['Roughness'].default_value=.91;return m
fol=mat('Pigmento das lâminas','738249')
vcol=fol.node_tree.nodes.new('ShaderNodeVertexColor');vcol.layer_name='Pigmento'
fol.node_tree.links.new(vcol.outputs['Color'],fol.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
pal=[['2d4936','4f754b','88984d'],['2d4936','577c4a','919c58'],['36544a','597d60','a29963']]
flowers=['80603c','b59254','d1ac6c']
def make_tuft(t,far):
    rng=random.Random(561+t);V=[];F=[];C=[]
    def v(p,shade):
        V.append(p);C.append(shade);return len(V)-1
    def face(a,b,c):F.append((a,b,c))
    count=3 if far else [5,5,4][t]
    for k in range(count):
        a=(k*2.39996 if t!=1 else k*1.50)+rng.uniform(-.25,.25)+[0,1.02,.21][t]
        le=[.16,.32,.25][t]*rng.uniform(.76,1.37);height=[.145,.36,.49][t]*rng.uniform(.60,1.12)
        w=[.015,.020,.015][t]*rng.uniform(.71,1.26);rr=rng.uniform(.016,.095)
        side=rng.uniform(-.15,.15);arch=rng.uniform(1.4,2.14);u,vv=cos(a),sin(a)
        def point(f,d,ridge=0):
            cx=u*(rr+le*(.20*f+.8*f*f)) - vv*side*f*f
            cy=vv*(rr+le*(.20*f+.8*f*f))+u*side*f*f
            twist=.57*f+(.24 if k%2 else -.17);wx=-sin(a+twist);wy=cos(a+twist)
            return (cx+wx*d+u*ridge,cy+wy*d+vv*ridge,.001+height*sin(f*arch))
        if far:
            b0=v(point(0,-w*.45),pal[t][0]);b1=v(point(0,w*.45),pal[t][0])
            m0=v(point(.50,-w),pal[t][1]);m1=v(point(.50,w),pal[t][1]);tip=v(point(1,0),pal[t][2])
            face(b0,b1,m0);face(b1,m1,m0);face(m0,m1,tip)
        else:
            # Two gently changing tangents, a pronounced midrib, and a tapered
            # shoulder. Seven faces retain a real arch, not a spear-shaped card.
            a0=v(point(0,-w*.33),pal[t][0]);a1=v(point(0,w*.33),pal[t][0])
            b0=v(point(.38,-w),pal[t][1]);bc=v(point(.38,0,-w*.27),pal[t][1])
            b1=v(point(.38,w),pal[t][0])
            c0=v(point(.76,-w*.49),pal[t][1]);c1=v(point(.76,w*.49),pal[t][2]);end=v(point(1,0),pal[t][2])
            for tri in [(a0,bc,b0),(a0,a1,bc),(a1,b1,bc),(b0,bc,c0),(bc,c1,c0),(bc,b1,c1),(c0,c1,end)]:face(*tri)
    if t==2 and not far:
        for k,(dx,dy,h) in enumerate([(0.115,-.008,.66),(-.073,.074,.58)]):
            # Pencil-thin culm and a filled, two-tone ovate seed head.
            base=v((0,0,.001),pal[t][0]);left=v((dx-.006,dy,h*.80),pal[t][1]);right=v((dx+.006,dy,h*.80),pal[t][2]);face(base,left,right)
            neck=v((dx,dy,h*.78),flowers[0]);l=v((dx-.019,dy,h*.90),flowers[1]);r=v((dx+.025,dy,h*.89),flowers[1]);ridge=v((dx+.006,dy-.014,h*.89),flowers[2]);tip=v((dx+.022,dy,h),flowers[2])
            face(neck,ridge,l);face(neck,r,ridge);face(l,ridge,tip);face(ridge,r,tip)
            flag=v((dx-.058,dy+.03,h*.83),pal[t][2]);face(left,flag,base)
    o=mesh_obj(('Relva rente','Festuca em leque','Junco com espigas')[t]+(' · longe' if far else ' · perto'),V,F,src)
    o['ground_type']=t;o['ground_lod']='far' if far else 'near';o.data.materials.append(fol)
    attr=o.data.color_attributes.new(name='Pigmento',type='BYTE_COLOR',domain='POINT')
    for c,h in zip(attr.data,C):c.color_srgb=tuple(int(h[i:i+2],16)/255 for i in (0,2,4))+(1,)
    return o
forms=[[make_tuft(t,far) for far in (False,True)] for t in range(3)]
src.hide_render=True;src.hide_viewport=True

# Slab in the atelier; its surface uses the two actual packed masks.
def slab(name,r,top,bot,color,offset=0):
    xy=[(-r+.08,-r*.63), (r-.19,-r*.63), (r,-r*.63+.16),(r,r*.63-.21),(r-.20,r*.63),(-r+.17,r*.63),(-r,r*.63-.12),(-r,-r*.63+.10)]
    v=[(x,y,z) for z in (bot,top) for x,y in xy]
    f=[tuple(range(8,16)),tuple(reversed(range(8)))]+[(i,(i+1)%8,(i+1)%8+8,i+8) for i in range(8)]
    ob=mesh_obj(name,v,f,swatch);ob.data.materials.append(mat(name,color));be=ob.modifiers.new('Aresta quebrada','BEVEL');be.width=.025;be.segments=2;return ob
slab('Húmus compacto',2.55,-.08,-.29,'65503d');slab('Saibro argiloso',2.56,-.27,-.39,'947353');slab('Terra escura',2.54,-.38,-.45,'524641')
soil=slab('Tapete · superfície autoral',2.56,0,-.092,'758447')
def verge(x,y):return x*.28+.15*sin(x*2.3+.65)+.11*cos(x*.9)
def route(x,y):return min(1,max(0,(abs(y-verge(x,y))-.22)/.39))
top=soil.data.polygons[0]; # Replace the cap by a gridded sheet for a soft grass verge.
SV=[];SF=[];sct=[]
for j in range(42):
    for i in range(67):
        x=-2.54+5.08*i/66;y=-1.58+3.16*j/41
        if abs(x)>2.38 and abs(y)>1.44:x=math.copysign(min(abs(x),2.54-(abs(y)-1.44)*.92),x)
        fac=route(x,y);SV.append((x,y,.004));sct.append((fac,fac,fac,1))
        if j<41 and i<66:
            n=j*67+i;SF.append((n,n+1,n+68,n+67))
surface=mesh_obj('Écorché · terra entre dois campos',SV,SF,swatch)
mix=surface.data.color_attributes.new(name='Margem',type='FLOAT_COLOR',domain='POINT')
for q,val in zip(mix.data,sct):q.color=val
m=mat('Tapete impresso · escala 2 m','788752');surface.data.materials.append(m)
nt=m.node_tree;nd=nt.nodes;li=nt.links
coord=nd.new('ShaderNodeTexCoord');mult=nd.new('ShaderNodeVectorMath');mult.operation='SCALE';mult.inputs['Scale'].default_value=.5;li.new(coord.outputs['Object'],mult.inputs[0])
tex=nd.new('ShaderNodeTexImage');tex.image=im;li.new(mult.outputs[0],tex.inputs['Vector']);sep=nd.new('ShaderNodeSeparateColor');li.new(tex.outputs[0],sep.inputs[0])
result=[]
for ch,a,b in [('Red','445432','92a260'),('Green','71513a','bb9970')]:
    n=nd.new('ShaderNodeValToRGB');n.color_ramp.elements[0].color=rgb(a);n.color_ramp.elements[1].color=rgb(b);li.new(sep.outputs[ch],n.inputs[0]);result.append(n)
vc=nd.new('ShaderNodeVertexColor');vc.layer_name='Margem';n=nd.new('ShaderNodeMixRGB');li.new(vc.outputs[0],n.inputs[0]);li.new(result[1].outputs[0],n.inputs[1]);li.new(result[0].outputs[0],n.inputs[2]);li.new(n.outputs[0],nd.get('Principled BSDF').inputs['Base Color'])
rng=random.Random(896)
for i in range(550):
    x=rng.uniform(-2.45,2.45);y=rng.uniform(-1.48,1.48);f=route(x,y)
    if f<.4 or rng.random()>f*.80:continue
    t=2 if y>.32+x*.25 and x>1.15 and rng.random()<.75 else (1 if f>.7 and rng.random()<.64 else 0)
    o=bpy.data.objects.new('touceira',forms[t][0].data);swatch.objects.link(o);o.location=(x,y,.004);o.rotation_euler.z=rng.random()*2*pi;p=rng.uniform(.55,1.03);o.scale=(p,p,p)
# Scattered, dark and light clay chips in the atelier path.
for i in range(50):
    x=rng.uniform(-2.35,2.35);y=verge(x,0)+rng.uniform(-.4,.4);h=rng.uniform(.009,.034);w=h*rng.uniform(1.35,3.3)
    v=[(x+w*cos(j*pi/3),y+w*.6*sin(j*pi/3),.005) for j in range(6)]+[(x+w*.19,y+h*.13,h)]
    o=mesh_obj('Xisto',v,[(j,(j+1)%6,6) for j in range(6)],swatch)
    if not bpy.data.materials.get('Xisto · âmbar'):mat('Xisto · âmbar','96836a')
    o.data.materials.append(bpy.data.materials['Xisto · âmbar'])
plane=mesh_obj('Papel de fundo',[(-200,-200,-.47),(200,-200,-.47),(200,200,-.47),(-200,200,-.47)],[(0,1,2,3)],swatch);plane.data.materials.append(mat('Papel musgo','46544b'))
s.world=bpy.data.worlds.new('Céu de papel');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.60,.69,.75,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.40
def lamp(name,pos,energy,size,color):
    lt=bpy.data.lights.new(name,'AREA');lt.energy=energy;lt.shape='DISK';lt.size=size;lt.color=color
    o=bpy.data.objects.new(name,lt);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
lamp('Sol velado',(-3,-2,6),480,4.0,(1,.91,.74));lamp('Recorte do junco',(3.5,1.9,4),280,3,(.79,.92,1))
cam(s,'Mostruário botânico',(4.6,-6.6,4.6),(0,0,.02),6.8)
exporter.export_meshes(OUT/'herbarium.js')
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'ChaoDoVale.blend'),compress=True)
if STUDIO_OUT:
    s.render.filepath=str(STUDIO_OUT);bpy.ops.render.render(scene=s.name,write_still=True)
