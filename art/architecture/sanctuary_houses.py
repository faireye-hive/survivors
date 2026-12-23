"""Original Blender game architecture. Run in Blender background mode, arguments after --.
Coordinates in the modelling helpers are metres, +Y up, +Z towards the street;
the authored, editable Blender scene is Z-up. The game's mesh is extracted from the
same Blender datablocks, not a second reconstruction. No third-party assets.
"""
import argparse, base64, json, math, random, struct, sys
from collections import defaultdict
from pathlib import Path
import bpy
from mathutils import Vector
from mathutils.geometry import normal

parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, required=True)
parser.add_argument('--blend', type=Path)
parser.add_argument('--from-blend',type=Path,help='Bake edited geometry from a saved atelier instead of rebuilding it')
parser.add_argument('--render', type=Path)
args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
colors = {
    'plaster':'ead5a1','biscuit':'d2ac7d','lime':'f4dfae','stone':'847e70','stoneLight':'b4a68e','stoneWarm':'ae967a',
    'shadow':'454347','oak':'885c3e','oakLight':'b78b56','darkWood':'654533','heartwood':'9e7250',
    'door':'356f6d','doorLight':'50857c','iron':'494c4a','gold':'deae60','glass':'ffe3a0',
    'roofBase':'3c5260','roofA':'587580','roofB':'66858d','roofC':'496976','roofD':'759097',
    'edge':'ba9271','shutter':'6c8770','leaf':'658865','leafDark':'466b54','bloom':'ce915a','soot':'534c48'
}
def lin(c):
    v = int(c,16)/255
    return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
materials={}
for k,h in colors.items():
    m=bpy.data.materials.new(k); m.diffuse_color=(*[lin(h[i:i+2]) for i in (0,2,4)],1)
    materials[k]=m
def conv(v): return (v[0],-v[2],v[1])
def game(v): return (v.x,v.z,-v.y)
def vmean(pts): return sum((Vector(p) for p in pts),Vector())/len(pts)

class Maker:
    def __init__(self,name):
        self.name=name; self.data=defaultdict(list); self.group='01 Masonry'
        self.coll=bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(self.coll)
    def face(self,pts,color,point):
        pts=list(map(Vector,pts))
        if normal(pts).dot(Vector(point)) < 0: pts.reverse()
        self.data[self.group].append((tuple(map(tuple,pts)),color))
    def solid(self,loops,col):
        pts=[p for loop in loops for p in loop]; ctr=vmean(pts)
        a,b=loops
        for p in [a,b]+[[a[i],a[(i+1)%len(a)],b[(i+1)%len(a)],b[i]] for i in range(len(a))]:
            self.face(p,col,vmean(p)-ctr)
    def box(self,x,y,z,w,h,d,c):
        a=[(x-w/2,y-h/2,z-d/2),(x+w/2,y-h/2,z-d/2),(x+w/2,y-h/2,z+d/2),(x-w/2,y-h/2,z+d/2)]
        self.solid([a,[(xx,yy+h,zz) for xx,yy,zz in a]],c)
    def relief(self,pts,z,t,col):
        self.solid([[(x,y,z) for x,y in pts],[(x,y,z+t) for x,y in pts]],col)
    def inset(self,pts,z,color):
        # Coloured insert bounded by a projecting outer frame, seen only from front.
        self.face([(x,y,z) for x,y in pts],color,(0,0,1))
    def bar(self,a,b,w,dep,color):
        a,b=Vector(a),Vector(b); axis=(b-a).normalized()
        # Separate normal/tangent frames keep all front timber braces against the wall.
        ref=Vector((0,0,1)) if abs(axis.z)<.96 else Vector((1,0,0))
        u=axis.cross(ref).normalized()*w/2; v=axis.cross(u).normalized()*dep/2
        self.solid([[tuple(p+i*u+j*v) for i,j in [(1,1),(-1,1),(-1,-1),(1,-1)]] for p in (a,b)],color)
    def finish(self):
        objects=[]
        for name,faces in self.data.items():
            ids={}; polys=[]; slots={}
            for pts,c in faces:
                face=[]
                for p in pts:
                    k=tuple(round(t,5) for t in conv(p))
                    if k not in ids: ids[k]=len(ids)
                    face.append(ids[k])
                polys.append(face)
                if c not in slots: slots[c]=len(slots)
            me=bpy.data.meshes.new(name); me.from_pydata(list(ids.keys()),[],polys); me.update()
            for c in slots: me.materials.append(materials[c])
            for f,(_,c) in zip(me.polygons,faces): f.material_index=slots[c]
            ob=bpy.data.objects.new(name,me); self.coll.objects.link(ob); objects.append(ob)
        return objects

def arch(x,y,w,h):
    r=w/2; shaft=h-r
    return [(x-r,y),(x+r,y)]+[(x+r*math.cos(i*math.pi/8),y+shaft+r*math.sin(i*math.pi/8)) for i in range(9)]

def archway(m,x,z,school=False):
    m.group='04 Entry • stone voussoirs and patinated oak'
    w=1.04 if not school else 1.14; h=2.18 if not school else 2.25
    m.relief(arch(x,.035,w+.13,h+.085),z,.08,'shadow')
    m.inset(arch(x,.045,w,h),z+.115,'door')
    for i in range(1,6):
        dx=(i/6-.5)*w
        top=.045+h-w/2+math.sqrt((w/2)**2-dx*dx)
        m.box(x+dx,(.08+top)/2,z+.118,.013,top-.08,.012,'doorLight')
    r=w*.5+.026; center=.045+h-w*.5
    for i in range(9):
        a0=(i+.05)*math.pi/9; a1=(i+.95)*math.pi/9
        ext=.116+(.045 if i==4 else 0)
        p=[(x+rr*math.cos(a),center+rr*math.sin(a)) for rr,a in [(r,a0),(r+ext,a0),(r+ext,a1),(r,a1)]]
        m.relief(p,z+.057,.111,'stoneLight' if i%3!=1 else 'stoneWarm')
    for side in (-1,1):
        for i in range(4):
            hh=(center-.04)/4
            m.box(x+side*(r+.053),.04+(i+.5)*hh,z+.105,.114,hh-.016,.13,'stoneWarm' if i%3==0 else 'stoneLight')
    for y in [.43,1.21]: m.box(x-w*.24,y,z+.139,w*.45,.04,.026,'iron')
    m.box(x+w*.29,1.00,z+.146,.065,.086,.046,'gold')
    m.box(x,.045,z+.12,w+.22,.09,.25,'stoneLight')

def lancet(m,x,y,z,w=.43,h=.72,shutters=True):
    m.group='05 Windows • leaded glass'
    m.relief(arch(x,y,w+.09,h+.062),z,.062,'darkWood')
    m.inset(arch(x,y+.04,w,h-.045),z+.076,'glass')
    m.box(x,y+h*.53,z+.088,.029,h*.88,.026,'oak')
    for v in (.36,.66): m.box(x,y+h*v,z+.088,w*.99,.032,.025,'oak')
    m.box(x,y-.028,z+.075,w+.18,.076,.20,'stoneLight')
    if shutters:
        for s in [-1,1]:
            xx=x+s*w*.74
            m.box(xx,y+h*.39,z+.06,w*.33,h*.79,.062,'shutter')
            for v in (.20,.54):m.box(xx,y+h*v,z+.10,w*.34,.035,.032,'oakLight')

def roof(m,w,d,eave,rise,seed,cx=0,cz=0,tclr=True,tiles=True):
    # Each overlapping scalloped shingle is one visible polygon, not a cube.
    m.group='03 Curved roofs • staggered slate and copper flashing'
    rng=random.Random(seed); hw=w/2; hd=d/2; end=.052
    def surf(t,z):
        return eave+rise*(1-t)**1.17+end*(abs(z)/hd)**2
    for s in (-1,1):
        for l,r in [(0,.53),(.53,1)]:
            pts=[(cx+s*hw*t,surf(t,z)-.09,cz+z) for t,z in [(l,-hd),(r,-hd),(r,hd),(l,hd)]]
            m.face(pts,'roofBase',(s,1,0))
            # WebGL back-face culling makes a roof without a soffit disappear
            # from first-person street height; model the lower face and cut ends.
            under=[(xx,yy-.057,zz) for xx,yy,zz in pts]
            m.face(under,'darkWood',(-s,-1,0))
            for endz,face_n in ((-hd,-1),(hd,1)):
                edge=[(cx+s*hw*t,surf(t,endz)+.024,cz+endz) for t in (l,r)]
                m.face(edge+[(xx,yy-.17,zz) for xx,yy,zz in reversed(edge)],'oak',(0,0,face_n))
        for z in (hd,-hd):
            p0=(cx,eave+rise+end,cz+z);p1=(cx+s*hw*.53,surf(.53,z),cz+z);p2=(cx+s*hw,eave+end,cz+z)
            m.bar(p0,p1,.095,.105,'edge');m.bar(p1,p2,.09,.105,'edge')
        m.bar((cx+s*hw,eave,cz-hd),(cx+s*hw,eave,cz+hd),.105,.13,'darkWood')
        nr=max(2,round(math.hypot(hw,rise)/(.50 if w>5 else .36))); nc=max(3,round(d/(.54 if w>5 else .40)))
        if not tiles: continue
        for row in range(nr):
            t0=max(0,(row-.09)/nr); t1=(row+1)/nr
            shift=.50 if row%2 else 0
            for k in range(-1,nc):
                a=max(-hd,(-.5+(k+shift)/nc)*d)+.004
                b=min(hd,(-.5+(k+1+shift)/nc)*d)-.004
                if b-a<.04:continue
                tip=.010+rng.random()*.014
                poly=[(t0,a),(t0,b),(t1-.018,b),(min(1.018,t1+tip),(a+b)/2),(t1-.018,a)]
                pts=[(cx+s*hw*t,surf(min(t,1),zz)+.029+.036*(t-t0)/(t1-t0),cz+zz) for t,zz in poly]
                m.face(pts,rng.choices(['roofA','roofB','roofC','roofD'],weights=[5,4,3,1])[0],(s,1,0))
    m.bar((cx,eave+rise+.077,cz-hd-.03),(cx,eave+rise+.077,cz+hd+.03),.105,.12,'edge')

def shell(m,w,d,h,rise):
    m.group='01 Masonry • plaster and dressed fieldstone'
    m.box(0,h/2-.02,0,w,h+.04,d,'plaster')
    m.box(0,.135,0,w+.14,.31,d+.15,'stone')
    rng=random.Random(18)
    for side in (-1,1):
        m.relief([(-w/2,h-.03),(w/2,h-.03),(0,h+rise-.045)],side*d/2-.021,.045,'biscuit')
        for row in range(2):
            n=round(w/.54);step=w/n
            for i in range(n):
                wid=step-.014;xx=i*step-w/2+step/2
                m.box(xx,.048+row*.155,side*(d/2+.081),wid,.14,.050,rng.choice(['stoneLight','stoneWarm','stone']))
    m.group='02 Joinery • oak frames'
    for s in (-1,1):
        for ss in (-1,1): m.box(s*(w/2-.042),h/2,ss*d/2,.145,h,.15,'darkWood')
        m.box(0,h-.053,s*d/2,w+.11,.15,.18,'oak')
        m.box(s*w/2,h-.053,0,.145,.15,d,'oak')
        m.box(s*w/2,h*.48,0,.13,.09,d,'oak')
        m.box(s*w/2,h*.51,0,.14,h,.129,'oak')
        m.bar((s*w/2,.34,-d*.44),(s*w/2,h-.12,-.06),.105,.116,'oak')
        m.bar((s*w/2,.34,d*.44),(s*w/2,h-.12,.06),.105,.116,'oak')
        for t in (-1,1):
            m.bar((t*(w*.49),h,s*(d/2+.025)),(0,h+rise-.017,s*(d/2+.025)),.095,.105,'oak')
        m.box(0,h+rise*.42,s*(d/2+.025),.13,rise*.85,.114,'oak')
        for t in (-1,1):
            m.bar((t*w*.30,h+.03,s*(d/2+.04)),(t*w*.065,h+rise*.69,s*(d/2+.04)),.075,.088,'oakLight')
    m.group='06 Chimney • cut limestone'
    x=-w*.27; z=-d*.24; cy=h+rise*.72
    m.box(x,cy,z,.365,rise*.8+1,.41,'stoneWarm')
    for i in range(3):
        m.box(x,cy+.15+i*.23,z,.388,.052,.434,'stoneLight')
    m.box(x,cy+rise*.4+.50,z,.48,.11,.50,'stoneLight')
    m.box(x,cy+rise*.4+.562,z,.34,.025,.38,'soot')

def cottage():
    m=Maker('Sanctuary cottage'); w,d,h,rise=3.16,2.41,2.44,1.35
    shell(m,w,d,h,rise);roof(m,w+.49,d+.46,h-.04,rise+.14,11)
    z=d/2
    archway(m,0,z+.02)
    for s in (-1,1):lancet(m,s*.99,.72,z+.023,.40,.67)
    lancet(m,0,2.72,z+.039,.34,.48,False)
    # Herb troughs have a dark hollow, sunlit rim and hand-shaped pointed leaves.
    for side in (-1,1):
        x=side*.99
        m.group='07 Courtyard details • herb boxes'
        m.box(x,.56,z+.141,.59,.13,.205,'heartwood')
        m.box(x,.62,z+.15,.62,.045,.23,'oakLight')
        m.box(x,.647,z+.15,.52,.014,.155,'darkWood')
        for j in range(7):
            xx=x-.22+j*.072;ht=.09+.05*math.cos(j)
            lean=.049*math.sin(j*2.47)
            m.inset([(xx-.037,.66),(xx+lean,.66+ht),(xx+.035,.67)],z+.13+.013*(j%4),'leaf' if j%2 else 'leafDark')
            if j in (1,4):
                yy=.70+ht
                m.inset([(xx-.035,yy),(xx,yy+.035),(xx+.035,yy),(xx,yy-.033)],z+.145,'bloom')
    # Narrow leaded side-lights avoid the cross-bracing and the player's doorway.
    for side in (-1,1):
        sx=side*w*.5
        for dz in (-.54,.54):
            m.box(sx+side*.048,1.43,dz,.084,.47,.32,'darkWood')
            m.box(sx+side*.093,1.43,dz,.022,.38,.245,'glass')
            m.box(sx+side*.11,1.43,dz,.025,.038,.26,'oak')
            m.box(sx+side*.11,1.43,dz,.025,.38,.03,'oak')
    m.group='07 Courtyard details • gilded compass'
    # Eight brass inlays outline the front attic compass.
    for k in range(8):
        a=math.pi*k/4;r=.32
        px=.0+math.cos(a)*r;py=2.97+math.sin(a)*r
        if py<2.56: continue
        m.bar((px,py,z+.093),(px+.061*math.cos(a),py+.061*math.sin(a),z+.093),.025,.023,'gold')
    return m

def academy():
    m=Maker('Hall of Maps');w,d,h,rise=5,3.05,2.72,1.03
    shell(m,w,d,h,rise)
    # Broader cross-section and square bell lantern change the skyline of the school.
    roof(m,w+.44,d+.48,h-.035,rise+.17,19)
    z=d/2
    archway(m,0,z+.018,True)
    for s in (-1,1):
        for i in (1,2): lancet(m,s*(.32+.76*i),.82,z+.012,.35,.93,False)
    m.group='08 Bell lantern and gilded wind vane'
    y=h+rise-.06;cz=-.60
    m.box(0,y+.12,cz,.82,.29,.81,'oak')
    for s in (-1,1):
        for t in (-1,1):m.box(s*.31,y+.46,cz+t*.29,.085,.58,.092,'darkWood')
    m.box(0,y+.71,cz,.76,.10,.74,'gold')
    # Silhouette of the bell remains visible between the open uprights.
    def ring(rad,yy,cz,n=8): return [(math.cos(i*math.tau/n)*rad,yy,cz+math.sin(i*math.tau/n)*rad) for i in range(n)]
    m.solid([ring(.22,y+.31,cz),ring(.116,y+.57,cz)],'gold')
    m.solid([ring(.50,y+.77,cz,4),ring(.05,y+1.18,cz,4)],'roofC')
    m.box(0,y+1.32,cz,.029,.32,.032,'gold')
    m.relief([(0,y+1.45),(.27,y+1.38),(0,y+1.30)],cz,.021,'gold')
    m.group='09 Cartographers guild • gilded open book'
    for s in (-1,1):
        p=[(0,2.54),(s*.29,2.63),(s*.29,2.82),(0,2.75)]
        m.relief(p,z+.10,.045,'darkWood')
        m.relief([(xx*.81,2.68+(yy-2.68)*.73) for xx,yy in p],z+.147,.025,'gold')
    return m

def pack(fmt,seq):return base64.b64encode(struct.pack('<'+str(len(seq))+fmt,*seq)).decode()
def export(objects,kind,display_offset=None):
    w,d,h=(3.16,2.41,2.44) if kind=="cottage" else (5,3.05,2.72)
    pmap={};faces=[];indices=[];pal=list(colors)
    for ob in sorted(objects,key=lambda ob:ob.name):
        if ob.type!='MESH': continue
        me=ob.data;me.calc_loop_triangles()
        def coord(i):
            v=me.vertices[i].co
            if display_offset is not None:
                v=ob.matrix_world @ v; v.x-=display_offset
            return tuple(round(a*1000) for a in game(v))
        for tri in me.loop_triangles:
            p=[coord(j) for j in tri.vertices]
            # Cull surfaces strictly inside the opaque plaster volume and horizontal
            # undersides close to the base, but never remove an exterior wall.
            if all(abs(x)<w*500-.1 and abs(z)<d*500-.1 and 0<y<(h-.02)*1000-.1 for x,y,z in p): continue
            if all(y<=0 for _,y,_ in p): continue
            if ob.name.startswith(("04","05","09")) and all(z>=d*500 for _,_,z in p):
                # Relief work is solid in Blender. Its back cap is hidden against
                # the facade; the side walls/lintel still give it depth in-game.
                v0,v1,v2=map(Vector,p)
                if (v1-v0).cross(v2-v0).normalized().z < -.995: continue
            if (Vector(p[1])-Vector(p[0])).cross(Vector(p[2])-Vector(p[0])).length_squared<1: continue
            for q in p:
                if q not in pmap:pmap[q]=len(pmap)
                indices.append(pmap[q])
            faces.append(pal.index(me.materials[tri.material_index].name))
    return {'points':pack('h',[n for p in pmap for n in p]),'faces':pack('H',indices),'paint':pack('B',faces),'triangles':len(faces)}

def write_runtime(houses):
    out={'colors':colors,'models':houses}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text('// Generated in Blender by art/architecture/sanctuary_houses.py.\nexport default '+json.dumps(out,separators=(',',':'))+';\n')
    print('Architecture:',{k:v['triangles'] for k,v in houses.items()})

pieces=[('cottage','Sanctuary cottage',cottage,-3.05),('academy','Hall of Maps',academy,2.55)]
houses={}
if args.from_blend:
    bpy.ops.wm.open_mainfile(filepath=str(args.from_blend.resolve()))
    for name,collection,_,offset in pieces:
        houses[name]=export(bpy.data.collections[collection].all_objects,name,offset)
    write_runtime(houses)
    sys.exit(0)
for name,_,fac,offset in pieces:
    obj=fac().finish()
    for o in obj:o.location.x=offset
    bpy.context.view_layer.update()
    houses[name]=export(obj,name,offset)
write_runtime(houses)
# The studio background is not part of either runtime mesh.
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=28;scene.cycles.use_denoising=False
scene.world=bpy.data.worlds.new('Linen daylight'); scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.68,.78,.87,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.65
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.03));base=bpy.context.object;base.name='Studio backdrop (not exported)'
bg=bpy.data.materials.new('Storm blue');bg.diffuse_color=(.095,.14,.145,1);base.data.materials.append(bg)
def area(name,loc,energy,size,color):
    l=bpy.data.lights.new(name,'AREA');l.energy=energy;l.shape='DISK';l.size=size;l.color=color
    ob=bpy.data.objects.new(name,l);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,2))-ob.location).to_track_quat('-Z','Y').to_euler()
area('Sun through clouds',(-5,-7,9),1100,7,(1,.83,.68));area('Sky rim',(4,4,7),1450,5,(.73,.88,1))
bpy.ops.object.camera_add(location=(6,-15,8));cam=bpy.context.object;scene.camera=cam
cam.rotation_euler=(Vector((0,0,1.82))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=12.7
scene.view_settings.view_transform='AgX'
scene.render.resolution_x=1300;scene.render.resolution_y=800;scene.render.resolution_percentage=100
if args.blend: args.blend.parent.mkdir(parents=True,exist_ok=True);bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()),compress=True)
if args.render: args.render.parent.mkdir(parents=True,exist_ok=True);scene.render.filepath=str(args.render.resolve());bpy.ops.render.render(write_still=True)
