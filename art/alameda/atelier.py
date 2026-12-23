"""Alameda do Portão Norte. Original Blender studio/game geometry and two seamless 4.8m stone maps.
Run from project: blender -b -t 2 -P art/alameda/atelier.py -- --output /path/to/output [--blend ...] [--render ...].
"""
import argparse,base64,math,random,struct,json,sys
from pathlib import Path
import bpy,numpy as np
from mathutils import Vector
a=argparse.ArgumentParser();a.add_argument('--output',type=Path,required=True);a.add_argument('--blend',type=Path);a.add_argument('--render',type=Path)
args=a.parse_args(sys.argv[sys.argv.index('--')+1:]);out=args.output;out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def lin(s):
 s=s/255.;return np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4)
def bake_stones(size=768):
 # Nine courses with different lengths; opposite edges match exactly. Imperfect
 # eased corners, intra-stone minerals, occasional moss, and a derived normal.
 rng=np.random.default_rng(12103)
 yy,xx=np.mgrid[:size,:size];x=xx/size;v=yy/size
 def noise(k):
  g=rng.uniform(-1,1,(k,k));u=x*k;w=v*k;i=u.astype(int);j=w.astype(int);u-=i;w-=j
  u=u*u*(3-2*u);w=w*w*(3-2*w)
  return (1-w)*((1-u)*g[j%k,i%k]+u*g[j%k,(i+1)%k])+w*((1-u)*g[(j+1)%k,i%k]+u*g[(j+1)%k,(i+1)%k])
 broad=noise(4);cloud=noise(22);tiny=noise(100);speck=noise(235)
 wx=(x+.0045*noise(6)+.0026*cloud)%1.;wz=(v+.0045*noise(5)+.0028*noise(27))%1.
 heights=rng.uniform(.86,1.14,9);heights/=heights.sum(); ys=np.r_[0,np.cumsum(heights)]
 field=np.zeros(x.shape);shade=np.zeros((*x.shape,3))
 palette=np.array([[171,161,143],[158,150,140],[183,173,150],[161,153,143],[153,148,140],[176,168,154],[172,159,143]],float)
 for row in range(9):
  n=6+rng.integers(0,3); widths=rng.uniform(.73,1.32,n);widths/=widths.sum()
  xs=np.r_[0,np.cumsum(widths)]; phase=rng.random();u=(wx+phase)%1.
  for col in range(n):
   w=xs[col+1]-xs[col];h=ys[row+1]-ys[row];dx=np.abs(u-(xs[col]+w*.5));dz=np.abs(wz-(ys[row]+h*.5))
   mask=(dx<=w*.5)&(dz<=h*.5); rad=rng.uniform(.008,.020)
   qx=dx-w*.5+rad;qz=dz-h*.5+rad
   dist=rad-np.hypot(np.maximum(qx,0),np.maximum(qz,0))-np.minimum(np.maximum(qx,qz),0)
   inner=np.clip((dist-.0018+.0008*tiny)/.0075,0,1)
   relief=inner*inner*(3-2*inner);height=relief*(.87+.08*broad+.04*cloud+.04*tiny)
   c=palette[rng.integers(0,len(palette))]+rng.uniform(-4,4)
   shade[mask]=c;field[mask]=height[mask]
 mott=8*broad+5.8*cloud+4.8*tiny+3.0*speck
 rock=shade+np.stack((mott,mott,mott*.92),-1)
 # Lichen/moss grows in a subset of joints, not a green outline around each stone.
 moss=np.clip(broad*.68+cloud*.6+.35,0,1)
 grout=np.stack((116-32*moss,105-1*moss,87-25*moss),-1)+np.stack((tiny,tiny,tiny),-1)*10
 f=np.clip(field*1.5,0,1)[...,None]
 rgb=np.clip(grout*(1-f)+rock*f,0,255)
 dx=(np.roll(field,-1,1)-np.roll(field,1,1))*.5*2.4
 dz=(np.roll(field,-1,0)-np.roll(field,1,0))*.5*2.4
 normal=np.stack((-dx,-dz,np.ones_like(dx)),-1);normal/=np.linalg.norm(normal,axis=-1)[...,None]
 def save(n,pix,data):
  img=bpy.data.images.new(n,width=size,height=size,alpha=False,is_data=data)
  img.pixels.foreach_set(np.concatenate((pix,np.ones((*x.shape,1))),-1).astype('float32').ravel())
  img.filepath_raw=str((out/n).resolve());img.file_format='PNG';img.save();img.pack();return img
 return save('calcario.png',rgb/255,False),save('relevo.png',.5+.5*normal,True)
colorMap,normalMap=bake_stones()
colors=['#736a5e','#a59a85','#d1bc96','#afa48d','#b3a591','#a6947c','#5c5145','#846142','#a67c53','#be9462','#4a514b','#756251','#c5a463','#e4cca0','#582f36','#914c49','#b16754','#555c52','#345640','#526c46','#718b53','#849258','#655c79','#a493bb','#cfb0c4','#374744','#657472','#81908a','#b4a584','#885f48','#e2b969','#e0d3b6']
def mat(c):
 m=bpy.data.materials.new(c);s=np.array([int(c[i:i+2],16)for i in(1,3,5)]);m.diffuse_color=(*lin(s),1);return m
mats=list(map(mat,colors))
groups={};geos={}
def obj(name):
 global G;G=name;grp=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(grp);groups[name]=grp;geos[name]=[]
def poly(name,vs,faces,material):
 me=bpy.data.meshes.new(name);me.from_pydata([(x,-z,y)for x,y,z in vs],[],faces);me.update();ob=bpy.data.objects.new(name,me);groups[G].objects.link(ob)
 me.materials.append(mats[material]);geos[G].append(ob);return ob
def box(name,x,y,z,w,h,d,c):
 a,b,f=w/2,h/2,d/2
 vs=[(x+i*a,y+j*b,z+k*f)for j in(-1,1)for k in(-1,1)for i in(-1,1)]
 return poly(name,vs,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],c)
def lathe(name,x,z,rings,c,n=8,phase=0):
 vs=[(x+r*math.cos(j*math.tau/n+phase),h,z+r*math.sin(j*math.tau/n+phase)*d)for h,r,d in rings for j in range(n)]
 fs=[tuple((len(rings)-1)*n+j for j in reversed(range(n)))]
 for i in range(len(rings)-1):
  for j in range(n):fs.append((i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n))
 return poly(name,vs,fs,c)
def frieze(name,xy,z,c):
 # Model the face in both directions: these guild textiles and arch stones
 # are flat front-facing paint outside the otherwise closed assembled solids.
 vs=[(x,y,z)for x,y in xy];return poly(name,vs,[tuple(range(len(vs))),tuple(reversed(range(len(vs))))],c)
obj('jardim')
# Clipped stone corners, earth, separate recessed foot and cap band.
def trough(name,y,w,d,h,col):
 c=.13;loop=[(-w/2+c,-d/2),(w/2-c,-d/2),(w/2,-d/2+c),(w/2,d/2-c),(w/2-c,d/2),(-w/2+c,d/2),(-w/2,d/2-c),(-w/2,-d/2+c)]
 v=[(x,yt,z)for yt in(y,y+h)for x,z in loop]
 return poly(name,v,[tuple(range(8)),tuple(range(15,7,-1))]+[(i,i+8,(i+1)%8+8,(i+1)%8)for i in range(8)],col)
trough('Sapato de pedra',0,1.36,.77,.12,0);trough('Cantaria',.11,1.39,.78,.37,3)
trough('Borda biselada',.46,1.47,.86,.085,2);trough('Terra escura',.54,1.30,.68,.018,6)
for x in [-.36,.11,.42]:box('Junta de cantaria',x,.28,.393,.012,.31,.009,1)
rng=random.Random(97)
for k in range(11):
 x=rng.uniform(-.54,.55);z=rng.uniform(-.24,.23);h=rng.uniform(.11,.27);r=rng.uniform(.065,.11)
 lathe('Folhas de lavanda',x,z,[(.55,.025,.73),(.57+h*.2,r,.73),(.56+h,r*.36,.80),(.61+h,.012,.65)],rng.choice([18,19,20,21]),4,k)
 if k%3==0:lathe('Lavanda florida',x+.014,z,[(.55+h,.023,.84),(.65+h,.041,.78),(.715+h,.014,.69)],rng.choice([22,23,24]),5,k*.34)
# A compact cypress silhouette deliberately below the gatehouse roof.
lathe('Tronco',-.38,.02,[(.55,.06,.83),(1.12,.048,.83)],7,6)
for j,(y,r)in enumerate([(.89,.265),(1.27,.225),(1.60,.162)]):
 lathe('Cipreste em leques',-.38+.018*j,.01,[(y-.12,.04,.74),(y+.01,r,.78),(y+.18,r*.86,.80),(y+.50,.013,.82)],18+j%3,6,j*.54)
obj('lanterna')
lathe('Base de cantaria',0,0,[(0,.18,1),(.09,.19,1),(.15,.155,1),(.39,.143,1),(.47,.179,1),(.54,.105,1)],3,8)
lathe('Madeira de nogueira',0,0,[(.48,.081,1),(1.05,.078,1),(2.02,.057,1)],7,8)
for y in(.70,1.73,1.94):lathe('Anel de ferragem',0,0,[(y,.088,1),(y+.049,.084,1)],11,8)
lathe('Suporte em bronze',0,0,[(1.98,.08,1),(2.07,.205,1),(2.13,.174,1)],11,6)
lathe('Vidro do lampião',0,0,[(2.09,.15,1),(2.42,.194,1)],30,6)
for j in range(6):
 a=j*math.tau/6;x,z=math.cos(a)*.161,math.sin(a)*.161;box('Caixilho',x,2.265,z,.027,.35,.027,10)
lathe('Capelo',0,0,[(2.415,.225,1),(2.48,.222,1),(2.61,.067,1),(2.68,.024,1)],25,6)
obj('galeria')
# A covered two-bay portico. Three individual collision piers; clear passage
# under each arch, open frontage, benches tucked against the rear façades.
box('Laje da galeria',0,.020,0,4.02,.04,1.44,4)
box('Parede posterior',0,1.30,-.57,3.98,2.60,.16,2)
for i in range(9):
 x=(i-4)*.428
 box('Azulejo de rodapé',x,.21,-.468,.409,.34,.057,3+i%3)
for x in (-1.9,0,1.9):
 for y,w,h,c in [(.12,.33,.24,1),(.28,.27,.09,3),(1.24,.22,1.84,2),(2.20,.28,.12,3),(2.31,.35,.10,1)]:
  box('Pilar chanfrado',x,y,.56,w,h,w,c)
for cx in(-.95,.95):
 # Narrow alternating arch stones define a real curve, not a painted arch.
 for j in range(9):
  a0=(j+.024)*math.pi/9;a1=(j+.976)*math.pi/9;r=.835
  rings=[(cx+rx*math.cos(a),2.22+rx*.69*math.sin(a),z)for z in(.42,.73)for rx,a in [(r,a0),(r+.16,a0),(r+.16,a1),(r,a1)]]
  poly('Aduela de calcário',rings,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],(1,4,2)[j%3])
 box('Banco encaixado',cx,.45,-.37,1.43,.085,.36,8)
 for dx in(-.54,.54):box('Pé do banco',cx+dx,.23,-.39,.11,.43,.22,7)
 # Slim botanical emblem/set on the wall below the arcade.
 frieze('Placa da corporação',[(cx-.23,2.33),(cx+.23,2.33),(cx+.23,1.66),(cx,1.50),(cx-.23,1.66)],-.471,14)
 frieze('Tecido bordô',[(cx-.207,2.28),(cx+.207,2.28),(cx+.207,1.68),(cx,1.55),(cx-.207,1.68)],-.460,15)
 frieze('Rosa dos ofícios',[(cx,2.17),(cx+.052,1.985),(cx+.151,1.94),(cx+.05,1.90),(cx,1.705),(cx-.05,1.90),(cx-.151,1.94),(cx-.05,1.98)],-.452,12)
box('Cornija',0,3.00,0,4.19,.15,1.63,3)
for side in(-1,1):
 for j in range(4):
  low=j/4;high=(j+1)/4; y0=3.10+.52*(1-low); y1=3.10+.52*(1-high)
  for i in range(8):
   x=-2.09+i*.525;z0=.83*low*side;z1=.83*high*side;shift=.006*(3-j)
   pts=[(x,y0+shift,z0),(x+.517,y0+shift,z0),(x+.517,y1+shift,z1),(x,y1+shift,z1)]
   if side<0:pts.reverse()
   poly('Ardósia em fiadas',pts,[(3,2,1,0)],rng.choice([25,26,27]))
box('Cumeeira de arenito',0,3.65,0,4.23,.09,.11,28)
# Blender material and instanced collection atlas used to create the runtime.
def export():
 result={}
 for name,obs in geos.items():
  verts={};points=[];faces=[]
  for ob in obs:
   me=ob.data;me.calc_loop_triangles()
   for tr in me.loop_triangles:
    face=[]
    for k in tr.vertices:
     v=me.vertices[k].co;pt=tuple(round(t*1000)for t in(v.x,v.z,-v.y))
     if pt not in verts:verts[pt]=len(verts);points+=list(pt)
     face.append(verts[pt])
    if len(set(face))==3:faces+=list(struct.pack('<3HB',*face,mats.index(me.materials[tr.material_index])))
  enc=lambda d:base64.b64encode(d).decode()
  result[name]=[enc(struct.pack('<%dh'%len(points),*points)),enc(bytes(faces))]
 (out/'GatewalkKit.js').write_text('// Generated from Blender collections by art/alameda/atelier.py.\nexport default '+json.dumps({'swatches':colors,'kit':result},separators=(',',':'))+';\n')
 print('Atlas triangles', {key:len(base64.b64decode(pair[1]))//7 for key,pair in result.items()})
export()
# Pull instances apart for interactive inspection. Materials stay packed in blend.
for name,offset in [('jardim',(-2.95,-.18,0)),('lanterna',(2.91,-.3,0)),('galeria',(0,1.0,0))]:
 for ob in geos[name]:ob.location=offset
sc=bpy.context.scene
bpy.ops.mesh.primitive_plane_add(size=160,location=(0,0,-.02));floor=bpy.context.object;floor.name='Amostra do calcário — ladrilho repetível 4,8 m'
m=bpy.data.materials.new('Lajes calcárias do Santuário');m.use_nodes=True;nd=m.node_tree.nodes;lk=m.node_tree.links
texco=nd.new('ShaderNodeTexCoord');mp=nd.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(160/4.8,160/4.8,1)
lk.new(texco.outputs['UV'],mp.inputs['Vector'])
for img,key in [(colorMap,'Base Color'),(normalMap,'Normal')]:
 n=nd.new('ShaderNodeTexImage');n.image=img;lk.new(mp.outputs['Vector'],n.inputs['Vector'])
 if key=='Normal':
  no=nd.new('ShaderNodeNormalMap');no.inputs['Strength'].default_value=.5;lk.new(n.outputs['Color'],no.inputs['Color']);lk.new(no.outputs['Normal'],nd.get('Principled BSDF').inputs[key])
 else:lk.new(n.outputs['Color'],nd.get('Principled BSDF').inputs[key])
floor.data.materials.append(m)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,p,power,size,color):
 l=bpy.data.lights.new(name,'AREA');l.energy=power;l.shape='DISK';l.size=size;l.color=color;ob=bpy.data.objects.new(name,l);sc.collection.objects.link(ob);ob.location=p;aim(ob,(0,0,1))
light('Sol de fim de manhã',(-4,-7,8),1400,5,(1,.88,.69));light('Luz do céu',(5,1,7),880,5,(.74,.86,1))
sc.world=bpy.data.worlds.new('Céu');sc.world.color=(.32,.35,.38)
bpy.ops.object.camera_add(location=(4.3,-9.2,4.1));sc.camera=bpy.context.object;aim(sc.camera,(0,0,1.12));sc.camera.data.type='ORTHO';sc.camera.data.ortho_scale=9.0
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.render.resolution_x=1000;sc.render.resolution_y=620;sc.render.resolution_percentage=100
if args.blend:
 bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()),compress=True)
if args.render:sc.render.filepath=str(args.render.resolve());bpy.ops.render.render(write_still=True)
