"""Blender 4.3: original hand-held explorer compass, game mesh and studio.
Run: blender -b -t 4 -P scripts/compass-blender/atelier.py -- OUTPUT_DIR [--render]
Artist coordinates are x=screen right, y=up, z=towards player.
"""
import bpy, math, struct, base64, json, sys
from mathutils import Vector
from math import sin, cos, pi
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:];out=Path(args[0]).resolve();out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def col(n):
 c=bpy.data.collections.new(n);scene.collection.children.link(c);return c
hand=col('01 · Braço esquerdo e luva');case=col('02 · Caixa fixa');rose=col('03 · Rosa e agulha móveis');studio=col('04 · Estúdio')
# Albedo and finish parameters shared by Blender and WebGL. The palette is
# embedded once, including a distinct slot for the class-specific sleeve.
colors={};mats={};pal=[]
def mat(name,h,rough=.75,metal=0):
 rgb=tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
 linear=tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in rgb)
 m=bpy.data.materials.new(name);m.diffuse_color=(*linear,1);m.use_nodes=True;m.use_fake_user=True
 b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*linear,1)
 b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
 # Procedural, object-space grain; no image textures / external files.
 if name in {'Lã de oliva','Linho cru','Luva de couro','Reforço da luva','Latão antigo'}:
  nodes=m.node_tree.nodes;links=m.node_tree.links
  coord=nodes.new('ShaderNodeTexCoord');noise=nodes.new('ShaderNodeTexNoise');bump=nodes.new('ShaderNodeBump')
  noise.inputs['Scale'].default_value=730 if metal else 420;noise.inputs['Detail'].default_value=2
  bump.inputs['Distance'].default_value=.00014 if metal else .00027;bump.inputs['Strength'].default_value=.19 if metal else .29
  links.new(coord.outputs['Object'],noise.inputs['Vector']);links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],b.inputs['Normal'])
 mats[name]=m;colors[name]=len(pal);pal.append([name,'#'+h,rough,metal]);return name
cloth=mat('Lã de oliva','545638',.93);hem=mat('Costura de oliva','79704e',.91);linen=mat('Linho cru','d1b792',.97);shadowlinen=mat('Linha do linho','af9270',.93)
skin=mat('Pele quente','d99568',.78);crease=mat('Dobra da pele','be805e',.79);nail=mat('Unha acetinada','d69a77',.61);glove=mat('Luva de couro','51382e',.79);panel=mat('Reforço da luva','664238',.74);rim=mat('Borda de couro','825a45',.69);seam=mat('Ponto do pesponto','ae8965',.84)
brass=mat('Latão antigo','a3753f',.43,.6);light=mat('Aresta polida','d3a862',.33,.66);dark=mat('Sulco do latão','684b32',.63,.47);paper=mat('Esmalte marfim','e2cba7',.66,.03);pale=mat('Detalhe gravado','a28761',.64,.11);ink=mat('Tinta sépia','59422e',.73);red=mat('Norte carmim','aa4233',.48,.21);redhi=mat('Vermelho claro','cc5a43',.45,.16);teal=mat('Sul verde','376755',.49,.17);tealhi=mat('Verde claro','5a8b74',.46,.19)
def point(q):return (q[0],-q[2],q[1])
def object3(name,v,faces,m,collection,smooth=True,per=None):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata([point(x) for x in v],[],faces);mesh.update()
 ob=bpy.data.objects.new(name,mesh);collection.objects.link(ob)
 for material in ([m] if isinstance(m,str) else m):mesh.materials.append(mats[material])
 for i,p in enumerate(mesh.polygons):
  p.use_smooth=smooth
  if per:p.material_index=per[i]
 return ob
def interp(coords,t):
 i=min(len(coords)-2,int(t));u=t-i
 a,b,c,d=[coords[max(0,min(len(coords)-1,i+j))] for j in (-1,0,1,2)]
 return tuple(.5*((2*vb)+(-va+vc)*u+(2*va-5*vb+4*vc-vd)*u*u+(-va+3*vb-3*vc+vd)*u*u*u) for va,vb,vc,vd in zip(a,b,c,d))
def loft(name,rows,m,collection=hand,n=12,steps=1,roll=0):
 # Cross section follows its centerline. Width is transverse in the image
 # plane; depth wraps around the instrument rather than ending at its edge.
 v=[];faces=[];count=(len(rows)-1)*steps+1
 for j in range(count):
  t=j/steps
  x,y,z,w,d=interp(rows,t);ahead=interp(rows,min(t+.012,len(rows)-1));behind=interp(rows,max(0,t-.012))
  tang=Vector(ahead[:3])-Vector(behind[:3]);tang.normalize()
  side=tang.cross(Vector((0,0,1)));side.normalize()
  if side.length<.01:side=Vector((1,0,0))
  forward=side.cross(tang).normalized();s1=side*cos(roll)+forward*sin(roll);s2=forward*cos(roll)-side*sin(roll)
  for k in range(n):
   a=k*2*pi/n;q=Vector((x,y,z))+s1*(max(.0003,w)*cos(a))+s2*(max(.0003,d)*sin(a));v.append(tuple(q))
   if j:
    b=(j-1)*n+k;r=(j-1)*n+(k+1)%n;faces.append((b,b+n,r+n,r))
 faces.append(tuple(range(n)));faces.append(tuple((count-1)*n+i for i in reversed(range(n))))
 ob=object3(name,v,faces,m,collection)
 # Align normals on the closed surface even for twisted thumb/tip sections.
 import bmesh
 bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(ob.data);bm.free()
 return ob
def stroke(name,path,r,m,cl=hand,n=5):return loft(name,[(*q,r,r) for q in path],m,cl,n)
def blob(name,center,scale,m,cl=hand,seg=14,ring=8,rot=0):
 v=[];f=[]
 for j in range(ring+1):
  lat=-pi*.5+pi*j/ring;c=max(.006,cos(lat))
  for k in range(seg):
   a=k*2*pi/seg;xx=scale[0]*c*cos(a);yy=scale[1]*sin(lat);zz=scale[2]*c*sin(a)
   v.append((center[0]+xx*cos(rot)-yy*sin(rot),center[1]+xx*sin(rot)+yy*cos(rot),center[2]+zz))
   if j:
    b=(j-1)*seg+k;r=(j-1)*seg+(k+1)%seg;f.append((b,b+seg,r+seg,r))
 return object3(name,v,f,m,cl)
def notch(name,x,y,z,w,h,m,ang=0,cl=rose):
 vs=[]
 for dx,dy in [(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)]:
  vs.append((x+dx*cos(ang)-dy*sin(ang),y+dx*sin(ang)+dy*cos(ang),z))
 return object3(name,vs,[(0,1,2,3)],m,cl,False)
def radial(name,rows,m,cl=case,sides=48,closed=False):
 v=[];f=[]
 for j,(r,z) in enumerate(rows):
  for i in range(sides):
   a=i*2*pi/sides;v.append((sin(a)*r,cos(a)*r,z))
   if j:
    b=(j-1)*sides+i;k=(j-1)*sides+(i+1)%sides;f.append((b,k,k+sides,b+sides))
 if closed:
  f+=[tuple(range(sides)),tuple((len(rows)-1)*sides+i for i in reversed(range(sides)))]
 ob=object3(name,v,f,m,cl)
 # Ring sections may narrow at the front; give all parts consistent signed normals.
 if not closed and cl==case:
  for poly in ob.data.polygons:poly.flip()
 if closed:
  import bmesh
  bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(ob.data);bm.free()
 return ob
# Direction from elbow toward the instrument in view plane. Tuned against
# the generated turnaround; the final forearm continues past the frame.
origin=Vector((-.111,-.177,-.041));u=Vector((.587,.808,.065)).normalized();w=u.cross(Vector((0,0,1))).normalized();depth=w.cross(u).normalized()
def armpt(t,x=0,z=0):return tuple(origin+t*u+x*w+z*depth)
def band(name,rows,m,n=18):return loft(name,[(*armpt(t),rx,rz) for t,rx,rz in rows],m,hand,n,2)
band('01 Manga · tecido com volume',[(-.62,.116,.117),(-.53,.119,.109),(-.45,.105,.105),(-.40,.112,.105),(-.353,.117,.109),(-.309,.101,.099),(-.266,.096,.094)],cloth)
band('02 Bainha de punho virada',[(-.337,.112,.108),(-.329,.119,.115),(-.304,.118,.113),(-.273,.102,.099),(-.265,.102,.1)],linen)
band('03 Antebraço com linho',[(-.286,.097,.094),(-.23,.093,.088),(-.161,.081,.08),(-.095,.074,.071),(-.048,.067,.065)],linen)
# Overlapping winding on a continuous base. These shallow ridges cannot
# expose background between turns, even at an edge-on angle.
for j in range(4):
 t=-.254+j*.039;rx=.096-j*.0058;rz=rx-.004;n=24;v=[];f=[]
 for i in range(n+1):
  a=i*2*pi/n
  for q,bias in [(-.012,0),(-.005,.0025),(.005,.0018),(.012,0)]:
   v.append(armpt(t+.035*i/n+q,(rx+bias)*cos(a),(rz+bias)*sin(a)))
  if i:
   for k in range(3):
    h=(i-1)*4+k;f.append((h,h+1,h+5,h+4))
 ob=object3('04 Linho · volta %02d'%j,v,f,linen,hand)
 # Fabric is a two-sided, shallow overlay.
 for poly in ob.data.polygons:poly.flip()
# Palm/fingers form one anatomical left grip. Thumb crosses left edge;
# 4 digit chains run behind the case before curving into the right edge.
loft('05 Palma · luva articulada',[(*armpt(-.098),.068,.064),(*armpt(-.048),.071,.062),(-.099,-.158,-.042,.077,.061),(-.078,-.128,-.052,.087,.058),(-.050,-.091,-.056,.095,.051),(-.030,-.053,-.061,.096,.046),(-.017,-.017,-.061,.089,.036),(-.012,.005,-.059,.067,.027)],glove,n=24,steps=2)
loft('06 Couro · painel do polegar',[(-.125,-.168,-.015,.040,.042),(-.137,-.138,-.008,.047,.044),(-.150,-.096,-.003,.044,.039),(-.153,-.053,.001,.037,.034),(-.156,-.018,.003,.034,.033),(-.157,.004,.005,.031,.030)],panel,n=16,steps=2)
band('07 Punho de couro',[(-.104,.071,.068),(-.098,.076,.073),(-.065,.076,.071),(-.044,.070,.065)],glove)
band('08 Correia do pulso',[(-.092,.078,.075),(-.087,.080,.077),(-.065,.080,.074),(-.060,.076,.072)],rim)
def buckpt(x,t,z=0):return armpt(-.078+t,x,.075+z)
coords=[(-.031,-.016),(.024,-.017),(.03,-.011),(.029,.012),(.023,.018),(-.026,.017),(-.032,.011),(-.032,-.01),(-.031,-.016)]
stroke('09 Fivela de latão',[buckpt(x,t,.002) for x,t in coords],.0039,light,n=8)
stroke('10 Língua da fivela',[buckpt(-.025,0,.003),buckpt(-.001,0,.007),buckpt(.011,.001,.004)],.0028,brass)
for i in range(10):
 t=i/9
 a=Vector((-.123,-.132,.027)).lerp(Vector((-.156,-.019,.031)),t)
 stroke('11 Pesponto %02d'%i,[tuple(a),tuple(a+Vector((-.001,.005,0)))],.0012,seam,n=4)
# Thumb is a solid taper with wider thenar pad, distinct knuckle and a nail
# following the upper-left case instead of punching through the face.
loft('12 Polegar · couro sem ponta',[(-.146,-.072,-.002,.040,.038),(-.153,-.043,.006,.037,.035),(-.158,-.007,.011,.032,.033),(-.157,.017,.014,.030,.030)],glove,n=16,steps=2)
loft('13 Polegar · falanges e polpa',[(-.157,.005,.013,.028,.029),(-.160,.027,.018,.031,.029),(-.166,.048,.023,.027,.028),(-.166,.069,.028,.026,.026),(-.157,.088,.035,.025,.023),(-.146,.101,.041,.023,.020),(-.139,.113,.043,.017,.016),(-.137,.120,.043,.006,.007)],skin,n=16,steps=2)
blob('14 Unha · polegar',(-.142,.106,.058),(.008,.013,.0022),nail,rot=-.50)
# Fingers splay from a common palm; pads occupy distinct contact points.
digits=[
 ('Indicador',(-.008,.009,-.056),(.065,.066,-.060),(.109,.103,-.040),(.139,.094,-.011),(.147,.074,.015),(.140,.061,.033),.022),
 ('Médio',(.010,-.027,-.066),(.089,.013,-.072),(.132,.048,-.051),(.157,.043,-.022),(.163,.024,.012),(.153,.012,.037),.025),
 ('Anelar',(.008,-.058,-.062),(.095,-.038,-.069),(.138,-.016,-.050),(.158,-.022,-.017),(.158,-.039,.014),(.148,-.051,.038),.024),
 ('Mínimo',(-.010,-.091,-.055),(.066,-.082,-.065),(.108,-.083,-.046),(.129,-.090,-.015),(.128,-.105,.013),(.120,-.115,.032),.021)]
for index,(name,a,b,c,d,e,f,r) in enumerate(digits):
 mid=tuple((Vector(b)+Vector(c))*.5)
 loft('15 '+name+' · base da luva',[(*a,r*1.26,r*1.15),(*b,r*1.2,r*1.13),(*mid,r*1.19,r*1.1)],glove,n=12,steps=2)
 tip=tuple(Vector(f)+(Vector(f)-Vector(e)).normalized()*.007)
 loft('16 '+name+' · falanges',[(*b,r*1.1,r),(*mid,r*1.16,r),(*c,r*1.12,r*1.02),(*d,r*1.12,r*1.09),(*e,r*1.02,r*1.04),(*f,r*.88,r*.85),(*tip,r*.40,r*.42)],skin,n=14,steps=2)
 fingernail=(f[0]+r*.20,f[1]+r*.12,f[2]+r*.48)
 blob('17 Unha · '+name,fingernail,(r*.34,r*.47,r*.09),nail,rot=-.30+index*.08)
# Instrument: stepped spinning, a dark cut line separating two polished lips,
# slotted brass pins, pale parchment and an eight-point engraved compass rose.
radial('Caixa · latão torneado',[(.132,-.044),(.144,-.040),(.150,-.031),(.152,-.021),(.152,.014),(.156,.020),(.157,.029),(.154,.036),(.149,.041),(.140,.041),(.134,.033)],brass,closed=True,sides=64)
radial('Caixa · filete inferior',[(.149,-.028),(.152,-.027),(.153,-.022),(.152,-.019)],light,sides=64)
radial('Caixa · virola escura',[(.152,-.011),(.153,-.008),(.153,-.004),(.152,-.002)],dark,sides=64)
radial('Aro · bisel luminoso',[(.155,.023),(.157,.027),(.155,.036),(.150,.041),(.145,.042),(.141,.040)],light,sides=64)
radial('Aro · rebaixo do esmalte',[(.143,.039),(.140,.040),(.136,.036),(.132,.031)],dark,sides=64)
# Movable face sits in front of the closed casing surface and under lips.
radial('Mostrador · marfim',[(.132,.034),(.134,.0365),(.133,.038)],paper,rose,sides=64,closed=True)
def ringline(name,r,z,width,m):
 radial(name,[(r-width/2,z),(r+width/2,z+.0002)],m,rose,sides=64)
ringline('Gravação · anel exterior',.124,.0387,.0015,ink);ringline('Gravação · círculo interno',.104,.0388,.0007,pale)
for k in range(60):
 a=k*2*pi/60;major=k%5==0;h=.008 if major else .004;r=.119-h*.25
 notch('Graduação %02d'%k,sin(a)*r,cos(a)*r,.0396,.0018 if major else .0009,h,ink,-a)
def facepoly(name,xy,z,m,cl=rose):
 v=[(x,y,z) for x,y in xy];ob=object3(name,v,[tuple(range(len(v)))],m,cl,False)
 if ob.data.polygons[0].normal.y>0:ob.data.polygons[0].flip()
 return ob
for i in range(8):
 a=i*pi/4;l=.088 if i%2==0 else .056;w0=.016 if i%2==0 else .012
 def vert(x,y):return (x*cos(a)+y*sin(a),-x*sin(a)+y*cos(a))
 facepoly('Rosa · sombra %02d'%i,[vert(0,l),vert(-w0,.018),vert(0,0)],.0393,ink)
 facepoly('Rosa · luz %02d'%i,[vert(0,l),vert(0,0),vert(w0,.018)],.0394,pale)
# Lettering is vector geometry; no canvas font / texture request.
for x in [-.008,.008]:notch('Gravação N · haste',x,.097,.040,.0034,.0165,ink)
notch('Gravação N · diagonal',0,.097,.040,.0034,.022,ink,pi/4)
for k in [1,2,3]:
 a=k*pi/2;r=.100;xx=sin(a)*r;yy=cos(a)*r
 facepoly('Ponto cardeal '+str(k),[(xx+sin(a)*.007,yy+cos(a)*.007),(xx+cos(a)*.004,yy-sin(a)*.004),(xx-sin(a)*.007,yy-cos(a)*.007),(xx-cos(a)*.004,yy+sin(a)*.004)],.0398,pale)
# Rivets are on the fixed case; no optical glare or flat image masks the dial.
for k in range(8):
 a=k*pi/4;x=sin(a)*.149;y=cos(a)*.149
 blob('Pino de latão '+str(k),(x,y,.041),(.0034,.0034,.0028),brass,case,8,4)
 notch('Entalhe do pino',x,y,.0439,.0040,.00065,dark,a+.41,case)
for side,c1,c2 in [(1,red,redhi),(-1,teal,tealhi)]:
 v=[(-.014,.001*side,.045),(0,.108*side,.045),(.014,.001*side,.045),(0,.005*side,.054)]
 ob=object3('Agulha · '+('norte' if side>0 else 'sul'),v,[(0,1,3),(1,2,3)],[c1,c2],rose,False,[0,1])
 for poly in ob.data.polygons:
  if poly.normal.y>0:poly.flip()
radial('Pivô · anel escovado',[(.014,.045),(.017,.048),(.016,.054),(.012,.056)],dark,rose,sides=24,closed=True)
radial('Pivô · botão em latão',[(.011,.054),(.013,.056),(.012,.061),(.008,.064)],light,rose,sides=24,closed=True)
# The two draw batches are baked from these *same* Blender mesh objects.
# Preserve split normals at ink edges and smooth metal profiles; reuse
# identical packed vertices, including colour slot, within each batch.
scene['atlas_compass_palette']=json.dumps(pal,ensure_ascii=False)
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bake_mesh import bake
geom=bake(out/'trail-compass.mesh.js')
def empty(n,c):
 o=bpy.data.objects.new(n,None);c.objects.link(o);o.empty_display_size=.025;return o
base=empty('Raiz · bússola e braço',hand);spin=empty('Eixo norte · girar no mostrador',rose);spin.parent=base
for cc in [hand,case,rose]:
 for o in cc.objects:
  if o.type=='MESH':o.parent=spin if cc==rose else base
def cam(n,loc,target,zoom):
 c=bpy.data.cameras.new(n);ob=bpy.data.objects.new(n,c);studio.objects.link(ob);ob.location=point(loc)
 ob.rotation_euler=(Vector(point(target))-ob.location).to_track_quat('-Z','Y').to_euler();c.type='ORTHO';c.ortho_scale=zoom;return ob
cameras=[cam('A · Frente e pegada',(.23,.05,1.25),(-.095,-.100,0),.69),cam('B · Perfil',(.95,.08,.45),(-.07,-.09,0),.60),cam('C · Verso e palma',(.55,.15,-1.2),(-.09,-.12,-.02),.72)]
def area(n,loc,power,size,color):
 light=bpy.data.lights.new(n,'AREA');light.energy=power;light.shape='DISK';light.size=size;light.color=color
 ob=bpy.data.objects.new(n,light);studio.objects.link(ob);ob.location=point(loc);ob.rotation_euler=(-ob.location).to_track_quat('-Z','Y').to_euler()
area('Janela quente',(-.68,.88,.93),28,.83,(1,.86,.72));area('Rebatedor',(.76,.08,.56),17,.80,(.85,.89,1));area('Luz de recorte',(.25,.58,-.68),27,.69,(1,.83,.58))
scene.world.color=(.25,.23,.2);scene.world.use_nodes=True;bg=scene.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.24,.22,.18,1);bg.inputs[1].default_value=.41
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.resolution_x=820;scene.render.resolution_y=740;scene.render.resolution_percentage=100;scene.camera=cameras[0]
# Muted studio ground is a World background, so all three cameras can pose
# the object without a plane occluding the underside. No reference billboard.
scene.view_settings.view_transform='AgX'
bpy.context.preferences.filepaths.save_version=0;bpy.ops.wm.save_as_mainfile(filepath=str(out/'Bussola-do-Guardiao.blend'),compress=True)
print('COMPASS',len(geom),[p['triangles'] for p in geom],len(hand.objects),len(case.objects),len(rose.objects),flush=True)
if '--render' in args:
 for camera,suffix in zip(cameras,['frente','perfil','verso']):
  scene.camera=camera;scene.render.filepath=str(out/(suffix+'.png'));bpy.ops.render.render(write_still=True)
