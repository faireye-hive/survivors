"""Original Blender sculpture, in metres, Three +Y up, +Z towards beak.
blender -b -t 2 --python-exit-code 1 -P art/aguia/build.py -- [--render file]
"""
import bpy, math, base64, struct, json, argparse,sys
from mathutils import Vector
from pathlib import Path
DIR=Path(__file__).resolve().parent; ROOT=DIR.parents[1]
COLS=['4b3833','6f4430','925836','a46a42','bc895b','dcbb8a','f4deae','eaddc0','322f33','45424a','5c5555','9b895e','e0a543','322c30','ffbd53','f9efd9','335663','457888','b79659']
def col(k):return tuple(((int(COLS[k][i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])+(1,)
def v(p):return Vector(p)
def cv(p):return (p[0],-p[2],p[1])
def back(p):return (p[0],p[2],-p[1])
PIV={'body':[None,(0,0,0)],'head':['body',(0,1.88,.65)],'tail':['body',(0,1.50,-.92)],'wingL':['body',(-.56,1.79,.14)],'wingR':['body',(.56,1.79,.14)],'handL':['wingL',(-1.94,1.86,.48)],'handR':['wingR',(1.94,1.86,.48)],'legL':['body',(-.29,.85,.04)],'legR':['body',(.29,.85,.04)]}
parts=[]
def obj(n,b,V,F,C):
    mesh=bpy.data.meshes.new(n);mesh.from_pydata([cv(p) for p in V],[],F);mesh.update()
    o=bpy.data.objects.new(n,mesh);coll.objects.link(o);o.parent=rig;o['bone']=b
    mesh.materials.append(paint); mesh.color_attributes.new(name='Tintas',type='BYTE_COLOR',domain='POINT')
    mesh.attributes.new(name='ink',type='INT',domain='POINT');mesh.attributes['ink'].data.foreach_set('value',C)
    mesh.color_attributes['Tintas'].data.foreach_set('color',[f for k in C for f in col(k)])
    for f in mesh.polygons:f.use_smooth=True
    g=o.vertex_groups.new(name=b);g.add(list(range(len(V))),1,'REPLACE')
    mod=o.modifiers.new('Armadura','ARMATURE');mod.object=rig;parts.append(o)
def loft(n,b,R,k,nseg=12):
    centers=[v(r[:3]) for r in R];V=[];F=[];C=[]
    for j,rr in enumerate(R):
        t=(centers[min(j+1,len(R)-1)]-centers[max(0,j-1)]).normalized();x=v((1,0,0)) if abs(t.x)<.93 else v((0,1,0));x=(x-t*x.dot(t)).normalized();y=t.cross(x)
        for i in range(nseg):
            a=math.tau*i/nseg;V.append(centers[j]+x*(rr[3]*math.cos(a))+y*(rr[4]*math.sin(a)));C.append(k(j/len(R),a) if callable(k) else k)
    for j in range(len(R)-1):
        for i in range(nseg):
            a=j*nseg+i;bb=j*nseg+(i+1)%nseg;F.extend([(a,bb,bb+nseg),(a,bb+nseg,a+nseg)])
    for j in range(1,nseg-1):F.extend([(0,j+1,j),(-nseg,-nseg+j,-nseg+j+1)])
    # Blender expects positive indices, unlike Python lists.
    obj(n,b,V,[tuple(i%len(V) for i in t) for t in F],C)
def ell(n,b,p,r,k):
    R=[]
    for j in range(11):
        a=-math.pi/2+j*math.pi/10; rr=max(.002,math.cos(a))
        R.append((p[0],p[1],p[2]+r[2]*math.sin(a),r[0]*rr,r[1]*rr))
    loft(n,b,R,k)
def feather(n,b,root,tip,w,normal,pig,edge=None,arc=.07):
    # Overlapping, tapered, cambered vanes; contrasting, raised rachis.
    o=v(root);end=v(tip);d=end-o;nn=v(normal).normalized();side=d.cross(nn).normalized();nn=side.cross(d).normalized();V=[];F=[];C=[]
    for j,(t,r) in enumerate([(0,.035),(.15,.60),(.4,1),(.7,.86),(.9,.48),(1,.016)]):
        c=o+d*t+nn*(arc*math.sin(math.pi*t))
        for u in [-1,-.13,0,.13,1]:
            V.append(c+side*(u*r*w)+nn*((1-abs(u))*.035*r-abs(u)*r*w*.20));C.append((edge if edge is not None else pig) if (u==0 and j<4) else pig)
    for j in range(5):
        for i in range(4):
            a=j*5+i;F.extend([(a,a+1,a+6),(a,a+6,a+5)])
    a,bb,c=[V[i] for i in F[0]]
    if (bb-a).cross(c-a).dot(nn)<0:F=[t[::-1] for t in F]
    obj(n,b,V,F,C)
def build():
    global paint,rig,coll
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.world=bpy.data.worlds.new('Crepúsculo');sc.world.color=(.16,.17,.19)
    coll=bpy.data.collections.new('01 • Águia do Poente');sc.collection.children.link(coll)
    ad=bpy.data.armatures.new('Ossos');rig=bpy.data.objects.new('Esqueleto',ad);coll.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
    for name,(parent,p) in PIV.items():
        a=ad.edit_bones.new(name);a.head=cv(p);a.tail=a.head+v((0,-.24,.06))
        if parent:a.parent=ad.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT');rig.select_set(False);ad.display_type='STICK'
    paint=bpy.data.materials.new('Pigmentos do poente');paint.use_nodes=True;n=paint.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Tintas';bs=paint.node_tree.nodes.get('Principled BSDF');paint.node_tree.links.new(n.outputs['Color'],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.77
    loft('Tronco e peito','body',[(0,1.46,-1.38,.08,.10),(0,1.51,-1.09,.34,.27),(0,1.52,-.69,.52,.42),(0,1.50,-.16,.57,.56),(0,1.53,.28,.58,.63),(0,1.63,.62,.48,.59),(0,1.87,.73,.35,.43),(0,2.06,.73,.31,.29)],lambda t,a:3 if math.sin(a)<-.25 else 1,16)
    loft('Cabeça creme','head',[(0,2.10,.37,.09,.19),(0,2.17,.53,.30,.29),(0,2.20,.73,.38,.37),(0,2.24,.89,.37,.33),(0,2.22,1.08,.32,.255),(0,2.17,1.23,.22,.17)],7,16)
    # Keratin beak hooks downward and overlaps the shorter lower mandible.
    loft('Mandíbula','head',[(0,2.10,1.04,.21,.085),(0,2.08,1.27,.19,.08),(0,2.08,1.45,.13,.052),(0,2.10,1.55,.025,.018)],11,12)
    loft('Bico curvo','head',[(0,2.20,1.03,.20,.14),(0,2.22,1.22,.22,.13),(0,2.20,1.42,.16,.12),(0,2.14,1.54,.089,.083),(0,2.045,1.575,.044,.054),(0,1.97,1.55,.005,.005)],lambda t,a:12 if t<.25 else 13,12)
    for i in range(-4,5):
        feather('Leme %02d'%(i+4),'tail',(i*.047,1.53-abs(i)*.007,-.82),(i*.19,1.28+abs(i)*.025,-2.48+abs(i)*.065),.156,(0,1,0),9 if i%2 else 8,11)
    for sign in [-1,1]:
        s='L' if sign<0 else 'R';sg=lambda x:sign*x
        for i in range(5):
            feather('Nuca '+s+str(i),'head',(sg(.14+i*.041),2.43-i*.028,.77),(sg(.18+i*.064),2.30-i*.052,.20+i*.012),.082,(sg(.45),.88,0),7 if i%2 else 6,5)
            feather('Colar '+s+str(i),'body',(sg(.13+i*.074),2.08-i*.055,.82-i*.045),(sg(.18+i*.075),1.69-i*.085,.83-i*.052),.105,(sg(.8),.14,.62),5 if i%2 else 4,6)
        ell('Órbita '+s,'head',(sg(.30),2.27,1.035),(.071,.097,.132),8);ell('Íris '+s,'head',(sg(.347),2.27,1.063),(.058,.069,.09),14)
        ell('Pupila '+s,'head',(sg(.388),2.269,1.085),(.024,.044,.042),13);ell('Luz '+s,'head',(sg(.407),2.289,1.099),(.011,.014,.013),15)
        loft('Supercílio '+s,'head',[(sg(.18),2.30,1.23,.025,.033),(sg(.27),2.35,1.14,.078,.052),(sg(.335),2.38,.99,.10,.064),(sg(.32),2.41,.76,.05,.04)],6)
        ell('Narina '+s,'head',(sg(.184),2.24,1.261),(.025,.028,.044),13)
        # Contour feathers on breast and shoulder, not scales.
        for j in range(4):
            for k in range(3):
                x=.20+.12*k;y=1.87-.14*j;z=.70-.095*k
                feather('Peitoral '+s+str(j)+str(k),'body',(sg(x),y,z),(sg(x+.07),y-.29,z+.03),.088,(sg(.55),-.12,.82),[3,4,2][(j+k)%3],5,arc=.035)
        wb='wing'+s;hb='hand'+s
        # Leading edge and muscle taper from scapula to carpus. Radii are local.
        loft('Braço alar '+s,wb,[(sg(.41),1.80,.23,.21,.22),(sg(.77),1.90,.18,.26,.25),(sg(1.13),1.89,.09,.22,.20),(sg(1.47),1.81,.16,.17,.16),(sg(1.78),1.84,.33,.11,.12),(sg(2.00),1.88,.48,.073,.08)],1,12)
        # Dense secondaries curl behind the arm into a continuous trailing edge.
        for j in range(10):
            t=j/9;x=.48+1.34*t; z=.17+.23*t;endz=-.99+.25*t
            feather('Rêmige secundária '+s+'%02d'%j,wb,(sg(x),1.83+.035*t,z),(sg(x+.37+.29*t),1.54+.05*t,endz),.197,(0,1,0),[2,3,1][j%3],4)
        for j in range(10):
            t=j/9;x=.43+1.42*t;z=.20+.23*t
            feather('Cobertura média '+s+str(j),wb,(sg(x),1.94,z),(sg(x+.36),1.85,-.47+.14*t),.144,(0,1,0),[3,2,4][j%3],4)
        for j in range(8):
            t=j/7;x=.46+1.30*t
            feather('Cobertura superior '+s+str(j),wb,(sg(x),1.956,.25+.14*t),(sg(x+.26),1.94,-.16+.13*t),.176,(0,1,0),3,4,arc=.04)
        # Fingered wingtips sweep from a single wrist, overlapping at the base
        # and individually separated at their dark ends: unmistakable raptor.
        for j in range(9):
            t=j/8;rootx=1.46+.51*t;tipx=2.23+1.76*math.sin(t*math.pi*.51);tipz=-1.06+.93*t+.26*t*t
            feather('Rêmige primária '+s+str(j),hb,(sg(rootx),1.84+.06*t,.18+.25*t),(sg(tipx),1.46+.61*t,tipz),.202-.043*t,(0,1,0),8 if j%2 else 9,10,arc=.13)
        for j in range(7):
            t=j/6;feather('Painel carpal '+s+str(j),hb,(sg(1.65+.31*t),1.94,.27+.17*t),(sg(2.01+1.06*t),1.88+.04*t,-.51+.51*t),.14,(0,1,0),[3,4,2][j%3],5)
        feather('Álula '+s,hb,(sg(1.70),1.95,.32),(sg(2.42),2.02,.72),.112,(0,1,0),9,4)
        leg='leg'+s;x=.275
        ell('Calção '+s,leg,(sg(x),1.04,.06),(.225,.35,.23),2)
        loft('Tarso '+s,leg,[(sg(x),.98,.06,.14,.13),(sg(x+.045),.69,.11,.10,.11),(sg(x+.08),.4,.10,.07,.08),(sg(x+.09),.18,.18,.085,.085)],12)
        for j in [-1,0,1,2]:
            dx=(j*.12 if j<2 else 0);z=.53 if j<2 else -.08
            P0=(sg(x+.09),.16,.18);P1=(sg(x+.09+dx),.105,z);P2=(sg(x+.09+dx*1.26),.075,z+(.09 if j<2 else -.07));P3=(P2[0],.012,P2[2]+(.057 if j<2 else -.04))
            loft('Dedo '+s+str(j),leg,[(*P0,.065,.055),(*P1,.047,.047),(*P2,.027,.030)],12,8)
            loft('Garra '+s+str(j),leg,[(*P1,.043,.05),(*P2,.032,.043),(*P3,.003,.003)],13,8)
    # The mantle covers the raw shoulder while the copper scallops and dark tail
    # coverts stay legible in the rider's rear camera.
    for sx in [-1,1]:
        wing='wingL' if sx<0 else 'wingR'
        for j in range(6):
            t=j/5
            feather('Manto '+wing+str(j),wing,(sx*(.40+.14*t),1.96,.28+.06*t),(sx*(.61+.69*t),1.94,-.71+.29*t),.152,(0,1,0),2 if j%2 else 3,4,arc=.10)
        for j in range(4):
            t=j/3
            feather('Cauda - coberturas '+str(sx)+str(j),'tail',(sx*(.06+.09*t),1.91,-.69),(sx*(.16+.38*t),1.56,-1.67+.13*t),.15,(0,1,0),1 if j%2 else 2,3,arc=.05)
    # Sample the actual convex surface carrying the breast plumes, so neither
    # roots nor tips hang in mid-air or vanish in the rounded body.
    breast=parts[0]
    bpy.context.view_layer.update()
    def front(obj,x,y):
        ok,p,n,_=obj.ray_cast(Vector(cv((x,y,4))),Vector(cv((0,0,-1))))
        return v(back(p)) if ok else None
    for row in range(6):
        yy=1.98-row*.12
        for j in range(-3,4):
            xx=j*.102+(.035 if row%2 else -.022)
            a=front(breast,xx,yy);b=front(breast,xx*1.16,yy-.22)
            if a is None or b is None:continue
            feather('Babador %d.%d'%(row,j),'body',a+v((0,0,.017)),b+v((0,0,.036)),.076,(xx*.8,.1,1),
                    [6,5,4,3,3,2][row],5 if row>1 else 7,arc=.027)
    for sx in [-1,1]:
        for j in range(3):
            feather('Face marfim %d.%d'%(sx,j),'head',(sx*(.26+j*.024),2.22-j*.042,.95-j*.055),
                    (sx*(.37+j*.026),2.11-j*.061,.49-j*.063),.115,(sx,.18,.18),7 if j!=1 else 5,6,arc=.035)
    ell('Sela / manta de viagem','body',(0,1.98,-.21),(.49,.18,.60),16)
    ell('Sela / assento de couro','body',(0,2.095,-.19),(.35,.105,.40),1)
    for s in [-1,1]:
        loft('Arreio '+str(s),'body',[(s*.07,2.11,.14,.05,.05),(s*.38,2.05,.13,.07,.05),(s*.53,1.83,.13,.06,.045),(s*.58,1.54,.12,.055,.04),(s*.55,1.33,.13,.05,.04)],1,8)
        ell('Fivela '+str(s),'body',(s*.55,1.75,.13),(.027,.095,.105),18)
    return rig
def pack(fmt,items):return base64.b64encode(struct.pack('<%d%s'%(len(items),fmt),*items)).decode()
def export():
    V=[];C=[];I=[];J=[];names=list(PIV)
    for o in sorted(parts,key=lambda o:o.name):
        m=o.data;m.calc_loop_triangles();offset=len(C)
        for p in m.vertices:
            V.extend(round(a*4096) for a in back(p.co));C.append(m.attributes['ink'].data[p.index].value);J.append(names.index(o['bone']))
        for tri in m.loop_triangles:I.extend(offset+i for i in tri.vertices)
    out={'p':pack('h',V),'i':pack('H',I),'c':pack('B',C),'j':pack('B',J),'bones':[[n, names.index(pa) if pa else -1,*p] for n,(pa,p) in PIV.items()],'colors':COLS}
    (ROOT/'src/render/three/assets/flight/EagleMesh.js').write_text('// Generated from art/aguia/build.py; indexed Blender mesh.\nexport default '+json.dumps(out,separators=(',',':'))+';\n')
    print('EAGLE',len(C),'vertices',len(I)//3,'triangles')
def studio():
    sc=bpy.context.scene
    def aim(o,pt):o.rotation_euler=(v(pt)-o.location).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.cameras.new('Ficha');o=bpy.data.objects.new('Ficha',cam);sc.collection.objects.link(o);o.location=(4.40,-7.2,7.8);cam.type='ORTHO';cam.ortho_scale=8.7;aim(o,(0,0,1.3));sc.camera=o
    for name,pt,energy,size,col in [('Sol',(-4,-7,8),1250,6,(1,.83,.62)),('Céu',(4,-3,7),830,5,(.77,.86,1)),('Auréola',(1,5,7),1650,5,(1,.75,.42))]:
        l=bpy.data.lights.new(name,'AREA');l.energy=energy;l.color=col;l.size=size;o=bpy.data.objects.new(name,l);sc.collection.objects.link(o);o.location=pt;aim(o,(0,0,1))
    bpy.ops.mesh.primitive_plane_add(size=300,location=(0,0,-.015));floor=bpy.context.object;m=bpy.data.materials.new('Argila');m.diffuse_color=(*(.135,.144,.13),1);floor.data.materials.append(m)
    sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.render.resolution_x=1180;sc.render.resolution_y=720;sc.render.resolution_percentage=100
    for a in bpy.context.screen.areas:
        if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA';a.spaces.active.overlay.show_overlays=False
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--render');ap.add_argument('--from-blend',action='store_true');a=ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if a.from_blend:parts[:]=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.get('bone') in PIV]
    else:
        build();studio();bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(DIR/'Aguia-do-Poente.blend'),compress=True)
    export()
    if a.render:bpy.context.scene.render.filepath=str(Path(a.render).resolve());bpy.ops.render.render(write_still=True)

