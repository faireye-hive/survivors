"""Original Atlas fauna. blender -b -P art/fauna/build.py -- [output-directory]
Writes the game mesh to src/ and the editable .blend + studio renders to output-directory.
All dimensions in metres. Game coords X/right Y/up Z/forward; Blender is Z/up.
"""
import base64, math, sys, json, struct, bpy, bmesh
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi
root = Path(__file__).resolve().parents[2]
out = Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else root/'art/fauna/output'
out=out.resolve();out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
PALETTE=['262a3c','3d3e52','5c5363','896d67','cd976e','f1c58b','282032','523349','77455d','a66174','daa290','0c1720','244145','397174','74b1a0','b4d6b0','805131','e59442','ffe6af','f7f4d2','534058','764962','99566b','b9757d','dbab8f','49405b','323042']
def lin(x):
    x=int(x,16)/255; return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def color(h): return tuple(lin(h[i:i+2]) for i in (0,2,4))+(1,)
materials=[]
for i,h in enumerate(PALETTE):
    mat=bpy.data.materials.new('Pigment '+h);mat.diffuse_color=color(h);mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=color(h)
    bs.inputs['Roughness'].default_value=.34 if i in (11,12,17) else .68
    materials.append(mat)
def bc(p): return (p[0],-p[2],p[1])
def gc(p): return (p[0],p[2],-p[1])
parts={}; keys=['Passada','Apoio A','Apoio B']
def collection(key):
    c=bpy.data.collections.new(key);scene.collection.children.link(c);return c
collections={k:collection(k) for k in ('Aranha da Ruína','Morcego sombrio')}
species='spider'; joint='body'
def surf(name,v,f,mat,morph=None):
    m=bpy.data.meshes.new(name); m.from_pydata([bc(p) for p in v],[],f);m.update()
    o=bpy.data.objects.new(name,m);collections['Aranha da Ruína' if species=='spider' else 'Morcego sombrio'].objects.link(o)
    bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(m);bm.free()
    o.data.materials.append(materials[mat]);o['pigment']=mat
    for poly in m.polygons: poly.use_smooth=True
    if morph:
        o.shape_key_add(name='Repouso')
        for ki,k in enumerate(keys):
            sk=o.shape_key_add(name=k)
            for i,p in enumerate(v):sk.data[i].co=bc(Vector(p)+Vector(morph[i][ki]))
    parts.setdefault((species,joint),[]).append(o)
    return o

def orb(name,center,scale,mat,n=12,r=7,lean=0,tilt=0,taper=0):
    # Longitudinal taper and axial tilt allow a continuous pear/teardrop profile.
    radius=max(scale)
    if radius<.027:n,r=min(n,7),min(r,4)
    elif radius<.113:n,r=min(n,9),min(r,5)
    else:n,r=min(n,16),min(r,10)
    v=[];f=[]
    for j in range(r+1):
        a=pi*j/r
        for i in range(n if j not in (0,r) else 1):
            b=2*pi*i/n; depth=cos(a); width=sin(a)*(1+taper*depth)
            x=scale[0]*width*cos(b);y=scale[1]*width*sin(b);z=scale[2]*depth
            v.append((center[0]+x+lean*y,center[1]+y+tilt*z,center[2]+z))
    for i in range(n):f.append((0,1+i,1+(i+1)%n))
    for j in range(r-2):
        a=1+j*n
        for i in range(n):f.append((a+i,a+n+i,a+n+(i+1)%n,a+(i+1)%n))
    last=len(v)-1
    for i in range(n):f.append((last,last-n+(i+1)%n,last-n+i))
    return surf(name,v,f,mat)

def tube(name,points,radii,mat,n=7,stride=None):
    v=[];f=[];morph=[]
    for j,p in enumerate(points):
        p=Vector(p); d=(Vector(points[min(len(points)-1,j+1)])-Vector(points[max(0,j-1)])).normalized()
        ref=Vector((0,0,1)) if abs(d.z)<.87 else Vector((0,1,0))
        a=d.cross(ref).normalized();b=d.cross(a)
        for i in range(n):
            ang=2*pi*i/n;v.append(tuple(p+(a*cos(ang)+b*sin(ang))*radii[j]))
            if stride:morph.append(stride[j])
        if j:
            for i in range(n):f.append(((j-1)*n+i,(j-1)*n+(i+1)%n,j*n+(i+1)%n,j*n+i))
    f.extend([tuple(range(n)),tuple(range((len(points)-1)*n,len(points)*n))])
    return surf(name,v,f,mat,morph)

def patch(name,pts,mat):
    # A domed brushstroke or triangular plate; triangular fan, enclosed underside.
    p=sum((Vector(a) for a in pts),Vector())/len(pts);v=list(pts)+[tuple(p+Vector((0,.008,0))),tuple(p-Vector((0,.008,0)))]
    n=len(pts);return surf(name,v,[(i,(i+1)%n,n) for i in range(n)]+[(n+1,(i+1)%n,i) for i in range(n)],mat)
# Salticid: broad forward-facing eye mask, iridescent palps and chevrons on a
# pear-shaped abdomen. Two alternating support quartets flex at three joints.
orb('Abdômen • opistossoma',(0,.355,-.19),(.285,.244,.429),7,20,13,taper=.12,tilt=-.13)
orb('Carapaça dorsal',(0,.390,.205),(.252,.177,.235),13,20,12,taper=.06,tilt=.055)
orb('Máscara ocular',(0,.393,.325),(.232,.133,.157),0,18,10)
orb('Queixo de camurça',(0,.317,.373),(.203,.062,.109),4,16,8)
for s in (-1,1):
    for j,(x,z,rad) in enumerate(((.079,.448,.065),(.169,.410,.039),(.218,.323,.027),(.206,.259,.021))):
        orb('Órbita pigmentada',(s*x,.415,z), (rad*1.16,rad*1.12,rad*.80),3,12,8)
        orb('Olho de obsidiana',(s*x,.420,z+.014), (rad,rad,rad*.90),11,14,9)
        orb('Reflexo de âmbar',(s*x+.008, .420+rad*.29,z+.014+rad*.78),(rad*.32,rad*.22,rad*.16),18,9,5)
    orb('Quelícera verde',(s*.071,.285,.431),(.054,.076,.055),13,12,8,lean=-s*.13)
    orb('Pedipalpo claro',(s*.155,.262,.452),(.051,.060,.070),5,12,8,lean=s*.2)
    tube('Borda da máscara',[(s*.218,.42,.334),(s*.191,.469,.355),(s*.140,.497,.382),(s*.080,.495,.399),(s*.025,.477,.427)],[.010,.011,.012,.008,.005],15)
    for i in range(4):
        front=(3-i);a=.13+.023*(i%2)
        p=[(s*a,.3,.28-i*.125),(s*(.29+.025*(i%2)),.334,.31-i*.168),
           (s*(.465+.038*(i%2)),.435-.014*i,.51-i*.312),
           (s*(.52+.046*(i%2)),.344,.52-i*.32),
           (s*(.65+.048*(i%2)),.100,.56-i*.361),
           (s*(.696+.040*(i%2)),.031,.58-i*.375),
           (s*(.745+.030*(i%2)),.018,.61-i*.391)]
        rr=[.040,.052,.042,.034,.025,.012,.003]
        phase=1 if (i+(s==1))%2 else -1
        gait=[]
        for j in range(7):
            lift=[0,.009,.054,.048,.042,.048,.052][j]
            gait.append(((0,0,phase*[0,.008,.036,.045,.075,.082,.095][j]),(s*lift*.44,lift,0) if phase==1 else (0,0,0),(s*lift*.44,lift,0) if phase==-1 else (0,0,0)))
        leg=tube('Perna %s%d'%('E' if s<0 else 'D',i+1),p,rr,2,8,gait)
        for pigment in (4,3,0):leg.data.materials.append(materials[pigment])
        for poly in leg.data.polygons:
            span=max(poly.vertices)//8-1
            poly.material_index=1 if span==2 else 2 if span==4 else 3 if span==5 else 0
    # Copper chevrons sit on the curved surface rather than floating plaques.
    for j in range(3):
        z0=-.45+j*.116
        def dorsal(x,z):
            d=(z+.19)/.429;w=1+.12*d
            return .355-.13*(z+.19)+.244*w*math.sqrt(max(0,1-d*d-(x/(.285*w))**2))+.002
        xz=[(.018,z0+.028),(.120+j*.008,z0-.014),(.188+j*.006,z0-.047),(.157+j*.004,z0+.006),(.065,z0+.045)]
        patch('Chevron em cobre',[(s*x,dorsal(x,z),z) for x,z in xz],5 if j==1 else 4)
    for j in range(3):
        z=-.40+.114*j;x=.207;orb('Sarda da carapaça',(s*x,dorsal(x,z),z),(.016,.011,.022),10,8,4)
# A small long-eared leaf-nosed bat: genuine curved finger fans, not flat
# extrusions. The scallops are suspended between digits and crease at the wrist.
species='bat'
orb('Tórax • pelo carvão',(0,.963,-.015),(.155,.230,.136),25,15,10,tilt=.23)
orb('Peito de camurça',(0,.963,.067),(.123,.153,.105),3,12,9,tilt=.13)
orb('Gola de guardião',(0,1.054,.055),(.162,.106,.124),4,16,9)
orb('Crânio',(0,1.142,.075),(.153,.153,.128),25,16,10,taper=.06)
orb('Focinho',(0,1.111,.174),(.093,.061,.070),3,14,8)
for s in (-1,1):
    # Two-layer pinna with inset shell, large opening and curled tip.
    outline=[(.087,1.189,.075),(.069,1.318,.09),(.148,1.529,.058),(.210,1.552,.015),(.213,1.442,-.005),(.201,1.316,.004),(.163,1.199,.04)]
    inset=[(.109,1.233,.077),(.103,1.332,.090),(.158,1.477,.062),(.186,1.503,.039),(.185,1.422,.030),(.171,1.316,.039),(.148,1.237,.054)]
    def mirror(P):return [(s*x,y,z) for x,y,z in P]
    v=mirror(outline+inset+[(.145,1.339,.014),(.150,1.332,-.036)]);n=len(outline)
    f=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[(i,2*n+1,(i+1)%n) for i in range(n)]+[(n+i,n+(i+1)%n,2*n) for i in range(n)]
    ear=surf('Pavilhão auricular',v,f,4)
    ear.data.materials.append(materials[22])
    for poly in list(ear.data.polygons)[2*n:]:poly.material_index=1
    tube('Trago',mirror([(.12,1.224,.092),(.131,1.262,.098),(.134,1.298,.082)]),[.024,.015,.003],4,7)
    orb('Máscara de pelagem',(s*.083,1.171,.165),(.059,.051,.036),1,12,7)
    orb('Íris de mel',(s*.082,1.170,.193),(.030,.027,.020),17,12,7)
    orb('Pupila',(s*.082,1.171,.210),(.017,.020,.008),11,10,7)
    orb('Luz no olho',(s*.079,1.177,.217),(.006,.006,.003),19,8,4)
    orb('Narina',(s*.020,1.116,.244),(.011,.007,.006),11,8,5)
    for i in range(3):
        x=.044+i*.034
        tube('Pontas da gola',mirror([(x,1.05,.147),(x+.014,1.013,.160),(x+.01,.973-i*.018,.144)]),[.025,.022,.002],5 if i==1 else 4,7)
    tube('Pé curvo',mirror([(.067,.825,-.032),(.084,.756,-.047),(.078,.733,-.008),(.073,.75,.002)]),[.019,.014,.009,.003],3,6)
patch('Folha nasal',[(0,1.211,.204),(-.034,1.147,.231),(-.024,1.120,.246),(.024,1.120,.246),(.034,1.147,.231)],9)
tail=[(0,.754,-.07),(-.069,.83,-.038),(-.125,.891,-.110),(0,.799,-.268),(.125,.891,-.110),(.069,.83,-.038)]
patch('Uropatágio',tail,21)
for s in (-1,1):
    joint='left' if s<0 else 'right'
    def wing_y(y,z):return y-.56*(z-.022)
    def mirror(P):return [(s*x,wing_y(y,z),z) for x,y,z in P]
    wrist=(.422,1.142,.192)
    edge=[(.955,.985,-.032),(.681,.945,-.300),(.440,.962,-.299),(.228,.922,-.252),(.088,.879,-.112)]
    rays=[[(.583,1.14,.209),(.797,1.066,.128),edge[0]],[(.550,1.118,.117),(.629,1.014,-.116),edge[1]],
          [(.462,1.098,.069),(.460,1.007,-.153),edge[2]],[(.373,1.069,.067),(.288,.993,-.131),edge[3]],
          [(.264,1.038,.072),(.143,.963,-.026),edge[4]]]
    for i in range(4):
        # Five spanwise stripes across each membrane cell, curved cross-sections.
        verts=[];faces=[];a=[wrist]+rays[i];b=[wrist]+rays[i+1]
        for k in range(4):
            for u in range(5):
                t=u/4;p=Vector(a[k]).lerp(Vector(b[k]),t)
                p.y+=sin(pi*t)*(.003,.016,.022,.014)[k]
                p.z+=sin(pi*t)*(0,.004,.013,.058)[k]
                verts.append((s*p.x,wing_y(p.y,p.z),p.z))
        # One unique wrist point per cell; do not export zero-area faces.
        for j in range(3):
            for u in range(4):
                ix=j*5+u;faces.append((ix,ix+5,ix+6) if j==0 else (ix,ix+5,ix+6,ix+1))
        surf('Patágio %d'%i,verts,faces,21+(i%2))
    tube('Braço e pulso',mirror([(.106,1.026,.022),(.218,.998,-.031),(.296,1.032,.055),wrist]),[.049,.042,.030,.026],3,9)
    for i,ray in enumerate(rays):
        tube('Dedo alar %d'%i,mirror([wrist]+ray),[.021,.016,.009,.0025],4 if i==0 else 9,6)
    tube('Polegar em gancho',mirror([wrist,(.434,1.156,.217),(.444,1.160,.230),(.456,1.15,.231)]),[.012,.010,.006,.002],5,6)

# Export compact indexed vertex streams; vertices at material seams are split.
# Each output group uses one shared vertex-color material, with no runtime IO.
def packed(fmt,vals):return base64.b64encode(struct.pack('<'+str(len(vals))+fmt,*vals)).decode()
def vi(p):return tuple(round(c*4096) for c in p)
def export(obs):
    pos=[];col=[];idx=[];keysData=[[] for k in keys];found={}
    for o in obs:
        m=o.data;m.calc_loop_triangles();sk=m.shape_keys
        for tri in m.loop_triangles:
            mat=materials.index(m.materials[m.polygons[tri.polygon_index].material_index])
            for vid in tri.vertices:
                key=(o.name,vid,mat)
                if key not in found:
                    found[key]=len(col);p=gc(m.vertices[vid].co);pos.extend(vi(p));col.append(mat)
                    for ki,k in enumerate(keys):
                        delta=gc(sk.key_blocks[k].data[vid].co-m.vertices[vid].co) if sk else (0,0,0)
                        keysData[ki].extend(vi(delta))
                idx.append(found[key])
    res={'p':packed('h',pos),'i':packed('H',idx),'c':packed('B',col)}
    if any(any(row) for row in keysData):
        # Shape deltas exist only on legs; emit sparse records [vertex,dx,dy,dz].
        res['m']=[]
        for row in keysData:
            sparse=[]
            for i in range(len(col)):
                v=row[3*i:3*i+3]
                if any(v):sparse.extend([i]+v)
            res['m'].append(packed('h',sparse))
    print('Atlas fauna:',len(col),'vertices,',len(idx)//3,'triangles')
    return res
data={s:{j:export(obs) for (t,j),obs in parts.items() if t==s} for s in ('spider','bat')}
target=root/'src/render/three/assets/fauna/MeshData.js'
target.write_text('// Generated by Blender: art/fauna/build.py. X/right, Y/up, Z/forward; metres.\nexport const palette='+json.dumps(PALETTE,separators=(',',':'))+';\nexport const fauna='+json.dumps(data,separators=(',',':'))+';\n')
# Studio is saved with the source, not exported to the game.
studio=collection('Estúdio • fora do jogo')
def camera_at(p,target):
    cam=bpy.data.cameras.new('Lente de retrato');o=bpy.data.objects.new('Câmera do atlas',cam);studio.objects.link(o)
    o.location=bc(p);o.rotation_euler=(Vector(bc(target))-o.location).to_track_quat('-Z','Y').to_euler();cam.type='ORTHO';scene.camera=o;return o
def light(name,p,target,power,size,tint):
    d=bpy.data.lights.new(name,'AREA');o=bpy.data.objects.new(name,d);studio.objects.link(o);o.location=bc(p)
    o.rotation_euler=(Vector(bc(target))-o.location).to_track_quat('-Z','Y').to_euler()
    d.energy=power;d.shape='DISK';d.size=size;d.color=tint
light('Janela âmbar',(-3,4,4),(0,.7,0),420,3,(1,.82,.64))
light('Céu da mata',(2.5,3,-2),(0,.7,0),470,2,(.65,.88,1))
light('Rebatedor',(3,1.9,4),(0,.6,0),190,3,(1,.87,.81))
scene.world=bpy.data.worlds.new('Mata');scene.world.color=(.12,.14,.15)
bpy.ops.mesh.primitive_plane_add(size=200);ground=bpy.context.object;ground.name='Fundo de ardósia';gm=bpy.data.materials.new('Musgo fosco');gm.diffuse_color=(.075,.12,.105,1);ground.data.materials.append(gm);ground.location.z=-.018
# Position source species apart in studio; object geometry remains in local game coordinates.
for (sp,j),objs in parts.items():
    for o in objs:o.location=bc((-.76,0,.24) if sp=='spider' else (.71,-.15,-.20))
cam=camera_at((1.12,2.90,4.2),(.035,.54,0));cam.data.ortho_scale=3.67
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False
scene.render.resolution_x=1200;scene.render.resolution_y=780;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
scene.render.filepath=str(out/'fauna-blender.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Fauna-do-Atlas.blend'),compress=True)
bpy.ops.render.render(write_still=True)
