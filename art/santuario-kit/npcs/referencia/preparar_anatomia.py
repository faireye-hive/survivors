"""Extrai geometria anatômica CC0 MakeHuman: apenas cabeça, mãos e pontos articulares."""
import math,gzip,json,sys
from pathlib import Path
ROOT=Path(sys.argv[1]);OUT=Path(__file__).resolve().parent/'anatomia_cc0.json.gz'
v=[];g='';groups={}
for l in (ROOT/'base.obj').read_text().splitlines():
 if l.startswith('v '):v.append(tuple(map(float,l.split()[1:])))
 elif l.startswith('g '):g=l.split()[1]
 elif l.startswith('f '):groups.setdefault(g,[]).append(tuple(int(x.split('/')[0])-1 for x in l.split()[1:]))
def target(name):
 out={}
 for l in (ROOT/(name+'.target')).read_text().splitlines():
  if l.startswith('#') or not l.strip():continue
  i,*xyz=l.split();out[int(i)]=tuple(map(float,xyz))
 return out
def index(g):return sorted({i for f in groups[g] for i in f})
def avg(v,inds):return [sum(v[i][d] for i in inds)/len(inds) for d in range(3)]
def dist(a,b):return math.sqrt(sum((x-y)**2 for x,y in zip(a,b)))
def colorweights(name):
 a=target(name);mx=max(math.sqrt(sum(x*x for x in d)) for d in a.values())
 return {i:min(1,math.sqrt(sum(x*x for x in d))/mx*2.2) for i,d in a.items()}
up=colorweights('mouth-upperlip-volume-incr');lo=colorweights('mouth-lowerlip-volume-incr')
DATA={}
for id,sex,crown,morphs in (
 ('elara','female',1.642,{'head-oval':.38,'chin-width-decr':.27,'l-cheek-bones-incr':.28,'r-cheek-bones-incr':.28,'mouth-upperlip-volume-incr':.18,'mouth-lowerlip-volume-incr':.22,'mouth-angles-up':.32,'mouth-corner-puller':.14,'universal-female-young-averagemuscle-minweight':.15}),
 ('hugo','male',1.773,{'head-square':.34,'chin-width-incr':.24,'chin-prominent-incr':.13,'head-age-incr':.20,'l-cheek-bones-incr':.27,'r-cheek-bones-incr':.27,'mouth-angles-up':.20,'mouth-corner-puller':.13,'universal-male-young-maxmuscle-averageweight':.68})):
 a=[list(x) for x in v]
 morphs={'caucasian-'+sex+'-young':1,**morphs}
 for name,w in morphs.items():
  for i,delta in target(name).items():
   for d in range(3):a[i][d]+=w*delta[d]
 ii=index('body');floor=min(a[i][1] for i in ii);scale=crown/(max(a[i][1] for i in ii)-floor)
 pelvis=avg(a,index('joint-pelvis'))[2]
 a=[(x*scale,-(z-pelvis)*scale,(y-floor)*scale) for x,y,z in a]
 joints={g[6:]:avg(a,index(g)) for g in groups if g.startswith('joint-')}
 def remap(fs,weights=False):
  j=sorted({i for f in fs for i in f});mapper={k:i for i,k in enumerate(j)}
  d={'v':[[round(x,6) for x in a[i]] for i in j],'f':[[mapper[i] for i in f] for f in fs]}
  if weights:d['lip']=[round(max(up.get(i,0),lo.get(i,0)),3) for i in j]
  return d
 limit=1.18 if id=='elara' else 1.31
 head=remap([f for f in groups['body'] if all(a[i][2]>limit and abs(a[i][0])<.135 for i in f)],True)
 eyes={s:remap(groups['helper-'+s+'-eye']) for s in ('l','r')}
 hands={}
 for side,sgn in [('l',1),('r',-1)]:
  wrist=joints[side+'-hand'];tip=joints[side+'-finger-3-4'];axis=[tip[i]-wrist[i] for i in range(3)];mag=math.sqrt(sum(t*t for t in axis));axis=[t/mag for t in axis]
  keep=lambda i:sgn*a[i][0]>.28 and sum((a[i][j]-wrist[j])*axis[j] for j in range(3))>=-.012 and dist(a[i],wrist)<.27
  hands[side]=remap([f for f in groups['body'] if all(keep(i) for i in f)])
 DATA[id]={'head':head,'eyes':eyes,'hands':hands,'joints':{k:[round(x,6) for x in p] for k,p in joints.items()},'crown':crown,'morphs':morphs}
 print(id,'head',len(head['v']),len(head['f']),'hands',[(s,len(h['v']),len(h['f'])) for s,h in hands.items()])
with gzip.open(OUT,'wt',encoding='utf8',compresslevel=9) as f:json.dump(DATA,f,separators=(',',':'))
