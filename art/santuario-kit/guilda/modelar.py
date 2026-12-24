"""Guilda jogável do Novo Santuário. Blender 4.3+.
blender -b -t 4 -P art/santuario-kit/guilda/modelar.py -- --source art/santuario-kit/sobrado/Sobrado-Santuario.blend --out art/santuario-kit/guilda --glb public/models/santuario/guilda.glb
Substitui somente a mobília do módulo original; fundação, paredes, porta, escada,
guarda-corpos, jardim e telhado conservados. Eixos Blender X=leste,Y=norte,Z=cota.
"""
import bpy, math, random, json, argparse, sys, base64
from pathlib import Path
from mathutils import Vector
from math import pi,sin,cos
from collections import deque
parser=argparse.ArgumentParser()
here=Path(__file__).resolve().parent
parser.add_argument('--source',type=Path,default=here.parent/'sobrado'/'Sobrado-Santuario.blend')
parser.add_argument('--out',type=Path,default=here)
parser.add_argument('--glb',type=Path,default=here/'guilda.glb')
parser.add_argument('--no-render',action='store_true')
a=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT=a.out.resolve();OUT.mkdir(parents=True,exist_ok=True);a.glb.resolve().parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(a.source.resolve()))
sc=bpy.context.scene
random.seed(810)
def coll(prefix):return next(c for c in sc.collection.children if c.name.startswith(prefix))
BASE,FRONT,WALL,ROOF,INT,STAIR,FURN,UP,GARDEN,HUMAN,STUDIO=(coll(f'{i:02} ') for i in range(1,12))
for c in (FURN,UP,HUMAN):
    for o in list(c.objects):bpy.data.objects.remove(o,do_unlink=True)
FURN.name='07 Guilda • habitação inferior';UP.name='08 Guilda • arquivo e cartografia';EXT=bpy.data.collections.new('12 Guilda • heráldica exterior');sc.collection.children.link(EXT)
def mat(name,hexcol,metal=0,rough=.8):
    hs=hexcol.lstrip('#');rgb=tuple(int(hs[i:i+2],16)/255 for i in (0,2,4));rgb=tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in rgb)
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    return m
wood=mat('Guilda • carvalho mel','#976639');trim=mat('Guilda • carvalho escuro','#553b27');deep=mat('Guilda • nogueira','#47311f');teal=mat('Guilda • verde pinho','#245b4a');teal2=mat('Guilda • verde mineral','#437b6b');gold=mat('Guilda • latão envelhecido','#d2a45c',.4,.6);paper=mat('Guilda • pergaminho','#e3d2a7');ink=mat('Guilda • tinta','#36463c');red=mat('Guilda • lacre','#a44a39');stone=mat('Guilda • pedra','#b8a183');blue=mat('Guilda • mar','#678e9c');green=mat('Guilda • bosque','#74926b');ivory=mat('Guilda • marfim','#e5dbc0');glass=mat('Guilda • âmbar','#d99442',0,.4);plaster=mat('Guilda • cortiça','#ae8150')
bookmats=[teal,red,gold,blue,deep,green]
cache={}
def mesh(name,verts,faces,m,c):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();me.materials.append(m);o=bpy.data.objects.new(name,me);c.objects.link(o);return o
def box(name,loc,dim,m,c,rot=(0,0,0),b=.014):
    d=tuple(round(float(v),5) for v in dim);b=min(b,min(d)*.18);key=(d,m.name,b)
    if key not in cache:
        x,y,z=(v/2 for v in d);rings=[]
        for zz,q in ((-z,b*.6),(-z+b,0),(z-b,0),(z,b*.6)):
            a=x-q;h=y-q;k=max(.001,b-q)
            rings.extend([(a-k,h,zz),(-a+k,h,zz),(-a,h-k,zz),(-a,-h+k,zz),(-a+k,-h,zz),(a-k,-h,zz),(a,-h+k,zz),(a,h-k,zz)])
        faces=[tuple(reversed(range(8))),tuple(range(24,32))]
        for j in range(3):
            for i in range(8):faces.append((j*8+i,j*8+(i+1)%8,(j+1)*8+(i+1)%8,(j+1)*8+i))
        me=bpy.data.meshes.new(name);me.from_pydata(rings,[],faces);me.update();me.materials.append(m);cache[key]=me
    ob=bpy.data.objects.new(name,cache[key]);c.objects.link(ob);ob.location=loc;ob.rotation_euler=rot;return ob
def cylinder(name,p,r,h,m,c,n=12,rot=(0,0,0),r2=None):
    rr=r if r2 is None else r2
    vs=[(q*cos(i*2*pi/n),q*sin(i*2*pi/n),z) for q,z in ((r,-h/2),(rr,h/2)) for i in range(n)]
    fs=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    o=mesh(name,vs,fs,m,c);o.location=p;o.rotation_euler=rot;return o
def beam(name,p,q,w,d,m,c):
    v=Vector(q)-Vector(p);ob=box(name,(Vector(p)+Vector(q))/2,(w,d,v.length),m,c);ob.rotation_mode='QUATERNION';ob.rotation_quaternion=v.to_track_quat('Z','Y');return ob
def text(name,s,loc,size,m,c,maxw=None):
    cu=bpy.data.curves.new(name,'FONT');cu.body=s;cu.align_x='CENTER';cu.align_y='CENTER';cu.size=size;cu.extrude=.002;cu.resolution_u=5
    o=bpy.data.objects.new(name,cu);c.objects.link(o);o.location=loc;o.rotation_euler=(pi/2,0,0);cu.materials.append(m)
    bpy.context.view_layer.update()
    if maxw and o.dimensions.x>maxw:o.scale*=maxw/o.dimensions.x
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');return bpy.context.object
def rose(x,y,z,r,c,vertical=True):
    # 8-point cardinal rose layered on a thin octagonal brass medallion.
    if vertical:
        cylinder('Medalhão latão',(x,y,z),r*1.04,.021,gold,c,12,(pi/2,0,0))
        cylinder('Campo jade',(x,y-.018,z),r*.91,.019,teal,c,12,(pi/2,0,0))
    else:
        cylinder('Medalhão latão',(x,y,z),r*1.04,.013,gold,c,16)
        cylinder('Campo jade',(x,y,z+.012),r*.91,.013,teal,c,16)
    for i in range(8):
        a=i*pi/4;rr=r*(.78 if i%2==0 else .52)
        d=Vector((cos(a),sin(a)));q=Vector((-sin(a),cos(a)))
        pts=[d*rr,q*r*.114,Vector((0,0)), -q*r*.114]
        if vertical:
            vs=[(x+p.x,y-.032,z+p.y) for p in pts]
        else:vs=[(x+p.x,y+p.y,z+.024) for p in pts]
        mesh('Agulha rosa dos ventos',vs,[(0,1,2),(0,2,3)],ivory if i%2==0 else gold,c)
def rug(x,y,w,d,z,c,medal=True):
    box('Tapete jade',(x,y,z+.047),(w,d,.018),teal,c,b=.004)
    for sg in (-1,1):
        box('Friso dourado',(x+sg*(w/2-.058),y,z+.057),(.027,d-.09,.01),gold,c,b=.003)
        box('Friso dourado',(x,y+sg*(d/2-.058),z+.057),(w-.09,.027,.01),gold,c,b=.003)
    if medal:rose(x,y,z+.070,min(w,d)*.24,c,False)
def stool(x,y,z,c):
    for dx in (-.16,.16):
        for dy in (-.15,.15):box('Pé de banco',(x+dx,y+dy,z+.22),(.08,.08,.44),trim,c)
    box('Assento estofado',(x,y,z+.46),(.46,.44,.11),teal2,c)
def books(x,y,z,c,n=7):
    for i in range(n):
        h=random.uniform(.15,.30);w=random.uniform(.05,.11)
        box('Volume de registro',(x+i*.13,y,z+h/2),(w,.24,h),random.choice(bookmats),c,b=.004)
        box('Lombo dourado',(x+i*.13,y-.13,z+h*.68),(w*.72,.012,.016),gold,c,b=.002)
def shelf(x,y,z,c,w=1.70):
    box('Fundo de arquivo',(x,y,z+1.06),(w,.11,2.07),deep,c)
    for sg in (-1,1):box('Montante de estante',(x+sg*(w/2-.055),y-.17,z+1.06),(.11,.45,2.07),trim,c)
    for h in (.18,.63,1.10,1.58,2.06):
        box('Prateleira de arquivo',(x,y-.18,z+h),(w-.07,.48,.071),wood,c)
        if h<1.8:books(x-w/2+.16,y-.21,z+h+.033,c,max(4,min(12,int((w-.28)/.13))))
def chest(x,y,z,c,w=.82):
    box('Baú de expedição',(x,y,z+.28),(w,.56,.51),wood,c)
    box('Tampa',(x,y,z+.565),(w+.04,.59,.11),trim,c)
    for sg in (-1,1):
        box('Cinta de latão',(x+sg*w*.33,y-.29,z+.30),(.065,.02,.51),gold,c)
        box('Cinta superior',(x+sg*w*.33,y,z+.628),(.065,.58,.016),gold,c)
    box('Fecho',(x,y-.31,z+.48),(.15,.04,.16),gold,c)
def table(x,y,w,d,z,c,h=.82):
    box('Tampo de trabalho',(x,y,z+h),(w,d,.10),wood,c)
    for dx in (-1,1):
        for dy in (-1,1):box('Pé torneado',(x+dx*(w/2-.15),y+dy*(d/2-.13),z+h*.45),(.13,.13,h-.06),trim,c)
    box('Travessa',(x,y,z+.28),(w-.21,.14,.10),trim,c)
def ledger(x,y,z,c):
    box('Capa livro de missões',(x,y,z),(.39,.29,.055),deep,c)
    for sg in (-1,1):
        box('Páginas livro aberto',(x+sg*.092,y,z+.041),(.17,.27,.034),paper,c,(0,sg*.055,0),b=.004)
        for i in range(3):box('Linhas do registro',(x+sg*.09,y-.070+i*.065,z+.061),(.11,.009,.004),ink,c,b=.001)
def scroll(x,y,z,c):
    cylinder('Pergaminho enrolado',(x,y,z),.065,.37,paper,c,10,(0,pi/2,0))
    cylinder('Fita do pergaminho',(x,y,z),.069,.045,red,c,10,(0,pi/2,0))
def lantern(x,y,z,c):
    box('Lanterna base',(x,y,z+.044),(.21,.21,.087),trim,c)
    box('Lanterna âmbar',(x,y,z+.205),(.15,.15,.24),glass,c)
    for dx in (-1,1):
        for dy in (-1,1):box('Haste lanterna',(x+dx*.091,y+dy*.091,z+.206),(.022,.022,.30),gold,c)
    box('Lanterna tampa',(x,y,z+.36),(.23,.23,.06),trim,c)
def framed_heading(label,x,y,z,w,c):
    box('Cabeçalho de madeira',(x,y,z),(w,.065,.28),trim,c);text('Título '+label,label,(x,y-.041,z),.135,ivory,c,w-.09)
# Ground: clear entry hall, heraldic rug (below navigation threshold).
rug(-.34,-3.45,1.68,2.38,0,FURN)
# Reception: left/south room. Desk and chair sit behind service front.
rug(-3.77,-2.90,2.94,2.84,0,FURN,False)
x,y=-4.18,-1.48
box('Balcão recepção corpo',(x,y,.49),(2.48,.63,.95),teal,FURN)
box('Balcão recepção tampo',(x,y,1.01),(2.66,.79,.10),wood,FURN)
box('Balcão recepção rodapé',(x,y,.10),(2.64,.73,.18),trim,FURN)
for xx in (x-.97,x+.97):
    box('Painel recepção moldura',(xx,y-.337,.54),(.52,.033,.61),trim,FURN)
    box('Painel recepção jade',(xx,y-.359,.54),(.43,.018,.51),teal2,FURN)
rose(x,y-.362,.55,.24,FURN);ledger(x-.65,y-.08,1.08,FURN);scroll(x+.55,y+.12,1.12,FURN);lantern(x+.97,y+.08,1.07,FURN)
stool(x,-.65,0,FURN)
framed_heading('RECEPÇÃO',-3.70,.32,2.31,2.18,FURN)
# compact wait bench in left room along outer side; corridor from side-door free.
for yy in (-4.07,-3.47):
    box('Banco de espera',(-5.43,yy,.47),(.52,.55,.12),wood,FURN)
    box('Apoio de banco',(-5.43,yy,.25),(.15,.41,.45),trim,FURN)
# Board right/south room, accessible without walking around furniture.
rug(3.62,-2.28,2.84,3.43,0,FURN)
boardx,boardy=3.80,.36
box('Quadro de avisos suporte',(boardx,boardy,1.70),(2.72,.17,1.36),trim,FURN)
box('Quadro de avisos cortiça',(boardx,boardy-.105,1.66),(2.53,.045,1.08),plaster,FURN)
framed_heading('MURAL DE MISSÕES',boardx,boardy-.12,2.27,2.72,FURN)
for row in range(2):
    for col in range(4):
        px=boardx-1.02+col*.67;zz=1.92-row*.47;ang=random.uniform(-.045,.045)
        box('Carta afixada',(px,boardy-.14,zz),(.43,.023,.36),paper,FURN,(0,ang,0),b=.004)
        box('Cabeçalho pedido',(px,boardy-.157,zz+.10),(.30,.009,.027),[teal,red,blue,ink][col],FURN,(0,ang,0),b=.001)
        for j in range(3):box('Traço de escrita',(px,boardy-.158,zz+.035-j*.055),(.24-j*.025,.009,.013),ink,FURN,(0,ang,0),b=.001)
        cylinder('Lacre',(px+.12,boardy-.167,zz-.119),.027,.012,red,FURN,8,(pi/2,0,0))
# right room window side: small supply chest away from in/out.
chest(5.27,-3.99,0,FURN,.62)
# Back-left is storeroom, with supplies. Back-right contains map table.
shelf(-4.11,4.42,0,FURN,2.1);chest(-5.10,2.23,0,FURN);chest(-4.18,2.23,0,FURN)
framed_heading('SUPRIMENTOS',-3.77,4.11,2.41,2.28,FURN)
rug(3.71,3.02,2.75,2.75,0,FURN,False)
table(4.12,2.38,2.12,1.18,0,FURN,.83)
def atlasmap(x,y,z,c):
    box('Mapa atlas pergaminho',(x,y,z),(1.73,.89,.024),paper,c,b=.006)
    # schematic topography: actual stylized geographic shapes, roads and markers.
    mesh('Silhueta do rio',[(x+u,y+v,z+.019) for u,v in [(-.25,-.43),(-.17,-.43),(-.12,-.18),(.02,.03),(-.02,.22),(.11,.42),(.02,.42),(-.13,.25),(-.10,.04),(-.21,-.17)]],[tuple(range(10))],blue,c)
    for px,py in ((-.60,.14),(.59,.20),(.50,-.28)):
        cylinder('Bosque desenhado',(x+px,y+py,z+.026),.13,.010,green,c,7)
    for i in range(4):
        px=x-.67+i*.17;py=y+.28
        mesh('Relevo no mapa',[(px-.08,py-.07,z+.019),(px+.07,py-.07,z+.019),(px+.015,py+.09,z+.041)],[(0,1,2)],stone,c)
    for px,py in ((-.55,-.15),(.22,.0),(.57,.17)):
        cylinder('Marcador de destino',(x+px,y+py,z+.031),.036,.031,red,c,8)
    rose(x+.67,y-.28,z+.026,.10,c,False)
atlasmap(4.10,2.38,.892,FURN);scroll(3.30,2.76,.95,FURN);framed_heading('MESA DO ATLAS',3.72,4.72,2.20,2.28,FURN)
# Upper level: no beds; preserve halls and stairs. Four coherent working rooms.
H=3.12
for x,y in ((-3.8,-2.65),(3.8,-2.65),(-3.8,3.25),(3.8,3.25)):
    rug(x,y,2.60,2.50,H,UP,False)
# front-west public records
shelf(-4.12,.30,H,UP,2.08);table(-4.12,-2.85,1.74,.77,H,UP);ledger(-4.13,-2.84,H+.87,UP);stool(-4.07,-3.48,H,UP);framed_heading('REGISTROS',-4.1,.01,H+2.43,2.12,UP)
# front-east expedition archives and equipment
shelf(4.14,.30,H,UP,2.10);table(4.24,-2.51,1.72,.80,H,UP);atlasmap(4.24,-2.51,H+.88,UP);framed_heading('EXPEDIÇÕES',4.14,.01,H+2.43,2.12,UP)
# rear rooms: curators' desks and preserved discoveries
shelf(-4.12,4.46,H,UP,2.18);table(-4.16,2.40,1.50,.65,H,UP);ledger(-4.14,2.40,H+.86,UP);stool(-4.10,1.68,H,UP)
shelf(4.12,4.46,H,UP,2.18);chest(4.99,2.15,H,UP,.86);table(3.87,2.34,1.16,.65,H,UP)
cylinder('Descoberta mineral',(3.87,2.32,H+1.00),.11,.24,blue,UP,6,r2=.052)
framed_heading('ARQUIVO DO VALE',4.1,4.15,H+2.41,2.12,UP)
# Exterior: guild's wide sign on front porch cross-beam. Lowest piece 2.36m.
box('Placa externa moldura',(0,-6.96,2.64),(3.46,.16,.47),trim,EXT)
box('Placa externa jade',(0,-7.055,2.64),(3.32,.035,.35),teal,EXT)
text('Nome externo','ROSA DOS VENTOS',(0,-7.084,2.64),.215,ivory,EXT,3.06)
for x in (-2.08,2.08):
    rose(x,-6.96,2.62,.20,EXT)
# Long guild banners between upper windows, outside facade not touching doors.
for x in (-1.52,1.52):
    vs=[(x-.40,-5.43,5.61),(x+.40,-5.43,5.61),(x+.40,-5.45,3.86),(x,-5.46,3.65),(x-.40,-5.45,3.86)]
    mesh('Estandarte guilda',vs,[(0,1,2,3,4)],teal,EXT)
    box('Cinta superior estandarte',(x,-5.46,5.64),(.88,.055,.055),gold,EXT)
    rose(x,-5.48,4.75,.27,EXT)
# Scene remains the original actual shell, no duplicated roof.
sc['modelo']='Guilda Rosa dos Ventos • sobrado-10; casca e escada originais; mobília especializada'
sc['entrada_livre_m']='1.34 × 2.28';sc['piso_superior_m']=3.12
sc['origem']='X=-20,Z=-13,Y=.55 no Novo Santuário; Blender x,y,z → Three x,z,-y'
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Rosa-dos-Ventos.blend'),compress=True)
# Export collision identical to city baking, with real object world AABBs and player-radius margin.
geo=[o for c in (BASE,FRONT,WALL,ROOF,INT,STAIR,FURN,UP,GARDEN,EXT) for o in c.objects if o.type=='MESH']
def bounds(o):
    pts=[o.matrix_world@Vector(v) for v in o.bound_box];return [min(v[i] for v in pts) for i in range(3)],[max(v[i] for v in pts) for i in range(3)]
def nav_grid(floor):
    step=.1;x0,y0=-8,-9;nx,ny=161,181;bits=bytearray(nx*ny);r=.27
    for o in geo:
        aa,bb=bounds(o)
        if bb[2]<=floor+.26 or aa[2]>=floor+1.80:continue
        for j in range(max(0,math.floor((aa[1]-r-y0)/step)),min(ny,math.ceil((bb[1]+r-y0)/step)+1)):
            y=y0+j*step
            for i in range(max(0,math.floor((aa[0]-r-x0)/step)),min(nx,math.ceil((bb[0]+r-x0)/step)+1)):
                x=x0+i*step
                if max(aa[0]-x,0,x-bb[0])**2+max(aa[1]-y,0,y-bb[1])**2<r*r:bits[j*nx+i]=1
    packed=bytearray((len(bits)+7)//8)
    for i,v in enumerate(bits):
        if v:packed[i//8]|=1<<(i%8)
    return {'origin':[x0,y0],'step':step,'width':nx,'height':ny,'bits':base64.b64encode(packed).decode()},bits
ng,ground=nav_grid(0);nu,upper=nav_grid(3.12)
anchors={'reception':[-4.18,-2.35,0],'board':[3.80,-.67,0],'atlas':[4.12,3.62,0],'archive':[-4.12,-1.86,3.12]}
def valid(bits,i,j,up=False):
    if not(0<=i<161 and 0<=j<181) or bits[j*161+i]:return False
    x=i/10-8;y=j/10-9
    if up and (-.75<x<1.75 and -2.22<y<2.84):return False
    return True
def reach(bits,p,up=False):
    i,j=round((p[0]+8)*10),round((p[1]+9)*10)
    q=deque([(i,j)]);seen={(i,j)}
    assert valid(bits,i,j,up),f'Start blocked {p}'
    while q:
        a,b=q.popleft()
        for x,y in ((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
            if (x,y) not in seen and valid(bits,x,y,up):
                seen.add((x,y));q.append((x,y))
    return seen
def at(seen,p):
    i,j=round((p[0]+8)*10),round((p[1]+9)*10);return (i,j) in seen
seen=reach(ground,(0,-6.1));seenup=reach(upper,(.5,3.25),True)
checks={k:at(seenup if p[2]>0 else seen,p) for k,p in anchors.items()}
checks['base_stairs']=at(seen,(.5,-2.30));checks['upper_landing']=at(seenup,(.5,3.25))
print('NAV_CHECK',checks,flush=True)
if not all(checks.values()):raise RuntimeError('Acesso bloqueado: '+str(checks))
# Aggregate only colors and true meshes. Original shell and signage remain in both LODs.
m=bpy.data.materials.new('Guilda • vertex colors');m.use_nodes=True;nt=m.node_tree;p=nt.nodes['Principled BSDF'];vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Color';nt.links.new(vc.outputs['Color'],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.89
exp=bpy.data.collections.new('Runtime');sc.collection.children.link(exp)
def bake(name,objects,ratio):
    vs=[];fs=[];cs=[];sm=[]
    for o in objects:
        me=o.data;me.calc_loop_triangles();start=len(vs);cl=[tuple(m.diffuse_color) if m else (.4,.4,.4,1) for m in me.materials] or [(.4,.4,.4,1)]
        vs.extend(tuple(o.matrix_world@v.co) for v in me.vertices)
        for t in me.loop_triangles:
            fs.append(tuple(start+j for j in t.vertices));cs.append(cl[min(t.material_index,len(cl)-1)]);sm.append(me.polygons[t.polygon_index].use_smooth)
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update()
    ca=me.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER');me.color_attributes.active_color=ca
    for poly,col,soft in zip(me.polygons,cs,sm):
        poly.use_smooth=soft
        for j in poly.loop_indices:ca.data[j].color=col
    me.materials.append(m);o=bpy.data.objects.new(name,me);exp.objects.link(o)
    if ratio<.999:
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        mod=o.modifiers.new('Redução tempo real','DECIMATE');mod.ratio=ratio;bpy.ops.object.modifier_apply(modifier=mod.name)
    o.data.calc_loop_triangles();return o,len(o.data.loop_triangles)
# Keep lettering and heraldries outside the decimation pool; merge at end by
# geometry domain to protect mission labels. Both LOD meshes named explicitly.
far_geo=[o for o in geo if not any(c in (FURN,UP,INT) for c in o.users_collection) and max(o.dimensions)>=.18]
# Exact signage retained in near and far (text vertices are small high-contrast shapes).
text_objs=[o for o in geo if o.name.startswith(('Nome externo','Título ','Agulha rosa','Medalhão latão','Campo jade'))]
def with_details(name,objects,ratio,detail_objs):
    shell=[o for o in objects if o not in detail_objs]
    o,n=bake(name,shell,ratio)
    details=[d for d in detail_objs if d in objects]
    if details:
        d,nd=bake(name+'_detail',details,1)
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);d.select_set(True);bpy.context.view_layer.objects.active=o
        bpy.ops.object.join();o.name=name
        o.data.calc_loop_triangles();n=len(o.data.loop_triangles)
    return o,n
# Distinct board text legible at 1.6m; preserve outside signage at distance.
near,nt=with_details('guilda__near',geo,.41,text_objs)
far,ft=with_details('guilda__far',far_geo,.15,text_objs)
bpy.ops.object.select_all(action='DESELECT');near.select_set(True);far.select_set(True);bpy.context.view_layer.objects.active=near
bpy.ops.export_scene.gltf(filepath=str(a.glb.resolve()),export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT',export_vertex_color='ACTIVE',export_animations=False,export_texcoords=False)
meta={'asset':'guilda','lot':'sobrado-10','local':'X east, Y north, Z height; Three X,Y=height,Z=-Y','near':nt,'far':ft,'nav':{'ground':ng,'upper':nu},'anchors':anchors,'qa':{'ground_cells':len(seen),'upper_cells':len(seenup),'checks':checks}}
(OUT/'guilda.data.json').write_text(json.dumps(meta,separators=(',',':')),encoding='utf-8')
print('GUILD_EXPORT',nt,ft,a.glb.stat().st_size,flush=True)
# Model-specific screenshots, using actual source geometry and lights; no game capture.
if not a.no_render:
    for o in list(exp.objects):bpy.data.objects.remove(o,do_unlink=True)
    sc.render.resolution_x=1100;sc.render.resolution_y=800;sc.render.resolution_percentage=100;sc.cycles.samples=12;sc.render.threads=4;sc.render.image_settings.file_format='PNG'
    camera=sc.camera
    def render(name,loc,target,scale,perspective=False):
        camera.location=loc;camera.rotation_euler=(Vector(target)-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.type='PERSP' if perspective else 'ORTHO'
        if perspective:camera.data.lens=22
        else:camera.data.ortho_scale=scale
        sc.render.filepath=str(OUT/(name+'.png'));bpy.ops.render.render(write_still=True)
    render('fachada',(10,-23,10),(0,-2.3,3.45),16.9)
    # Interior cutaway: keep all actual partitions/ground furniture; hide roof, exterior façade and upper story in this presentation only.
    for col in (FRONT,ROOF,EXT,UP):col.hide_render=True
    for o in list(BASE.objects)+list(INT.objects)+list(WALL.objects)+list(STAIR.objects):
        aa,bb=bounds(o)
        if aa[2]>2.72 or o.name.startswith(('Corrimão mezanino','Balaústre mezanino')):o.hide_render=True
    for o in GARDEN.objects:o.hide_render=True
    render('terreo',(9,-14,15),(0,0,0.6),15.2)
