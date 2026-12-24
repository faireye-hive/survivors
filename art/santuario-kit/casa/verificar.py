"""Checks physical prototype scale and conservative horizontal clearance from the real mesh objects."""
import bpy, math, json
from mathutils import Vector
from collections import deque
from pathlib import Path
sc=bpy.context.scene
allculture=[c for c in sc.collection.children if c.name[:2] in ('01','02','03','04','05','06','07')]
objects=[o for c in allculture for o in c.objects if o.type=='MESH']
bounds=[]
for o in objects:
 pts=[o.matrix_world @ Vector(v) for v in o.bound_box]
 lo=[min(v[k] for v in pts) for k in range(3)];hi=[max(v[k] for v in pts) for k in range(3)]
 if hi[2]>.26 and lo[2]<1.80:
  bounds.append((lo,hi,o.name))
def free(x,y,r=.27):
 if abs(x)>4.7 or y<-6.8 or y>4.95:return False
 return not any(max(a[0]-x,0,x-b[0])**2+max(a[1]-y,0,y-b[1])**2 < r*r for a,b,_ in bounds)
# use conservative occupied bounding boxes for meshes (not a physics simulation).
res=.1
begin=(0,-65)
def grid(x,y):return round(x/res),round(y/res)
q=deque([begin]);seen={begin}
assert free(begin[0]*res,begin[1]*res), 'blocked front'
while q:
 a,b=q.popleft()
 for d,e in [(1,0),(-1,0),(0,1),(0,-1)]:
  t=(a+d,b+e)
  if t not in seen and free(t[0]*res,t[1]*res):seen.add(t);q.append(t)
targets={'hall':(0,0),'living':(-1.56,-2.90),'kitchen':(1.55,-3.12),'storage':(-1.65,2.9),'bedroom':(1.55,2.9)}
reach={k:any((x-a)*(x-a)+(y-b)*(y-b)<=9 for a,b in seen) for k,v in targets.items() for x,y in [grid(*v)]}
tris=0
for o in objects:
 o.data.calc_loop_triangles();tris+=len(o.data.loop_triangles)
out={'humano_m':sc['player_height_m'],'largura_entrada_m':sc['door_clearance_m'],'pe_direito_m':sc['room_height_m'],'largura_m':9,'profundidade_m':10,'objetos_modelo':len(objects),'triangulos_sem_estudio':tris,'pontos_alcancaveis_grade_10cm':len(seen),'alcance_por_comodo':reach,'metodo':'AABB inflada por raio 0,27m, faixa altura 0,26..1,8m; modelo Blender, não engine do jogo'}
print(json.dumps(out,ensure_ascii=False,indent=2));Path(__file__).with_name('metricas.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
assert all(reach.values()),str(reach)
