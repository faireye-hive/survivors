"""Build both editable Atlas field-guide mammals and their game models.
blender -b -t 2 -P art/bestiario/build.py -- /tmp/bestiario
All measurements and joint origins are metres. No downloaded source art.
"""
import bpy, bmesh, math, sys
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi
base=Path(__file__).resolve().parents[2]
out=Path(sys.argv[sys.argv.index('--')+1]).resolve() if '--' in sys.argv else base/'art/bestiario/output'
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def B(p):return Vector((p[0],-p[2],p[1]))
def lin(v):
    u=int(v,16)/255
    return u/12.92 if u<=.04045 else ((u+.055)/1.055)**2.4
def color(c):return tuple(lin(c[i:i+2]) for i in (0,2,4))+(1,)
material=bpy.data.materials.new('Pelagem pintada • Atlas')
material.use_nodes=True
nodes=material.node_tree.nodes
vc=nodes.new('ShaderNodeVertexColor');vc.layer_name='Pigmento'
bs=nodes.get('Principled BSDF');material.node_tree.links.new(vc.outputs['Color'],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.78
# Stored as editable shapes grouped by real pivots; one coloured mesh per joint at export.
shapes={};rigs={};group=None
def rig(id):
    global species,coll
    species=id;coll=bpy.data.collections.new(id);sc.collection.children.link(coll);rigs[id]={}
def joint(id,pos,parent=None):
    global group
    o=bpy.data.objects.new(id,None);coll.objects.link(o);o.empty_display_type='PLAIN_AXES';o.empty_display_size=.14
    o['joint']=id;o['origin_game']=list(pos)
    if parent:
        pp=rigs[species][parent];o.parent=pp;o.location=B(pos)-B(pp['origin_game'])
    else:o.location=B(pos)
    rigs[species][id]=o;group=id;shapes[(species,id)]=[]
def setpart(id):
    global group
    group=id
def mesh(name,vertices,faces,inks):
    m=bpy.data.meshes.new(name);j=rigs[species][group]
    m.from_pydata([B(v)-B(j['origin_game']) for v in vertices],[],faces);m.update()
    co=m.color_attributes.new('Pigmento','BYTE_COLOR','CORNER')
    for p in m.polygons:
        c=color(inks if isinstance(inks,str) else inks[p.index]);p.use_smooth=True
        for l in p.loop_indices:co.data[l].color=c
    bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(m);bm.free();m.materials.append(material)
    o=bpy.data.objects.new(name,m);coll.objects.link(o);o.parent=j;shapes[(species,group)].append(o)
# Cross-sections perpendicular to Z (head and torso). A single loft describes the muzzle, brow and skull.
def loft(name,rows,palette,n=12):
    pts=[];faces=[];inks=[]
    for x,y,z,rx,ry in rows:
        for i in range(n):
            a=i*2*pi/n;pts.append((x+rx*cos(a),y+ry*sin(a),z))
    for j in range(len(rows)-1):
        for i in range(n):
            k=(i+1)%n;faces.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
            h=sin((i+.5)*2*pi/n);inks.append(palette(j,h) if callable(palette) else palette)
    faces.extend([tuple(range(n)),tuple(range((len(rows)-1)*n,len(rows)*n))]);inks.extend([inks[0],inks[-1]]);mesh(name,pts,faces,inks)
def path(name,points,radii,pigments,n=8):
    v=[];faces=[];inks=[]
    for j,p in enumerate(points):
        p=Vector(p);d=(Vector(points[min(j+1,len(points)-1)])-Vector(points[max(j-1,0)])).normalized()
        a=(Vector((1,0,0))-d*d.x).normalized();b=d.cross(a)
        for i in range(n):
            ang=2*pi*i/n;v.append(tuple(p+a*(cos(ang)*radii[j][0])+b*(sin(ang)*radii[j][1])))
        if j:
            for i in range(n):
                k=(i+1)%n;faces.append(((j-1)*n+i,(j-1)*n+k,j*n+k,j*n+i))
                inks.append(pigments if isinstance(pigments,str) else pigments[j-1])
    faces.extend([tuple(range(n)),tuple(range((len(points)-1)*n,len(points)*n))]);inks.extend([inks[0],inks[-1]]);mesh(name,v,faces,inks)
def ell(name,p,r,c,n=10):
    rx,ry,rz=r;x,y,z=p
    loft(name,[(x,y,z+cos(a*pi/6)*rz,max(.0008,sin(a*pi/6)*rx),max(.0008,sin(a*pi/6)*ry)) for a in range(7)],c,n)
def ear(s,goat=False):
    if goat:q=[(.095,1.47,.53),(.092,1.51,.45),(.304,1.52,.365),(.359,1.495,.348),(.301,1.440,.375),(.149,1.414,.50)]
    else:q=[(.054,.870,.407),(.082,1.044,.393),(.122,1.074,.366),(.188,.970,.334),(.161,.863,.378)]
    pts=[(s*x,y,z) for x,y,z in q];c=sum((Vector(p) for p in pts),Vector())/len(pts)
    v=pts+[tuple(c+(Vector(p)-c)*.72+Vector((0,0,.010))) for p in pts]+[tuple(c+Vector((0,0,.026))),tuple(c+Vector((0,0,-.048)))]
    n=len(q);f=[];col=[]
    for i in range(n):
        k=(i+1)%n;f.extend([(i,k,n+k,n+i),(n+i,n+k,2*n),(i,2*n+1,k)])
        col.extend(['afa48b' if goat else 'db7b35','9a776a' if goat else '65444a','706550' if goat else '3d322e'])
    mesh('Orelha com concha',v,f,col)
def legs(goat=False):
    for front in (True,False):
        for s in (-1,1):
            tag=('F' if front else 'H')+('L' if s<0 else 'R')
            if goat:
                x=s*(.16 if front else .167);z=.30 if front else -.35;y=.90
                knee=(x*1.06,.48,z+(-.03 if front else .14));hock=(x*1.05,.22,z+(.01 if front else -.13))
                toe=(x*1.06,.049,z+(.055 if front else -.02));coat='80735e';sock='514d45'
            else:
                x=s*(.10 if front else .111);z=.20 if front else -.285;y=.51
                knee=(x*1.05,.293,z+(-.033 if front else .072));hock=(x*1.10,.147,z+(.005 if front else -.082));toe=(x*1.09,.033,z+.047);coat='a85731';sock='403735'
            top=(x,y,z);joint(tag,top,'Torso');w=.09 if goat else .057
            path('Escápula ou anca', [top,(x*1.02,y-.095,z),knee],[(w*1.05,w*1.22),(w,w*1.2),(w*.53,w*.54)],coat)
            joint(tag+'K',knee,tag)
            path('Canela e jarrete',[knee,hock,toe],[(w*.58,w*.57),(w*.43,w*.48),(w*.37,w*.40)],[coat,sock])
            if goat:
                for t in (-1,1):ell('Unha fendida',(toe[0]+t*.019,.042,toe[2]+.011),(.023,.042,.056),'3b3834',8)
            else:ell('Pata escura',(toe[0],.034,toe[2]+.018),(.039,.034,.068),sock,8)
rig('fox');joint('Torso',(0,.49,0))
loft('Dorso e flancos',[ (0,.52,-.45,.035,.055),(0,.53,-.38,.129,.155),(0,.51,-.25,.161,.192),(0,.50,-.08,.14,.152),(0,.52,.06,.149,.180),(0,.56,.20,.152,.196),(0,.59,.28,.11,.138)],lambda i,h:'e9b88c' if h<-.73 else 'b66341' if h>.7 else 'd27940')
joint('Skull',(0,.593,.21),'Torso')
path('Gola macia',[(0,.57,.205),(0,.67,.301),(0,.753,.365)],[(.147,.155),(.143,.155),(.098,.118)],'eebf91',12)
loft('Crânio e focinho',[(0,.78,.265,.047,.103),(0,.79,.345,.151,.143),(0,.785,.422,.151,.130),(0,.762,.492,.107,.088),(0,.739,.583,.050,.043),(0,.737,.622,.033,.028)],lambda i,h:'edd8b3' if h<-.29 else 'c56c34',14)
ell('Trufa',(0,.749,.622),(.036,.027,.027),'302d30',10)
for s in (-1,1):
    ear(s);ell('Olho sombreado',(s*.122,.81,.462),(.030,.024,.033),'30292c')
    ell('Olho de mel',(s*.144,.815,.479),(.009,.014,.013),'ceb260',8)
    ell('Brilho vivo',(s*.148,.819,.485),(.004,.005,.005),'f5eacc',6)
    path('Listel da face',[(s*.118,.786,.476),(s*.110,.779,.503),(s*.091,.766,.527)],[(.009,.008),(.007,.006),(.001,.001)],'6e4534',6)
    path('Tufo da bochecha',[(s*.093,.759,.433),(s*.142,.739,.403),(s*.188,.715,.358)],[(.047,.045),(.041,.039),(.002,.002)],'f2cda3')
joint('Tail',(0,.555,-.366),'Torso')
path('Cauda de pincel',[(0,.555,-.366),(.029,.51,-.474),(.084,.431,-.586),(.143,.402,-.739),(.186,.393,-.843),(.23,.408,-.951),(.26,.452,-1.035),(.278,.479,-1.076)],[(.061,.071),(.093,.10),(.129,.135),(.136,.150),(.112,.132),(.074,.097),(.031,.045),(.002,.002)],['9d5239','bc6039','c76b3e','d5874e','e1b180','f0d5ad','eed7b6'],12)
legs()
rig('ibex');joint('Torso',(0,.9,0))
loft('Peito, cintura e garupa',[(0,.91,-.60,.045,.10),(0,.92,-.505,.185,.224),(0,.87,-.36,.230,.277),(0,.845,-.14,.205,.239),(0,.89,.09,.220,.258),(0,.95,.27,.239,.303),(0,.99,.39,.159,.203)],lambda j,h:'b2a48b' if h<-.58 else '615b50' if h>.87 else '8d816a',16)
joint('Skull',(0,.995,.332),'Torso')
path('Pescoço arqueado',[(0,1.005,.31),(0,1.165,.397),(0,1.315,.47)],[(.186,.183),(.162,.164),(.128,.124)],'a59b85',14)
loft('Perfil montanhês',[(0,1.376,.372,.057,.090),(0,1.39,.461,.150,.163),(0,1.373,.554,.158,.151),(0,1.333,.670,.091,.110),(0,1.285,.738,.071,.065),(0,1.279,.767,.048,.049)],lambda j,h:'706754' if h>.48 else 'd1c4a4' if h<-.3 else 'ad9d80',14)
ell('Nariz de ardósia',(0,1.286,.764),(.061,.038,.021),'514b43')
path('Barbicha',[(0,1.237,.592),(0,1.160,.612),(0,1.054,.589),(0,1.017,.57)],[(.077,.052),(.052,.035),(.021,.018),(.001,.001)],'49463f')
for s in (-1,1):
    ear(s,True)
    ell('Olho lateral',(s*.138,1.425,.552),(.029,.027,.039),'423a35')
    ell('Íris de âmbar',(s*.163,1.426,.559),(.008,.017,.022),'c9a45a',8)
    ell('Pupila horizontal',(s*.171,1.426,.563),(.004,.005,.013),'332f2d',8)
    ell('Luz no olho',(s*.174,1.433,.568),(.003,.004,.005),'e3dbc0',6)
    horn=[(.090,1.497,.47),(.111,1.635,.436),(.13,1.759,.359),(.157,1.838,.223),(.18,1.842,.09),(.183,1.787,-.042),(.165,1.689,-.122),(.15,1.617,-.145)]
    points=[(s*x,y,z) for x,y,z in horn]; rr=[.075,.073,.066,.055,.044,.030,.014,.001]
    path('Chifre recurvo',points,[(r,r*1.13) for r in rr],['584e44','63594b','756a56','82765c','908163','a3926f','b8a17a'],10)
    for i in range(1,5):
        a=Vector(points[i]);b=Vector(points[i+1])
        path('Anel de crescimento',[a.lerp(b,.08),a.lerp(b,.22),a.lerp(b,.34)],[(rr[i]*f,rr[i]*f*1.13) for f in (1,1.09,.96)],'a19377',10)
joint('Tail',(0,.997,-.48),'Torso')
path('Cauda curta',[(0,.997,-.48),(0,.950,-.574),(0,.888,-.614)],[(.070,.064),(.053,.050),(.014,.016)],'55534a')
legs(True)
# Assemble one deformable rigid-link hierarchy per species. The .blend keeps each hand-shaped component editable.
for sp,joints in rigs.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in joints.values():o.select_set(True)
    for (s,k),obs in shapes.items():
        if s!=sp:continue
        for o in obs:o.select_set(True)
    # Temporary evaluated duplicate per joint; keeps draw calls bounded without destructively joining source components.
    selected=list(bpy.context.selected_objects);copies=[]
    for k,j in joints.items():
        objs=shapes[(sp,k)]
        if not objs:continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            dup=o.copy();dup.data=o.data.copy();coll.objects.link(dup);dup.select_set(True);copies.append(dup)
        bpy.context.view_layer.objects.active=copies[-1];bpy.ops.object.join()
    bpy.ops.object.select_all(action='DESELECT')
    for o in joints.values():o.select_set(True)
    for o in bpy.data.objects:
        if o.type=='MESH' and o.parent in joints.values() and o not in selected:o.select_set(True)
    target=base/'assets/bestiario'/f'{sp}.glb'
    bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_extras=True,export_texcoords=False,export_cameras=False,export_lights=False)
    for o in list(bpy.context.selected_objects):
        if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
# 3/4 field-guide portrait: studio is NOT part of either GLB.
rigs['fox']['Torso'].location+=B((-.79,0,.35));rigs['fox']['Torso'].rotation_euler.z=-.5
rigs['ibex']['Torso'].location+=B((.75,0,-.22));rigs['ibex']['Torso'].rotation_euler.z=-.59
bpy.ops.mesh.primitive_plane_add(size=200);o=bpy.context.object;o.name='Estúdio • chão';fm=bpy.data.materials.new('Ardósia musgo');fm.diffuse_color=(.055,.094,.083,1);o.data.materials.append(fm)
def orient(o,p):
    o.rotation_euler=(B(p)-o.location).to_track_quat('-Z','Y').to_euler()
for name,p,power,size,lightcolor in [('Amanhecer',(2.0,4,3),480,3,(1,.79,.60)),('Luz do norte',(-3,3,-2),395,3,(.65,.82,1)),('Reflexo',(-1,2,4),210,3,(1,.87,.75))]:
    d=bpy.data.lights.new(name,'AREA');o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=B(p);orient(o,(0,.8,0));d.energy=power;d.shape='DISK';d.size=size;d.color=lightcolor
sc.world=bpy.data.worlds.new('Bosque');sc.world.color=(.16,.19,.17)
cam=bpy.data.cameras.new('Lente');o=bpy.data.objects.new('Estudo de campo',cam);sc.collection.objects.link(o);o.location=B((2.0,1.86,4.75));orient(o,(0,.88,0));cam.type='ORTHO';cam.ortho_scale=3.55;sc.camera=o
sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.render.resolution_x=1000;sc.render.resolution_y=640;sc.render.resolution_percentage=100
sc.render.filepath=str(out/'studio.png');bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Bestiario-do-Vale.blend'),compress=True)
bpy.ops.render.render(write_still=True)
