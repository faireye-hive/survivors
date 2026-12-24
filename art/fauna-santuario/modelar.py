"""Fauna do Novo Santuário: geometria original em Blender 4.3, metros.
blender -b -t 4 -P art/fauna-santuario/modelar.py
Eixos: X lateral, Y altura, +Z frente no jogo; X,-Z,Y no Blender.
"""
import bpy,bmesh,math,json,os,random
from mathutils import Vector,Matrix,Euler
from math import sin,cos,pi
from pathlib import Path
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1];DEST=ROOT/'assets/bestiario';DEST.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.unit_settings.system='METRIC'
def B(v):return Vector((v[0],-v[2],v[1]))
def G(v):return(v.x,v.z,-v.y)
def rgba(h):
 h=h.lstrip('#');a=[int(h[i:i+2],16)/255 for i in(0,2,4)]
 return tuple(u/12.92 if u<=.04045 else ((u+.055)/1.055)**2.4 for u in a)+(1,)
def mix(a,b,t):
 if isinstance(a,str):a=rgba(a)
 if isinstance(b,str):b=rgba(b)
 t=max(0,min(1,t));return tuple(x*(1-t)+y*t for x,y in zip(a,b))
def pigment(v,c,n=.045):
 x,y,z=v;k=1+n*(.6*sin(x*97+z*72)*cos(y*83-z*43)+.4*sin(x*149-y*113+z*51))
 c=rgba(c) if isinstance(c,str) else c
 return tuple(min(1,max(0,u*k)) for u in c[:3])+(1,)
M=bpy.data.materials.new('Pigmento • fauna autoral');M.use_nodes=True
nodes=M.node_tree.nodes;p=nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.72
attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Pigmento';M.node_tree.links.new(attr.outputs['Color'],p.inputs['Base Color'])
rigs={};shapes={};cols={};sp=None;part=None
def rig(id):
 global sp,part
 sp=id;c=bpy.data.collections.new(id+' · fauna editável');scene.collection.children.link(c);cols[id]=c;rigs[id]={}
def joint(id,pos,parent=None):
 global part
 o=bpy.data.objects.new(sp+'_'+id,None);cols[sp].objects.link(o);o.empty_display_type='PLAIN_AXES';o.empty_display_size=.025
 o['joint']=id;o['origin_game']=list(pos)
 if parent:
  q=rigs[sp][parent];o.parent=q;o.location=B(pos)-B(q['origin_game'])
 else:o.location=B(pos)
 rigs[sp][id]=o;shapes[(sp,id)]=[];part=id;return o
def setpart(id):
 global part
 part=id
def mesh(name,verts,faces,colors,smooth=True):
 me=bpy.data.meshes.new(sp+' · '+name);origin=B(rigs[sp][part]['origin_game'])
 me.from_pydata([B(v)-origin for v in verts],[],faces);me.update()
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();me.update()
 ca=me.color_attributes.new(name='Pigmento',type='BYTE_COLOR',domain='POINT');me.color_attributes.active_color=ca
 for i,v in enumerate(verts):
  c=colors(v,i) if callable(colors) else colors
  ca.data[i].color=rgba(c) if isinstance(c,str) else c
 for p in me.polygons:p.use_smooth=smooth
 me.materials.append(M);o=bpy.data.objects.new(sp+' · '+name,me);cols[sp].objects.link(o);o.parent=rigs[sp][part];shapes[(sp,part)].append(o);return o
def loft(name,rows,col,n=20,noise=0.0,interp=2):
 rows=[Vector(r) for r in rows];seq=[]
 for k in range(len(rows)-1):
  a,b,c,d=rows[max(0,k-1)],rows[k],rows[k+1],rows[min(len(rows)-1,k+2)]
  for i in range(interp):
   t=i/interp;x,y,z=b.lerp(c,t)[:3];r=.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
   seq.append((x,y,z,max(.0006,r[3]),max(.0006,r[4])))
 seq.append(tuple(rows[-1]));v=[];f=[]
 for k,(x,y,z,rx,ry) in enumerate(seq):
  for i in range(n):
   a=2*pi*i/n
   wave=noise*(.55*sin(a*9+z*48)+.30*cos(a*15-z*61)+.15*sin(a*19+z*31))
   v.append((x+max(.0005,rx+wave)*cos(a),y+max(.0005,ry+wave)*sin(a),z))
 for k in range(len(seq)-1):
  for i in range(n):f.append((k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i))
 f.extend([tuple(reversed(range(n))),tuple((len(seq)-1)*n+i for i in range(n))]);return mesh(name,v,f,col)
def curve(points,steps):
 pp=[Vector(v) for v in points];out=[]
 for k in range(len(pp)-1):
  a,b,c,d=pp[max(0,k-1)],pp[k],pp[k+1],pp[min(len(pp)-1,k+2)]
  for i in range(steps):
   t=i/steps;out.append((.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t),k+t))
 out.append((pp[-1],len(pp)-1));return out
def tube(name,pts,radii,col,n=12,steps=3,ref=(1,0,0),noise=0):
 a=curve(pts,steps);v=[];f=[];last=None
 for k,(p,t) in enumerate(a):
  i=min(len(radii)-2,int(t));t0=t-i;rx,ry=[radii[i][j]*(1-t0)+radii[i+1][j]*t0 for j in (0,1)]
  d=(a[min(k+1,len(a)-1)][0]-a[max(k-1,0)][0]).normalized();u=Vector(ref);u=(u-d*u.dot(d))
  if u.length<.01:u=Vector((0,1,0))-d*d.y
  u.normalize();w=d.cross(u).normalized()
  if last is not None and u.dot(last)<0:u,w=-u,-w
  last=u
  for j in range(n):
   b=2*pi*j/n;rr=1+noise*sin(b*5+t*2.1)
   v.append(tuple(p+u*rx*cos(b)*rr+w*ry*sin(b)*rr))
 for k in range(len(a)-1):
  for j in range(n):f.append((k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j))
 f.extend([tuple(reversed(range(n))),tuple((len(a)-1)*n+j for j in range(n))]);return mesh(name,v,f,col)
def ell(name,c,r,ink,n=14,m=7):
 x,y,z=c;rx,ry,rz=r;vs=[];fs=[]
 for j in range(1,m):
  b=-pi/2+pi*j/m
  for i in range(n):
   a=2*pi*i/n;vs.append((x+rx*cos(b)*cos(a),y+ry*sin(b),z+rz*cos(b)*sin(a)))
 bot=len(vs);vs.append((x,y-ry,z));top=len(vs);vs.append((x,y+ry,z))
 for j in range(m-2):
  for i in range(n):fs.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
 for i in range(n):fs.extend([(bot,(i+1)%n,i),(top,(m-2)*n+i,(m-2)*n+(i+1)%n)])
 return mesh(name,vs,fs,ink)
def toe(name,x,z,w,l,h,col):
 return loft(name,[(x,h*.46,z-l*.53,w*.55,h*.41),(x,h*.51,z-l*.37,w*.95,h*.49),(x,h*.53,z,w,h*.53),(x,h*.51,z+l*.31,w*.92,h*.49),(x,h*.42,z+l*.53,w*.55,h*.39)],col,n=12,interp=1)
def eye(name,s,center,scale,iris,dark='#251d16',horizontal=False):
 x,y,z=center;ell(name+' · pálpebra',(s*x,y,z),(scale*.82,scale*.91,scale*1.04),'#44362b',14,8)
 ell(name+' · globo',(s*(x+scale*.43),y,z+.001),(scale*.62,scale*.78,scale*.89),dark,14,8)
 ell(name+' · íris',(s*(x+scale*.88),y,z+.001),(scale*.22,scale*.58,scale*.62),iris,12,7)
 ell(name+' · pupila',(s*(x+scale*1.04),y,z+.001),(scale*.12,scale*(.20 if horizontal else .48),scale*(.52 if horizontal else .43)),dark,12,6)
 ell(name+' · luz',(s*(x+scale*1.10),y+scale*.35,z+scale*.22),(scale*.10,scale*.13,scale*.13),'#f1e5cf',8,5)
def line(name,ps,r,col):return tube(name,ps,[(q,q*.78) for q in r],col,n=6,steps=2)
GROUND={}
def support(id,x,y,z):GROUND.setdefault(sp,{})[id]=[x,y,z]
# Coelho europeu: anca arredondada, pés posteriores compridos, pelagem agouti.
rig('rabbit');joint('Torso',(0,.151,-.018))
def rabbitcoat(v,i):
 x,y,z=v;belly=1-max(0,min(1,(y-.084)/.08));top=max(0,min(1,(y-.16)/.10))
 return pigment(v,mix(mix('#907051','#d4c3a6',belly*.84),'#66513d',top*.78),.15)
loft('Corpo compacto, ancas e ombros',[(0,.144,-.195,.019,.033),(0,.145,-.170,.067,.086),(0,.150,-.126,.088,.105),(0,.153,-.064,.083,.094),(0,.151,.010,.071,.082),(0,.150,.067,.061,.071),(0,.161,.111,.047,.058),(0,.181,.132,.031,.046)],rabbitcoat,26,.002,3)
joint('Neck',(0,.165,.076),'Torso');tube('Pescoço basal',[(0,.161,.069),(0,.182,.113),(0,.202,.143)],[(.049,.057),(.048,.052),(.035,.039)],rabbitcoat,16,4)
joint('Skull',(0,.207,.137),'Neck')
def rabbitface(v,i):
 x,y,z=v;bottom=1-max(0,min(1,(y-.179)/.055));muzzle=max(0,min(1,(z-.197)/.05))
 return pigment(v,mix(mix('#8b6a4e','#d4be9f',bottom*.8),'#d9c3ab',muzzle*.4),.11)
loft('Crânio e focinho fendido',[(0,.211,.116,.021,.037),(0,.213,.139,.043,.049),(0,.214,.167,.050,.047),(0,.209,.190,.043,.040),(0,.198,.213,.032,.031),(0,.193,.237,.020,.020),(0,.191,.246,.009,.011)],rabbitface,24,0,3)
for s in(-1,1):
 ell('Bochecha',(s*.013,.191,.222),(.018,.020,.020),'#cdb89b',16,7);eye('Olho coelho',s,(.039,.225,.188),.0115,'#80542f')
 line('Boca',[(0,.180,.246),(s*.013,.177,.234),(s*.022,.179,.223)],[.0014,.001,.00035],'#6a4f40')
 for j in range(3):line('Bigode curto',[(s*.018,.195+j*.005,.229),(s*.043,.195+j*.005,.233-j*.006),(s*.055,.196+j*.006,.232-j*.008)],[.0005,.00038,.00008],'#bca88e')
ell('Trufa',(0,.197,.246),(.012,.007,.006),'#7d5048',14,7);line('Sulco da trufa',[(0,.194,.250),(0,.184,.247),(0,.181,.246)],[.001,.0008,.0004],'#59433c')
for s,tag in [(-1,'L'),(1,'R')]:
 joint('Ear'+tag,(s*.027,.246,.141),'Skull')
 def ec(v,i):return pigment(v,mix(mix('#977653','#d0a18e',max(0,min(1,(v[2]-.115)/.018))*.72),'#6b543e',max(0,min(1,(v[1]-.348)/.035))*.46),.08)
 tube('Orelha curva com concha',[(s*.027,.242,.142),(s*.039,.273,.143),(s*.046,.305,.137),(s*.049,.338,.125),(s*.051,.366,.111),(s*.052,.377,.102)],[(.018,.009),(.024,.013),(.024,.012),(.021,.010),(.013,.006),(.001,.001)],ec,16,4)
 line('Rebordo macio',[(s*.015,.264,.151),(s*.020,.300,.149),(s*.027,.335,.142),(s*.043,.365,.120)],[.0024,.0025,.002,.0006],'#b78967')
joint('Tail',(0,.153,-.169),'Torso');ell('Cauda curta branca',(0,.157,-.204),(.029,.037,.038),lambda v,i:pigment(v,mix('#837154','#ede2cf',max(0,min(1,(.169-v[1])/.035))),.12),16,8)
for s,l in [(-1,'L'),(1,'R')]:
 tag='F'+l;top=(s*.043,.139,.064);k=(s*.043,.070,.084);joint(tag,top,'Torso')
 tube('Braço dianteiro',[top,(s*.044,.106,.074),(s*.043,.063,.086)],[(.028,.032),(.023,.027),(.015,.017)],rabbitcoat,14,3)
 joint(tag+'K',k,tag);tube('Pé dianteiro',[(s*.043,.079,.082),k,(s*.041,.035,.087),(s*.041,.018,.119)],[(.016,.018),(.015,.017),(.013,.014),(.012,.012)],rabbitcoat,12,3)
 toe('Pata anterior',s*.041,.119,.017,.041,.020,'#b29b7e');support(tag+'K',s*.041,0,.120)
 tag='H'+l;top=(s*.061,.151,-.092);k=(s*.070,.063,-.146);joint(tag,top,'Torso')
 ell('Coxa muscular',(s*.062,.125,-.097),(.044,.068,.073),rabbitcoat,22,11)
 tube('Jarrete dobra',[(s*.067,.113,-.120),(s*.070,.083,-.153),(s*.070,.055,-.146)],[(.032,.037),(.025,.030),(.019,.022)],rabbitcoat,14,3)
 joint(tag+'K',k,tag);tube('Canela dobrada',[(s*.070,.072,-.144),k,(s*.067,.03,-.158),(s*.064,.021,-.104)],[(.019,.028),(.019,.027),(.017,.021),(.018,.017)],rabbitcoat,12,3)
 toe('Comprido pé posterior',s*.064,-.081,.024,.085,.026,lambda v,i:pigment(v,'#b39a7b',.12));support(tag+'K',s*.064,0,-.078)
# Ovelha doméstica sem chifres, tipo Dorset. Velo contínuo em superfície ondulada.
rig('sheep');joint('Torso',(0,.517,-.015))
def wool(v,i):
 x,y,z=v;a=.5+.5*sin(x*31+y*33+z*39)*cos(z*46-y*27);shade=max(0,min(1,(.53-y)/.30))
 return pigment(v,mix(mix('#eadeca','#c6b79a',a*.48),'#a89b81',shade*.43),.14)
loft('Velo contínuo crespo',[(0,.511,-.465,.05,.09),(0,.520,-.418,.148,.174),(0,.526,-.339,.211,.212),(0,.519,-.245,.237,.220),(0,.518,-.137,.239,.219),(0,.526,-.015,.218,.216),(0,.545,.11,.215,.215),(0,.561,.222,.203,.202),(0,.562,.300,.169,.180),(0,.577,.356,.103,.132),(0,.603,.384,.045,.080)],wool,48,.016,4)
joint('Neck',(0,.584,.307),'Torso');tube('Pescoço lanoso',[(0,.588,.287),(0,.641,.350),(0,.688,.398),(0,.722,.455)],[(.138,.132),(.130,.128),(.104,.117),(.075,.089)],wool,30,4,noise=.065)
joint('Skull',(0,.724,.420),'Neck')
def facew(v,i):
 x,y,z=v;pink=max(0,min(1,(z-.542)/.08));dark=max(0,min(1,(.655-y)/.12))
 return pigment(v,mix(mix('#d3c5a9','#a89a82',dark*.48),'#b78c80',pink*.25),.06)
loft('Cabeça alongada',[(0,.725,.392,.043,.070),(0,.737,.423,.075,.092),(0,.731,.457,.079,.087),(0,.704,.495,.070,.071),(0,.673,.539,.055,.055),(0,.654,.582,.048,.042),(0,.651,.608,.041,.036),(0,.646,.625,.027,.023)],facew,24,0,3)
# Swept fringe attached to cap, no floating fleece spheres.
tube('Franja lanosa',[(-.051,.774,.424),(-.027,.803,.425),(0,.811,.429),(.027,.803,.425),(.051,.774,.424)],[(.012,.025),(.022,.029),(.023,.030),(.022,.029),(.012,.025)],wool,18,4,ref=(0,0,1),noise=.08)
for s,tag in [(-1,'L'),(1,'R')]:
 joint('Ear'+tag,(s*.058,.743,.426),'Skull')
 def ec(v,i):return pigment(v,mix('#c6b79b','#a67f75',max(0,min(1,(v[2]-.397)/.047))*.57),.04)
 tube('Orelha lateral',[(s*.057,.747,.422),(s*.091,.744,.412),(s*.128,.723,.402),(s*.152,.704,.404),(s*.159,.695,.408)],[(.023,.014),(.032,.017),(.027,.013),(.014,.008),(.001,.001)],ec,14,4,ref=(0,1,0))
 setpart('Skull');eye('Olho ovino',s,(.063,.744,.482),.015,'#9d824b',horizontal=True)
 ell('Narina',(s*.023,.655,.622),(.009,.004,.005),'#75635a',10,6)
 line('Comissura',[(0,.629,.627),(s*.023,.632,.616),(s*.035,.637,.597)],[.002,.0016,.0005],'#79645c')
 line('Trilho do focinho',[(s*.042,.682,.527),(s*.045,.670,.554),(s*.031,.661,.583)],[.001,.001,.0005],'#ae9b83')
ell('Almofada nasal',(0,.653,.621),(.030,.014,.010),'#b48e83',16,8)
joint('Tail',(0,.560,-.405),'Torso');tube('Cauda lanosa curta',[(0,.558,-.402),(0,.525,-.459),(0,.463,-.489),(0,.429,-.481)],[(.045,.047),(.052,.046),(.034,.030),(.004,.006)],wool,18,3,noise=.08)
for s,l in [(-1,'L'),(1,'R')]:
 for front in [True,False]:
  tag=('F' if front else 'H')+l;x=s*(.143 if front else .145);z=.237 if front else -.267
  top=(x,.535 if front else .541,z);k=(x*1.02,.279 if front else .294,z+(.015 if front else .072))
  hock=(x*1.04,.135,z+(-.012 if front else -.046));hoof=(x*1.04,.026,z+(.034 if front else -.018))
  joint(tag,top,'Torso')
  tube('Ombro ou anca muscular',[top,(x*1.015,.435,z+(.009 if front else .027)),(k[0],k[1]-.012,k[2])],[(.074,.080),(.058,.064),(.036,.039)],lambda v,i:mix(wool(v,i),'#b8ab90',max(0,min(1,(.36-v[1])/.09))),18,4,noise=.05)
  joint(tag+'K',k,tag)
  tube('Canela e jarrete',[(k[0],k[1]+.014,k[2]),k,hock,(hoof[0],.064,hoof[2]-.004),hoof],[(.037,.040),(.035,.038),(.023,.026),(.020,.024),(.026,.026)],lambda v,i:pigment(v,mix('#d2c4aa','#9c8f78',max(0,min(1,(.17-v[1])/.13))*.7),.05),14,3)
  for t in(-1,1):toe('Casco fendido',hoof[0]+t*.013,hoof[2],.0135,.061,.041,'#514942')
  support(tag+'K',hoof[0],0,hoof[2])
# Pato-real: plumagem verde, castanha, cinza, espéculo azul; pés laranja.
rig('duck');joint('Torso',(0,.221,-.019))
def duckbody(v,i):
 x,y,z=v;c=mix('#aaa99f','#606258',max(0,min(1,(y-.23)/.10)));c=mix(c,'#e3dbc7',max(0,min(1,(.17-y)/.07))*.67)
 c=mix(c,'#77462e',max(0,min(1,(z-.038)/.11))*.94)
 if z<-.17:c=mix(c,'#3a4036',max(0,min(1,(-z-.17)/.09)))
 return pigment(v,c,.08)
loft('Corpo hidrodinâmico',[(0,.264,-.254,.018,.026),(0,.254,-.225,.058,.052),(0,.237,-.178,.091,.077),(0,.224,-.100,.117,.100),(0,.222,-.030,.126,.104),(0,.225,.052,.112,.097),(0,.236,.113,.087,.083),(0,.253,.153,.054,.060),(0,.270,.175,.028,.037)],duckbody,30,.0013,3)
for s,l in [(-1,'L'),(1,'R')]:
 joint('Wing'+l,(s*.084,.273,.042),'Torso')
 def wingcoat(v,i):return pigment(v,mix('#817f71','#54574f',max(0,min(1,(v[1]-.235)/.08))),.10)
 tube('Asa fechada',[(s*.075,.272,.082),(s*.102,.267,.032),(s*.115,.245,-.048),(s*.101,.240,-.121),(s*.068,.244,-.202)],[(.023,.053),(.028,.070),(.027,.073),(.022,.055),(.002,.003)],wingcoat,20,3,ref=(1,0,0))
 # Layered feather ridges lie on the outside of the folded wing (not buried).
 for j in range(7):
  y=.292-j*.017;z=.059-j*.005;x=s*(.110+.029*sin(j*.42));end=(s*(.104+.023*sin(j*.50)),y-.014,-.151-j*.004)
  tube('Pena de cobertura',[(x,y,z),(s*(abs(x)+.008),y-.005,z-.058),(s*(abs(x)+.004),y-.010,-.106),end],[(.003,.007),(.005,.014),(.004,.013),(.0007,.001)],mix('#79776c','#b4ae9c',.20+(j%3)*.13),10,3,ref=(1,0,0))
 # Blue patch inset into feathers with white borders.
 for j in range(5):
  y=.216+.012*j;x=s*(.140-.003*j);z=-.085-.008*j
  tube('Espéculo azul',[(x,y,z+.019),(x+s*.005,y+.003,z-.017),(x+s*.003,y+.004,z-.041),(x-s*.008,y+.003,z-.055)],[(.003,.008),(.004,.012),(.003,.009),(.0008,.0017)],mix('#24466b','#457bb2',j*.12),10,3)
  tube('Faixa branca',[(x,y,z+.022),(x+s*.004,y+.002,z+.013)],[(.003,.008),(.003,.008)],'#eee4cf',9,1)
  tube('Bordo branco',[(x+s*.003,y+.004,z-.036),(x+s*.000,y+.003,z-.048)],[(.003,.009),(.003,.008)],'#e4dbc7',9,1)
joint('Tail',(0,.267,-.197),'Torso')
for j in range(5):
 x=(j-2)*.018; tube('Retriz escura',[(x*.70,.267,-.203),(x,.277,-.244),(x*.92,.284,-.287),(x*.76,.279,-.304)],[(.015,.011),(.018,.010),(.013,.006),(.001,.001)],'#363c34' if j!=2 else '#e8e1ce',10,3)
for s in(-1,1):tube('Pena de cauda recurvada',[(s*.015,.282,-.218),(s*.017,.304,-.251),(s*.010,.321,-.245),(s*.006,.315,-.227)],[(.009,.008),(.009,.007),(.007,.005),(.001,.001)],'#343d32',10,3)
joint('Neck',(0,.262,.112),'Torso')
def neckcol(v,i):
 y=v[1]
 c=mix('#77452b','#e8decc',(y-.290)/.008)
 c=mix(c,'#195344',(y-.310)/.009)
 return pigment(v,c,.04)
tube('Pescoço em S, colar branco',[(0,.259,.115),(0,.291,.141),(0,.330,.154),(0,.369,.164),(0,.411,.183)],[(.060,.063),(.050,.052),(.038,.043),(.041,.041),(.047,.049)],neckcol,24,5)
joint('Skull',(0,.408,.180),'Neck')
def green(v,i):
 x,y,z=v;h=max(0,min(1,(y-.373)/.101));l=.5+.5*sin(x*31+z*21)
 return pigment(v,mix(mix('#164538','#246c52',h*.68),'#214753',l*.26),.065)
loft('Cabeça verde arredondada',[(0,.410,.133,.027,.039),(0,.424,.152,.045,.057),(0,.427,.181,.059,.064),(0,.422,.212,.052,.056),(0,.413,.235,.039,.039),(0,.404,.247,.026,.022)],green,26,0,3)
def bill(v,i):return pigment(v,mix('#d7a53c','#987a24',max(0,min(1,(.399-v[1])/.018))*.47),.05)
loft('Bico largo achatado',[(0,.403,.235,.027,.018),(0,.402,.256,.035,.018),(0,.398,.280,.041,.014),(0,.397,.307,.038,.011),(0,.397,.327,.027,.009),(0,.396,.335,.006,.006)],bill,24,0,3)
for s in(-1,1):
 eye('Olho pato',s,(.048,.435,.211),.0085,'#6c5737');ell('Narina bico',(s*.014,.416,.263),(.004,.0017,.006),'#766431',9,5)
 line('Comissura bico',[(s*.029,.397,.249),(s*.042,.391,.281),(s*.030,.389,.319),(0,.389,.334)],[.0009,.0012,.0011,.0004],'#8b6c20')
for s,l in [(-1,'L'),(1,'R')]:
 tag='F'+l;top=(s*.058,.161,-.003);k=(s*.058,.075,-.009);joint(tag,top,'Torso')
 tube('Coxa de ave',[top,(s*.061,.121,-.013),(s*.058,.066,-.007)],[(.029,.035),(.021,.024),(.013,.014)],lambda v,i:mix('#a59e83','#c5793b',(0.093-v[1])/.04),14,3)
 joint(tag+'K',k,tag);tube('Tarso alaranjado',[(s*.058,.083,-.009),k,(s*.060,.043,-.012),(s*.063,.019,.021)],[(.014,.015),(.013,.014),(.011,.012),(.012,.012)],'#cd793b',14,3)
 x=s*.063;out=[(-.014,.013),(-.027,.034),(-.039,.066),(-.018,.062),(-.015,.083),(0,.075),(.017,.083),(.019,.062),(.040,.066),(.026,.035),(.013,.013)]
 vs=[(x+u,.002,z) for u,z in out]+[(x+u,.009+(0.004 if j in(0,10) else 0),z) for j,(u,z) in enumerate(out)];n=len(out);fs=[tuple(reversed(range(n))),tuple(n+i for i in range(n))]
 for j in range(n):fs.append((j,(j+1)%n,n+(j+1)%n,n+j))
 mesh('Membrana natatória',vs,fs,lambda v,i:pigment(v,'#d4853b',.11))
 for dx,zz in[(-.034,.065),(-.014,.078),(0,.075),(.017,.078),(.035,.065)]:
  tube('Nervuras dos dedos',[(x,.014,.017),(x+dx*.63,.013,.048),(x+dx,.007,zz)],[(.004,.004),(.003,.003),(.0012,.0012)],'#ca7934',9,3)
 toe('Almofada pé',x,.020,.012,.026,.015,'#c97736');support(tag+'K',x,0,.040)
# Runtime: one vertex-colour mesh at each articulated pivot. Editable source stays high-poly.
def merge_parts(spec,id):
 j=rigs[spec][id];verts=[];faces=[];colors=[]
 for o in shapes[(spec,id)]:
  me=o.data;base=len(verts);a=me.color_attributes.get('Pigmento');verts.extend(tuple(v.co) for v in me.vertices)
  colors.extend(tuple(d.color) for d in a.data);faces.extend(tuple(base+i for i in p.vertices) for p in me.polygons)
 me=bpy.data.meshes.new(spec+'_'+id+'_runtime');me.from_pydata(verts,[],faces);me.update()
 ca=me.color_attributes.new(name='Pigmento',type='BYTE_COLOR',domain='POINT');me.color_attributes.active_color=ca
 for i,c in enumerate(colors):ca.data[i].color=c
 for p in me.polygons:p.use_smooth=True
 me.materials.append(M);o=bpy.data.objects.new(spec+'_'+id+'_mesh',me);cols[spec].objects.link(o);o.parent=j
 return o
POSE={'rabbit': {'idle': {},
            'alert': {'Neck': [-0.16, 0, 0],
                      'Skull': [-0.17, 0.14, 0],
                      'EarL': [-0.12, 0, -0.16],
                      'EarR': [-0.1, 0, 0.14]},
            'forage': {'Neck': [0.64, 0, 0], 'Skull': [0.48, 0, 0], 'EarL': [0.16, 0, -0.08], 'EarR': [0.16, 0, 0.08]},
            'drink': {'Neck': [0.74, 0, 0], 'Skull': [0.43, 0, 0], 'EarL': [0.23, 0, -0.08], 'EarR': [0.23, 0, 0.08]},
            'walkA': {'FL': [0.28, 0, 0],
                      'FR': [-0.28, 0, 0],
                      'FLK': [-0.1, 0, 0],
                      'FRK': [0.16, 0, 0],
                      'HL': [-0.18, 0, 0],
                      'HR': [0.18, 0, 0],
                      'HLK': [0.22, 0, 0],
                      'HRK': [-0.15, 0, 0]},
            'walkB': {'FL': [-0.28, 0, 0],
                      'FR': [0.28, 0, 0],
                      'FLK': [0.16, 0, 0],
                      'FRK': [-0.1, 0, 0],
                      'HL': [0.18, 0, 0],
                      'HR': [-0.18, 0, 0],
                      'HLK': [-0.15, 0, 0],
                      'HRK': [0.22, 0, 0]},
            'hop': {'FL': [-0.42, 0, 0],
                    'FR': [-0.42, 0, 0],
                    'FLK': [0.7, 0, 0],
                    'FRK': [0.7, 0, 0],
                    'HL': [0.43, 0, 0],
                    'HR': [0.43, 0, 0],
                    'HLK': [-0.82, 0, 0],
                    'HRK': [-0.82, 0, 0],
                    'EarL': [0.19, 0, 0],
                    'EarR': [0.19, 0, 0]},
            'sleep': {'FL': [1.15, 0, 0],
                      'FR': [1.15, 0, 0],
                      'FLK': [1, 0, 0],
                      'FRK': [1, 0, 0],
                      'HL': [-1.05, 0, 0],
                      'HR': [-1.05, 0, 0],
                      'HLK': [-0.8, 0, 0],
                      'HRK': [-0.8, 0, 0],
                      'Neck': [0.32, 0, 0],
                      'Skull': [0.25, 0, 0],
                      'EarL': [0.68, 0, -0.25],
                      'EarR': [0.68, 0, 0.25]}},
 'sheep': {'idle': {},
           'alert': {'Neck': [-0.1, 0, 0],
                     'Skull': [-0.09, 0.18, 0],
                     'EarL': [0, 0.12, -0.09],
                     'EarR': [0, -0.12, 0.09]},
           'forage': {'Neck': [1.56, 0, 0],
                      'Skull': [0.2, 0, 0],
                      'EarL': [0, 0.1, 0],
                      'EarR': [0, -0.1, 0],
                      'FL': [0.7, 0, 0],
                      'FLK': [0.36, 0, 0],
                      'HL': [-0.7, 0, 0],
                      'HLK': [-0.36, 0, 0],
                      'FR': [0.7, 0, 0],
                      'FRK': [0.36, 0, 0],
                      'HR': [-0.7, 0, 0],
                      'HRK': [-0.36, 0, 0]},
           'drink': {'Neck': [1.56, 0, 0],
                     'Skull': [0.2, 0, 0],
                     'FL': [0.7, 0, 0],
                     'FLK': [0.36, 0, 0],
                     'HL': [-0.7, 0, 0],
                     'HLK': [-0.36, 0, 0],
                     'FR': [0.7, 0, 0],
                     'FRK': [0.36, 0, 0],
                     'HR': [-0.7, 0, 0],
                     'HRK': [-0.36, 0, 0]},
           'walkA': {'FL': [0.29, 0, 0],
                     'FR': [-0.29, 0, 0],
                     'FLK': [-0.12, 0, 0],
                     'FRK': [0.37, 0, 0],
                     'HL': [-0.22, 0, 0],
                     'HR': [0.22, 0, 0],
                     'HLK': [0.31, 0, 0],
                     'HRK': [-0.2, 0, 0]},
           'walkB': {'FL': [-0.29, 0, 0],
                     'FR': [0.29, 0, 0],
                     'FLK': [0.37, 0, 0],
                     'FRK': [-0.12, 0, 0],
                     'HL': [0.22, 0, 0],
                     'HR': [-0.22, 0, 0],
                     'HLK': [-0.2, 0, 0],
                     'HRK': [0.31, 0, 0]},
           'sleep': {'FL': [1.15, 0, 0],
                     'FR': [1.15, 0, 0],
                     'FLK': [1, 0, 0],
                     'FRK': [1, 0, 0],
                     'HL': [-1.05, 0, 0],
                     'HR': [-1.05, 0, 0],
                     'HLK': [-0.8, 0, 0],
                     'HRK': [-0.8, 0, 0],
                     'Neck': [0.42, 0, 0],
                     'Skull': [0.2, 0.3, 0],
                     'EarL': [0, 0.14, 0],
                     'EarR': [0, -0.14, 0]}},
 'duck': {'idle': {},
          'alert': {'Neck': [-0.12, 0, 0], 'Skull': [-0.12, 0.22, 0]},
          'forage': {'Neck': [1.56, 0, 0],
                     'Skull': [0.4, 0, 0],
                     'FL': [0.35, 0, 0],
                     'FLK': [-0.25, 0, 0],
                     'FR': [0.35, 0, 0],
                     'FRK': [-0.25, 0, 0]},
          'drink': {'Neck': [1.56, 0, 0],
                    'Skull': [0.4, 0, 0],
                    'FL': [0.35, 0, 0],
                    'FLK': [-0.25, 0, 0],
                    'FR': [0.35, 0, 0],
                    'FRK': [-0.25, 0, 0]},
          'walkA': {'FL': [0.41, 0, 0],
                    'FR': [-0.41, 0, 0],
                    'FLK': [-0.34, 0, 0],
                    'FRK': [0.35, 0, 0],
                    'Neck': [0.06, 0, 0]},
          'walkB': {'FL': [-0.41, 0, 0],
                    'FR': [0.41, 0, 0],
                    'FLK': [0.35, 0, 0],
                    'FRK': [-0.34, 0, 0],
                    'Neck': [-0.06, 0, 0]},
          'swim': {'FL': [-0.8, 0, 0],
                   'FR': [-0.8, 0, 0],
                   'FLK': [0.8, 0, 0],
                   'FRK': [0.8, 0, 0],
                   'Skull': [0.05, 0, 0]},
          'wingSpread': {'WingL': [0, -0.2, -1.1], 'WingR': [0, 0.2, 1.1]},
          'sleep': {'FL': [1.05, 0, 0],
                    'FR': [1.05, 0, 0],
                    'FLK': [1.4, 0, 0],
                    'FRK': [1.4, 0, 0],
                    'Neck': [0.28, -0.55, 0.12],
                    'Skull': [0.1, -1.05, 0.1]}}}
C=Matrix(((1,0,0),(0,0,-1),(0,1,0)))
def reset(spec):
 for o in rigs[spec].values():o.rotation_euler=(0,0,0)
 root=rigs[spec]['Torso'];root.location=B(root['origin_game'])
def set_pose(spec,name,ground=True):
 reset(spec)
 for k,rot in POSE[spec][name].items():
  rigs[spec][k].rotation_euler=(C@Euler(tuple(rot),'XYZ').to_matrix()@C.inverted()).to_euler()
 bpy.context.view_layer.update()
 vv=[G(o.matrix_world@v.co) for (s,k),ls in shapes.items() if s==spec for o in ls for v in o.data.vertices]
 dy=-min(v[1] for v in vv) if ground else 0
 rigs[spec]['Torso'].location.z+=dy;bpy.context.view_layer.update();return dy,vv
METADATA={'version':1,'coordinates':'+Z front, +Y up, metres; asset origin ground y=0','species':{}}
for spec,joints in rigs.items():
 reset(spec);bpy.context.view_layer.update()
 vv=[G(o.matrix_world@v.co) for (s,k),ls in shapes.items() if s==spec for o in ls for v in o.data.vertices]
 low=[min(v[i] for v in vv) for i in range(3)];high=[max(v[i] for v in vv) for i in range(3)];print('BOUNDS',spec,low,high);assert abs(low[1])<.003
 item={'asset':spec+'.glb','bounds':[[round(v,5) for v in low],[round(v,5) for v in high]],'jointOrigins':{k:list(o['origin_game']) for k,o in joints.items()},'supports':GROUND[spec],'poses':{}}
 for pose in POSE[spec]:
  dy,_=set_pose(spec,pose,ground=pose!='swim');item['poses'][pose]={'rotations':POSE[spec][pose],'rootYOffset':round(dy,5)}
 reset(spec);bpy.context.view_layer.update();copies=[merge_parts(spec,k) for k in joints if shapes[(spec,k)]]
 counts=[]
 for o in copies:
  o.data.calc_loop_triangles();n=len(o.data.loop_triangles)
  if n>420:
   # Preserve small feet/pivots; big surfaces decimated while source stays editable.
   ratio={'rabbit':.61,'sheep':.60,'duck':.50}[spec];bpy.context.view_layer.objects.active=o
   m=o.modifiers.new('Orçamento runtime','DECIMATE');m.ratio=max(300/n,ratio);m.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=m.name)
  o.data.calc_loop_triangles();counts.append(len(o.data.loop_triangles))
 item['triangles']=sum(counts);item['draws']=len(copies);print('BUDGET',spec,item['triangles'],item['draws'])
 bpy.ops.object.select_all(action='DESELECT')
 for o in [*joints.values(),*copies]:o.select_set(True)
 bpy.context.view_layer.objects.active=joints['Torso']
 bpy.ops.export_scene.gltf(filepath=str(DEST/(spec+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_normals=True,export_vertex_color='ACTIVE',export_texcoords=False,export_animations=False,export_extras=True,export_cameras=False,export_lights=False)
 for o in copies:
  me=o.data;bpy.data.objects.remove(o,do_unlink=True)
  if me.users==0:bpy.data.meshes.remove(me)
 item['bytes']=(DEST/(spec+'.glb')).stat().st_size;METADATA['species'][spec]=item
(DEST/'city-rigs.json').write_text(json.dumps(METADATA,indent=2,ensure_ascii=False)+'\n')
# Studio and source .blend. Only selected GLB geometry, no studio in assets.
scene.world=bpy.data.worlds.new('Luz de bosque');scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.20,.23,.22,1);scene.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.31
def area(name,loc,target,power,size,color):
 d=bpy.data.lights.new(name,'AREA');o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=B(loc);o.rotation_euler=(B(target)-o.location).to_track_quat('-Z','Y').to_euler();d.energy=power;d.shape='DISK';d.size=size;d.color=color
area('Sol difuso',(2,3,3),(0,.4,0),180,2.5,(1,.84,.68));area('Céu frio',(-3,2,1),(0,.4,0),110,2.5,(.75,.87,1));area('Contorno',(1,2,-2),(0,.4,0),120,1.8,(1,.88,.73))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.003));plane=bpy.context.object;plane.name='Estúdio • chão neutro'
m=bpy.data.materials.new('Ardósia musgo');m.diffuse_color=(.095,.12,.11,1);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.095,.12,.11,1);plane.data.materials.append(m)
d=bpy.data.cameras.new('Câmera');camera=bpy.data.objects.new('Estúdio',d);scene.collection.objects.link(camera);scene.camera=camera;d.type='ORTHO'
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX'
def render(name,loc,target,size,w=1100,h=800):
 camera.location=B(loc);camera.rotation_euler=(B(target)-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.ortho_scale=size
 scene.render.resolution_x=w;scene.render.resolution_y=h;scene.render.filepath=str(HERE/(name+'.png'));bpy.ops.render.render(write_still=True)
def visibility(only=None):
 for spec,c in cols.items():c.hide_render=only is not None and spec!=only
for spec,x,z in [('rabbit',-.66,.20),('sheep',.10,-.15),('duck',.65,.22)]:
 reset(spec);o=rigs[spec]['Torso'];o.location+=B((x,0,z));o.rotation_euler.z=-.40 if spec!='rabbit' else -.58
bpy.context.view_layer.update();camera.location=B((1.8,1.25,3.3));camera.rotation_euler=(B((0,.38,0))-camera.location).to_track_quat('-Z','Y').to_euler();d.ortho_scale=2.27
scene.render.resolution_x=1400;scene.render.resolution_y=900;bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Fauna-do-Novo-Santuario.blend'),compress=True)
if not os.environ.get('FAUNA_SKIP_RENDER'):
 render('ficha-real',(1.8,1.25,3.3),(0,.38,0),2.27,1400,900)
 for spec in rigs:
  visibility(spec);reset(spec)
  b=METADATA['species'][spec]['bounds'];length=b[1][2]-b[0][2];height=b[1][1];target=(0,height*.47,(b[0][2]+b[1][2])*.5);scale=max(length,height)*1.43
  render(spec+'-perfil',(3,.66 if spec=='sheep' else .38,0),target,scale,1050,760)
  render(spec+'-tres-quartos',(1.8,1.25 if spec=='sheep' else .72,2.8),target,scale,1050,760)
  for pose in ['forage','sleep']:
   set_pose(spec,pose);render(spec+'-'+pose,(1.8,.65 if spec=='sheep' else .36,2.6),(0,height*.35,0),scale,1050,760)
  reset(spec)
print('FAUNA_SANTUARIO_OK',[(s,i['triangles'],i['bytes']) for s,i in METADATA['species'].items()])

