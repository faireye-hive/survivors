import json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Circle, Ellipse, Polygon, FancyArrowPatch
import numpy as np
from matplotlib import patheffects
from matplotlib import rcParams
rcParams.update({'font.family':'DejaVu Sans','svg.fonttype':'none','svg.hashsalt':'santuario-regional-v1'})
out=Path('docs/art/santuario-regiao')
plan=json.loads(Path('art/santuario-kit/implantacao/planta.json').read_text())
fig=plt.figure(figsize=(15.4,10.8),facecolor='#eee8d6')
ax=fig.add_axes([.055,.10,.68,.735],facecolor='#e5e6ce')
ax.set(xlim=(-330,330),ylim=(260,-300),aspect='equal')
ax.set_xticks(np.arange(-300,301,100));ax.set_yticks(np.arange(-300,261,100));ax.tick_params(labelsize=8,colors='#657163',length=0)
for s in ax.spines.values():s.set_color('#999c83')
ax.grid(color='#aeb29a',alpha=.32,lw=.65)
ax.set_axisbelow(True)
# proposed contours, drawn purely as a planning graphic
x=np.linspace(-330,330,350);z=np.linspace(-300,260,300);X,Z=np.meshgrid(x,z)
H=70*np.exp(-((X+245)**2/78**2+(Z+170)**2/65**2))+37*np.exp(-((X-180)**2/100**2+(Z+250)**2/75**2))+22*np.exp(-((X+180)**2/75**2+(Z-80)**2/90**2))+22*np.exp(-((X-240)**2/65**2+(Z+100)**2/75**2))
ax.contourf(X,Z,H,levels=[3,9,18,30,45,60,80],colors=['#cfd4ac','#bdc69b','#a9b69a','#929b8b','#98988b','#b5ac96'],alpha=.82)
ax.contour(X,Z,H,levels=[10,20,30,40,50,60],colors='#74836e',linewidths=.65,alpha=.6)
# ocean and shore
xx=np.linspace(-330,330,180);shore=211+11*np.sin(xx/90)+9*np.cos(xx/53)
ax.fill_between(xx,shore,260,color='#8cbac0',alpha=.95);ax.plot(xx,shore,color='#517f84',lw=1.4)
# woods and wetlands as habitats
for cx,cz,wx,hg,c in [(-110,25,122,97,'#779b76'),(150,-35,112,88,'#69977e'),(150,130,115,88,'#718e83'),(-180,-67,80,65,'#88a07d')]:
 ax.add_patch(Ellipse((cx,cz),wx,hg,facecolor=c,alpha=.43,edgecolor=c,lw=1.4,linestyle='--'))
rng=np.random.default_rng(190)
for cx,cz,w,h,n in [(-110,25,50,40,85),(150,-35,48,36,78),(-180,-67,31,27,35),(150,130,44,35,35)]:
 t=rng.uniform(0,2*np.pi,n); r=np.sqrt(rng.uniform(0,1,n));ax.scatter(cx+w*r*np.cos(t),cz+h*r*np.sin(t),s=rng.uniform(6,15,n),c='#52765c',alpha=.65,lw=0)
ax.add_patch(Ellipse((-126,12),30,41,angle=-23,facecolor='#8fb7b6',edgecolor='#557f7e',lw=1.3))
# river below land, continuing to the coast (planned beyond modeled city)
zz=np.linspace(-300,260,220);rx=70+3.5*np.sin(-zz*.035)+np.maximum(abs(zz)-100,0)*np.sin(zz/80)*.13
ax.plot(rx,zz,color='#b1af84',lw=12,solid_capstyle='round');ax.plot(rx,zz,color='#76a9b1',lw=7,solid_capstyle='round')
# crater rings
for r,c in [(21,'#a6a082'),(17,'#887b66'),(11,'#6c6054'),(5,'#a6815f')]:ax.add_patch(Circle((5,-160),r,facecolor=c,edgecolor='#655d51',lw=.7))
ax.scatter([5],[-160],s=65,c='#ffe1a0',edgecolor='#8a6847',zorder=7)
# volcano crater
ax.add_patch(Ellipse((-245,-170),33,27,facecolor='#5c564e',edgecolor='#534d43',lw=1.5))
ax.add_patch(Ellipse((-245,-170),22,17,facecolor='#c7794b',edgecolor='#f6ac65',lw=.9))
ax.plot([-259,-231],[-170,-170],color='#f3dbab',lw=2.4)
# roads and trails
def road(pts,major=False):
 px,pz=zip(*pts);ax.plot(px,pz,color='#82765f',lw=4.2 if major else 2.5,solid_capstyle='round',zorder=4);ax.plot(px,pz,color='#f0d7a2',lw=2.8 if major else 1.4,solid_capstyle='round',zorder=5,linestyle='-' if major else '--')
road([(0,40),(0,44),(40,44),(40,75),(50,115),(65,150),(60,205)],True)
road([(-48,0),(-65,6),(-82,19),(-110,25),(-104,42),(-130,44),(-155,26),(-166,-2),(-200,-55),(-210,-100),(-190,-126),(-235,-140),(-218,-163),(-260,-153),(-268,-181),(-245,-170)],True)
road([(0,-40),(-4,-65),(15,-94),(30,-112),(15,-134),(5,-160)],True)
road([(48,0),(70,0),(97,0),(115,-16),(150,-35),(187,-64),(210,-95)],True)
road([(97,0),(115,32),(131,71),(150,130)],False)
# current city exact geometry and farm
ax.add_patch(Rectangle((-48,-40),96,80,facecolor='#c4c4a0',edgecolor='#4f5747',lw=2.5,zorder=5))
for p in plan['lotes']:
 l,b,r,t=p['limites'];ax.add_patch(Rectangle((l,-t),r-l,t-b,fc='#a77154',ec='#674e40',lw=.5,zorder=7))
for p in plan['campos']:
 ax.add_patch(Rectangle((p['x']-p['w']/2,-p['y']-p['d']/2),p['w'],p['d'],facecolor='#a39661',edgecolor='#6b7054',lw=.6,zorder=6))
for zz0 in [-21.5,0,21.5]:ax.plot([-48,48],[zz0,zz0],color='#e9d9af',lw=2,zorder=8)
ax.plot([0,0],[-40,40],color='#e9d9af',lw=2,zorder=8)
ax.add_patch(Rectangle((-106,-99),221,185,fill=False,edgecolor='#3d6c65',lw=1.5,ls='--',zorder=10))
# tunnel proposal
for a,b in [((10,-8),(-110,25)),((10,-8),(30,-112)),((10,-8),(150,130))]:
 ax.plot([a[0],b[0]],[a[1],b[1]],color='#776989',lw=1.4,ls=':',alpha=.78,zorder=9)
# numbered markers with key to keep map clear
sites=[('01',0,8),('02',36,-31),('03',10,-8),('04',-110,25),('05',-245,-170),('06',5,-160),('07',30,-112),('08',150,-35),('09',210,-95),('10',150,130),('11',0,62),('12',60,205)]
# place city markers small with labels outside inset
for k,cx,cz in sites:
 if k in ['01','02','03']:
  ax.scatter([cx],[cz],s=56,fc='#f9f2db',ec='#355a52',lw=1.2,zorder=12);ax.text(cx,cz,k,fontsize=5.8,color='#234940',ha='center',va='center',fontweight='bold',zorder=13)
 else:
  ax.scatter([cx],[cz],s=260,fc='#f8f0d9',ec='#595e50',lw=1.4,zorder=12);ax.text(cx,cz,k,fontsize=9,color='#31473e',ha='center',va='center',fontweight='bold',zorder=13)
ax.text(-290,-270,'N',fontsize=12,color='#344c41',ha='center',weight='bold')
ax.annotate('',(-290,-260),(-290,-236),arrowprops=dict(arrowstyle='-|>',color='#344c41',lw=1.5))
ax.plot([-300,-200],[237,237],lw=3,color='#385649');ax.plot([-300,-300],[234,240],color='#385649');ax.plot([-200,-200],[234,240],color='#385649');ax.text(-250,229,'100 m',ha='center',fontsize=8,color='#385649')
fig.text(.058,.944,'CRÔNICAS DO ÉTER  /  ATLAS DE IMPLANTAÇÃO',fontsize=11,color='#658074',weight='bold')
fig.text(.058,.90,'Vale do Novo Santuário',fontsize=31,color='#304b42',fontfamily='DejaVu Serif',weight='bold')
fig.text(.058,.867,'Proposta regional · 660 × 560 metros · norte para cima',fontsize=13,color='#657568')
fig.text(.753,.811,'DESTINOS',fontsize=12,color='#3b5e52',weight='bold')
labels=[('01','Praça central','Nascimento padrão'),('02','Casa da Falcoeira','Terraço e poleiro'),('03','Galerias','Entrada do esgoto'),('04','Bosque do Lago','Fauna e água'),('05','Monte das Brasas','Vulcão e templo'),('06','Estrela Caída','Cratera e submundo'),('07','Pedreiras','Recursos e túnel'),('08','Bosque dos elfos','Trilhas e aldeia'),('09','Ruínas do Dao','Mistério'),('10','Charco das teias','Território hostil'),('11','Fazendas','Economia'),('12','Porto das Marés','Ilhas e pesca')]
for i,(num,label,desc) in enumerate(labels):
 y=.777-i*.048
 fig.text(.753,y,num,fontsize=11,weight='bold',color='#aa7650')
 fig.text(.783,y,label,fontsize=10.8,weight='bold',color='#344f45')
 fig.text(.783,y-.017,desc,fontsize=8.7,color='#6b7166')
fig.text(.753,.166,'LEGENDA',fontsize=10,color='#3b5e52',weight='bold')
fig.text(.753,.139,'– –  Contorno do distrito atual',fontsize=9,color='#38695e')
fig.text(.753,.117,'····  Ramais de esgoto propostos',fontsize=9,color='#776989')
fig.text(.753,.095,'━━  Estrada  /  trilha',fontsize=9,color='#8c7251')
fig.text(.058,.041,'PLANTA CONCEITUAL  •  Contorno tracejado: área atual. Novos relevos, estradas e destinos são propostas, não terreno jogável.',fontsize=10,color='#655d51')
svg=out/'atlas-regional.svg'
fig.savefig(svg,metadata={'Date':None})
svg.write_text('\n'.join(line.rstrip() for line in svg.read_text().splitlines())+'\n')
fig.savefig(out/'atlas-regional.png',dpi=140)
