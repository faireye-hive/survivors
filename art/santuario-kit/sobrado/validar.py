"""Verifica conectividade conservadora por AABBs de objetos modelados e raio de avatar."""
import bpy,json,math
from pathlib import Path
from collections import deque
from mathutils import Vector
from mathutils.bvhtree import BVHTree
DIR=Path(__file__).parent
scene=bpy.context.scene
collections=[c for c in scene.collection.children if c.name[:2] in ('01','02','03','04','05','06','07','08','09')]
objects=[o for c in collections for o in c.objects if o.type=='MESH']
worldbounds=[]
for o in objects:
 pts=[o.matrix_world@Vector(v) for v in o.bound_box];lo=[min(p[i] for p in pts) for i in range(3)];hi=[max(p[i] for p in pts) for i in range(3)]
 worldbounds.append((lo,hi,o.name))
R=.27;STEP=.1
# AABB approach conservative: checks horizontal reachability outside the stair itself,
# whose 54 vertical BVH surface checks are reported separately.
def grade(z,upper):
 bounds=[(a,b) for a,b,_ in worldbounds if b[2]>z+.26 and a[2]<z+1.80]
 # Keep walkable open room shell and actual hole in upper floor.
 def free(x,y):
  if abs(x)>5.95 or y>4.97 or y<(-4.99 if upper else -7.20):return False
  if upper and -.48-R<x<1.48+R and -1.94-R<y<2.84+R:return False
  return not any(max(a[0]-x,0,x-b[0])**2+max(a[1]-y,0,y-b[1])**2<R*R for a,b in bounds)
 start=(5,35) if upper else (0,-70)
 if not free(start[0]*STEP,start[1]*STEP):
  raise RuntimeError(f'Ponto inicial bloqueado {z}')
 q=deque([start]);seen={start}
 while q:
  a,b=q.popleft()
  for d,e in ((1,0),(-1,0),(0,1),(0,-1)):
   p=(a+d,b+e)
   if p not in seen and free(p[0]*STEP,p[1]*STEP):seen.add(p);q.append(p)
 targets={'sala_frente_esq':(-2.2,-3.15),'cozinha_frente_dir':(2.2,-3.15),'fundo_esq':(-2.2,3.68),'fundo_dir':(2.2,3.68),'patamar':(.5,3.5)}
 checks={k:any((x-a*STEP)**2+(y-b*STEP)**2<=.25**2 for a,b in seen) for k,(x,y) in targets.items()}
 return {'pontos_grade':len(seen),'alvos':checks}
res={'raio_avatar_m':R,'grade_m':STEP,'pavimento_terreo':grade(0,False),'pavimento_superior':grade(3.12,True),'metodo':'AABB conservadora no perfil altura 0,26…1,80m; piso superior exclui vão da escada; não é simulação no jogo.'}
# Full saved model including roof, sample standing envelope above actual tread.
verts=[];faces=[]
for ob in objects:
 off=len(verts);verts.extend(ob.matrix_world@v.co for v in ob.data.vertices)
 faces.extend(tuple(off+i for i in poly.vertices) for poly in ob.data.polygons)
tree=BVHTree.FromPolygons(verts,faces,all_triangles=False)
clear=[]
for i in range(18):
 z=(i+1)*3.12/18;y=-1.84+(i+.5)*.26
 for x in (.20,.50,.80):
  hit=tree.ray_cast(Vector((x,y,z+.04)),Vector((0,0,1)),1.96)[0]
  clear.append(hit is None)
res['escada_altura_livre_2m']={'passaram':sum(clear),'total':len(clear)}
print(json.dumps(res,ensure_ascii=False,indent=2))
(DIR/'validacao.json').write_text(json.dumps(res,ensure_ascii=False,indent=2))
