"""Modelos originais dos moradores do Santuário. Blender 4.3+, metros.
Executar: blender -b -t 4 -P art/santuario-kit/npcs/modelar.py
Frente local -Y no Blender / +Z em glTF; eixo Y vertical no jogo.
"""
import bpy, math, json, os, random
from mathutils import Vector
from pathlib import Path
from math import sin,cos,pi,sqrt
HERE=Path(__file__).resolve().parent
DEST=HERE.parents[2]/'public/models/santuario'
STATURE=json.loads((HERE/'escala.json').read_text())
DEST.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
 if c.name!='Collection': bpy.data.collections.remove(c)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
# ID, display, face, skin, hair, cloth, accent, garment, hairstyle.
PEOPLE=[
 ('ana','Ana','f','#be9573','#462c21','#586b40','#c3a360','farmer','braid'),
 ('bento','Bento','m','#997050','#282a2b','#31595d','#c1a36f','water','crop'),
 ('cira','Cira','f','#bc805c','#372522','#6a5140','#b68b57','hunter','longpony'),
 ('davi','Davi','m','#d3a27d','#563b27','#54664d','#c1a669','forager','part'),
 ('elsa','Elsa','f','#d9a888','#876039','#735844','#d6ba82','woodworker','bun'),
 ('felix','Félix','m','#ac7657','#2d2825','#4d565d','#b8966a','miner','crop'),
 ('gia','Gia','f','#e2b496','#733c26','#71516f','#d7af7f','tailor','bob'),
 ('hugo','Hugo','m','#b38361','#4a3128','#695049','#d0a874','smith','beard'),
 ('ines','Inês','f','#b58d72','#302b26','#726541','#bca16c','fletcher','pony'),
 ('joao','João','m','#dbb08c','#573f32','#92583b','#e1cba0','cook','curl'),
 ('lia','Lia','f','#ab7758','#3c2928','#9a624a','#e1b879','merchant','wave'),
 ('mara','Mara','f','#e2bda0','#b7a28c','#515c7e','#d3b57d','teacher','highbun'),
 ('nara','Nara','f','#96674f','#302b25','#56806e','#d9d0a0','healer','sidebraid'),
 ('elara','Elara','f','#e7b99d','#663a2a','#315b52','#d3b27b','reception','wave'),
]
materials={}
def linear(h):
 h=h.lstrip('#'); a=[int(h[i:i+2],16)/255 for i in (0,2,4)]
 return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in a)
def mix(a,b,t):
 A=[int(a.lstrip('#')[i:i+2],16) for i in (0,2,4)]
 B=[int(b.lstrip('#')[i:i+2],16) for i in (0,2,4)]
 return '#'+''.join(f'{round(x+(y-x)*t):02x}' for x,y in zip(A,B))
def material(color):
 if color in materials:return materials[color]
 m=bpy.data.materials.new(color);m.diffuse_color=(*linear(color),1);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*linear(color),1)
 p.inputs['Roughness'].default_value=.78
 materials[color]=m;return m
COL=None
def move(o):
 for c in list(o.users_collection):c.objects.unlink(o)
 COL.objects.link(o)
 return o
def mesh(name,vs,fs,col,smooth=True):
 me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update()
 o=bpy.data.objects.new(name,me);COL.objects.link(o);o.data.materials.append(material(col))
 for p in me.polygons:p.use_smooth=smooth
 return o
def ell(name,p,s,col,rot=(0,0,0),u=14,v=8):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=u,ring_count=v,radius=1,location=p)
 o=bpy.context.object;o.name=name;move(o);o.scale=s;o.rotation_euler=rot;o.data.materials.append(material(col))
 for f in o.data.polygons:f.use_smooth=True
 return o
def box(name,p,s,col,rot=(0,0,0),rounding=.008):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=name;move(o);o.scale=s;o.rotation_euler=rot
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if rounding:
  m=o.modifiers.new('Cantos macios','BEVEL');m.width=rounding;m.segments=2
  bpy.ops.object.modifier_apply(modifier=m.name)
 o.data.materials.append(material(col));return o
def rings(name,spec,col,n=20,flatface=1,cap=True):
 # z, x radius, depth radius, y centre, optional x centre; smooth lofts.
 vs=[]
 for z,rx,ry,cy,*cx in spec:
  for j in range(n):
   t=2*pi*j/n
   y=sin(t);y=math.copysign(abs(y)**flatface,y)
   vs.append(((cx[0] if cx else 0)+rx*cos(t),cy+ry*y,z))
 fs=[]
 for k in range(len(spec)-1):
  for j in range(n):fs.append((k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j))
 if cap:fs+=[tuple(reversed(range(n))),tuple((len(spec)-1)*n+j for j in range(n))]
 return mesh(name,vs,fs,col)
def tube(name,points,r,col,n=8,scale=1):
 # Smooth tapered, elliptical swept section using transport-like fixed basis.
 if name in ('Mecha frontal','Mecha têmpora','Ondas longas','Rabo atado','Volta coque'):
  pp=[Vector(p) for p in points];rr=r;points=[];r=[]
  for j in range(len(pp)-1):
   a=pp[max(0,j-1)];b=pp[j];c=pp[j+1];d=pp[min(len(pp)-1,j+2)]
   for k in range(3):
    t=k/3
    points.append(tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)))
    r.append(rr[j]+(rr[j+1]-rr[j])*t)
  points.append(tuple(pp[-1]));r.append(rr[-1])
 vs=[]
 for i,p in enumerate(points):
  t=Vector(points[min(i+1,len(points)-1)])-Vector(points[max(i-1,0)])
  t.normalize();ref=Vector((0,1,0))
  if abs(t.dot(ref))>.91:ref=Vector((1,0,0))
  v=t.cross(ref).normalized(); w=t.cross(v).normalized()
  ri=r[i] if isinstance(r,(list,tuple)) else r
  for j in range(n):vs.append(tuple(Vector(p)+v*cos(2*pi*j/n)*ri+w*sin(2*pi*j/n)*ri*scale))
 fs=[tuple(reversed(range(n)))]
 for i in range(len(points)-1):
  for j in range(n):fs.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
 fs.append(tuple((len(points)-1)*n+j for j in range(n)))
 return mesh(name,vs,fs,col)
def cloth_panel(name,rows,col):
 # Custom curving garment surface across torso; rows z, half-width, y edge, y centre
 vs=[];n=9
 for z,r,edge,center in rows:
  for j in range(n):
   u=(j/(n-1)*2-1);vs.append((u*r,center+(edge-center)*u*u,z))
 fs=[]
 for i in range(len(rows)-1):
  for j in range(n-1):fs.append((i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j))
 o=mesh(name,vs,fs,col);m=o.modifiers.new('Espessura tecido','SOLIDIFY');m.thickness=.002
 bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=m.name)
 return o
def almond(name,x,y,z,rx,rz,col,surface=None):
 # convex front-visible lenticular sculpt, no spherical googly eye.
 n=20;vs=[(x,(surface(x,z)-.005 if surface else y-.007),z)]
 for f in (.55,1):
  for j in range(n):
   t=2*pi*j/n
   xx=x+f*rx*cos(t);zz=z+rz*f*sin(t)*(.70+.30*abs(sin(t)))
   yy=surface(xx,zz)-(.005-.004*f) if surface else y+.003*f
   vs.append((xx,yy,zz))
 fs=[]
 for j in range(n):
  fs.append((0,1+j,1+(j+1)%n))
  fs.append((1+j,1+n+j,1+n+(j+1)%n,1+(j+1)%n))
 return mesh(name,vs,fs,col)
def face(sex,skin,hair,seed,style):
 rng=random.Random(seed);f=sex=='f'
 # Individual oval/jaw profile; compact adult protrusions.
 chin=(.050,.063,.060,.070)[seed%4] if f else (.071,.078,.088,.071)[seed%4];rx=(.106 if f else .114)*(1+(-.054,.02,.072,-.025)[seed%4])
 ry=.101 if f else .107
 eyeW=(.027,.028,.026,.029)[seed%4];eyeZ=1.635+(.001,.003,-.0015,0)[seed%4];eyeX=(.042,.044,.045,.040)[seed%4]
 profile=[
  (1.475,chin*.63,.055,-.006),(1.488,chin,.070,-.008),(1.514,rx*.82,.088,-.008),
  (1.548,rx*.94,ry*.95,-.001),(1.589,rx,ry,0),(1.630,rx*.99,ry*.99,.001),
  (1.674,rx*.97,ry*.99,.006),(1.713,rx*.89,ry*.92,.013),
  (1.752,rx*.69,ry*.74,.019),(1.781,rx*.37,ry*.43,.021),(1.793,.002,.002,.024)
 ]
 def profile_at(z):
  for j in range(len(profile)-1):
   a,b=profile[j],profile[j+1]
   if z<=b[0]:
    t=max(0,min(1,(z-a[0])/(b[0]-a[0])))
    return tuple(a[k]+(b[k]-a[k])*t for k in (1,2,3))
  return profile[-1][1:]
 # Sculpt the bridge and tip directly into a fine continuous mesh, with
 # socket depressions and the two small nasal wings (no detached spheres).
 def displacement(x,z):
  g=lambda q,w: math.exp(-.5*(q/w)**2)
  bridge=.013*g(x,.013)*g(z-1.619,.019)
  tip=(.032 if f else .039)*g(x,.014)*g(z-1.590,.0105)
  ala=.008*(g(x-.016,.007)+g(x+.016,.007))*g(z-1.581,.006)
  socket=-.004*(g(x-eyeX,.023)+g(x+eyeX,.023))*g(z-eyeZ,.013)
  philtrum=.004*g(x,.018)*g(z-1.552,.006)
  return bridge+tip+ala+socket+philtrum
 def face_surface(x,z):
  xr,yr,yc=profile_at(z);v=sqrt(max(.001,1-(x/xr)**2));return yc-yr*v**.77-displacement(x,z)*max(0,min(1,(v-.62)/.23))
 vs=[];fs=[];N=64;R=34
 for i in range(R+1):
  z=profile[0][0]+i/R*(profile[-1][0]-profile[0][0]);xr,yr,yc=profile_at(z)
  for j in range(N):
   a=2*pi*j/N;x=xr*cos(a);v=sin(a);y=yc+yr*math.copysign(abs(v)**.77,v)
   if v<-.62:y-=displacement(x,z)*min(1,(-v-.62)/.23)
   vs.append((x,y,z))
 for i in range(R):
  for j in range(N):fs.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
 fs.extend([tuple(reversed(range(N))),tuple(R*N+j for j in range(N))]);mesh('Cabeça · escultura contínua',vs,fs,skin)
 deep=mix(skin,'#5f382d',.29);edge=mix(skin,'#9f5046',.32)
 for side in (-1,1):
  ell('Orelha', (side*rx,.007,1.594),(.022,.025,.039),skin,(0,side*.14,0),12,8)
  ell('Concha orelha',(side*(rx+.015),-.006,1.594),(.006,.017,.023),deep,(0,side*.16,0),10,6)
  x=side*eyeX
  # Eyes slightly inset to cheeks, darker eyelid rim and ivory sclera.
  almond('Pálpebra',x,-.092,eyeZ,eyeW+.002,.012,deep,face_surface)
  almond('Esclera',x,-.096,eyeZ,eyeW,.0095,'#e3d9c6',lambda xx,zz:face_surface(xx,zz)-.0008)
  iris=['#5c6654','#725140','#586a73','#6e6943'][seed%4]
  yy=face_surface(x,eyeZ)-.006
  ell('Íris',(x,yy,eyeZ-.0005),(.0095,.0019,.0095),iris,u=14,v=6)
  ell('Pupila',(x,yy-.002,eyeZ-.0005),(.0045,.001,.005),'#251e1d',u=10,v=6)
  ell('Brilho',(x-.0028,yy-.003,eyeZ+.0025),(.0013,.0007,.0015),'#fff8e9',u=8,v=5)
  brows=[(x-side*.026,1.658),(x-side*.007,1.663+(seed%3)*.001),(x+side*.012,1.664),(x+side*.027,1.658)]
  tube('Sobrancelha',[(xx,face_surface(xx,zz)-.001,z) for xx,z in brows for zz in [z]],[.0015,.0035,.003,.001],mix(hair,'#332421',.20),8,.7)
 # Nostril shadow is fitted on the sculpt, never a detached nasal wing.
 for side in (-1,1):
  xx=side*.012;zz=1.5775
  ell('Narina',(xx,face_surface(xx,zz)-.0005,zz),(.0037,.001,.0016),mix(skin,'#4b2925',.48),u=9,v=5)
 # Small closed expression shaped cupid bow and lower lip.
 y=face_surface(0,1.544)-.001;z=1.544
 tube('Lábio superior',[(-.026,y+.006,z+.001),(-.010,y-.004,z+.002),(0,y-.005,z),( .010,y-.004,z+.002),(.026,y+.006,z+.001)],[.0015,.003,.0028,.003,.0015],edge,8,.80)
 tube('Lábio baixo',[(-.024,y+.006,z-.001),(-.010,y-.003,z-.003),(0,y-.005,z-.004),(.010,y-.003,z-.003),(.024,y+.006,z-.001)],[.0012,.0032,.0038,.0032,.0012],mix(skin,edge,.7),8,.7)
 if style=='beard':
  rings('Barba · maxilar',[(1.477,.046,.050,-.012),(1.486,.070,.080,-.015),(1.515,.096,.086,-.008),(1.538,.102,.095,-.001)],hair,24,.8)
  # Restore mouth atop beard contour and short whisker shape.
  tube('Bigode',[(-.032,-.103,1.556),(-.016,-.111,1.560),(0,-.111,1.557),(.016,-.111,1.560),(.032,-.103,1.556)],[.002,.008,.004,.008,.002],hair,9)
 # Hair cap varying hairline with arc toward temples, nape. Smooth sculpted shell.
 center=Vector((0,.013,1.650));hrx=rx+.015;hry=ry+.021;hrz=.160
 N=40;R=10;vs=[];fs=[]
 for k in range(R+1):
  for j in range(N):
   a=2*pi*j/N
   front=max(0,-sin(a))
   # Top at forehead, sides to ears, back below ears.
   maxang=2.24-(1.05 if not f else 1.04)*front**2
   if style=='crop':maxang-=.13
   ang=.015+(maxang-.015)*k/R
   shift=.006*sin(a*3)*sin(ang)
   z=center.z+hrz*cos(ang);xr,yr,yc=profile_at(z)
   hx=max(hrx*sin(ang),xr+.009);hy=max(hry*sin(ang),yr+.012)
   if z>1.79: hx=hrx*sin(ang);hy=hry*sin(ang)
   vs.append((hx*cos(a)+shift,yc+hy*sin(a),z))
 for k in range(R):
  for j in range(N):fs.append((k*N+j,(k+1)*N+j,(k+1)*N+(j+1)%N,k*N+(j+1)%N))
 fs.append(tuple(reversed(range(N))))
 mesh('Cabelo · calota esculpida',vs,fs,hair)
 # Locks follow head curvature, layered values. Side-swept arcs in front.
 warm=mix(hair,'#c99b64',.15);shadow=mix(hair,'#201c21',.15)
 for j in range(7):
  u=(j-3)/3
  x=.087*u;side=(1 if seed%2 else -1)
  xend=x+side*.038*(1-abs(u)*.4)
  zend=1.704+.024*abs(u)+(j%2)*.005
  if style=='wave':
   xend=max(-.098,min(.098,x+side*(.064+.018*(1-abs(u)))));zend=1.69+.042*abs(u)
  elif style=='bob':
   xend=x+.019;zend=1.712+.014*abs(u)
  if style=='crop':zend+=.011
  pts=[(x*.45,.018,1.805-.016*abs(u)),(x*.78,-.045,1.790-.017*abs(u)),(x,-.086,1.76-.010*abs(u)),(xend,-.100+.016*abs(u),zend)]
  tube('Mecha frontal',pts,[.003,.016,.017,.0014],warm if j%3==0 else hair,9,.58)
 # side sections, no bare temple; loose/tucked variants.
 for side in (-1,1):
  if f:
   end=1.505 if style=='bob' else 1.473 if style in ('braid','sidebraid','pony','longpony','wave') else 1.52
   for j in range(3):
    pts=[(side*(rx*.65+j*.005),-.058+.026*j,1.768-.006*j),
     (side*(rx+.006+j*.003),-.054+.025*j,1.688),
     (side*(rx+.010),-.035+.024*j,1.589),
     (side*(rx-.012),-.018+.024*j,end+.010*j)]
    tube('Mecha têmpora',pts,[.013,.021,.020,.002],warm if j==1 else hair,9,.80)
 if style in ('bun','highbun'):
  ell('Coque',(0,.113,1.727 if style=='bun' else 1.800),(.080,.075,.093 if style=='bun' else .067),hair,u=20,v=12)
  for j in range(7):
   a=2*pi*j/7
   offset=.073 if style=='highbun' else 0
   tube('Volta coque',[(.05*cos(a),.145,1.73+offset+.057*sin(a)),(.065*cos(a+.4),.151,1.729+offset+.06*sin(a+.4)),(.033*cos(a+1),.184,1.729+offset+.037*sin(a+1))],[.008,.011,.004],warm if j%2 else hair,8)
 elif style in ('braid','sidebraid','pony','longpony','wave','bob'):
  tail=1.38 if style!='wave' else 1.42
  if style=='bob':tail=1.486
  if style in ('wave','bob'):
   for side in (-1,1):
    for j in range(4):
     pts=[(side*(.065+.01*j),.077,1.746-.014*j),(side*(.112+.008*j),.076,1.631),(side*(.119+.006*j),.042,1.541),(side*(.099+.008*j),.038,tail+.015*j)]
     tube('Ondas longas',pts,[.016,.027,.026,.003],warm if j==2 else hair,10,.78)
  elif style in ('pony','longpony'):
   tube('Rabo atado',[(0,.103,1.701),(.013,.147,1.648),(.044,.16,1.548),(.059,.117,1.27 if style=='longpony' else 1.422)],[.041,.060,.049,.002],hair,14,.8)
   tube('Laço',[(0,.118,1.696),(0,.139,1.681)],[.047,.047],mix(hair,'#c5a36a',.5),12)
  else:
   for i in range(13 if style=='sidebraid' else 10):
    a=i*pi/2.25
    bx=(.10+.075*min(1,i/5)) if style=='sidebraid' else .02;by=(.035-.11*min(1,i/5)) if style=='sidebraid' else .12
    ell('Trança',(bx+.020*sin(a),by+.011*cos(a),1.59-i*.023),(.030-.0013*i,.030-.001*i,.029),warm if i%3==0 else hair,(0,.22*sin(a),.4*cos(a)),12,7)
   if style=='sidebraid':tube('Fita',[(.175,-.075,1.312),(.175,-.075,1.330)],[.020,.020],'#b3986d',12)
   else:tube('Fita',[(.02,.121,1.378),(.02,.121,1.392)],[.023,.023],'#b3986d',12)
 if style=='curl':
  for i in range(9):
   a=pi+i*pi/8
   ell('Cachos',(.086*cos(a),.045+.067*sin(a),1.759+.013*sin(i*2)),(.034,.034,.030),hair if i%3 else warm,u=12,v=8)
 return rx
def body(sex,skin,hair,cloth,accent,job,seed):
 f=sex=='f';dark=mix(cloth,'#34292a',.66);hem=mix(cloth,'#0e302c',.20)
 # Shoulder seam center preserved +/- .255, top elbow contact with WorkRig.
 rings('Túnica · torso',[(.736,.194,.119,.008),(.78,.215,.135,.008),(.86,.198,.133,.004),(.95,.155 if f else .179+(.008 if job in ('smith','cook','miner') else 0),.108 if f else .119,0),
  (1.038,.166 if f else .183+(.014 if job in ('smith','cook','miner') else 0),.116 if f else .132,0),(1.15,.199 if f else .220,.133 if f else .127,-.004),
  (1.25,.218 if f else .233,.121,0),(1.30,.235 if f else .245,.110,.003),(1.325,.236 if f else .245,.101,.003),(1.379,.146,.086,.005),(1.418,.076,.063,.004)],cloth,28,.82)
 rings('Pescoço',[(1.370,.065,.055,.007),(1.414,.057,.057,.008),(1.475,.060,.054,.004),(1.494,.069,.061,.001)],skin,18)
 rings('Colar · vivo bordado',[(1.397,.092,.074,.004),(1.421,.081,.064,.004),(1.431,.078,.064,.004)],accent,22)
 for s in [-1,1]:
  ell('Ombro · manga',(s*.224,0,1.289),(.069,.078,.067),cloth,(0,s*.25,0),16,9)
  tube('Costura ombro',[(s*.086,-.055,1.405),(s*.158,-.067,1.371),(s*.208,-.067,1.33)],[.0015,.002,.0015],hem,7)
 # Belt overlaps tunic and creates useful silhouette.
 rings('Cinto couro',[(.905,.165 if f else .185,.117,0),(.922,.169 if f else .186,.118,0),(.970,.165 if f else .185,.115,0)],dark,24)
 if job not in ('smith','woodworker','cook','tailor','farmer'):
  box('Fivela',(0,-.122,.941),(.078,.020,.054),accent,rounding=.006)
  box('Fivela vazada',(0,-.134,.941),(.046,.011,.031),dark,rounding=.004)
  box('Pino cinto',(.004,-.143,.941),(.042,.007,.009),accent,rounding=.002)
 # Neckline panel, varied work-specific layered silhouettes.
 if job in ('smith','woodworker','cook','tailor','farmer'):
  apron= '#49392d' if job=='smith' else mix(cloth,accent,.45)
  cloth_panel('Avental · contorno',[(.70,.16,-.119,-.16),(.76,.172,-.127,-.169),(.94,.153,-.126,-.151),(1.06,.116,-.115,-.155),(1.15,.106,-.128,-.161),(1.25,.103,-.116,-.147),(1.28,.101,-.103,-.139)],apron)
  for s in [-1,1]:
   tube('Alça avental',[(s*.10,-.142,1.28),(s*.10,-.097,1.353),(s*.123,-.020,1.387),(s*.125,.082,1.322),(s*.120,.123,1.21)],[.014]*5,dark,8,.35)
  cloth_panel('Bolso do avental',[(.78,.087,-.167,-.180),(.877,.087,-.152,-.163)],mix(apron,'#b18e65',.20))
  for j in range(5):
   s=(j-2)*.026
   tube('Ponto de costura',[(s,-.182,.79),(s+.012,-.182,.79)],.0018,accent,5)
 elif job in ('hunter','fletcher','forager'):
  # Short shoulder cape, divided front clasp.
  rings('Manto nos ombros',[(1.21,.247,.145,.007),(1.28,.255,.128,.008),(1.342,.169,.094,.010),(1.394,.086,.068,.006)],mix(cloth,'#324237',.42),28)
  box('Fecho capa',(0,-.134,1.285),(.061,.024,.039),accent)
 elif job in ('teacher','healer','reception','merchant'):
  # narrow embroidered folded surcoat fronts, shawl and paired lapels.
  rings('Pala sobreposta',[(1.255,.238,.142,.003),(1.305,.249,.129,.003),(1.366,.187,.105,.003),(1.431,.084,.077,.004)],mix(cloth,'#e0d6b8',.15),28)
  for s in [-1,1]:
   tube('Vivo gola',[(s*.077,-.068,1.428),(s*.094,-.104,1.364),(s*.075,-.137,1.265),(s*.030,-.138,1.17)],[.005,.009,.009,.004],accent,8,.65)
  # vertical piping visible beyond social robes.
  tube('Frente tunica',[(0,-.133,1.18),(0,-.126,1.04),(0,-.119,.974)],[.006,.006,.004],accent,8)
 else:
  for s in [-1,1]:
   tube('Gola de trabalho',[(s*.074,-.065,1.427),(s*.098,-.094,1.355),(s*.032,-.132,1.21)],[.007,.009,.006],accent,8)
  for i in range(4):
   ell('Botão de osso',(0,-.136,1.18-i*.05),(.007,.004,.007),accent,u=10,v=6)
 if job not in ('smith','cook','tailor','farmer'):
  # Satchel back / pouch side, visible but not obstructing the hand rig.
  box('Bolsa couro',(.168,-.072,.842),(.108,.096,.145),dark,rot=(0,-.17,-.12),rounding=.021)
  box('Aba bolsa',(.170,-.127,.881),(.111,.022,.068),mix(dark,accent,.30),rounding=.013)
  ell('Fecho bolsa',(.170,-.141,.865),(.008,.003,.008),accent,u=10,v=6)
 if job=='reception':
  ell('Broche Rosa dos Ventos',(0,-.141,1.24),(.032,.010,.032),accent,u=14,v=8)
  for a in range(4):
   angle=a*pi/2;
   tube('Rosa dos Ventos',[(.007*cos(angle),-.153,1.24+.007*sin(angle)),(.026*cos(angle),-.152,1.24+.026*sin(angle))],.003,cloth,7)
 if job in ('miner','reception','teacher','water'):
  for j in range(2):
   z=.79+j*.012
   tube('Bainha',[(-.166,-.097,z),(-.092,-.135,z),(0,-.141,z),(.092,-.135,z),(.166,-.097,z)],.0035,accent,7)
def headwear(job,skin,hair,cloth,accent):
 if job=='cook':
  linen='#e4d4b6'
  rings('Touca de linho',[(1.730,.114,.112,.012),(1.752,.129,.121,.015),(1.81,.132,.124,.018),(1.85,.113,.101,.025),(1.86,.067,.071,.025)],linen,28)
  rings('Faixa da touca',[(1.727,.117,.115,.013),(1.749,.128,.122,.014),(1.755,.128,.122,.014)],'#c7b898',28)
  for j in range(6):
   a=2*pi*j/6
   tube('Prega da touca',[(.111*cos(a),.015+.111*sin(a),1.752),(.125*cos(a),.017+.121*sin(a),1.803),(.090*cos(a),.025+.086*sin(a),1.850)],[.002,.006,.0015],'#c9bda6',6)
 elif job=='miner':
  rings('Capacete couro reforçado',[(1.744,.135,.126,.01),(1.770,.134,.130,.010),(1.810,.108,.108,.018),(1.833,.060,.063,.021),(1.841,.004,.004,.021)],'#6d6251',28)
  rings('Aro do capacete',[(1.733,.148,.139,.012),(1.748,.143,.137,.012),(1.755,.137,.129,.012)],'#887c63',28)
  box('Placa de latão', (0,-.127,1.756),(.059,.018,.030),accent,rounding=.006)
 elif job=='farmer':
  rings('Chapéu trançado',[(1.746,.151,.145,.013),(1.765,.184,.175,.013),(1.777,.183,.174,.013),(1.789,.125,.123,.015),(1.830,.117,.107,.020),(1.844,.066,.067,.021)],'#b59a60',32)
  rings('Fita chapéu',[(1.789,.127,.122,.015),(1.810,.124,.118,.015)],mix(cloth,'#4b3526',.5),28)
 elif job=='water':
  # folded cloth across upper temples and tied nape
  rings('Lenço azul',[(1.738,.116,.115,.013),(1.758,.119,.116,.015),(1.778,.109,.107,.016)],mix(cloth,'#b7d4d0',.20),30)
  tube('Nó do lenço',[(.07,.097,1.756),(.12,.11,1.727),(.12,.08,1.678)],[.021,.017,.002],cloth,10,.72)
def static_arms(sex,skin,cloth,accent):
 for s in [-1,1]:
  tube('Manga braço',[(s*.225,0,1.324),(s*.270,.006,1.22),(s*.295,.008,1.08)],[.064,.068,.054],cloth,14,.92)
  tube('Braçadeira',[(s*.293,.008,1.093),(s*.296,.008,1.072)],[.054,.052],accent,14,.92)
  tube('Antebraço',[(s*.297,.006,1.08),(s*.311,-.014,.985),(s*.315,-.030,.933)],[.042,.040,.030],skin,14,.85)
  ell('Mão',(s*.316,-.035,.894),(.035,.023,.053),skin,(.07,0,s*.07),14,8)
  ell('Polegar',(s*.294,-.056,.913),(.014,.013,.027),skin,(.20,0,s*.25),10,6)
def leg(sex,cloth,accent,job):
 dark=mix(cloth,'#292723',.70);leather='#4b352b' if sex=='f' else '#514038'
 rings('Calça', [(-.415,.066,.071,.003),(-.323,.069,.077,.001),(-.215,.078,.085,.002),(-.111,.089,.096,0),(.120,.085,.092,0)],dark,18,.93)
 rings('Bota · cano',[(-.569,.078,.082,-.008),(-.53,.075,.081,0),(-.43,.078,.082,.006),(-.39,.082,.089,.006)],leather,18)
 rings('Bota · pé',[(-.644,.082,.143,-.064),(-.624,.084,.151,-.065),(-.592,.085,.148,-.06),(-.562,.076,.116,-.055),(-.535,.071,.079,-.020)],leather,18,.86)
 rings('Sola',[(-.644,.085,.147,-.064),(-.623,.087,.155,-.064)],'#2e2724',18,.86)
 rings('Vivo cano',[(-.411,.086,.090,.005),(-.389,.086,.090,.005)],mix(leather,accent,.26),18)
 for i in range(2):
  z=-.457-i*.039
  tube('Tira bota',[(-.067,-.050,z),(0,-.087,z),(.067,-.050,z)],.006,mix(leather,accent,.35),7)
def collection(name):
 c=bpy.data.collections.new(name);scene.collection.children.link(c);return c
def render_collection(c,location=(0,0,0)):
 # Editable source collections remain at identity; art lineup instance only.
 o=bpy.data.objects.new(c.name,None);scene.collection.objects.link(o);o.instance_type='COLLECTION';o.instance_collection=c;o.location=location;return o
def export_geometry(name,source,offset=(0,0,0)):
 # Combine source parts using evaluated transforms; preserve per-corner color,
 # smooth normals, no topology loss. Source files retain editable subparts.
 vs=[];fs=[];colors=[];smooth=[]
 for o in source:
  if o.type!='MESH':continue
  me=o.data;base=len(vs)
  vs.extend(tuple(o.matrix_world@v.co+Vector(offset)) for v in me.vertices)
  for p in me.polygons:
   fs.append(tuple(base+i for i in p.vertices));smooth.append(p.use_smooth)
   mat=me.materials[p.material_index] if me.materials else None
   attr=me.color_attributes.get('Color')
   if attr and attr.domain in ('POINT','CORNER'):
    colors.append([tuple(attr.data[me.loops[li].vertex_index if attr.domain=='POINT' else li].color) for li in p.loop_indices])
   else:colors.append([tuple(mat.diffuse_color) if mat else (1,1,1,1)]*len(p.loop_indices))
 me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update()
 o=bpy.data.objects.new(name,me);EXPORT.objects.link(o)
 ca=me.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
 me.color_attributes.active_color=ca
 for i,p in enumerate(me.polygons):
  p.use_smooth=smooth[i]
  for j,c in zip(p.loop_indices,colors[i]):ca.data[j].color=c
 me.materials.append(WHITE)
 return o
def render_settings(path,resx,resy):
 scene.render.engine='CYCLES';scene.cycles.samples=32
 scene.cycles.use_denoising=False
 scene.render.resolution_x=resx;scene.render.resolution_y=resy;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.filepath=str(path)
 scene.world.color=(.18,.18,.18)
 scene.view_settings.view_transform='AgX'
def area(name,loc,power,color,size,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def camera(loc,target,ortho):
 d=bpy.data.cameras.new('Câmera');o=bpy.data.objects.new('Câmera',d);scene.collection.objects.link(o);o.location=loc
 o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=ortho;scene.camera=o;return o
WHITE=material('#ffffff')
# White material supplies vertex color to runtime and to GLB.
EXPORT=collection('EXPORT_RUNTIME')
exec(compile((HERE/'referencia'/'personagens.py').read_text(),str(HERE/'referencia'/'personagens.py'),'exec'))
metadata={}
limit=os.environ.get('NPC_LIMIT')
for i,row in enumerate(PEOPLE):
 id,name,sex,skin,hair,cloth,accent,job,style=row
 if limit and id not in limit.split(','):continue
 reference=id in REFPAL
 extra={}
 COL=collection(id+' · tronco')
 if reference:
  ref_upper(id)
  pal=REFPAL[id];skin,hair,cloth,accent=(pal[k] for k in ('skin','hair','cloth','accent'))
  bpy.context.view_layer.update()
  crown=REFDATA[id]['crown'];top=max((o.matrix_world@v.co).z for o in COL.objects if o.type=='MESH' for v in o.data.vertices)
  if top>crown+.001:
   mul=(pal['height']-crown)/(top-crown)
   for o in COL.objects:
    if o.type!='MESH':continue
    m=o.matrix_world.copy();inv=m.inverted()
    for vert in o.data.vertices:
     p=m@vert.co
     if p.z>crown:p.z=crown+(p.z-crown)*mul;vert.co=inv@p
 else:
  body(sex,skin,hair,cloth,accent,job,i);face(sex,skin,hair,i,style);headwear(job,skin,hair,cloth,accent)
 upper=COL
 if reference:
  for part in ('sleeve','forearm','hand_l','hand_r'):
   COL=collection(id+' · '+part);COL.use_fake_user=True
   if part.startswith('hand_'):ref_hand(id,part[-1])
   else:ref_limb(id,part)
   extra[part]=COL
 COL=collection(id+' · braços')
 if reference:ref_static(id,extra)
 else:static_arms(sex,skin,cloth,accent)
 arms=COL
 COL=collection(id+' · pernas')
 if reference:ref_leg(id)
 else:leg(sex,cloth,accent,job)
 legs=COL
 bpy.context.view_layer.update()
 export_geometry('npc_'+id+'_upper',upper.objects)
 export_geometry('npc_'+id+'_full',list(upper.objects)+list(arms.objects))
 export_geometry('npc_'+id+'_leg',legs.objects)
 for part,c in extra.items():export_geometry('npc_'+id+'_'+part,c.objects)
 if reference:
  for key,maxtris in [('upper',30000),('full',34000)]:
   o=bpy.data.objects['npc_'+id+'_'+key];o.data.calc_loop_triangles();n=len(o.data.loop_triangles)
   if n>maxtris:
    bpy.context.view_layer.objects.active=o
    d=o.modifiers.new('Orçamento da arte de referência','DECIMATE');d.ratio=maxtris/n;d.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=d.name)
   print('REF_NEAR',id,key,n,'=>',maxtris if n>maxtris else n)
 if not limit or reference:
  for key,ratio in (('upper',.28),('full',.28),('leg',.4)):
   src=bpy.data.objects['npc_'+id+'_'+key]
   far=src.copy();far.data=src.data.copy();far.name=src.name+'_far';EXPORT.objects.link(far)
   bpy.context.view_layer.objects.active=far
   m=far.modifiers.new('LOD distância','DECIMATE');m.ratio=ratio;m.use_collapse_triangulate=True
   bpy.ops.object.modifier_apply(modifier=m.name)
 metadata[id]={'name':name,'gender':'woman' if sex=='f' else 'man','skin':skin,'cloth':cloth,'hair':hair,'accent':accent,'profession':job,'height':REFPAL[id]['height'] if reference else round(STATURE['baseCrownMeters']*STATURE['scaleById'][id],3),'scale':1 if reference else STATURE['scaleById'][id]}
 if reference:metadata[id]['rig']=REFPAL[id]['rig']
 # Move source to hidden rendering collection after export; individual objects
 # remain accessible/editable. Instances use collections regardless of linking.
 for c in [upper,arms,legs,*extra.values()]:scene.collection.children.unlink(c)
# export only generated meshes; no lights or source duplicates
bpy.ops.object.select_all(action='DESELECT')
for o in EXPORT.objects:o.select_set(True)
bpy.context.view_layer.objects.active=next(iter(EXPORT.objects))
out=HERE/'npcs.raw.glb' if limit else DEST/'npcs.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_yup=True,export_normals=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_materials='EXPORT')
if not limit:(DEST/'npcs.json').write_text(json.dumps(metadata,indent=2,ensure_ascii=False)+'\n')
# Hide exported geometry from render; show assembled editable sources.

for o in list(EXPORT.objects):
 me=o.data;bpy.data.objects.remove(o,do_unlink=True)
 if me.users==0:bpy.data.meshes.remove(me)
bpy.data.collections.remove(EXPORT)
art=[]
n=len(metadata);mid=(n-1)/2;step=.86
for i,id in enumerate(metadata):
 x=(i-mid)*step
 if n>7:x=(i%7-3)*step
 z=0 if n<=7 or i<7 else -2.03
 scale=metadata[id]['scale']
 for suffix in (' · tronco',' · braços'):
  c=bpy.data.collections[id+suffix];inst=render_collection(c,(x,0,z));inst.scale=(scale,)*3;art.append(inst)
 c=bpy.data.collections[id+' · pernas']
 for s in [-1,1]:
  rig=metadata[id].get('rig');hx=rig['hipX'] if rig else .108;hy=rig['hipY'] if rig else .644
  inst=render_collection(c,(x+s*hx*scale,0,z+hy*scale));inst.scale=(scale,)*3;art.append(inst)
# Save a source file with originals held by collection instances.
scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.28,.32,.36,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.35
target=(0,0,.95 if n<=7 else -.1)
area('Luz principal',(-4,-5,6),950,(1,.85,.70),4,target)
area('Preenchimento',(4,-4,3),650,(.68,.83,1),4,target)
area('Contraluz',(0,3,5),1000,(1,.79,.56),3,target)
cam=camera((.0,-8,1.1 if n<=7 else .2),target,max(3.00 if limit else 2.15,step*(min(n,7)+.18)))
render_settings(HERE/('preview.png' if limit else 'moradores.png'),1440 if n>3 else 1000,1120 if n>7 else 720)
if not limit:
 bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Moradores-do-Santuario.blend'),compress=True)
else:bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Referencia-Preview.blend'),compress=True)
bpy.ops.render.render(write_still=True)
# Bust portrait with isolated selected source; move only preview instance positions.
if not limit:
 scene.camera.location=(4.4,-8,.5)
 scene.camera.rotation_euler=(Vector(target)-scene.camera.location).to_track_quat('-Z','Y').to_euler()
 scene.camera.data.ortho_scale=6.25
 render_settings(HERE/'moradores-3-4.png',1440,1120)
 bpy.ops.render.render(write_still=True)
if 'elara' in metadata:
 for inst in art:
  inst.hide_render=not inst.instance_collection.name.startswith('elara')
  if not inst.hide_render:
   inst.location.x-=((list(metadata).index('elara')-(len(metadata)-1)/2)*.86) if limit else 3*.86
   if not limit:inst.location.z+=2.03
 scene.camera.location=(.9,-3.2,1.53)
 scene.camera.rotation_euler=(Vector((0,0,1.49))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
 scene.camera.data.ortho_scale=.49
 render_settings(HERE/('rosto-preview.png' if limit else 'elara-3-4.png'),960,960)
 bpy.ops.render.render(write_still=True)
print('NPC_EXPORT_OK',list(metadata),out)
