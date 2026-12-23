"""Blender 4.3+. Generate editable dragons and export their actual sculpted surfaces.
blender -b -t 2 -P art/dragon/build.py -- --render /tmp/dragon.png
"""
import argparse,base64,json,math,sys,struct
from pathlib import Path
import bpy
from mathutils import Vector
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1]
sys.path.insert(0,str(HERE))
from sculpt import PALETTE,sculpt
P=list(PALETTE);C=list(PALETTE.values())
def bvec(v):return Vector((v[0],-v[2],v[1]))
def gvec(v):return (v.x,v.z,-v.y)
def srgb(a):return a/12.92 if a<.04045 else ((a+.055)/1.055)**2.4
def color(h):return tuple(srgb(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
def packed(fmt,seq):return base64.b64encode(struct.pack('<%d%s'%(len(seq),fmt),*seq)).decode('ascii')

def collection(name):
    c=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(c);return c

def setup_surface():
    m=bpy.data.materials.new('Esmalte e couros / pigmentos dos vértices');m.use_nodes=True
    n=m.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Pigments'
    bsdf=m.node_tree.nodes.get('Principled BSDF')
    m.node_tree.links.new(n.outputs['Color'],bsdf.inputs['Base Color']);bsdf.inputs['Roughness'].default_value=.65;return m

def create_species(key,material):
    parts,bones=sculpt(key=='juvenile');coll=collection('01 • Protetora' if key=='adult' else '02 • Filhote')
    lengths=[p.z for f in parts for p in f.v];length=max(lengths)-min(lengths)
    coll['species']=key;coll['length']=length
    arm=bpy.data.armatures.new('Ossos do dragão '+key);rig=bpy.data.objects.new('Esqueleto / '+key,arm);coll.objects.link(rig)
    rig['species']=key;rig.show_in_front=False;arm.display_type='STICK'
    bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
    for name,(parent,p) in bones.items():
        b=arm.edit_bones.new(name);b.head=bvec(p);b.tail=b.head+Vector((0,-.32,.08))
        if parent:b.parent=arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT');rig.select_set(False)
    lookup=list(bones)
    for f in parts:
        mesh=bpy.data.meshes.new(f.name);mesh.from_pydata([bvec(p) for p in f.v],[],f.f);mesh.update()
        o=bpy.data.objects.new(f.name,mesh);coll.objects.link(o);o.parent=rig
        mod=o.modifiers.new('Vínculo esqueleto / skin','ARMATURE');mod.object=rig
        mesh.materials.append(material)
        pigments=mesh.color_attributes.new(name='Pigments',type='BYTE_COLOR',domain='POINT')
        inds=mesh.attributes.new('pigment_index','INT','POINT')
        colors=[color(PALETTE[c]) for c in f.p]
        pigments=mesh.color_attributes['Pigments']
        pigments.data.foreach_set('color',[n for col in colors for n in col]);inds.data.foreach_set('value',[P.index(c) for c in f.p])
        for poly in mesh.polygons:poly.use_smooth=True
        byname={}
        for i,w in enumerate(f.w):
            for b,a in w.items():
                if a<1e-6:continue
                if b not in byname:byname[b]=o.vertex_groups.new(name=b)
                byname[b].add([i],a,'REPLACE')
    if key=='juvenile':rig.location=(3.73,-3.0,.01);rig.scale=(.40,)*3;rig.rotation_euler[2]=-.31
    return coll,rig

def export(coll,rig):
    # Exports edits in local rest space directly from the .blend; armature transforms place
    # models on the presentation stage ONLY and are deliberately excluded from the export.
    bs=list(rig.data.bones)
    names=[b.name for b in bs]; verts=[];labels=[];links=[];weights=[];faces=[]
    for obj in sorted((o for o in coll.objects if o.type=='MESH'),key=lambda a:a.name):
        mesh=obj.data;mesh.calc_loop_triangles(); offset=len(verts)//3
        colors=mesh.attributes.get('pigment_index')
        for v in mesh.vertices:
            verts.extend(gvec(obj.matrix_basis@v.co));labels.append(colors.data[v.index].value)
            influences=sorted(((names.index(obj.vertex_groups[g.group].name),g.weight) for g in v.groups if g.weight>1e-5),key=lambda a:-a[1])
            if not influences:influences=[(0,1)]
            if len(influences)>2:raise ValueError('Export limit: 2 influences per vertex')
            i,a=influences[0];j,b=influences[1] if len(influences)>1 else (i,0)
            links.extend([i,j]);weights.append(round(255*a/(a+b)))
        for tri in mesh.loop_triangles:faces.extend(offset+i for i in tri.vertices)
    length=max(verts[2::3])-min(verts[2::3])
    poses=[[b.name,names.index(b.parent.name) if b.parent else -1,*[round(n/length,6) for n in gvec(b.head_local)]] for b in bs]
    q=[round(n/length*24576) for n in verts]
    assert max(q)<32768 and min(q)>-32769 and (len(q)//3)<65536
    print(coll['species'],len(labels),'vertices',len(faces)//3,'triangles','bones',len(bs),'length',length)
    return dict(bones=poses,p=packed('h',q),c=packed('B',labels),joints=packed('B',links),weights=packed('B',weights),index=packed('H',faces))
def aim(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def lighting():
    scene=bpy.context.scene;stage=collection('03 • Estúdio / iluminação')
    def put(obj):stage.objects.link(obj);return obj
    def light(name,pos,energy,size,shade):
        l=bpy.data.lights.new(name,'AREA');l.energy=energy;l.shape='DISK';l.size=size;l.color=shade
        o=put(bpy.data.objects.new(name,l));o.location=pos;aim(o,(0,0,2))
    light('Janela âmbar',(-4,-8,11),1900,8,(1,.83,.66));light('Janela neutra',(8,-4,8),1400,8,(.82,.91,1));light('Contra-luz',(1,6,9),3500,7,(1,.78,.53))
    scene.world.color=(.16,.15,.14)
    p=bpy.data.meshes.new('Piso sem emenda');p.from_pydata([(-200,-200,-.018),(200,-200,-.018),(200,200,-.018),(-200,200,-.018)],[],[(0,1,2,3)]);p.update()
    floor=put(bpy.data.objects.new('Pedra neutra',p));m=bpy.data.materials.new('Pedra da encosta');m.diffuse_color=color('807c70');floor.data.materials.append(m)
    camera_data=bpy.data.cameras.new('Prancha da ninhada');camera=put(bpy.data.objects.new('Prancha da ninhada',camera_data));scene.camera=camera
    camera_data.type='ORTHO';camera_data.ortho_scale=15.5;camera.location=(9.6,-14.8,7.15);aim(camera,(0,.65,2.50))
    scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False
    scene.render.resolution_x=1320;scene.render.resolution_y=830;scene.render.resolution_percentage=100
    scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
    for a in bpy.context.screen.areas:
        if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA';a.spaces.active.overlay.show_overlays=False
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--render');ap.add_argument('--from-blend',action='store_true');ap.add_argument('--blend',type=Path,default=HERE/'Ninhada-do-Basalto.blend')
    a=ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if not a.from_blend:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene=bpy.context.scene
        if not scene.world:scene.world=bpy.data.worlds.new('Luz ambiente')
        material=setup_surface()
        pairs=[create_species(k,material) for k in ['adult','juvenile']];lighting()
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(a.blend.resolve()),compress=True)
    else:
        pairs=[(c,next(o for o in c.objects if o.type=='ARMATURE')) for c in bpy.data.collections if c.get('species')]
        if len(pairs)!=2:raise ValueError('Expected both dragon collections')
    out={c['species']:export(c,r) for c,r in pairs}
    target=ROOT/'src/render/three/assets/dragon/mesh.js'
    target.write_text('// Generated from the editable Blender scene; see art/dragon.\nexport const pigments='+json.dumps(C)+';\nexport const family='+json.dumps(out,separators=(',',':'))+';\n')
    if a.render:
        bpy.context.scene.render.filepath=str(Path(a.render).resolve());bpy.ops.render.render(write_still=True)
if __name__=='__main__':main()

