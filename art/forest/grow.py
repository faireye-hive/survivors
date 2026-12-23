"""Hand-directed woodland kit. Run with Blender (instructions in README.md).

Blender Z is up; runtime positions are (x,z,-y). No external image or addon.
Every LOD is a separate editable object with a shared sRGB swatch library.
"""
import argparse, math, os, sys
from pathlib import Path
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from leaf_spray import paint,level

args = argparse.ArgumentParser()
args.add_argument('--runtime', required=True)
args.add_argument('--blend')
args.add_argument('--render')
opt = args.parse_args(sys.argv[sys.argv.index('--')+1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
V=Vector
TAU=math.tau
# Wood / white bark / cedar / fir / oak / birch (dark to sunlit).
pal=[
    ['47332c','65483b','87634a','ac865a'],
    ['4e4540','91816d','cfbfa0','eadbc3'],
    ['243f3a','395b4a','587854','80975f','a0ab6c'],
    ['273e43','35564e','4c7260','71917a','93ad88'],
    ['40553a','586c3e','708447','90a053','b2af5f'],
    ['796237','a7813a','bf9947','d5ad50','eccb70']]
swatches=sum(pal,[])
def srgb(n):
    c=n/255
    return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
atlas_n,atlas_values=paint()
atlas=bpy.data.images.new('Pincel de folhas · alpha',width=atlas_n,height=atlas_n,alpha=True)
atlas.colorspace_settings.name='Non-Color'
atlas.pixels.foreach_set([c for k in atlas_values for c in (level(k),level(k),level(k),float(k>0))])
atlas.pack()
materials=[]
for value in swatches:
    rgb=[srgb(int(value[i:i+2],16)) for i in (0,2,4)]
    m=bpy.data.materials.new('Pigment · '+value)
    m.diffuse_color=(*rgb,1)
    m.use_nodes=True
    ns=m.node_tree.nodes; links=m.node_tree.links;bs=ns.get('Principled BSDF')
    base=ns.new('ShaderNodeRGB');base.name='Pigment';base.outputs[0].default_value=(*rgb,1)
    image=ns.new('ShaderNodeTexImage');image.image=atlas; image.interpolation='Linear'
    mix=ns.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
    links.new(base.outputs[0],mix.inputs[1]);links.new(image.outputs['Color'],mix.inputs[2])
    links.new(mix.outputs[0],bs.inputs['Base Color']);links.new(image.outputs['Alpha'],bs.inputs['Alpha'])
    bs.inputs['Roughness'].default_value=.96
    materials.append(m)
def radial(a):
    return V((math.cos(a),math.sin(a),0))
up=V((0,0,1))
class Sculpture:
    def __init__(self,name,far):
        self.name=name
        self.far=far
        self.v=[]; self.faces=[]; self.c=[]; self.soft=set();self.uv={}
    def vert(self,p):
        self.v.append(V(p))
        return len(self.v)-1
    def tri(self,a,b,c,ink,outer=None):
        # Define winding per face for deliberately asymmetric crowns.
        if outer is not None:
            A,B,C=(self.v[i] for i in (a,b,c))
            if (B-A).cross(C-A).dot((A+B+C)/3-V(outer))<0:b,c=c,b
        self.faces.append((a,b,c)); self.c.append(ink)
    def limb(self,path,sides=5,white=False):
        axis=(V(path[-1][:3])-V(path[0][:3])).normalized()
        ax=(V((1,0,0)) if abs(axis.x)<.72 else V((0,1,0))).cross(axis).normalized()
        ay=axis.cross(ax)
        last=None
        for j,(*p,r) in enumerate(path):
            center=V(p)
            ring=[self.vert(center+(ax*math.cos(i*TAU/sides)+ay*math.sin(i*TAU/sides))*r) for i in range(sides)]
            if last:
                for i in range(sides):
                    k=(i+1)%sides
                    col=[2,1,1,0,1,3,2][i%7] if not white else [7,6,6,5,6,7,6][i%7]
                    self.tri(last[i],last[k],ring[k],col)
                    self.tri(last[i],ring[k],ring[i],col)
            last=ring
    def poly(self,ctr,points,ridge,base,pigment,phase=0):
        ctr=V(ctr)
        ring=[self.vert(p) for p in points]
        a=self.vert(ridge); b=self.vert(base)
        for i,v in enumerate(ring):
            j=ring[(i+1)%len(ring)]
            # Group neighbouring facets, keeping warmer colors on up-facing faces.
            self.tri(a,v,j,pigment+min(4,2+int((i+phase)%6<3)+int((i+phase)%9==1)),ctr)
            self.tri(b,j,v,pigment+int((i+phase)%5!=0),ctr)
    def tuft(self,c,d,length,width,depth,ink,phase=0):
        # Sawtooth edge, central keel and low shaded belly. Not a conical tier.
        side=V((-d.y,d.x,0)); c=V(c)
        outline=[(-.13,-.12),(.20,-.80),(.50,-1),(.79,-.69),(.74,-.36),(1,0),(.79,.29),(.83,.60),(.45,.89),(.12,.57)]
        if self.far:outline=[(-.14,-.12),(.42,-.78),(1,0),(.53,.81)]
        def at(t,l,z):return c+d*(t*length)+side*(l*width)+up*z
        points=[at(t,l,-depth*(.38*t+.27*abs(l))+.036*math.sin(i*2.7+phase)) for i,(t,l) in enumerate(outline)]
        self.poly(at(.4,0,0),points,at(.27,.06,depth*.64),at(.41,-.03,-depth*.56),ink,phase)
    def crown(self,c,dim,ink,phase=0):
        # Rounded, dappled oak pads and elongated golden birch plumes: two
        # staggered latitude rings, not uniformly triangulated icospheres.
        c=V(c); sx,sy,sz=dim
        n=5 if self.far else 8
        if self.far:
            points=[c+V((sx*math.cos(TAU*i/5+phase),sy*math.sin(TAU*i/5+phase),sz*.08*math.sin(i+phase))) for i in range(5)]
            self.poly(c,points,c+up*(sz*.91),c-up*(sz*.8),ink,phase);return
        full=(sx,sy,sz)
        sx*=.84;sy*=.84;sz*=.80
        rings=[]
        for h,w,shift in [(-.35,.86,0),(.40,.89,.34)]:
            ring=[]
            for i in range(n):
                ang=TAU*i/n+phase*.71+shift
                u=w*(1+.16*math.sin(i*2.5+phase*1.3))
                ring.append(self.vert(c+V((sx*math.cos(ang)*u,sy*math.sin(ang)*u,sz*(h+.19*math.sin(ang*3+phase))))))
            rings.append(ring)
        b=self.vert(c+V((-.13*sx,-.12*sy,-.85*sz)))
        a=self.vert(c+V((.20*sx,.22*sy,.78*sz)))
        lo,hi=rings
        for i in range(n):
            j=(i+1)%n
            p=ink+2+int((i+phase)%6==2)
            first=len(self.faces)
            self.tri(b,lo[j],lo[i],ink+1+int((i+phase)%4==0),c)
            self.tri(lo[i],lo[j],hi[j],p,c)
            self.tri(lo[i],hi[j],hi[i],p+int((i+phase)%5==2),c)
            self.tri(hi[i],hi[j],a,ink+3+int((i+phase)%4==1),c)
            self.soft.update(range(first,len(self.faces)))
        # Fan outward over and beyond the rounded core. Individual leaves are
        # painted into a 96px atlas; only a pair of triangles per spray.
        sx,sy,sz=full
        for j in range(11 if ink==18 else 10):
            high=j>=7
            a=phase*.72+(j if not high else j-7)*TAU/(7 if not high else (4 if ink==18 else 3))+(1.12 if high else 0)
            out=radial(a);side=radial(a+math.pi*.5)
            ext=math.hypot(out.x*sx,out.y*sy)
            # UV0 is attached inside the crown; the silhouette ends in
            # separate leaves rather than a polygon edge.
            base=c+out*ext*(.35 if high else .63)+up*sz*(.37 if high else .5)
            tip=c+out*ext*(.80 if high else 1.09)+up*sz*((1.02+.12*math.sin(a)) if high else (-.81-.11*math.cos(a)))
            spread=(.52 if high else .67)*(sx+sy)*.5
            offset=side*spread
            indices=[self.vert(pt) for pt in (base-offset,base+offset,tip+offset,tip-offset)]
            mapping=dict(zip(indices,[(.154,.00),(.975,.00),(.975,1),(.154,1)]))
            for tr in ((0,1,2),(0,2,3)):
                self.tri(*(indices[t] for t in tr),ink+(3 if high else 2)+int((j+phase)%3==1),c)
                self.uv[len(self.faces)-1]=mapping
    def leaf(self,c,a,r,ink):
        # Opaque folded leaf: eight triangles enclose the silhouette both sides.
        d=radial(a); s=radial(a+TAU/4); c=V(c)
        self.poly(c,[c-d*r,c+s*r*.49-up*r*.06,c+d*r*1.12-up*r*.51,c-s*r*.47],c+up*r*.20,c-up*r*.27,ink,int(a*5))
    def build(self,coll,offset,species):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v,[],self.faces)
        mesh.update()
        for m in materials:mesh.materials.append(m)
        uv=mesh.uv_layers.new(name='Pincel')
        for f,c in zip(mesh.polygons,self.c):
            f.material_index=c;f.use_smooth=f.index in self.soft
            for loop in f.loop_indices:
                uv.data[loop].uv=self.uv.get(f.index,{}).get(mesh.loops[loop].vertex_index,(.05,.05))
        obj=bpy.data.objects.new(self.name,mesh); coll.objects.link(obj)
        obj.location.x=offset
        obj['survivors_species']=species;obj['survivors_lod']='far' if self.far else 'near'

def roots(m,radius):
    if m.far:return
    for i in range(5):
        d=radial(i*TAU/5+.77)
        m.limb([(*(.03*d+up*.22),radius*.68),(*(d*radius*1.45+up*.09),radius*.44),(*(d*radius*(2.3+.3*(i%2))+up*.028),.019)],4)

def cedar(far):
    # The windswept cedar is a gently leaning, forked tree. Broad horizontal
    # fans have distinct gaps and the weight shifts right towards the apex.
    m=Sculpture('01 Cedro dos ventos'+(' · longe' if far else ' · perto'),far)
    m.limb([(0,0,.03,.19),(.05,0,1.66,.12),(.68,.04,3.91,.018)] if far else [(0,0,.03,.19),(-.12,-.01,.74,.145),(-.02,.02,1.46,.117),
            (.18,.08,2.12,.098),(.26,.09,2.79,.078),(.55,.09,3.38,.044),(.68,.04,3.91,.018)],4 if far else 7)
    roots(m,.18)
    pads=[(-1.06,-.22,1.74,.77),(.69,.55,2.00,.73),(.44,-.76,2.28,.74),(-.57,.65,2.43,.82),
          (-.62,-.41,2.86,.80),(1.00,-.13,2.91,.68),(.22,.46,3.14,.71),(.46,-.32,3.50,.58),(.68,.03,3.86,.46)]
    for i,(x,y,z,r) in enumerate(pads):
        if far and i in (1,2,6):continue
        st=V((max(-.04,(z-1.8)*.29),.05,z-.7))
        mid=st.lerp(V((x,y,z)),.64)-up*.15
        tip=V((x,y,z))
        m.limb([(*st,.051 if not far else .06),(*mid,.033),(*tip,.014)] if not far else [(*st,.055),(*tip,.016)],3 if far else 4)
        # Each limb grows a fan of sloping needle fingers with a broad
        # common shoulder. Scaled negative space between fans stays visible.
        angle=math.atan2(y-.05,x-st.x)
        prongs=3 if not far else 1
        if far:
            m.tuft(tip-radial(angle)*r*.64,radial(angle),r*1.66,r*.88,r*.37,8,i)
        else:
            for u in range(prongs):
                da=angle+(u-1)*.98
                d=radial(da)
                m.tuft(tip-radial(angle)*r*.23+up*(.10 if u==1 else .02),d,r*(1.14 if u==1 else 1.0),r*.69,r*(.40 if u==1 else .28),8,i+u)
    return m

def fir(far):
    m=Sculpture('02 Abeto da bruma'+(' · longe' if far else ' · perto'),far)
    px=-.13; h=4.55; ink=13
    m.limb([(0,0,.03,.15), (px*.5,.02,2,.078),(px,-.02,h-.13,.023)] if far else [(0,0,.03,.15),(-.05,.03,.52,.13),(px*.19,-.02,1.42,.11),(px*.68,.04,2.62,.073),(px,-.02,h-.13,.023)],5 if far else 7)
    roots(m,.15)
    levels=[(1.40,1.02,5),(1.92,.94,5),(2.49,.78,4),(3.03,.67,4),(3.53,.47,3),(3.97,.29,3),(4.28,.17,2)]
    for j,(y,r,n) in enumerate(levels):
        if far and j not in (0,len(levels)//2,len(levels)-1):continue
        for i in range(n if not far else min(3,n)):
            angle=j*2.21+i*TAU/(min(3,n) if far else n)+.16*math.sin(j+i)
            d=radial(angle); L=r*(.91+.12*math.sin(angle*3.2))
            start=V((px*y/h,0,y+.09*math.cos(angle+j))); dip=.18*L
            if not far and j<3:
                m.limb([(*start,.045 if j<2 else .032),(*(start+d*L*.64-up*dip),.018)],4)
            m.tuft(start+d*L*.10,d,L*.96,L*.39,.48*L+.10,ink,i+j)
            if not far and j in (0,2) and i%2==0:
                side=radial(angle+(.56 if i%4 else -.55))
                m.tuft(start+d*.43*L+up*.045,side,L*.48,L*.19,.16,ink,i+j+4)
    m.tuft((px,0,h-.18),radial(.4),.21,.16,.35,ink,1)
    return m

def hardwood(birch,far):
    m=Sculpture(('04 Bétula de âmbar' if birch else '03 Carvalho do vale')+(' · longe' if far else ' · perto'),far)
    ink=23 if birch else 18
    if birch:
        trunk=[(0,0,.025,.106),(-.035,.035,.88,.095),(-.12,.08,1.68,.076),(-.20,.04,2.56,.058),(-.32,.01,3.55,.032),(-.36,.07,4.50,.01)]
        m.limb(trunk[::2] if far else trunk,4 if far else 7,True)
        if not far:m.limb([(.085,.035,.03,.078),(.19,.055,.86,.068),(.34,.05,1.61,.056),(.49,.10,2.62,.04),(.64,.18,3.62,.014)],5,True)
        nodes=[(-.88,.12,2.91,.43,.43,.71),(-.73,-.39,3.40,.49,.41,.81),(-.22,-.06,3.94,.62,.58,.71),(-.39,.14,4.37,.43,.44,.51),
               (.60,.22,3.48,.44,.44,.78),(.77,.15,2.94,.39,.38,.76),(.10,.52,3.23,.50,.47,.53),(.03,-.55,3.23,.49,.48,.59)]
        if not far:
            for stem in [trunk,[(.085,.035,.03,.078),(.19,.055,.86,.068),(.34,.05,1.61,.056),(.49,.10,2.62,.04)]]:
                for i in range(16):
                    seg=i%(len(stem)-1); a,b=stem[seg:seg+2]; t=.10+((i*.344)% .80)
                    center=V(a[:3]).lerp(V(b[:3]),t); radius=a[3]*(1-t)+b[3]*t
                    ang=i*2.399; d=radial(ang); side=radial(ang+TAU/4)
                    q=center+d*(radius*1.012)
                    A=m.vert(q-side*radius*.69); B=m.vert(q+d*radius*.035+up*.026); C=m.vert(q+side*radius*.61-up*.008)
                    m.tri(A,B,C,4,center)
    else:
        m.limb([(.0,.0,.05,.223),(.13,.025,1.12,.15),(-.07,.12,3.42,.034)] if far else [(.0,.0,.05,.223),(.06,.015,.55,.177),(.13,.025,1.12,.15),(.01,.05,1.72,.136),(-.15,.075,2.36,.095),(-.07,.12,3.42,.034)],6 if far else 8)
        roots(m,.23)
        nodes=[(-1.02,-.04,2.54,.73,.66,.51),(-.74,-.38,3.14,.82,.71,.62),(-.20,.13,3.57,.94,.79,.64),
               (.54,-.32,3.29,.77,.71,.60),(.99,.04,2.77,.69,.61,.51),(.48,.63,2.91,.70,.66,.54),
               (-.40,.66,3.10,.75,.63,.53),(.17,-.71,2.82,.76,.59,.49)]
    for i,(x,y,z,rx,ry,rz) in enumerate(nodes):
        if far and i in [5,6,7]:continue
        p=V((x,y,z))
        s=V((.21 if birch and x>0 else -.045,.055,z-(1.19 if birch else 1.42)))
        mid=V((x*.65,y*.71,z-(.49 if birch else .76)))
        if not far:m.limb([(*s,.034 if birch else .096),(*mid,.022 if birch else .061),(*p,.010 if birch else .018)],4 if far else 5,birch)
        m.crown(p,(rx,ry,rz),ink,i)
        if not far:
            # Edge sprays break the rounded crown at the face and silhouette.
            for k in range(1):
                angle=i*2.24+k*2.18
                d=radial(angle)
                tip=p+V((d.x*rx*.85,d.y*ry*.85,-rz*.27))
                if birch:
                    tail=tip+d*.08-up*(.20+i%3*.06)
                    m.limb([(*tip,.014),(*tail,.006)],3,True)
                    m.leaf(tail,angle+.37,.12,ink)
                else:
                    m.leaf(tip,angle+.28,.20,ink)
    return m

near=bpy.data.collections.new('01 · Modelos próximos')
far=bpy.data.collections.new('02 · Silhuetas distantes')
sc=bpy.context.scene
for c in [near,far]:sc.collection.children.link(c)
far.hide_render=True;far.hide_viewport=True
for key,offset,fn in zip(('cedar','fir','oak','birch'),(-5.35,-1.95,1.64,5.24),
                         (cedar,fir,lambda f:hardwood(False,f),lambda f:hardwood(True,f))):
    for f in (False,True): fn(f).build(far if f else near,offset,key)
sys.path.insert(0,str(Path(__file__).resolve().parent))
from woodland_export import export
export(opt.runtime)

def aim(o,pt):o.rotation_euler=(V(pt)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,pos,energy,size,color):
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size;data.color=color
    obj=bpy.data.objects.new(name,data);stage.objects.link(obj);obj.location=pos;aim(obj,(0,0,1.6))
stage=bpy.data.collections.new('03 · Ateliê | fora do jogo')
sc.collection.children.link(stage)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.012))
floor=bpy.context.object
for coll in list(floor.users_collection):coll.objects.unlink(floor)
stage.objects.link(floor);floor.name='Papel · mesa do ateliê'
m=bpy.data.materials.new('Papel · cinza ardósia');m.diffuse_color=(.10,.14,.14,1);floor.data.materials.append(m)
world=bpy.data.worlds.new('Luz difusa');sc.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.42,.57,.62,1);world.node_tree.nodes['Background'].inputs[1].default_value=.5
light('Janela · luz morna',(-5,-5,9),1400,7,(1,.88,.69));light('Rebatedor · copa',(4,3,7),1700,6,(.80,1,.89));light('Preenchimento',(4,-6,4),570,5,(.85,.93,1))
camd=bpy.data.cameras.new('Folha botânica');cam=bpy.data.objects.new('Folha botânica',camd);stage.objects.link(cam);cam.location=(2,-19,6.0);aim(cam,(0,0,2.04));camd.type='ORTHO';camd.ortho_scale=15.15;sc.camera=cam
sc.render.engine='CYCLES';sc.cycles.samples=64;sc.cycles.use_denoising=False;sc.render.resolution_percentage=100
sc.view_settings.exposure=-.58;sc.render.resolution_x=1500;sc.render.resolution_y=690;sc.view_settings.view_transform='AgX'
# Open the .blend composed in-camera with material colours.
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.shading.color_type='MATERIAL'
bpy.ops.object.select_all(action='DESELECT')
if opt.blend:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(opt.blend),compress=True)
if opt.render:
    sc.render.filepath=os.path.abspath(opt.render)
    bpy.ops.render.render(write_still=True)
