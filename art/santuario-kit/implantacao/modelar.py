"""Cidade em escala humana. Blender 4.3: blender -b -t 4 -P modelar.py."""
import bpy, math, random, json, os
from pathlib import Path
from mathutils import Vector
from collections import deque
from math import sin,cos,pi,exp
OUT=Path(__file__).parent
KIT=OUT.parent
random.seed(286)
rng=random.Random(286)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
sc.unit_settings.scale_length=1
def coll(n):
 c=bpy.data.collections.new(n);sc.collection.children.link(c);return c
terrain=coll('01 • Geografia do vale');streets=coll('02 • Vias e praça');buildings=coll('03 • Bairros e lotes');walls=coll('04 • Muralhas');river=coll('05 • Rio e travessia');farms=coll('06 • Fazendas');green=coll('07 • Bosques e jardins');details=coll('08 • Mobiliário urbano');studio=coll('09 • Câmeras e luz')
def mat(n,c,rough=.82):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;return m
grass=[mat('Prado '+str(i),c) for i,c in enumerate([(0.15,.28,.079),(.19,.34,.09),(.23,.37,.115),(.29,.40,.14),(.12,.23,.07),(.33,.42,.17)])]
rock=[mat('Rocha '+str(i),c) for i,c in enumerate([(.23,.24,.20),(.33,.31,.25),(.40,.38,.29)])]
paver=[mat('Calcário '+str(i),c) for i,c in enumerate([(.56,.49,.37),(.64,.58,.44),(.50,.46,.38),(.72,.65,.52),(.48,.42,.34)])]
gravel=mat('Rejunte e terra batida',(.31,.25,.16))
soil=[mat('Solo lavrado '+str(i),c) for i,c in enumerate([(.16,.10,.045),(.25,.17,.08),(.32,.21,.11)])]
wood=mat('Carvalho envelhecido',(.20,.10,.048))
leaf=[mat('Broto '+str(i),c) for i,c in enumerate([(.18,.39,.07),(.34,.52,.08),(.51,.62,.13),(.13,.31,.12)])]
water=mat('Água do Santuário',(.055,.27,.28),.23);p=water.node_tree.nodes.get('Principled BSDF');p.inputs['Metallic'].default_value=.22
sand=mat('Margem de cascalho',(.39,.34,.22))
def mesh(name,vs,fs,ms,c,ids=None):
 m=bpy.data.meshes.new(name);m.from_pydata(vs,[],fs);m.update()
 o=bpy.data.objects.new(name,m);c.objects.link(o)
 for a in ms:m.materials.append(a)
 if ids:
  for p,i in zip(m.polygons,ids):p.material_index=i
 return o
def box(name,x,y,z,w,d,h,m,c,rot=0):
 vs=[(a*w/2,b*d/2,k*h/2) for k in (-1,1) for b in (-1,1) for a in (-1,1)]
 o=mesh(name,vs,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)],[m],c)
 o.location=(x,y,z);o.rotation_euler.z=rot;return o
def smooth(t):t=max(0,min(1,t));return t*t*(3-2*t)
def cityz(y):
 # flat platforms for the actual footprints, connected by gentle road grades
 a=abs(y)
 if y<0:return .32-.12*smooth((a-2.8)/2.5)-.20*smooth((a-18.6)/4.9)
 return .32+.23*smooth((y-2.8)/2.5)+.45*smooth((y-18.6)/4.9)
def riverx(y):return 70+3.5*sin(y*.035)*smooth(abs(y)/22)
def ground(x,y):
 z=cityz(y)
 edge=max(abs(x)-49,abs(y)-41,0)
 h=(1.3*sin(x*.05+y*.028)+1.65*cos(y*.054-x*.014)+.7*sin(x*.105)*cos(y*.10))
 # farther hills frame the town, leaving the roads and cultivated field flat.
 hills=9*exp(-((x+86)/28)**2-((y-60)/26)**2)+7*exp(-((x-2)/55)**2-((y-91)/25)**2)+10*exp(-((x-110)/32)**2-((y-79)/27)**2)
 flatfarm=1-smooth(max(abs(x)-33,abs(y+65)-16,0)/5)
 z=z+(h+hills)*smooth(edge/19)*(1-flatfarm)
 near=1-smooth(abs(y)/17)
 d=abs(x-riverx(y))
 if d<14:
  base=.32*near+z*(1-near)
  if d<5.9:return -2.15-.16*cos(x*.4)
  if d<6.7:return -2.15+1.0*smooth((d-5.9)/.8)
  if d<10:return -1.15+(base+1.15)*smooth((d-6.7)/3.3)
  return base+(z-base)*smooth((d-10)/4)
 return z
# Heightfield, visually graded color by elevation and small patches of meadow.
vs=[];fs=[];mi=[]
xmin,xmax,ymin,ymax=-146,157,-137,147
step=1
nx=xmax-xmin+1;ny=ymax-ymin+1
for j in range(ny):
 for i in range(nx):
  x=xmin+i;y=ymin+j;vs.append((x,y,ground(x,y)))
for j in range(ny-1):
 for i in range(nx-1):
  a=j*nx+i;x=xmin+i+.5;y=ymin+j+.5;d=abs(x-riverx(y));k=round(2+1.2*sin(x*.17+y*.12)+.9*cos(y*.24-x*.13)+rng.uniform(-.55,.55))
  idx=6 if d<10 else max(0,min(5,k))
  fs.extend([(a,a+1,a+nx+1),(a,a+nx+1,a+nx)]);mi.extend([idx,idx])
meadow=mat('Prado contínuo • variação orgânica',(.19,.34,.09))
nt=meadow.node_tree; tex=nt.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=.27;tex.inputs['Detail'].default_value=3.1
geo=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(geo.outputs['Object'],tex.inputs['Vector'])
ramp=nt.nodes.new('ShaderNodeValToRGB');cr=ramp.color_ramp
cr.elements[0].position=.18;cr.elements[0].color=(.105,.20,.045,1)
cr.elements[1].position=.85;cr.elements[1].color=(.34,.43,.13,1)
cr.elements.new(.48).color=(.19,.31,.075,1);cr.elements.new(.65).color=(.26,.37,.10,1)
nt.links.new(tex.outputs['Fac'],ramp.inputs['Fac']);nt.links.new(ramp.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Base Color'])
g=mesh('Terreno contínuo • 303×284 m',vs,fs,[meadow,sand],terrain,[1 if i==6 else 0 for i in mi])
for p in g.data.polygons:p.use_smooth=True
# continuous river surface; arches are separate existing Blender assets
v=[];f=[]
for y in range(ymin,ymax+1):v.extend([(riverx(y)-6.72,y,-1.28),(riverx(y)+6.72,y,-1.28)])
for k in range(len(v)//2-1):f.append((2*k,2*k+1,2*k+3,2*k+2))
mesh('Rio • nível -1,28 m',v,f,[water],river)
# Shared source models loaded once and instanced, never resized.
def asset(name,rel,pred,offset=(0,0,0)):
 with bpy.data.libraries.load(str(KIT/rel),link=False) as (a,b):
  sel=[n for n in a.collections if pred(n)];assert sel,(rel,name);b.collections=sel
 cc=bpy.data.collections.new('Fonte • '+name)
 for c in b.collections:
  if c:
   cc.children.link(c)
   for child in [c,*c.children_recursive]:
    child.hide_render=False;child.hide_viewport=False
 cc.instance_offset=offset
 return cc
def instance(name,a,x,y,z,rot=0,c=buildings,scale=(1,1,1)):
 o=bpy.data.objects.new(name,None);c.objects.link(o);o.instance_type='COLLECTION';o.instance_collection=a;o.location=(x,y,z);o.rotation_euler.z=rot;o.scale=scale;return o
home=asset('Residência','casa/Residencia-Santuario.blend',lambda n:n[:2] in [f'{i:02}' for i in range(1,8)])
house2=asset('Sobrado','sobrado/Sobrado-Santuario.blend',lambda n:n[:2] in [f'{i:02}' for i in range(1,10)])
forge=asset('Forja','oficinas/Oficinas-Santuario.blend',lambda n:n.startswith('01_Ferreiro'),(-5.8,0,0))
pottery=asset('Olaria','oficinas/Oficinas-Santuario.blend',lambda n:n.startswith('02_Olaria'),(5.8,0,0))
wall=asset('Muro','muralha/Muralhas-do-Santuario.blend',lambda n:n.startswith('01 Muro'),(-8,0,0))
tower=asset('Torre','muralha/Muralhas-do-Santuario.blend',lambda n:n.startswith('03 Torre'),(8,0,0))
gate=asset('Portão','muralha/Muralhas-do-Santuario.blend',lambda n:n.startswith('04 Portão'),(-10,14,0))
bridge=asset('Ponte','rio-terreno/Ponte-e-Vau.blend',lambda n:n.startswith(('04 · Estradas e travessia','07 · Estrutura','08 · Lanternas')) and not n.endswith('.001'))
treeassets={}
for typ in ['Carvalho','Macieira','Betula','Abeto','Rochas-musgosas','Sub-bosque']:
 treeassets[typ]=asset(typ,f'bosque/{typ}.blend',lambda n:n.startswith('LOD1'))
for o in bpy.data.objects:
 if o.type=="MESH":o.hide_render=False;o.hide_viewport=False
# city dimensions and roads. Road grids never stack at crossings.
def road(x,y):
 if abs(x)<=48.2 and abs(y)<=40.2:
  if abs(x)<10 and abs(y)<9:return 'praça'
  if abs(y)<2.6 or abs(x)<2.5:return 'principal'
  if abs(abs(y)-21.5)<2.3:return 'bairro'
  if abs(abs(x)-28)<1.05:return 'beco'
  if abs(abs(x)-44)<1.1:return 'perimetro'
 if -48.2<=x<=55 and abs(y)<2.6:return 'principal'
 if -100<=x<-48.2 and abs(y-2*sin((x+48)*.05))<2.1:return 'trilha'
 if 55<x<62 and abs(y)<2.0:return 'trilha'
 if 78<x<116 and abs(y-2*sin((x-85)*.045))<2.1:return 'trilha'
 if abs(x)<2.4 and -84<y<-40:return 'trilha'
 if abs(x)<2.4 and 40<y<95:return 'trilha'
 return None
v=[];f=[];idx=[]
# masonry patterned road surface, actual raised individual slabs in a single mesh
for j in range(-180,190):
 y=j*.48+.24
 for i in range(-180,200):
  x=i*.60+.30+(.30 if j%2 else 0)
  typ=road(x,y)
  if not typ:continue
  w=.594;d=.474
  base=len(v)
  for dx,dy in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]:
   px,py=x+dx,y+dy;v.append((px,py,ground(px,py)+.037+(0.012 if typ!='trilha' else 0)))
  f.append((base,base+1,base+2,base+3));idx.append(rng.randrange(5) if typ!='trilha' else 5)
mesh('Calçamento • cruzamentos sem sobreposição',v,f,paver+[gravel],streets,idx)
# 16 fixed lots, porches facing their road; exact measured bounding boxes incl roof, step, garden.
lots=[]
for y in (-31,-13,13,31):
 for x in (-36,-20,20,36):
  # varied silhouettes; workshop buildings visible off central axis
  typ='sobrado' if (x in (-20,20) and abs(y)==13) or (x==36 and y==31) else 'casa'
  if x==-36 and y==13:typ='forja'
  if x==-36 and y==-13:typ='olaria'
  a={'casa':home,'sobrado':house2,'forja':forge,'olaria':pottery}[typ]
  # every porch faces an adjoining main/secondary street, not a back yard
  rot=0 if y>0 else pi
  z=cityz(y)
  specs={'casa':(4.98,-6.26,5.45),'sobrado':(6.45,-7.32,5.5),'forja':(4.58,-6.09,3.58),'olaria':(4.58,-6.09,3.58)}
  hx,lo,hi=specs[typ]
  if rot:lo,hi=-hi,-lo
  rec={'id':f'{typ}-{len(lots)+1:02}','tipo':typ,'centro':[x,y,z],'rotacao_graus':round(rot*180/pi),'limites':[x-hx,y+lo,x+hx,y+hi],'acesso':[x,y+(lo-.5 if y>0 else hi+.5)]}
  lots.append(rec)
  instance(rec['id'],a,x,y,z,rot)
  # narrow entrance walk and jointed garden terraces, flat at floor threshold
  yy=rec['acesso'][1]; target=0 if abs(y)==13 else math.copysign(21.5,y)
  pathend=target+(2.6 if y>0 and abs(y)==13 else -2.6 if y<0 and abs(y)==13 else 2.3 if y>0 else -2.3)
  ylo,yhi=sorted([yy,pathend])
  if yhi>ylo:
   vv=[(x+dx,py,ground(x+dx,py)+.055) for py in (ylo,yhi) for dx in (-.72,.72)]
   mesh('Acesso '+rec['id'],vv,[(0,1,3,2)],[paver[1]],streets)
# fortified rectangle, modular runs with actual 4m portals. Corner towers anchor walls.
gates=[(0,-40,0),(48,0,pi/2),(0,40,pi),(-48,0,-pi/2)]
for i,(x,y,r) in enumerate(gates):instance('Portão '+str(i+1),gate,x,y,ground(x,y),r,walls)
def wallrun(ax,ay,bx,by,rot):
 L=math.hypot(bx-ax,by-ay);n=round(L/6);n=max(1,n)
 for i in range(n):
  t=(i+.5)/n;x=ax+(bx-ax)*t;y=ay+(by-ay)*t
  instance('Cortina de muralha',wall,x,y,ground(x,y),rot,walls,(L/n/6,1,1))
for y,r in [(-40,0),(40,pi)]:
 wallrun(-46,y,-4.10,y,r);wallrun(4.10,y,46,y,r)
for x,r in [(-48,-pi/2),(48,pi/2)]:
 wallrun(x,-38,x,-4.10,r);wallrun(x,4.10,x,38,r)
for x in [-48,48]:
 for y in [-40,40]:instance('Torre de esquina',tower,x,y,ground(x,y),0,walls)
instance('Ponte dos dois arcos',bridge,70,0,.22,0,river)
# Central fountain and four market tents, keeping axial paths clear.
def cylinder(name,x,y,z,r,h,m,c,n=24):
 verts=[(r*cos(2*pi*i/n),r*sin(2*pi*i/n),hh) for hh in (-h/2,h/2) for i in range(n)]
 faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 o=mesh(name,verts,faces,[m],c);o.location=(x,y,z);return o
for x,y in [(-6,5),(6,-5)]:
 z=ground(x,y);cylinder('Fonte de calcário',x,y,z+.25,1.25,.5,paver[0],details)
 cylinder('Água da fonte',x,y,z+.515,1.08,.025,water,details)
 cylinder('Coluna da fonte',x,y,z+.93,.24,.95,paver[1],details)
for x,y in [(-6,-5),(6,5),(-6,-7),(6,7)]:
 z=ground(x,y);box('Balcão do mercado',x,y,z+.49,2.2,.85,.82,wood,details)
 for dx in [-1.07,1.07]:
  for dy in [-.65,.65]:box('Poste do mercado',x+dx,y+dy,z+1.24,.10,.10,2.48,wood,details)
 mm=mat('Toldo verde ou ocre '+str(x)+str(y),(.14,.32,.25) if x<0 else (.54,.26,.12))
 mesh('Cobertura de lona',[(x+dx,y+dy,z+h) for dx in (-1.25,1.25) for dy,h in [(-.88,2.32),(0,2.78),(.88,2.32)]],[(0,3,4,1),(1,4,5,2)],[mm],details)
# outer farms 12 visible plots, lanes between plots, actual crops and furrows, south gate accessible.
fields=[]
for x in (-27,-17,-7,7,17,27):
 for y in (-52,-69):
  rec={'x':x,'y':y,'w':8,'d':12};fields.append(rec)
  v=[];f=[];mi=[]
  for k in range(7):
   xx=x-3.5+k*1.15
   for j in range(23):
    yy=y-5.75+j*.5
    corners=[(xx+dx,yy+dy) for dx,dy in [(-.52,-.24),(.52,-.24),(.52,.24),(-.52,.24)]]
    a=len(v);v.extend([(px,py,ground(px,py)+.045+.11*(1-abs(px-xx)/.52)) for px,py in corners]);f.append(tuple(range(a,a+4)));mi.append(k%3)
  mesh('Talhão lavrado',v,f,soil,farms,mi)
  v=[];f=[];ids=[]
  for k in range(7):
   for j in range(17):
    xx=x-3.5+k*1.15;yy=y-5.4+j*.64;zz=ground(xx,yy)+.13
    for a in (0,pi/3,2*pi/3):
     h=rng.uniform(.24,.60);w=.15;b=len(v);v.extend([(xx-w*cos(a),yy-w*sin(a),zz),(xx+w*cos(a),yy+w*sin(a),zz),(xx+.17*sin(a),yy+.17*cos(a),zz+h)]);f.append((b,b+1,b+2));ids.append(rng.randrange(4))
  mesh('Plantação visível',v,f,leaf,farms,ids)
# orchard, ample forest clusters and low garden trees away from doors.
for x,y in [(-9,-30),(9,-30),(-9,30),(9,30),(-9,13),(9,13),(-9,-13),(9,-13)]:
 instance('Macieira de jardim',treeassets['Macieira'],x,y,ground(x,y),rng.random()*6.28,green)
for i in range(230):
 x=rng.uniform(-104,110);y=rng.uniform(-84,99)
 if abs(x)<55 and -82<y<45:continue
 if any(abs(x-xx)<6 and abs(y-yy)<6 for xx,yy in [(0,48),(0,-83),(-55,0),(56,0),(85,0)]):continue
 if abs(x-riverx(y))<13 or road(x,y) or (abs(x)<10 and abs(y)>38):continue
 typ=rng.choice(['Carvalho','Betula','Abeto','Abeto','Carvalho'])
 # actual species size, no shrink to toy proportions
 instance('Árvore adulta',treeassets[typ],x,y,ground(x,y),rng.random()*6.28,green)
for i in range(160):
 x=rng.uniform(-105,112);y=rng.uniform(-84,99)
 if abs(x)<50 and abs(y)<42 or (abs(x)<35 and y<-43) or abs(x-riverx(y))<10 or road(x,y):continue
 typ=rng.choice(['Sub-bosque','Rochas-musgosas']);instance('Sub-bosque e pedra',treeassets[typ],x,y,ground(x,y),rng.random()*6.28,green)
# Composed low grass clumps batched into one mesh.
v=[];f=[];ids=[]
for i in range(25000):
 x=rng.uniform(-110,118);y=rng.uniform(-89,103)
 if road(x,y) or abs(x-riverx(y))<9 or any(l['limites'][0]-.4<x<l['limites'][2]+.4 and l['limites'][1]-.4<y<l['limites'][3]+.4 for l in lots) or any(abs(x-q['x'])<q['w']/2+.3 and abs(y-q['y'])<q['d']/2+.3 for q in fields):continue
 z=ground(x,y)
 for j in range(2):
  a=rng.random()*2*pi;h=rng.uniform(.12,.4);w=.045;b=len(v);v.extend([(x-w*cos(a),y-w*sin(a),z),(x+w*cos(a),y+w*sin(a),z),(x+.1*sin(a),y+.1*cos(a),z+h)]);f.append((b,b+1,b+2));ids.append(rng.randrange(4))
mesh('Capim de prado agrupado',v,f,grass[:4],green,ids)
# verify footprints + 0.28m player walkable route to every doorway and field.
for l in lots:
 a,b,c,d=l['limites']; z=l['centro'][2]
 assert max(abs(ground(x,y)-z) for x in (a,(a+c)/2,c) for y in (b,(b+d)/2,d))<.015,l
for i,a in enumerate(lots):
 for b in lots[i+1:]:
  p,q=a['limites'],b['limites']
  assert max(p[0],q[0])>=min(p[2],q[2]) or max(p[1],q[1])>=min(p[3],q[3]),(a,b)
def blocked(x,y,r=.28):
 for l in lots:
  a,b,c,d=l['limites']
  if a-r<x<c+r and b-r<y<d+r:return True
 # wall edges are solid except marked openings; include corner towers
 if abs(abs(x)-48)<1.1+r and abs(y)<40.1 and abs(y)>2-r:return True
 if abs(abs(y)-40)<1.1+r and abs(x)<48.1 and abs(x)>2-r:return True
 if abs(x-riverx(y))<7+r and abs(y)>1.8-r:return True
 if any(abs(x-a)<r+1.3 and abs(y-b)<r+1.3 for a,b in [(-6,5),(6,-5)]):return True
 return False
S=.5;start=(0,0);q=deque([start]);seen={start}
while q:
 i,j=q.popleft()
 for di,dj in [(1,0),(-1,0),(0,1),(0,-1)]:
  n=(i+di,j+dj);x,y=n[0]*S,n[1]*S
  if n in seen or not (-55<=x<=90 and -83<=y<=48) or blocked(x,y):continue
  seen.add(n);q.append(n)
targets={l['id']:l['acesso'] for l in lots};targets.update({'portao-sul':(0,-43),'portao-norte':(0,43),'portao-leste':(51,0),'portao-oeste':(-51,0),'campo':(0,-69),'outra-margem':(85,0)})
result={k:(round(x/S),round(y/S)) in seen for k,(x,y) in targets.items()}
assert all(result.values()),result
def camera(name,loc,target,scale=None,lens=38):
 d=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,d);studio.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.lens=lens;d.clip_end=400
 if scale:d.type='ORTHO';d.ortho_scale=scale
 return o
cams=[camera('Vista aérea da cidade',(125,-150,148),(5,1,0),190),camera('Vista da praça em escala humana',(-1,-1,2.05),(-25,12,3.3),None,26),camera('Vista do portão e rio',(95,-21,15),(42,5,3),None,36)]
sun=bpy.data.lights.new('Sol do fim da manhã','SUN');sun.energy=3.1;sun.angle=.16;sun.color=(1,.85,.68);o=bpy.data.objects.new('Sol',sun);studio.objects.link(o);o.rotation_euler=(.48,-.42,-.6)
sc.world=bpy.data.worlds.new('Céu azul leitoso');sc.world.use_nodes=True;bg=sc.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.46,.63,.83,1);bg.inputs['Strength'].default_value=.45
sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.cycles.max_bounces=3
sc.render.resolution_x=1440;sc.render.resolution_y=1000;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.camera=cams[0]
sc['descricao']='Maquete de implantação. Não substitui colisão do jogo nem mapa publicado.'
sc['dimensoes_cidade_m']='96 × 80';sc['player_radius_m']=.28
# save all source collection dependencies in the editable scene
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Santuario-Implantacao.blend'),compress=True)
data={'unidade':'metro','cidade_m':[96,80],'terreno_m':[303,284],'lotes':lots,'campos':fields,'portoes':[list(g[:2]) for g in gates],'rio':{'eixo_x':70,'nivel':-1.28},'validacao':{'grade_m':S,'raio_m':.28,'pontos_alcancaveis':len(seen),'destinos':result,'metodo':'ocupação planar conservadora de fachadas, muralha, rio; não é teste em jogo'}}
(OUT/'planta.json').write_text(json.dumps(data,indent=2,ensure_ascii=False))
print('QA',len(seen),result,flush=True)
for cam,filename in zip(cams,['implantacao-aerea.png','implantacao-praca.png','implantacao-rio.png']):
 sc.camera=cam;sc.render.filepath=str(OUT/filename);bpy.ops.render.render(write_still=True)
