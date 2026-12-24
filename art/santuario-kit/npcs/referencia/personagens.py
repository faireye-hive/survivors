"""Especializações artísticas baseadas nas fichas Elara e Hugo, chamadas pelo modelar.py.
Anatomia derivada exclusivamente dos ativos CC0 MakeHuman; roupas, cabelos,
bordados e adereços feitos aqui em geometria Blender e cores por vértice.
"""
import gzip
from mathutils import Matrix,Quaternion
from mathutils.bvhtree import BVHTree
REFDATA=json.load(gzip.open(HERE/'referencia'/'anatomia_cc0.json.gz','rt'))
REFPAL={
 'elara':{'skin':'#c68d70','hair':'#512c20','cloth':'#35463a','accent':'#bd925a','height':1.68,'rig':{'hipY':.82,'hipX':.098,'torsoPivot':.88,'shoulderX':.173,'shoulderY':1.34,'shoulderZ':-.01,'upperLength':.26,'forearmLength':.25,'sleeveWidth':.124,'forearmWidth':.082,'handScale':[.086,.157,.055],'restX':.265,'restY':.865}},
 'hugo':{'skin':'#ad7450','hair':'#37241b','cloth':'#84603f','accent':'#b48b54','height':1.81,'rig':{'hipY':.89,'hipX':.112,'torsoPivot':.95,'shoulderX':.220,'shoulderY':1.45,'shoulderZ':-.01,'upperLength':.29,'forearmLength':.28,'sleeveWidth':.18,'forearmWidth':.115,'handScale':[.107,.183,.068],'restX':.325,'restY':.90}}
}
def rc(h):return (*linear(h),1)
def blendc(a,b,t):return tuple(x*(1-t)+y*t for x,y in zip(a,b))
def ref_material():
 name='Pintura por vértice · acabamento'
 m=bpy.data.materials.get(name)
 if m:return m
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(.25,.25,.25,1)
 nodes=m.node_tree.nodes;p=nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.78
 a=nodes.new('ShaderNodeVertexColor');a.layer_name='Color';m.node_tree.links.new(a.outputs['Color'],p.inputs['Base Color']);return m
def refmesh(name,verts,faces,color,smooth=True):
 # color may be a hex constant, or an RGBA array per point.
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
 o=bpy.data.objects.new(name,me);COL.objects.link(o)
 if isinstance(color,str):me.materials.append(material(color))
 else:
  me.materials.append(ref_material());att=me.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT');me.color_attributes.active_color=att
  for i,c in enumerate(color):att.data[i].color=c
 for p in me.polygons:p.use_smooth=smooth
 return o
def spline(points,steps=5):
 a=[Vector(p) for p in points];out=[]
 for j in range(len(a)-1):
  p,q,r,s=a[max(0,j-1)],a[j],a[j+1],a[min(len(a)-1,j+2)]
  for k in range(steps):
   t=k/steps;out.append((.5*((2*q)+(-p+r)*t+(2*p-5*q+4*r-s)*t*t+(-p+3*q-3*r+s)*t*t*t),j+t))
 out.append((a[-1],len(a)-1));return out
def cord(name,pts,w,col,depth=1,n=8,steps=3,ref=(0,1,0),ridge=False):
 # Sweep sculpted locks and stitch cords with continuous orientation; slight
 # radial ridges and directional color breakups make actual hair strand masses.
 pts2=spline(pts,steps);rad=w if isinstance(w,(list,tuple)) else [w]*len(pts)
 vs=[];cs=[];fs=[];last=None;base=rc(col)
 for i,(p,t) in enumerate(pts2):
  k=min(len(rad)-2,int(t));u=t-k;r=rad[k]+(rad[k+1]-rad[k])*u
  tangent=(pts2[min(i+1,len(pts2)-1)][0]-pts2[max(i-1,0)][0]).normalized()
  normal=Vector(ref);normal=(normal-tangent*normal.dot(tangent))
  if normal.length<.001:normal=Vector((1,0,0))-tangent*tangent.x
  normal.normalize();cross=tangent.cross(normal).normalized()
  if last is not None and cross.dot(last)<0:cross=-cross;normal=-normal
  last=cross
  for j in range(n):
   a=2*pi*j/n;rr=(1+.055*cos(3*a+1.2*t)) if ridge else 1
   vs.append(tuple(p+cross*r*cos(a)*rr+normal*r*depth*sin(a)*rr))
   shade=.84+.20*(sin(a+.25)+1)*.5+.05*cos(a*3+.9*t) if ridge else 1
   cs.append(tuple(min(1,c*shade) for c in base[:3])+(1,))
 for i in range(len(pts2)-1):
  for j in range(n):fs.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
 fs.extend((tuple(reversed(range(n))),tuple((len(pts2)-1)*n+j for j in range(n))))
 return refmesh(name,vs,fs,cs)
def leaf(name,at,direction,sz,col):
 a=Vector(at);d=Vector(direction).normalized();side=Vector((d.z,0,-d.x));tip=a+d*sz
 v=[a,a+d*sz*.43+side*sz*.30+Vector((0,-.0007,0)),tip,a+d*sz*.43-side*sz*.30+Vector((0,-.0007,0))]
 return refmesh(name,[tuple(x) for x in v],[(0,1,2,3)],col)
def rose(name,p,r,gold):
 x,y,z=p;pts=[(x+r*cos(2*pi*i/24),y,z+r*sin(2*pi*i/24)) for i in range(25)]
 cord(name+' · aro',pts,r*.09,gold,n=6,steps=1)
 for i in range(8):
  a=i*pi/4;r1=r*(1.30 if i%2==0 else .75)
  tip=(x+r1*cos(a),y-.001,z+r1*sin(a))
  left=(x+.29*r*cos(a+1.57),y-.002,z+.29*r*sin(a+1.57))
  right=(x+.29*r*cos(a-1.57),y-.002,z+.29*r*sin(a-1.57))
  refmesh(name+' · ponta',[left,tip,right,(x,y-.004,z)],[(0,1,2,3)],gold)
 ell(name+' · centro',(x,y-.004,z),(.16*r,.006,.16*r),gold,u=10,v=6)
def buckle(name,p,w,h,gold):
 x,y,z=p;pts=[(x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2),(x-w/2,y,z-h/2)]
 cord(name,pts,.004 if w>.05 else .0028,gold,n=7,steps=1)
 cord(name+' · fivela pino',[(x-w/2,y-.002,z),(x+w/2,y-.002,z)],.0025,gold,n=6,steps=1)
def surface_z(id,head,tree,x,z):
 hit=tree.ray_cast(Vector((x,-.6,z)),Vector((0,1,0)),1.4)
 return hit[0]
def ref_head(id):
 a=REFDATA[id];data=a['head'];pal=REFPAL[id];female=id=='elara'
 vs=[Vector(p) for p in data['v']];f=data['f'];lip=data['lip']
 for q in vs:
  if female and q.z<1.345:
   t=max(0,min(1,(q.z-1.23)/.115));front=-.082+.023*t;q.y=max(q.y,front+max(0,abs(q.x)-.030)*.57)
   if abs(q.x)>.054:q.x=math.copysign(.054+(abs(q.x)-.054)*.25,q.x)
   q.y=min(q.y,.030)
  if female and q.z<1.385 and abs(q.x)>.054:
   q.x=math.copysign(.054+(abs(q.x)-.054)*.25,q.x);q.y=min(q.y,.033)
  elif not female and q.z<1.472:
   t=max(0,min(1,(q.z-1.33)/.142));front=-.101+.019*t;q.y=max(q.y,front+max(0,abs(q.x)-.04)*.46)
   if abs(q.x)>.074:q.x=math.copysign(.074+(abs(q.x)-.074)*.36,q.x)
 tree=BVHTree.FromPolygons(vs,f,all_triangles=False)
 eye_centers=[Vector(a['joints'][s+'-eye']) for s in ('l','r')];ez=sum(v.z for v in eye_centers)/2
 lipz=sum(p.z*w for p,w in zip(vs,lip))/max(.001,sum(lip));base=rc(pal['skin']);mouth=rc('#95564f' if female else '#795042')
 rng=random.Random(17 if female else 88);cs=[]
 for i,(p,w) in enumerate(zip(vs,lip)):
  x,y,z=p
  cheek=math.exp(-(((abs(x)-.046)/.022)**2+((z-(ez-.027))/.025)**2))*(1 if y<-.06 else 0)
  c=blendc(base,rc('#ae6251' if female else '#8f4e3f'),cheek*.14)
  c=blendc(c,mouth,min(.82,w*.78) if y<-.08 and abs(z-lipz)<.022 else 0)
  if not female:
   xx=abs(x);jawtop=lipz-.009+max(0,xx-.028)*.88
   jawbottom=lipz-.058+max(0,xx-.048)*.35
   fade=lambda d:max(0,min(1,d/.010))
   hairmask=fade(jawtop-z)*fade(z-jawbottom)*fade(-.035-y)
   hairmask=max(hairmask,fade(xx-.039)*fade(.079-xx)*fade(ez-.018-z)*fade(z-(lipz-.040))*fade(-.026-y))
   hairmask=max(hairmask,fade(.032-xx)*fade(z-lipz-.005)*fade(lipz+.022-z)*fade(-.095-y))
   if xx<.028 and abs(z-lipz)<.011:hairmask=0
   c=blendc(c,rc('#352319'),hairmask*.94)
  # Fine color variation is held in vertices; a few freckles on female nose/cheeks.
  if female and y<-.075 and abs(x)<.067 and abs(z-(ez-.024))<.022 and rng.random()<.052:c=blendc(c,rc('#875a45'),.38)
  shade=.965+.065*rng.random();cs.append(tuple(min(1,q*shade) for q in c[:3])+(1,))
 head=refmesh('Cabeça · anatomia esculpida CC0 modificada',[tuple(x) for x in vs],f,cs)
 # Actual eyelid topology already exists in the head mesh; anatomically fitted eyes.
 for side,c in zip(('l','r'),eye_centers):
  ed=a['eyes'][side];ev=ed['v'];refmesh('Globo ocular · esclera',ev,ed['f'],'#e7d6c0')
  front=min(p[1] for p in ev);radius=max(abs(p[0]-c.x) for p in ev)
  # Slightly inset iris on the spherical front, not a protruding disk.
  iris_r=radius*.43;N=26;verts=[];colors=[];faces=[]
  for k in range(6):
   r=iris_r*k/5
   for j in range(N):
    t=2*pi*j/N;x=c.x+r*cos(t);z=c.z+r*sin(t)
    yy=front+(radius-sqrt(max(.000001,radius*radius-r*r)))-.00055
    verts.append((x,yy,z))
    if k<2:col=rc('#211b15')
    elif k==5:col=rc('#4a3523')
    else:col=rc('#7a4d28' if female else '#745637')
    tcol=.82+.18*(.5+.5*sin(j*3.5+k));colors.append(tuple(q*tcol for q in col[:3])+(1,))
  for k in range(5):
   for j in range(N):faces.append((k*N+j,k*N+(j+1)%N,(k+1)*N+(j+1)%N,(k+1)*N+j))
  refmesh('Íris radial e pupila',verts,faces,colors)
  ell('Reflexo discreto',(c.x-.0022,front-.0011,c.z+.0029),(.0011,.00045,.0011),'#f2e7d6',u=8,v=5)
  # Brow follows actual skin with projected root-to-tip strands.
  sign=1 if c.x>0 else -1
  browpts=[]
  for j in range(7):
   t=j/6;x=c.x+sign*(-.020+.041*t);z=ez+(.020 if female else .017)+(.0065 if female else .004)*sin(t*pi)+(.001 if female else -.003)*t
   p=surface_z(id,head,tree,x,z)
   if p:browpts.append(tuple(p+Vector((0,-.00065,0))))
  if len(browpts)>3:
   cord('Sobrancelha',browpts,[.0013]+[.0028 if female else .0049]*(len(browpts)-2)+[.0007],pal['hair'],depth=.42,n=7,steps=2)
   for j in range(len(browpts)-1):
    p=Vector(browpts[j]);q=Vector(browpts[j+1]);mid=p.lerp(q,.56)+Vector((0,-.0007,.0012))
    cord('Fio sobrancelha',[p,mid,q],[.0006,.0007,.0003],mix(pal['hair'],'#ba8a59',.2),n=5,steps=1)
 if not female:
  # Beard follows the very same sculpted cheek / jaw, not an opaque helmet.
  mask=[]
  for p in vs:
   x,y,z=p;xx=abs(x)
   jaw=z<lipz-.011+max(0,xx-.028)*.9 and z>lipz-.062+max(0,xx-.048)*.40 and y<-.043
   side=xx>.040 and xx<.079 and z<ez-.017 and z>lipz-.040 and y<-.03
   moust=abs(x)<.031 and lipz+.007<z<lipz+.023 and y<-.095
   mask.append(bool((jaw or side or moust) and not (xx<.030 and abs(z-lipz)<.010)))
  faces=[face for face in f if all(mask[i] for i in face) and all(vs[i].z<lipz-.024 and abs(vs[i].x)<.043 for i in face)]
  ids=sorted({i for face in faces for i in face});mp={i:k for k,i in enumerate(ids)}
  nv=[tuple(vs[i]+head.data.vertices[i].normal*.0014) for i in ids]
  cc=[blendc(rc('#39281f'),rc('#805637'),rng.random()*.22) for _ in ids]
  if faces:
   nv=[tuple(vs[i]+head.data.vertices[i].normal*.0006) for i in ids];refmesh('Barba · camada leve no queixo',nv,[[mp[i] for i in face] for face in faces],cc)
  # Short groomed locks over jaw and moustache; varied value.
  for j in range(86):
   x=rng.uniform(-.060,.060);z=lipz-rng.uniform(.018,.042)
   p=surface_z(id,head,tree,x,z)
   q=surface_z(id,head,tree,x*.94,z-.008)
   if p and q:
    cord('Barba · mecha',[p+Vector((0,-.0024,0)),q+Vector((0,-.0028,0))],[.0008,.0002],mix('#38271e','#6e432a',rng.random()*.28),depth=.55,n=5,steps=1)
  for side in [-1,1]:
   for j in range(6):
    x0=side*(.004+.003*j);p=surface_z(id,head,tree,x0,lipz+.015);q=surface_z(id,head,tree,x0+side*.007,lipz+.010)
    if p and q:cord('Bigode · mecha',[p+Vector((0,-.002,0)),q+Vector((0,-.0024,0))],[.0010,.0002],'#39291f',depth=.55,n=6,steps=1)
 return head,tree,ez
def ref_hair(id,head,tree,ez):
 p=REFPAL[id];female=id=='elara';a=REFDATA[id];crown=a['crown'];base=p['hair'];gold=p['accent']
 vs=[v.co.copy() for v in head.data.vertices]
 fy=sum(v.y for v in vs if v.z>crown-.055)/max(1,sum(v.z>crown-.055 for v in vs));fy=min(-.026,max(-.085,fy))
 center=Vector((0,fy,crown-.091))
 def maxphi(theta):
  front=max(0,cos(theta));back=max(0,-cos(theta))
  return math.radians(112-48*front**2+(32 if female else 14)*back)
 def surf(theta,phi,lift=.007):
  d=Vector((sin(phi)*sin(theta),-sin(phi)*cos(theta),cos(phi)))
  hit=tree.ray_cast(center+d*.33,-d,.50)[0]
  if hit is None:hit=center+Vector((d.x*.077,d.y*.091,d.z*.091))
  return hit+d*lift
 # A smooth continuous scalp follows the actual head; no jagged face selection.
 N=56;R=18;cap=[];cc=[];faces=[]
 for k in range(R+1):
  for j in range(N):
   t=2*pi*j/N;ph=.005+(maxphi(t)-.005)*k/R
   cap.append(tuple(surf(t,ph,.0075+.004*sin(ph))))
   cc.append(blendc(rc(base),rc('#3d261e'),.18+.10*sin(j*.9+k*.6)))
 for k in range(R):
  for j in range(N):faces.append((k*N+j,(k+1)*N+j,(k+1)*N+(j+1)%N,k*N+(j+1)%N))
 faces.append(tuple(reversed(range(N))));refmesh('Cabelo · base anatômica contínua',cap,faces,cc)
 def swept(name,pp,width,ink,depth=.40,steps=3):
  return cord(name,[tuple(x) for x in pp],width,ink,depth=depth,n=8,steps=steps,ridge=True)
 # Broad low-profile strands are projected onto the curved scalp; direction
 # starts at the central part and sweeps outward and back, like the sheet.
 for side in (-1,1):
  for j in range(9 if female else 8):
   pts=[]
   for k in range(8):
    t=k/7
    theta=side*(.055+j*.073+(1.16+j*.115)*(t**.83))
    if not female:theta+=.37*(1-t)+.24*sin(pi*t)*(1 if side==1 else -.65)
    ph=.13+j*.070+(.99+j*.055)*t
    ph=min(maxphi(theta)-.028,ph)
    lift=.009+.007*sin(t*pi)+(.006 if not female else .001)*sin(t*pi*.8)
    pts.append(surf(theta,ph,lift))
   shade=.11+.050*(j%4)
   col=mix(base,'#b47749' if female else '#8c5d3c',shade)
   w=[.0025]+[.0095+.0015*sin(j)]*5+[.006,.0005]
   swept('Mecha penteada · volume baixo',pts,w,col,depth=.48,steps=3)
   gl=[p+Vector((0,-.0017,.0012)) for p in pts]
   swept('Fio de luz no cabelo',gl,[.0004,.0013,.0014,.0014,.0014,.0013,.0008,.0002],mix(col,'#d29561',.29),depth=.5,steps=2)
 # Front hairline lobes follow the curved forehead and blend the lower edge.
 # They start from the central part, cross the frontal cap and turn laterally.
 for side in [-1,1]:
  for j in range(8):
   pts=[]
   for k in range(9):
    t=k/8;theta=side*(.015+j*.095+(.52+.08*j)*t**1.4)
    if not female:theta+=.36*(1-t)+.16*sin(pi*t)
    ph=(.20+.065*j)*(1-t)+(maxphi(theta)-.025)*t
    pts.append(surf(theta,ph,.010+.004*sin(pi*t)))
   swept('Mecha frontal · contorno testa',pts,[.002,.005,.007,.008,.009,.009,.008,.006,.001],mix(base,'#a96b40',.13+.027*j),depth=.34,steps=3)
   swept('Estria frontal', [v+Vector((side*.001,-.002,.0008)) for v in pts], [.0003,.0009,.0012,.0013,.0012,.0012,.001,.0007,.0002],mix(base,'#c08b52',.30),depth=.36,steps=2)
 # Rear scalp textured by overlapping narrow strands from crown to back.
 for j in range(14 if female else 17):
  theta=1.28+(2*pi-2.56)*(j+.5)/(14 if female else 17)
  pts=[surf(theta+.12*sin(t*pi*(1 if female else 2)),maxphi(theta)*t,.010+.004*sin(pi*t)) for t in (.12,.27,.43,.59,.75,.91,.985)]
  swept('Mechas na nuca',pts,[.002,.010,.012,.012,.010,.008,.001],mix(base,'#94613d',.11+.03*(j%5)),depth=.52)
 if female:
  # Soft flowing free temple curls: continuous roots, narrow tips.
  for side in [-1,1]:
   for j in range(3):
    root=surf(side*(.88+j*.13),1.31+j*.09,.012)
    pts=[root,Vector((side*(.071+j*.004),fy-.046,crown-.094)),Vector((side*(.063+j*.006),fy-.057,crown-.131)),
     Vector((side*(.064+j*.005),fy-.062,crown-.159)),Vector((side*(.078+j*.002),fy-.056,crown-.192)),
     Vector((side*(.071+j*.003),fy-.062,crown-.222)),Vector((side*(.052+j*.004),fy-.069,crown-.260))]
    swept('Cacho livre da têmpora',pts,[.004,.009,.009,.008,.007,.005,.0005],mix(base,'#ba7b46',.15+.055*j),depth=.58,steps=5)
   # Long waves fall down the back with smaller distinct locks.
   for j in range(8):
    theta=side*(1.64+.17*j);root=surf(theta,maxphi(theta)*.79,.012)
    x=side*(.011+.011*j);a0=j*.92
    pts=[root,Vector((x*.86,fy+.068,crown-.097)),Vector((x+side*.012*sin(a0),fy+.084,crown-.151)),
     Vector((x+side*.013*sin(a0+1.9),fy+.090,crown-.207)),Vector((x*.93+side*.016*sin(a0+3.5),fy+.088,crown-.264)),
     Vector((x*.88+side*.014*sin(a0+4.6),fy+.069,crown-.323)),Vector((x*.76+side*.012*sin(a0+5.7),fy+.051,crown-.374+.011*j))]
    swept('Ondas longas atrás',pts,[.005,.012,.015,.016,.015,.012,.0006],mix(base,'#bb7c49',.09+.03*(j%4)),depth=.74,steps=5)
    swept('Fio longitudinal',[v+Vector((side*.004,.008,0)) for v in pts],[.0007,.002,.003,.003,.002,.001,.0002],mix(base,'#c18c57',.27),depth=.45,steps=4)
   # Interwoven half-up crown behind head.
   for j in range(7):
    t=j/6;cx=side*(.075*(1-t)+.011*t);yy=fy+.045+.058*t;zz=crown-.068+.004*sin(t*pi)
    swept('Trança meia-presa',[Vector((cx+side*.007,yy-.008,zz+.004)),Vector((cx,yy+.008,zz)),Vector((cx-side*.008,yy+.004,zz-.004))],[.004,.010,.003],mix(base,'#ab693e',.18 if j%2 else .08),depth=.60)
  for side in [-1,1]:
   x=side*.010;y=fy+.118;z=crown-.075
   refmesh('Fita verde de cabelo',[(x-.009,y,z),(x+.009,y,z),(x+side*.021+.011,y+.001,z-.095),(x+side*.020-.011,y+.002,z-.081)],[(0,1,2,3)],'#293b2d')
  old=set(COL.objects);rose('Rosa-dos-Ventos · broche cabelo',(0,-(fy+.120),crown-.069),.014,gold)
  for o in set(COL.objects)-old:o.rotation_euler.z=pi;o.location.x*=-1;o.location.y*=-1
 else:
  # Compact swept short waves at temples, connect into actual sideburns.
  for side in [-1,1]:
   for j in range(5):
    theta=side*(1.22+j*.29);phi=maxphi(theta)
    root=surf(theta,phi*.74,.014);m=surf(theta+.10*side,phi*.90,.015);tip=surf(theta+.14*side,phi,.009)
    swept('Cachos curtos da nuca',[root,m,tip],[.004,.013,.001],mix(base,'#94613d',.11+.04*j),depth=.60,steps=4)
   root=surf(side*1.03,1.18,.012);tip=surf(side*1.21,1.96,.005)
   swept('Costeleta',[root,root.lerp(tip,.65),tip],[.005,.007,.0005],base,depth=.40,steps=4)
def tailored(name,rows,col,steps=44,fold=.003,cap=True):
 # row: height,radius width,depth,centreY, gap angle radians. Front is -Y.
 vs=[];cs=[];fs=[];base=rc(col);rng=random.Random(63)
 for k,(z,rx,ry,cy,gap) in enumerate(rows):
  for j in range(steps+1):
   a=gap+(2*pi-2*gap)*j/steps
   f=fold*(.60*sin(a*7+z*16)+.40*cos(a*13-z*21))*sin(pi*j/steps)
   x=(rx+f)*sin(a);y=cy-(ry+f)*cos(a)
   vs.append((x,y,z));shade=.94+.063*sin(a*5+z*9)+.033*cos(a*13-z*12)+rng.uniform(-.018,.018)
   cs.append(tuple(min(1,c*shade) for c in base[:3])+(1,))
 for k in range(len(rows)-1):
  for j in range(steps):fs.append((k*(steps+1)+j,k*(steps+1)+j+1,(k+1)*(steps+1)+j+1,(k+1)*(steps+1)+j))
 if cap and all(r[-1]<.0001 for r in rows):
  fs.extend([tuple(reversed(range(steps))),tuple((len(rows)-1)*(steps+1)+j for j in range(steps))])
 return refmesh(name,vs,fs,cs),[(vs[k*(steps+1)],vs[k*(steps+1)+steps]) for k in range(len(rows))]
def panel(name,rows,col,n=22):
 # Front draped garment from horizontal sections z, half-width, edgeY, centerY.
 vs=[];cs=[];faces=[];base=rc(col)
 for k,(z,w,e,c) in enumerate(rows):
  for j in range(n+1):
   u=2*j/n-1;shade=.95+.05*sin(u*12+z*12)+.025*cos(u*19-z*33)
   zz=z+(.006*sin(u*5) if k==0 else 0)
   vs.append((w*u,c+(e-c)*u*u+.002*cos(u*15+z*12),zz));cs.append(tuple(min(1,x*shade) for x in base[:3])+(1,))
 for k in range(len(rows)-1):
  for j in range(n):faces.append((k*(n+1)+j,k*(n+1)+j+1,(k+1)*(n+1)+j+1,(k+1)*(n+1)+j))
 return refmesh(name,vs,faces,cs),[(vs[k*(n+1)],vs[k*(n+1)+n]) for k in range(len(rows))]
def stitches(name,pts,col,spacing=.011):
 path=spline(pts,steps=4);last=None;distance=spacing
 for p,_ in path:
  if last is None or (p-last).length>=spacing:
   if last is not None:
    v=(p-last).normalized();cord(name,[tuple(p-v*.0018),tuple(p+v*.0018)],.00085,col,n=5,steps=1)
   last=p
def embroidery(name,pts,gold,sz=.012):
 cord(name+' · haste',pts,.0017,gold,n=6,steps=3)
 path=spline(pts,steps=5)
 for i in range(1,len(path)-1,3):
  p=path[i][0];t=(path[i+1][0]-path[i-1][0]).normalized()
  for side in [-1,1]:
   d=Vector((t.z*side+.35*t.x,0,-t.x*side+.35*t.z))
   leaf(name+' · folha',p,d,sz,gold)
def strap(name,pts,width,col):
 # Broad leather strap as a true surface with edge piping.
 path=spline(pts,steps=4);vs=[];fs=[]
 for i,(p,t) in enumerate(path):
  d=(path[min(i+1,len(path)-1)][0]-path[max(i-1,0)][0]).normalized();n=Vector((d.z,0,-d.x)).normalized()
  vs.extend([tuple(p+n*width/2),tuple(p-n*width/2)])
 for i in range(len(path)-1):fs.append((2*i,2*i+1,2*i+3,2*i+2))
 o=refmesh(name,vs,fs,col)
 for s in [0,1]:cord(name+' · costura',[vs[2*i+s] for i in range(len(path))],.0014,mix(col,'#c5a47b',.45),n=5,steps=1)
 return o
def satchel(name,x,y,z,scale,col,gold):
 box(name+' · corpo',(x,y,z),(.125*scale,.062*scale,.148*scale),col,rounding=.019*scale)
 box(name+' · tampa',(x,y-.032*scale,z+.032*scale),(.132*scale,.020*scale,.083*scale),mix(col,'#9d704b',.18),rounding=.019*scale)
 strap(name+' · fecho',[(x,y-.047*scale,z+.037*scale),(x,y-.052*scale,z-.039*scale)],.020*scale,mix(col,'#bc9062',.15))
 buckle(name+' · metal',(x,y-.055*scale,z-.015*scale),.022*scale,.022*scale,gold)
 stitches(name+' · pesponto',[(x-.056*scale,y-.033*scale,z-.045*scale),(x-.051*scale,y-.033*scale,z-.065*scale),(x+.052*scale,y-.033*scale,z-.065*scale),(x+.055*scale,y-.033*scale,z-.045*scale)],'#ad825b')
 return x,y-.047*scale,z+.022*scale
def ref_body(id):
 p=REFPAL[id];f=id=='elara';cloth=p['cloth'];gold=p['accent'];brown='#563b2b' if f else '#392c25'
 if f:
  cream='#c9b6a0'
  # reference: ivory shirt, tailored dark green knee coat, lapels and leaf braid.
  tailored('Camisa marfim',[(.62,.148,.079,.005,0),(.85,.157,.092,.004,0),(.99,.114,.077,.005,0),(1.13,.142,.104,-.004,0),(1.20,.153,.107,-.002,.015),(1.25,.159,.090,0,.10),(1.33,.159,.073,.003,.21),(1.382,.058,.047,.001,.46)],cream,steps=40,fold=.003)
  # torso neckline skin extends beneath opened shirt, continuous head neck join.
  # A região de clavícula/peito deriva da mesma malha anatômica da cabeça.
  rows=[(.562,.222,.139,.008,.49),(.60,.216,.142,.006,.44),(.68,.203,.143,.004,.34),(.76,.201,.146,.003,.24),(.84,.193,.137,.003,.10),(.91,.160,.112,.003,.025),(.98,.125,.086,0,.035),(1.05,.132,.098,-.002,.05),(1.12,.151,.115,-.006,.17),(1.20,.170,.111,-.003,.29),(1.28,.191,.100,0,.39),(1.33,.194,.085,0,.48),(1.365,.096,.062,.004,.60),(1.391,.058,.050,.001,.79)]
  _,edges=tailored('Sobretudo verde · alfaiataria aberta',rows,cloth,steps=52,fold=.004)
  for i,s in [(0,1),(1,-1)]:
   ep=[tuple(Vector(x[i])+Vector((0,-.0016,0))) for x in edges]
   cord('Borda de ouro do sobretudo',ep,.0031,gold,n=7,steps=2)
   # actual lapel fabric separate fold anchored chest and neck; tapered edges.
   e1=[(s*.012,-.101,1.054),(s*.039,-.125,1.153),(s*.069,-.105,1.257),(s*.052,-.055,1.371)]
   e2=[(s*.020,-.099,1.053),(s*.102,-.114,1.182),(s*.122,-.082,1.285),(s*.067,-.043,1.383)]
   v=[q for a,b in zip(e1,e2) for q in [a,b]]
   lap=refmesh('Lapela virada · recorte',v,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(3)],mix(cloth,'#69806a',.17))
   cord('Galão dobrado',e2,.0028,gold,n=7,steps=3)
   embroidery('Bordado folhagem lapela',[((a[0]+b[0])/2,(a[1]+b[1])/2-.003,(a[2]+b[2])/2) for a,b in zip(e1,e2)],gold,.009)
   embroidery('Bordado descida casaco',[(s*.10,-.122,.594),(s*.076,-.138,.680),(s*.058,-.142,.763),(s*.039,-.139,.834)],gold,.012)
  # golden hem all around the lower curved coat.
  bottom=rows[0];z,rx,ry,cy,gap=bottom;hem=[(rx*sin(gap+(2*pi-2*gap)*j/44),cy-ry*cos(gap+(2*pi-2*gap)*j/44),z+.012) for j in range(45)]
  cord('Galão na bainha',hem,.0028,gold,n=6,steps=1)
  for j in range(12):
   a=gap+(2*pi-2*gap)*(j+.5)/12
   x=rx*sin(a);y=cy-ry*cos(a)
   if abs(x)<.18 and y<.06:embroidery('Folhagem na bainha',[(x,y-.001,z+.018),(x*.99,y-.003,z+.034),(x*.97,y-.003,z+.048)],gold,.007)
  # shirt lace crossed at V.
  for i in range(3):
   z=1.19+i*.027;w=.020+.004*i
   cord('Amarração camisa', [(-w,-.115,z),(.0,-.123,z+.011),(w,-.111,z+.021)],.0017,'#9c8060',n=6,steps=1)
  tailored('Cinto couro',[(.912,.169,.122,.003,.0),(.963,.148,.105,.003,0)],brown,steps=36,fold=.001)
  buckle('Fivela larga',(0,-.127,.938),.064,.039,gold)
  strap('Alça da bolsa cruzada',[(.13,-.088,.953),(.060,-.125,.904),(-.025,-.147,.851),(-.129,-.124,.805)],.025,brown)
  pos=satchel('Bolsa cartógrafa',-.161,-.118,.791,1.05,brown,gold)
  rose('Rosa dos Ventos da bolsa',pos,.023,gold)
  rose('Broche da guilda',(.105,-.106,1.264),.015,gold)
 else:
  shirt=cloth
  tailored('Calça · quadril superior',[(.815,.162,.106,.006,0),(.86,.188,.117,.007,0),(.925,.190,.118,.007,0),(.971,.182,.120,.003,0)],'#584635',steps=30,fold=.002)
  # Robust shoulder line, collar, rolled-sleeve shirt, leather apron.
  tailored('Camisa castanha · corte amplo',[(.872,.193,.120,.004,0),(.95,.192,.132,.002,0),(1.04,.172,.125,.003,0),(1.12,.190,.139,-.003,0),(1.28,.220,.148,-.002,0),(1.36,.235,.133,-.004,0),(1.43,.242,.108,.003,.20),(1.48,.154,.085,.006,.39),(1.52,.070,.057,.005,.65)],shirt,steps=52,fold=.006)
  # A região de clavícula/peito deriva da mesma malha anatômica da cabeça.
  for s in [-1,1]:
   v=[(s*.030,-.107,1.392),(s*.100,-.104,1.461),(s*.065,-.059,1.532),(s*.145,-.074,1.489)]
   refmesh('Gola levantada · abas',v,[(0,1,3,2)],mix(shirt,'#be8b60',.15))
   cord('Costura gola',[v[0],v[1],v[3]],.0022,mix(shirt,'#352622',.40),n=6,steps=2)
  apron='#49382d';edge='#926b47'
  _,edges=panel('Avental longo de couro',[(.57,.239,-.071,-.151),(.63,.232,-.099,-.164),(.80,.212,-.114,-.157),(.93,.19,-.113,-.155),(1.02,.185,-.110,-.147),(1.20,.153,-.121,-.160),(1.34,.146,-.118,-.144)],apron,n=32)
  for s,i in [(-1,0),(1,1)]:
   ep=[tuple(Vector(x[i])+Vector((0,-.002,0))) for x in edges];cord('Borda couro',ep,.0038,edge,n=7,steps=3)
   stitches('Pesponto avental',[(x+s*-.008,y-.003,z+.005) for x,y,z in ep],edge)
   # suspenders cross behind his shoulder and extend to waist back.
   strap('Suspensório frontal',[(s*.136,-.139,1.289),(s*.153,-.118,1.38),(s*.158,-.071,1.444),(s*.144,.014,1.493),(s*.113,.093,1.442),(s*.067,.137+(.006 if s>0 else 0),1.34),(s*-.062,.139+(.006 if s>0 else 0),1.207),(s*-.162,.107,1.036)],.037,'#3c2c25')
   buckle('Fivela dos suspensórios',(s*.145,-.143,1.340),.037,.043,gold)
   ell('Rebite',(s*.142,-.151,1.299),(.006,.0027,.006),gold,u=10,v=6)
  cord('Costura bainha',[(-.232,-.085,.582),(-.14,-.142,.578),(0,-.157,.577),(.14,-.142,.578),(.232,-.085,.582)],.0032,edge,n=6,steps=3)
  _,pocket=panel('Bolso frontal amplo',[(.69,.123,-.148,-.169),(.70,.139,-.145,-.177),(.85,.143,-.145,-.176),(.866,.144,-.142,-.166)],mix(apron,'#99704a',.16),n=22)
  cord('Abertura bolso',[(-.14,-.150,.866),(0,-.176,.866),(.14,-.150,.866)],.0032,edge,n=7)
  stitches('Costura bolso',[(-.130,-.158,.855),(-.120,-.159,.700),(0,-.183,.695),(.120,-.159,.700),(.130,-.158,.855)],edge)
  tailored('Cinto robusto',[(.976,.201,.159,.004,.0),(1.030,.189,.154,.004,0)],brown,steps=42,fold=.002)
  buckle('Fivela ferreiro',(0,-.161,1.002),.075,.046,gold)
  satchel('Bolsa de ferramentas',-.171,-.120,.906,.85,brown,gold)
def ref_leg(id):
 # Seam, folds at knee and ankle, round natural boot toe and stacked heel.
 p=REFPAL[id];f=id=='elara';h=p['rig']['hipY'];brown='#473329' if f else '#4b3528';sole='#29221f';pants='#504235' if f else '#584635'
 rows=[(-h+.20,.049 if f else .054,.058 if f else .057,.012,0),(-h+.27,.058 if f else .057,.064 if f else .059,.009,0),(-h+.34,.061 if f else .067,.070 if f else .067,.006,0),
       (-h+.44,.061 if f else .080,.075 if f else .087,.0,0),(-h+.50,.066 if f else .083,.080 if f else .09,-.005,0),(-h+.63,.072 if f else .095,.083 if f else .101,.0,0),(-h+.76,.078 if f else .099,.087 if f else .108,.008,0),(.091,.065 if f else .085,.075 if f else .091,.008,0)]
 tailored('Calça · costura e folga natural',rows,pants,steps=28,fold=.006 if not f else .004)
 btop=.22 if f else .34;bw=.064 if f else .076
 # Shaft and padded rolled cuffs.
 # Seamless continuous foot and shaft; no intersecting caps at ankle.
 tailored('Bota · pé e cano contínuos', [(-h+.016,bw*.93,.122,-.048,0),(-h+.035,bw,.143,-.057,0),(-h+.064,bw,.135,-.051,0),(-h+.09,bw*.91,.103,-.039,0),(-h+.12,bw*.86,.069,.003,0),(-h+.15,bw*.90,.069,.006,0),(-h+btop-.035,bw*.99,.074,.009,0),(-h+btop,bw*1.08,.077,.007,0)],brown,steps=30,fold=.002)
 tailored('Cuff bota',[(-h+btop-.035,bw*1.15,.086,.007,0),(-h+btop,bw*1.16,.085,.007,0)],mix(brown,'#9b6f4b',.25),steps=26,fold=.002)
 tailored('Sola de couro', [(-h,bw*.95,.125,-.050,0),(-h+.013,bw*1.04,.145,-.058,0),(-h+.027,bw*1.01,.146,-.058,0)],sole,steps=30,fold=.001)
 box('Salto empilhado',(0,.043,-h+.016),(bw*1.80,.083,.032),mix(sole,'#806046',.23),rounding=.005)
 for i in range(4 if f else 3):
  z=-h+.081+i*.031
  w=.027 if f else .031
  if f:
   for s in [-1,1]:ell('Ilhó',(s*w,-.077,z),(.0038,.003,.0038),'#a88357',u=8,v=5)
   cord('Cadarço cruzado',[(-w,-.078,z),(w,-.080,z+.022)],.0024,'#a18058',n=5,steps=1)
   cord('Cadarço cruzado',[(w,-.078,z),(-w,-.080,z+.022)],.0024,'#7f6549',n=5,steps=1)
  else:
   cord('Correia da bota',[(-bw*.76,-.052,z),(0,-.080,z),(bw*.76,-.052,z)],.0045,'#5e4530',n=6,steps=2)
def ref_limb(id,part):
 p=REFPAL[id];f=id=='elara';cloth=p['cloth'];skin=p['skin']
 if part=='sleeve':
  # +Z Blender => +Y glTF, shoulder starts -0.5, distal elbow at +0.5.
  radii=[(-.50,.13,.16,0,0),(-.46,.29,.31,0,0),(-.35,.44,.44,0,0),(-.18,.50,.46,0,0),(.04,.45,.42,0,0),(.21,.43,.40,0,0),(.39,.47,.43,0,0),(.50,.40,.36,0,0)]
  tailored('Manga · tecido dobrado',radii,cloth,steps=22,fold=.025)
  for z in (.29,.43):
   tailored('Punho enrolado',[(z-.08,.51,.48,0,0),(z,.55,.51,0,0),(z+.055,.51,.48,0,0)],'#c8b79e' if f else mix(cloth,'#a57d54',.35),steps=20,fold=.004)
  if f:tailored('Vivo punho dourado',[(.18,.45,.42,0,0),(.21,.45,.42,0,0)],p['accent'],steps=20,fold=.006)
 else:
  tailored('Antebraço · anatomia sem manga',[(-.50,.405,.42,0,0),(-.31,.49,.46,0,0),(-.13,.46,.42,0,0),(.09,.38,.36,0,0),(.31,.30,.29,0,0),(.50,.27,.26,0,0)],skin,steps=20,fold=.005)
def ref_hand(id,side):
 data=REFDATA[id]['hands'][side];j=REFDATA[id]['joints'];w=Vector(j[side+'-hand']);tip=Vector(j[side+'-finger-3-4'])
 axis=(tip-w).normalized();thumb=Vector(j[side+'-finger-1-2']);lat=(thumb-w)-axis*(thumb-w).dot(axis);lat.normalize();dep=axis.cross(lat).normalized()
 if side=='l':lat=-lat;dep=-dep
 vv=[Vector(v)-w for v in data['v']];coords=[Vector((x.dot(lat),x.dot(dep),x.dot(axis))) for x in vv]
 lo=[min(v[k] for v in coords) for k in range(3)];hi=[max(v[k] for v in coords) for k in range(3)]
 cc=[(a+b)/2 for a,b in zip(lo,hi)];ext=[max(.001,b-a) for a,b in zip(lo,hi)]
 verts=[]
 for v in coords:
  x,y,z=((v[k]-cc[k])/ext[k] for k in range(3));t=max(0,(z-.04)/.46);y+=.12*t*t;z-=.055*t*t;verts.append((x,y,z))
 refmesh('Mão · dedos e palma anatômicos CC0',verts,data['f'],REFPAL[id]['skin'])
def place_from(source,center,direction,scale):
 # copy normalized authored part into resting pose for full mesh + Blender view.
 q=Vector(direction).normalized().to_track_quat('Z','Y')
 for o in source.objects:
  clone=o.copy();clone.data=o.data;COL.objects.link(clone)
  clone.matrix_world=Matrix.Translation(Vector(center))@q.to_matrix().to_4x4()@Matrix.Diagonal((*scale,1))@o.matrix_world
def ref_static(id,parts):
 r=REFPAL[id]['rig'];hip=r['hipY'];a=r['shoulderX'];h=r['shoulderY'];u=r['upperLength'];v=r['forearmLength'];d=r['sleeveWidth'];d2=r['forearmWidth']
 for s,side in [(-1,'r'),(1,'l')]:
  sh=Vector((s*a,-r['shoulderZ'],h));ed=Vector((s*.28 if id=='hugo' else s*.219,.003,h-u*.98));hand=Vector((s*r['restX'],-.026,h-u*.98-v*.98))
  place_from(parts['sleeve'],(sh+ed)/2,ed-sh,(d,d,(ed-sh).length))
  place_from(parts['forearm'],(ed+hand)/2,hand-ed,(d2,d2,(hand-ed).length))
  hs=r['handScale'];direction=(hand-ed).normalized();place_from(parts['hand_'+side],hand+direction*hs[1]*.32,direction,(hs[0],hs[2],hs[1]))
def ref_upper(id):
 h,tree,ez=ref_head(id);ref_hair(id,h,tree,ez);ref_body(id)
