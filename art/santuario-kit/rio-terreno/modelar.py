"""Original editable meter-scale bridge, riverbanks and ford. Blender 4.3.2.
Run blender -b -t 2 -P modelar.py. Each diorama is a separate root collection
with crossable ground surfaces and visible water; studio objects aren't assets.
"""
import bpy, math, random, json
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi, sqrt
OUT=Path(__file__).resolve().parent
rng=random.Random(614)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'; scene.unit_settings.length_unit='METERS'
def collection(name,parent=None):
    c=bpy.data.collections.new(name)
    (parent.children if parent else scene.collection.children).link(c)
    return c
bridge_root=collection('01 · Ponte de dois arcos')
ford_root=collection('02 · Vau do bosque')
studio=collection('99 · Estúdio e câmera (não exportar)')
def material(n,col,r=.75,m=0,em=0,noise=0,bump=.0):
    mat=bpy.data.materials.new(n);mat.diffuse_color=(*col,1);mat.use_nodes=True
    nodes=mat.node_tree.nodes; links=mat.node_tree.links; p=nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=r;p.inputs['Metallic'].default_value=m
    if em:
        p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=em
    if noise:
        tex=nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=noise;tex.inputs['Detail'].default_value=2.1;tex.inputs['Roughness'].default_value=.65
        ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.2;ramp.color_ramp.elements[0].color=(*(max(0,x*.78) for x in col),1)
        ramp.color_ramp.elements[1].position=.8;ramp.color_ramp.elements[1].color=(*(min(1,x*1.15) for x in col),1)
        links.new(tex.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs['Color'],p.inputs['Base Color'])
        if bump:
            b=nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.18;b.inputs['Distance'].default_value=bump;links.new(tex.outputs['Fac'],b.inputs['Height']);links.new(b.outputs['Normal'],p.inputs['Normal'])
    return mat
def mats(n,colors,**kwargs):return [material(n+' %d'%i,c,**kwargs) for i,c in enumerate(colors)]
stone=mats('Calcário · ',[(.67,.52,.37),(.77,.61,.44),(.64,.49,.37),(.83,.71,.53),(.72,.57,.43)],noise=7,bump=.026)
joint=material('Argamassa quente',(.39,.31,.21),noise=6,bump=.025)
road=mats('Laje de caminho · ',[(.63,.48,.33),(.72,.57,.43),(.57,.43,.30),(.80,.67,.50),(.68,.53,.39)],noise=6,bump=.02)
earth=mats('Margem de areia e rocha · ',[(.41,.29,.16),(.49,.34,.20),(.56,.41,.24),(.36,.25,.15),(.62,.46,.29)],noise=8,bump=.06)
green=mats('Prado · ',[(.29,.39,.095),(.37,.46,.12),(.24,.36,.10),(.43,.49,.155),(.32,.43,.12)],noise=8,bump=.026)
rockmat=mats('Pedras de margem · ',[(.48,.40,.34),(.56,.48,.39),(.40,.36,.32),(.64,.55,.44)],noise=5,bump=.05)
leaf=mats('Folhagem · ',[(.20,.35,.067),(.31,.47,.085),(.41,.53,.10),(.14,.27,.053)],r=.87)
blade_mats=mats('Capim · ',[(.29,.47,.11),(.45,.54,.14),(.20,.34,.063),(.52,.62,.18)],r=.82)
petal=material('Pétala marfim',(.94,.89,.68));lavender=material('Lavanda',(.39,.22,.66));goldflower=material('Flores ouro',(.93,.56,.04));bark=material('Casca de carvalho',(.26,.14,.065),noise=8,bump=.075)
metal=material('Latão patinado',(.52,.30,.09),.36,.72);glass=material('Âmbar do lampião',(.95,.51,.08),.2,.12,.9);teal=material('Tecido verde azul',(.06,.25,.24),.83);wood=material('Madeira castanha',(.24,.13,.065),.8,noise=7,bump=.03)
dirt=material('Trilha · argila dourada',(.56,.38,.20),noise=6,bump=.04);foam=material('Espuma em água',(.57,.82,.76),.28,em=.06)
water=material('Água azul esverdeada',(.045,.27,.28),r=.24)
nodes=water.node_tree.nodes; links=water.node_tree.links;p=nodes.get('Principled BSDF')
p.inputs['Coat Weight'].default_value=.32;p.inputs['Coat Roughness'].default_value=.16
tex=nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=7.8;tex.inputs['Detail'].default_value=2.8;tex.inputs['Roughness'].default_value=.64
coord=nodes.new('ShaderNodeTexCoord');vm=nodes.new('ShaderNodeVectorMath');vm.operation='MULTIPLY';vm.inputs[1].default_value=(1.1,.27,1)
links.new(coord.outputs['Object'],vm.inputs[0]);links.new(vm.outputs[0],tex.inputs['Vector'])
ramp=nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.16;ramp.color_ramp.elements[0].color=(.022,.14,.17,1);ramp.color_ramp.elements[1].position=.83;ramp.color_ramp.elements[1].color=(.13,.42,.43,1);links.new(tex.outputs['Fac'],ramp.inputs[0]);links.new(ramp.outputs['Color'],p.inputs['Base Color'])
bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.31;bump.inputs['Distance'].default_value=.045;links.new(tex.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],p.inputs['Normal'])
def mesh(n,verts,faces,mat,c,indices=None):
    me=bpy.data.meshes.new(n);me.from_pydata(verts,[],faces);me.update()
    mm=mat if isinstance(mat,list) else [mat]
    for m in mm:me.materials.append(m)
    if indices is not None:
        for f,i in zip(me.polygons,indices):f.material_index=i
    obj=bpy.data.objects.new(n,me);c.objects.link(obj);return obj
def bevel_obj(o,w=.03):
    b=o.modifiers.new('Cantos arredondados', 'BEVEL');b.width=w;b.segments=1
    b.limit_method='ANGLE'
    return o
# A bevel mesh on the actual geometry, all blocks editable. Batch cubes with same material.
def cube(n,x,y,z,dx,dy,dz,ma,c,bevel=.02,ry=0,rz=0):
    verts=[(-dx/2,-dy/2,-dz/2),(dx/2,-dy/2,-dz/2),(dx/2,dy/2,-dz/2),(-dx/2,dy/2,-dz/2),(-dx/2,-dy/2,dz/2),(dx/2,-dy/2,dz/2),(dx/2,dy/2,dz/2),(-dx/2,dy/2,dz/2)]
    o=mesh(n,verts,[(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)],ma,c)
    o.location=(x,y,z);o.rotation_euler=(0,ry,rz)
    if bevel:bevel_obj(o,bevel)
    return o
def cylinder(n,x,y,z,r1,r2,h,ma,c,N=10):
    verts=[(r*cos(i*2*pi/N),r*sin(i*2*pi/N),zz) for r,zz in [(r1,-h/2),(r2,h/2)] for i in range(N)]
    faces=[tuple(reversed(range(N))),tuple(range(N,N*2))]+[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)]
    o=mesh(n,verts,faces,ma,c);o.location=(x,y,z);return o
def ico(n,x,y,z,sizes,ma,c,sub=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=(x,y,z))
    o=bpy.context.object;o.name=n
    for old in list(o.users_collection):old.objects.unlink(o)
    c.objects.link(o)
    for v in o.data.vertices:
        k=rng.uniform(.86,1.08);v.co.x*=sizes[0]*k;v.co.y*=sizes[1]*k;v.co.z*=sizes[2]*k
    o.data.materials.append(ma)
    o.rotation_euler[2]=rng.random()*2*pi
    return o
# Tile dimensions: road x direction, river flows south to north in y.
WATER_Z=-1.3
def center(y):return .50*sin(y*.24)+.24*sin(y*.48)
def bank(x,y):
    d=abs(x-center(y))
    # broad gentle bank, jagged rocks kept outside traversable lane
    t=max(0,min(1,(d-4.45)/(8.15-4.45)))
    smooth=t*t*(3-2*t)
    level=-2.03+2.11*smooth
    if d>8.15:
        level+=.18*sin((d-8.15)*.48)*sin(y*.21)*min(1,abs(y)/5)
    if d<4.4:level-=.07*sin(x*.85)*cos(y*.31)
    return level
def deck(x):
    return .11+.84*(.5+.5*cos(pi*max(-8.8,min(8.8,x))/8.8))
def deck_grad(x):
    return -.84*.5*pi/8.8*sin(pi*x/8.8)
def terrain_z(x,y,ford=False):
    base=bank(x,y)
    # level top of approach lane (not smoothing away actual underlying river)
    if ford:
        if 5.6<abs(x)<8.5 and abs(y)<1.45:
            # descending dirt ramps connect safe rock stepping route
            t=(abs(x)-5.6)/2.9
            roadlevel=-1.05+1.15*max(0,min(1,t))
            f=(1-min(1,abs(y)/1.45))**.7
            base=base*(1-f)+roadlevel*f
    elif abs(x)>8.0 and abs(y)<2.2:
        f=min(1,max(0,(abs(x)-8.0)/1.0))*(1-max(0,(abs(y)-1.8)/.4))
        base=base*(1-f)+.08*f
    return base
def make_tile(root,ox,ford=False):
    land=collection('01 · Terreno editável',root);stream=collection('02 · Água',root);rocks=collection('03 · Margens e rochas',root)
    paths=collection('04 · Estradas e travessia',root);nature=collection('05 · Capim e flores',root);trees=collection('06 · Árvores',root)
    struct=collection('07 · Estrutura de calcário',root);props=collection('08 · Lanternas e flâmulas',root)
    # explicit irregular color patches; continuous manifold surface and fixed water datum
    nx,ny=60,44;vs=[];fs=[];idx=[]
    for j in range(ny+1):
        y=-11+j*22/ny
        for i in range(nx+1):
            x=-15+i*30/nx;vs.append((x+ox,y,terrain_z(x,y,ford)))
    for j in range(ny):
        for i in range(nx):
            a=j*(nx+1)+i;b=a+1;d=a+nx+1;c=d+1
            for face in ((a,b,c),(a,c,d)):
                fs.append(face)
                mx=sum(vs[k][0]-ox for k in face)/3;my=sum(vs[k][1] for k in face)/3
                h=terrain_z(mx,my,ford)
                idx.append(rng.randrange(len(earth)) if h<-.07 else len(earth)+rng.randrange(len(green)))
    top=mesh('Prado e leito · malha contínua',vs,fs,earth+green,land,idx)
    # closed cross-section sides with earth stratification, not gameplay layer
    edge_ids=[i for i in range(nx+1)]+[j*(nx+1)+nx for j in range(1,ny+1)]+[ny*(nx+1)+i for i in range(nx-1,-1,-1)]+[j*(nx+1) for j in range(ny-1,0,-1)]
    sv=[];sf=[];si=[]
    for k in edge_ids:
        x,y,z=vs[k];sv.extend([(x,y,z),(x,y,max(-2.55,z-.29)),(x,y,-2.56)])
    for i in range(len(edge_ids)):
        a=i*3;b=((i+1)%len(edge_ids))*3
        sf.extend([(a,b,b+1,a+1),(a+1,b+1,b+2,a+2)]);si.extend([rng.randrange(2,5),rng.randrange(0,3)])
    baseids=tuple(i*3+2 for i in reversed(range(len(edge_ids))))
    sf.append(baseids);si.append(0)
    mesh('Corte do solo · apresentação',sv,sf,earth,land,si)
    # water extends under banks, surface exactly WATER_Z
    wverts=[];wfaces=[];nyw=64
    for j in range(nyw+1):
        y=-11+j*22/nyw
        for i in range(17):
            x=center(y)-6.2+i*12.4/16
            z=WATER_Z+.006*sin(y*3.2+x*.8)*sin(x*3.5)
            wverts.append((x+ox,y,z))
    for j in range(nyw):
        for i in range(16):
            a=j*17+i;wfaces.append((a,a+1,a+18,a+17))
    w=mesh('Curso de água · nível −1,30 m',wverts,wfaces,water,stream)
    for f in w.data.polygons:f.use_smooth=True
    # trails and road paved ribbon aligned to deck; ford gently descends
    roadwidth=1.62 if not ford else 1.29
    def make_approach(s):
        xs=[s*(8.77+(15-8.77)*i/24) for i in range(25)] if not ford else [s*(5.0+(15-5.0)*i/42) for i in range(43)]
        v=[];f=[]
        for x in xs:
            yc=.34*sin((abs(x)-8.8)*.32) if not ford else .28*sin((abs(x)-5)*.45)
            for side in (-1,1):
                y=yc+side*roadwidth
                z=terrain_z(x,y,ford)+.045
                if not ford:z=.115+.02*abs(y)/roadwidth
                v.append((x+ox,y,z))
        for i in range(len(xs)-1):f.append((2*i,2*i+1,2*i+3,2*i+2) if s<0 else (2*i+1,2*i,2*i+2,2*i+3))
        mesh('Estrada de argila' if ford else 'Alameda de lajes · acesso',v,f,dirt if ford else joint,paths)
        # pave access toward bridge; vary edges; base plane keeps no cracks
        if not ford:
            for i in range(11):
                x=s*(9.08+i*.54)
                for j in range(5):
                    y=-roadwidth+(j+.5)*2*roadwidth/5+.34*sin((abs(x)-8.8)*.32)
                    cube('Laje de acesso',x+ox,y,.145,.51,.61,.045,rng.choice(road),paths,.026,rz=rng.uniform(-.025,.025))
        else:
            # actual stepping stones (water level -1.3); top at -1.02
            pass
    make_approach(-1);make_approach(1)
    # rocks sit under/along water edge, leaving bridge corridor and ford unobstructed
    for i in range(77):
        y=rng.uniform(-10.65,10.65);s=rng.choice([-1,1])
        if abs(y)<2.75 and (not ford):continue
        if abs(y)<1.9 and ford:continue
        x=center(y)+s*rng.uniform(4.9,7.7);z=terrain_z(x,y,ford)
        sc=rng.uniform(.18,.72);size=(sc*rng.uniform(1.15,1.65),sc*rng.uniform(.8,1.25),sc*rng.uniform(.65,1.05))
        o=ico('Pedra polida de margem',x+ox,y,z+.04,size,rng.choice(rockmat),rocks,2 if sc>.46 else 1)
        # moss caps as geometry, not a sphere covering whole rock
        if z>-.9 and rng.random()<.38:
            ico('Musgo aderente',x+ox,y,z+.04+size[2]*.66,(size[0]*.64,size[1]*.64,size[2]*.20),rng.choice(leaf),rocks)
    # stylized foamy ripple streaks drawn as thin visible ribbons; no water above bank
    fv=[];ff=[]
    for i in range(73):
        y=rng.uniform(-10.5,10.5);x=center(y)+rng.uniform(-5.2,5.2)
        if terrain_z(x,y,ford)>WATER_Z-.06:continue
        if not ford and abs(y)<2.2:continue
        L=rng.uniform(.26,.83);wd=rng.uniform(.015,.042);n=len(fv)
        for j in range(5):
            t=j/4;xx=x+.10*sin(t*pi);yy=y+t*L
            fv.extend([(xx+ox-wd,yy,WATER_Z+.019),(xx+ox+wd,yy,WATER_Z+.019)])
        for j in range(4):ff.append((n+j*2,n+j*2+1,n+j*2+3,n+j*2+2))
    mesh('Riscas de espuma',fv,ff,foam,stream)
    # Grass: a few tuft shapes batched by material. Petals and leaves also batched.
    gv=[];gf=[];gi=[];flv=[];flf=[];fli=[]
    for i in range(3400):
        x=rng.uniform(-14.7,14.7);y=rng.uniform(-10.7,10.7);z=terrain_z(x,y,ford)
        if z<-.83:continue
        if abs(y)<2.43 and (abs(x)>8.6 or ford):continue
        if abs(x)<9.0 and abs(y)<2.7 and not ford:continue
        if rng.random()<.3 and z<-.15:continue
        H=rng.uniform(.15,.40)*(1.45 if z<-.35 else 1.0)
        for j in range(rng.randint(4,7)):
            a=rng.random()*2*pi;u=cos(a);v=sin(a);wid=rng.uniform(.02,.045);lean=rng.uniform(.05,.15)
            bx=x+rng.uniform(-.10,.1)+ox;by=y+rng.uniform(-.10,.1)
            n=len(gv);gv.extend([(bx-wid*v,by+wid*u,z),(bx+wid*v,by-wid*u,z),(bx+u*lean,by+v*lean,z+H*rng.uniform(.64,1.16))]);gf.append((n,n+1,n+2));gi.append(rng.randrange(len(blade_mats)))
        # daisy and lavender patches on land
        if z>-.26 and rng.random()<.047:
            h=H*.7;col=rng.randrange(3)
            for k in range(3):
                xx=x+ox+rng.uniform(-.12,.12);yy=y+rng.uniform(-.12,.12);zz=z+h+rng.uniform(-.04,.04);n=len(flv)
                rad=.058 if col!=1 else .041
                flv.append((xx,yy,zz+.01))
                flv.extend([(xx+rad*cos(a*pi/3),yy+rad*sin(a*pi/3),zz) for a in range(6)])
                for a in range(6):flf.append((n,n+1+a,n+1+(a+1)%6));fli.append(col)
    mesh('Capim · lotes',gv,gf,blade_mats,nature,gi)
    mesh('Flores silvestres',flv,flf,[petal,lavender,goldflower],nature,fli)
    # shrubs and custom oak branches (silhouette variation)
    for i in range(17):
        x=rng.choice([-1,1])*rng.uniform(8.6,14.2);y=rng.choice([-1,1])*rng.uniform(3.0,10.1);z=terrain_z(x,y,ford)
        sc=rng.uniform(.31,.57)
        for j in range(4):
            ico('Arbusto',x+ox+rng.uniform(-.36,.36)*sc/.45,y+rng.uniform(-.36,.36)*sc/.45,z+sc*.4,(sc*.85,sc*.68,sc*.72),rng.choice(leaf),nature,2)
    def tree(x,y,h):
        z=terrain_z(x,y,ford);x+=ox
        trunk=cylinder('Tronco',x,y,z+h*.30,h*.071,h*.044,h*.60,bark,trees,10)
        # taper branches angled into individual foliage clumps
        for j in range(8):
            a=j*2.399+rng.uniform(-.15,.15);r=h*rng.uniform(.16,.27);dz=h*rng.uniform(.66,.86)
            p1=Vector((x,y,z+h*.42));p2=Vector((x+r*cos(a),y+r*sin(a),z+dz))
            v=p2-p1;o=cylinder('Galho',*((p1+p2)*.5),h*.035,h*.013,v.length,bark,trees,8);o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
            ico('Copa de carvalho',*p2,(h*.20,h*.19,h*.175),rng.choice(leaf),trees,2)
        ico('Copa central',x,y,z+h*.87,(h*.26,h*.22,h*.20),leaf[1],trees,2)
    tree(-11.0,6.4,5.8);tree(11.2,7.7,4.8)
    if ford:tree(-11.3,-5.4,4.6)
    if ford:
        for i in range(13):
            x=-5.05+i*.84;y=.13*sin(i*.8);size=.84 if i in (0,12) else rng.uniform(.68,.78)
            # flat-topped slab with faceted angular edges: actual safe top
            cube('Vau · laje de passagem %02d'%i,x+ox,y,-1.21,size,.98,.40,rng.choice(stone),paths,.085,rz=rng.uniform(-.07,.07))
            # gaps under 16cm; top -1.01m (above water)
        return
    # masonry bridge: continuous actual segment arches and spandrel, full width
    # z of underside exact inside opening. Open spans radius 2.95m.
    spring=-1.22;rx=2.95;rz=1.52;ring=.32;halfwidth=2.12
    centers=(-3.47,3.47)
    def wedge(cx,t0,t1,rxi,rzi,rxo,rzo,y0,y1,n,ma,c):
        # eight vertices of curved wedge; faceted stone segments, actual void under ring
        points=[(cx+rxi*cos(t0),spring+rzi*sin(t0)),(cx+rxo*cos(t0),spring+rzo*sin(t0)),(cx+rxo*cos(t1),spring+rzo*sin(t1)),(cx+rxi*cos(t1),spring+rzi*sin(t1))]
        vv=[(px+ox,y,pz) for y in (y0,y1) for px,pz in points]
        ob=mesh(n,vv,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],ma,c)
        bevel_obj(ob,.014);return ob
    for cx in centers:
        # full width voussoirs; ring has actual stone underside, not a flat decal
        for k in range(19):
            a0=k*pi/19+.006;a1=(k+1)*pi/19-.006
            wedge(cx,a0,a1,rx,rz,rx+ring,rz+ring,-halfwidth,halfwidth,'Aduela do arco',rng.choice(stone),struct)
        # continuous structural masonry fill, cut exactly above arch ring (no geometry occludes void)
        for k in range(28):
            x0=cx-(rx+ring)+2*(rx+ring)*k/28;x1=cx-(rx+ring)+2*(rx+ring)*(k+1)/28
            def bottom(x):return spring+(rz+ring)*sqrt(max(0,1-((x-cx)/(rx+ring))**2))
            z0=min(bottom(x0),deck(x0)-.135);z1=min(bottom(x1),deck(x1)-.135)
            vv=[(xx+ox,y,zz) for y in (-halfwidth+.02,halfwidth-.02) for xx,zz in [(x0,z0),(x1,z1),(x1,deck(x1)-.10),(x0,deck(x0)-.10)]]
            mesh('Alvenaria estrutural',vv,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],joint,struct)
            # individual facade ashlar, clipped above outer arch, staggered rows
        for row in range(10):
            zlo=-1.20+row*.24;zhi=zlo+.225
            start=cx-rx-ring+(row%2)*.275
            while start<cx+rx+ring:
                a=max(start,cx-rx-ring);b=min(start+.515,cx+rx+ring)
                if b-a>.13:
                    # accurate max bottom for interval including the peak if within
                    zmin=max(bottom(a),bottom(b),bottom(cx) if a<=cx<=b else -9)+.006
                    zmax=min(deck(a),deck(b))-.12
                    zz0=max(zlo,zmin);zz1=min(zhi,zmax)
                    if zz1-zz0>.08:
                        for side in (-1,1):
                            cube('Fiada de calcário do tímpano',ox+(a+b)*.5,side*(halfwidth+.025),(zz0+zz1)*.5,b-a,.09,zz1-zz0,rng.choice(stone),struct,.012)
                start+=.55
    # central pier & abutments rest all the way on riverbed
    for cx,wid in [(0,1.17),(-7.65,2.72),(7.65,2.72)]:
        hi=deck(cx)-.10
        # core and fitted courses; central tapered cutwaters at riverline
        cube('Apoio de alvenaria maciça',cx+ox,0,(-2.18+hi)*.5,wid,4.19,hi+2.18,joint,struct,.055)
        num=math.ceil((hi+2.18)/.29)
        for j in range(num):
            lo=-2.18+j*.29;h=min(.27,hi-lo)
            if h<=.05:continue
            # individual face stone blocks
            for side in (-1,1):
                for t in range(max(1,round(wid/.48))):
                    n=max(1,round(wid/.48));x=cx-wid*.5+(t+.5)*wid/n
                    cube('Cantaria de apoio',ox+x,side*2.135,lo+h*.5,wid/n-.018,.16,h,rng.choice(stone),struct,.022)
        if cx==0:
            # pointed hydrodynamic cutwater both sides with genuine footing depth
            for side in (-1,1):
                vv=[(ox-.68,side*2.04,z) for z in (-2.16,.05)]+[(ox+.68,side*2.04,z) for z in (-2.16,.05)]+[(ox,side*2.86,z) for z in (-2.16,.05)]
                o=mesh('Talha-mar triangular',vv,[(0,2,4),(1,5,3),(0,1,3,2),(0,4,5,1),(2,3,5,4)],stone[2],struct);bevel_obj(o,.045)
    # deck mesh: unified walkable surface + consistent thin patterned pavers
    dv=[];df=[];nn=88
    for i in range(nn+1):
        x=-8.8+i*.2
        for y in (-halfwidth,halfwidth):dv.append((x+ox,y,deck(x)+.028))
    for i in range(nn):df.append((i*2,i*2+2,i*2+3,i*2+1))
    deck_obj=mesh('TABULEIRO · superfície contínua transitável',dv,df,joint,paths)
    # pavers: slight rise less than 4cm, follows deck tangent
    for i in range(34):
        x=-8.55+i*17.1/33
        for j in range(7):
            y=-1.88+(j+.5)*3.76/7
            cube('Laje de ponte',x+ox,y,deck(x)+.01,.495,.52,.064,rng.choice(road),paths,.023,ry=-math.atan(deck_grad(x)),rz=rng.uniform(-.017,.017))
    # parapets are physical solids. Solid curb keeps continuous below stones.
    for side in (-1,1):
        y=side*2.015
        for k in range(34):
            x=-8.55+k*17.10/33;g=-math.atan(deck_grad(x));z=deck(x)
            for row in range(3):
                cube('Parapeito · cantaria',ox+x,y,z+.125+row*.235,.500,.30,.225,rng.choice(stone),struct,.022,ry=g)
            cube('Parapeito · capeamento',ox+x,y,z+.73,.510,.42,.13,stone[3],struct,.028,ry=g)
        # punctuating post piers + lanterns with tapered iron/gilded crown
        for x in (-7.6,0,7.6):
            z=deck(x)
            cube('Pilar do parapeito',x+ox,y,z+.42,.64,.56,.84,stone[1],struct,.035)
            cube('Cornija do pilar',x+ox,y,z+.86,.75,.68,.14,stone[3],struct,.024)
            zz=z+.93
            cylinder('Base lampião',x+ox,y,zz+.055,.17,.12,.11,metal,props,10)
            cylinder('Haste de latão',x+ox,y,zz+.50,.044,.033,.94,metal,props,10)
            cylinder('Copo de metal',x+ox,y,zz+1.01,.15,.19,.12,metal,props,6)
            cylinder('Vidro âmbar',x+ox,y,zz+1.23,.12,.145,.37,glass,props,6)
            for a in range(6):
                th=a*2*pi/6;xx=x+ox+.146*cos(th);yy=y+.146*sin(th)
                cylinder('Armação',xx,yy,zz+1.23,.018,.015,.40,metal,props,6)
            cylinder('Teto lampião',x+ox,y,zz+1.46,.20,.015,.18,metal,props,6)
            ico('Pinha do lampião',x+ox,y,zz+1.57,(.046,.046,.07),metal,props)
            # teal cloth pennant and diamond badge hung on outside
            by=side*2.324;top=z-.035;verts=[(x+ox-.28,by,top),(x+ox+.28,by,top),(x+ox+.28,by,top-.69),(x+ox,by,top-.94),(x+ox-.28,by,top-.69)]
            mesh('Flâmula do Santuário',verts,[(0,1,2,3,4)],teal,props)
            yy=by+side*.014;zz2=top-.38;vs=[(x+ox,yy,zz2+.16),(x+ox+.11,yy,zz2),(x+ox,yy,zz2-.16),(x+ox-.11,yy,zz2)];mesh('Símbolo de latão',vs,[(0,1,2,3)],metal,props)
make_tile(bridge_root,0,False)
make_tile(ford_root,42,True)
# Studio
ground_mat=material('Estúdio cinza quente',(.41,.38,.32),.85)
cube('Mesa de estúdio · não exportar',21,0,-2.79,122,100,.30,ground_mat,studio,.06)
def area(n,loc,target,power,size,col):
    d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=col
    o=bpy.data.objects.new(n,d);studio.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
key=area('Sol suave',(-12,-18,27),(0,0,0),5900,15,(1.0,.87,.68))
fill=area('Preenchimento', (14,-8,19),(0,0,0),3400,20,(.72,.86,1))
rim=area('Recorte superior', (5,20,20),(0,0,0),4700,15,(1,.92,.78))
world=bpy.data.worlds.new('Céu de estúdio');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.44,.51,.55,1);world.node_tree.nodes['Background'].inputs[1].default_value=.52
cd=bpy.data.cameras.new('Câmera ortográfica');cam=bpy.data.objects.new('Câmera ortográfica',cd);studio.objects.link(cam);scene.camera=cam;cd.type='ORTHO';cd.ortho_scale=41
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False
scene.render.resolution_x=1100;scene.render.resolution_y=770;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
def setup(ox):
    cam.location=(ox+25,-35,27);target=Vector((ox,0,-.15));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
    for l,p in [(key,(-12,-18,27)),(fill,(14,-8,19)),(rim,(5,20,20))]:
        l.location=(ox+p[0],p[1],p[2]);l.rotation_euler=(Vector((ox,0,0))-l.location).to_track_quat('-Z','Y').to_euler()
setup(0);ford_root.hide_render=True
scene['asset_note']='Duas maquetes editáveis; metros reais. Ocultar coleção 99 em exportação. Não integrado ao jogo.'
scene['bridge_length_m']=17.6;scene['river_z_m']=-1.3;scene['bridge_width_clear_m']=3.7
scene['deck_max_analytic_grade']=.84*pi/(2*8.8)
# Save intact asset with both roots visible in viewport; camera points bridge.
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Ponte-e-Vau.blend'),compress=True)
scene.render.filepath=str(OUT/'ponte-render.png');bpy.ops.render.render(write_still=True)
ford_root.hide_render=False;bridge_root.hide_render=True;setup(42)
scene.render.filepath=str(OUT/'vau-render.png');bpy.ops.render.render(write_still=True)
# report evaluated triangle count incl modifiers by root
def metrics(c):
    n=tri=verts=0;dg=bpy.context.evaluated_depsgraph_get()
    for ob in c.all_objects:
        if ob.type!='MESH':continue
        em=ob.evaluated_get(dg).to_mesh();em.calc_loop_triangles()
        n+=1;tri+=len(em.loop_triangles);verts+=len(em.vertices);ob.evaluated_get(dg).to_mesh_clear()
    return {'objetos_malha':n,'triangulos_avaliados':tri,'vertices_avaliados':verts}
# enable both render flags for evaluation
bridge_root.hide_render=False
report={'Blender':bpy.app.version_string,'ponte':metrics(bridge_root),'vau':metrics(ford_root),
        'dimensionamento':{'ponte_m':17.6,'largura_livre_m':3.7,'rio_z_m':-1.3,'bank_z_nominal_m':.08,'declive_max':.84*pi/(2*8.8),'vau_altura_laje_z':-1.01},
        'observacao':'Triângulos brutos do protótipo (não otimizado/instanciado para jogo); pavers e pedra editáveis, requer exportação/collision/LOD.'}
(OUT/'metricas.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print('MODEL_OK',json.dumps(report,ensure_ascii=False))
