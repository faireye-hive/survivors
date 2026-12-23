"""Crystal Basalt drake, original sculpt in game space, +Y up / +Z forward."""
import math
from mesh import Form, tube, ell, membrane, vec, blend, spline
# Pigments in sRGB: forest-slate enamel, buff throat, weathered copper and rose leather.
PALETTE={"body":"476458","shade":"334846","deep":"283b39","moss":"708571","sage":"83927b","plate":"5a7768","rib":"52665a",
        "belly":"c0ac82","sand":"e2cc9e","buff":"a49372","horn":"b97847","bronze":"865436","tip":"dfac73",
        "rim":"6a433b","red":"a36356","rose":"bd7967","black":"221f22","amber":"ffc754","ivory":"ffedba","mouth":"623c3f","fang":"e7d0a3"}

def shield(name,center,dir,norm,width,length,height,c,bone):
    """Leaf / shield plate. Broad root, keeled crown, sharpened trailing tip."""
    f=Form(name); o=vec(center); front=vec(dir).normalized(); n=vec(norm);n=(n-front*n.dot(front)).normalized();side=front.cross(n).normalized()
    w={bone:1} if isinstance(bone,str) else bone; rows=[]
    for j,(d,r,k) in enumerate([(-.45,.15,-.05),(-.38,.70,.28),(-.12,1,1),(.17,.76,.68),(.4,.32,.27),(.55,.015,0)]):
        row=[]
        for x in [-1,0,1]:
            row.append(f.point(o+front*d*length+side*x*r*width/2+n*(height*(k*(1-abs(x)*.81)-.26+.16*j/5)-abs(x)*r*width*.18),c if x or not isinstance(c,tuple) else c[0],w))
        rows.append(row)
    for j in range(5):
        for k in range(2):f.quad(rows[j][k],rows[j][k+1],rows[j+1][k+1],rows[j+1][k])
    # thin dark bevel underneath keeps a free-standing cheek spike solid.
    outline=[r[0] for r in rows]+[r[2] for r in rows[::-1]];under=f.point(o-n*.045,c,w)
    for i,a in enumerate(outline):f.tri(a,under,outline[(i+1)%len(outline)])
    # Orient top surfaces toward n in case winding parameterization changes.
    for i,t in enumerate(f.f[:20]):
        a,b,d=[f.v[k] for k in t]
        if (b-a).cross(d-a).dot(n)<0:f.f[i]=t[::-1]
    return f

def sculpt(young=False):
    parts=[]; add=parts.append
    def T(n,p,c,b,sides=12,sub=2,axis=(1,0,0)):add(tube(n,p,c,b,max(6,sides-3) if young else sides,max(1,sub-1) if young else sub,axis))
    def E(n,p,r,c,b,rot=(0,0,0),sides=14,rings=8):add(ell(n,p,r,c,b,rot,max(7,sides-3) if young else sides,max(5,rings-2) if young else rings))
    def P(*args):add(shield(*args))
    # Distinct juveniles have compact neck/tail, broader skull, short brow and narrow wing fan.
    # Morph before export to preserve proportions and corresponding bone pivots.
    def morph(p):
        x,y,z=p
        if not young:return vec(p)
        ht=max(0,min(1,(y-3.7)/.8)); head=ht*max(0,min(1,(z-1.7)/.8))
        return vec((x*(1+.27*head)*(1-.25*max(0,min(1,(abs(x)-1.0)/2.4))),y*.87+.06*head,(z if z>=0 else z*.78)+head*.12))
    bones={'core':(None,(0,2,0)), 'neck':('core',(0,2.55,1.37)), 'skull':('neck',(0,4.36,2.38)), 'jaw':('skull',(0,4.47,2.60)),
           'tail':('core',(0,2,-1.56)),'tailTip':('tail',(.1,1.01,-4.28))}
    torso=[(0,1.93,-2.24,.12,.19),(0,2.05,-1.86,.68,.64),(0,2.02,-1.34,.87,.8),(0,2.02,-.7,.78,.79),(0,2.08,.04,.84,.94),(0,2.30,.71,.99,1.10),(0,2.46,1.14,.88,1.07),(0,2.72,1.48,.73,.84),(0,3.13,1.73,.63,.75),(0,3.64,1.94,.55,.67),(0,4.09,2.13,.5,.58),(0,4.40,2.42,.47,.49),(0,4.56,2.65,.41,.36)]
    T("Dorso e pescoço / long S-curve",torso,lambda t,a:"buff" if math.sin(a)<-.51 else "body",['core']*7+[{'core':.58,'neck':.42}]+['neck']*4+[{'neck':.5,'skull':.5}],18,3)
    def skin(rows,u,a):
        pts=[vec(r[:3]) for r in rows];i=min(int(u*(len(rows)-1)),len(rows)-2);v=u*(len(rows)-1)-i
        center=spline(pts,i,v);tang=(spline(pts,i,min(1,v+.01))-spline(pts,i,max(0,v-.01))).normalized()
        x=vec((1,0,0));x=(x-tang*x.dot(tang)).normalized();y=tang.cross(x)
        w=spline([r[3] for r in rows],i,v);h=spline([r[4] for r in rows],i,v)
        n=(x*(math.cos(a)/w)+y*(math.sin(a)/h)).normalized()
        return center+x*(w*math.cos(a))+y*(h*math.sin(a)),n,tang
    # Scutes follow the actual skin surface. Pointed plastron plates are placed
    # outside the front neck curve, overlapping their predecessors rather than
    # disappearing into the flesh when the cervical spline changes shape.
    for i,u in enumerate([.41,.47,.53,.59,.65,.71,.77,.83,.89,.95]):
        p,n,tang=skin(torso,u,-math.pi*.5);bone='core' if u<.59 else 'neck'
        P('Escudo peitoral %02d'%i,p+n*.037,-tang,n,1.40-.52*u,.81,.072,'sand' if i in (4,7) else 'belly',bone)
    for j,u in enumerate([.15,.23,.31,.39,.47,.55,.63,.71,.79,.87,.94]):
        for k,a in enumerate([-.42,.02,.48,.98]):
            for side in (-1,1):
                v=u-.022*(k%2);ang=a if side>0 else math.pi-a;p,n,tang=skin(torso,v,ang)
                dr=-tang+vec((0,-.38,0));dr=(dr-n*dr.dot(n)).normalized()
                P('Escuta dorsal %02d.%d.%d'%(j,k,side),p+n*.023,dr,n,.59 if u<.6 else .47,.76 if u<.63 else .63,.11 if k>1 else .085,
                  ['body','plate','moss','plate'][(j+k+k//2)%4],'core' if u<.59 else 'neck')
    # Curl the tapered tail to preserve its silhouette even from frontal 3/4 views.
    tail=[(0,2.03,-1.64,.71,.64),(0,1.82,-2.31,.64,.56),(-.04,1.49,-2.97,.51,.44),(-.04,1.19,-3.65,.39,.35),(.10,.99,-4.28,.31,.27),(.39,.82,-5.11,.24,.22),(.77,.74,-5.86,.19,.18),(1.12,.78,-6.55,.13,.14),(1.31,.94,-7.16,.085,.095),(1.26,1.15,-7.63,.011,.012)]
    T('Cauda / contrapeso',tail,lambda t,a:'buff' if math.sin(a)>.64 else 'body',['core','tail','tail','tail',{'tail':.65,'tailTip':.35}]+['tailTip']*5,13,3)
    for j,u in enumerate([.15,.25,.35,.45,.55,.65,.75,.84]):
        for a in [-.44,math.pi+.44]:
            p,n,tang=skin(tail,u,a);w=.61*(1-u)+.10
            P('Gume caudal %d/%s'%(j,a),p+n*.025,tang,n,w,w*2.2,.10*(1-u)+.024,'plate' if j%2 else 'moss','tail' if u<.48 else 'tailTip')
    # Copper dorsal spines form a continuous sawtooth shadow line.
    for i,(x,y,z,h,b) in enumerate([(0,4.82,2.16,.42,'skull'),(0,4.46,1.83,.51,'neck'),(0,4.15,1.56,.44,'neck'),(0,3.76,1.34,.4,'neck'),(0,3.49,1.03,.39,'neck'),(0,3.39,.58,.39,'core'),(0,3.2,.05,.31,'core'),(0,3.02,-.45,.35,'core'),(0,2.86,-1.01,.30,'core'),(0,2.85,-1.55,.35,'core'),(0,2.64,-2.10,.31,'tail'),(0,2.31,-2.72,.30,'tail'),(0,1.87,-3.34,.28,'tail'),(.02,1.50,-3.93,.25,'tail'),(.18,1.24,-4.57,.22,'tailTip'),(.45,1.04,-5.25,.22,'tailTip'),(.80,.94,-5.99,.24,'tailTip'),(1.15,.94,-6.64,.20,'tailTip')]):
        if young and i%2:continue
        h*=.7 if young else 1
        T('Espinho dorsal %02d'%i,[(x,y-.11,z,.13,.21),(x,y+.12,z-.13,.10,.16),(x,y+h*.85,z-.32,.05,.08),(x,y+h,z-.49,.002,.003)],lambda t,a:'bronze' if t<.2 else 'horn',b,7,2)
    # Brow, muzzle and mandible are distinct forms; upper lip slightly hooks over the jaw.
    T('Crânio / focinho facetado',[(0,4.56,2.27,.20,.25),(0,4.65,2.47,.47,.47),(0,4.70,2.76,.61,.51),(0,4.67,3.09,.61,.46),(0,4.58,3.35,.52,.34),(0,4.54,3.70,.44,.26),(0,4.47,3.98,.35,.19),(0,4.42,4.10,.15,.11)],lambda t,a:'plate' if math.sin(a)>.18 else 'body','skull',16,3)
    T('Maxilar articulado',[(0,4.43,2.6,.36,.30),(0,4.39,2.98,.50,.27),(0,4.29,3.28,.44,.20),(0,4.25,3.61,.36,.16),(0,4.23,3.91,.27,.12),(0,4.27,4.01,.13,.06)],'buff','jaw',14,2)
    for s in (-1,1):
        side='E' if s<0 else 'D'
        def sq(p):
            return [(s*r[0],*r[1:]) for r in p]
        def limb(n,rows,c,b,ss=12,sub=2):T(side+' '+n,sq(rows),c,b,ss,sub)
        # Narrow mouth corners curve back to the hinge; tooth and nostril are modeled.
        limb('linha do lábio',[(.33,4.4,3.99,.022),(.403,4.38,3.76,.025),(.49,4.38,3.45,.028),(.548,4.44,3.18,.02),(.575,4.51,3.05,.006)],'black','skull',7,2)
        limb('presa',[(.39,4.38,3.57,.045),(.393,4.30,3.56,.034),(.38,4.21,3.54,.004)],'fang','skull',7,2)
        E(side+' narina',(s*.347,4.59,3.855),(.054,.045,.09),'deep','skull',(0,s*.38,0),10,6)
        # Expressive iris viewed in profile AND from front. Flattened globe in dark rim.
        eye=.156 if young else .118
        E(side+' órbita',(s*.515,4.77,3.17),(.10,eye*1.22,eye*1.65),'deep','skull',(0,-s*.48,-s*.11))
        E(side+' íris',(s*.561,4.77,3.204),(.09,eye,eye*1.39),'amber','skull',(0,-s*.48,-s*.11))
        E(side+' pupila',(s*.625,4.774,3.253),(.034,eye*.77,eye*.27),'black','skull',(0,-s*.53,0),10,7)
        E(side+' luz',(s*.644,4.816,3.273),(.019,.024,.017),'ivory','skull',sides=8,rings=5)
        limb('sobrancelha óssea',[(.27,4.73,3.55,.035),(.40,4.82,3.38,.105),(.52,4.91,3.14,.15,.11),(.60,4.99,2.88,.13,.105),(.68,5.07,2.61,.04,.035)],'sage','skull',9,2)
        for k,(x,y,z,w,l) in enumerate([(.49,4.81,2.76,.45,.95),(.48,4.59,2.75,.45,.93),(.44,4.42,2.71,.37,.81)]):
            P(side+' lâmina malar '+str(k),(s*x,y,z),(s*.34,.14-k*.17,-1),(s,.25,.12),w,l,.20,'moss' if k!=1 else 'plate','skull')
        P(side+' máscara do nariz',(s*.359,4.72,3.59),(s*.18,.08,-1),(s*.68,.65,.1),.31,.71,.082,'moss','skull')
        P(side+' máscara da bochecha',(s*.535,4.61,3.20),(s*.12,-.08,-1),(s,.03,.25),.24,.60,.08,'plate','skull')
        for i,(z,x,y) in enumerate([(3.18,.235,5.012),(3.49,.15,4.82)]):
            P(side+' frontão '+str(i),(s*x,y,z),(s*.15,.1,-1),(s*.24,1,.15),.31,.50,.07,'plate' if i==1 else 'moss','skull')
        horn=[(.33,4.95,2.68,.24,.20),(.48,5.13,2.46,.235,.19),(.70,5.29,2.05,.20,.17),(.9,5.29,1.66,.155,.15),(1.04,5.22,1.35,.11,.11),(1.15,5.39,1.08,.075,.08),(1.18,5.63,.86,.006,.005)]
        if young:horn=[(.34,4.97,2.65,.15),(.43,5.10,2.49,.135),(.53,5.18,2.30,.10),(.57,5.26,2.12,.047),(.58,5.36,2.03,.002)]
        limb('chifre varrido',horn,lambda t,a:'bronze' if t<.16 else 'tip' if t>.75 else 'horn','skull',9,3)
        limb('chifre secundário',[(.35,4.85,2.50,.16),(.53,4.96,2.26,.145),(.71,4.98,1.99,.105),(.80,5.06,1.74,.05),(.81,5.17,1.58,.004)] if not young else [(.40,4.88,2.52,.10),(.48,4.98,2.39,.07),(.52,5.02,2.26,.003)],'horn','skull',8,2)
        # Long overlapping nape plates break the cylinder into a hand-carved silhouette.
        for j,(x,y,z) in enumerate([(.49,4.23,2.12),(.52,3.92,1.98),(.56,3.59,1.83),(.61,3.25,1.65),(.69,2.96,1.44)]):
            P(side+' escama nucal '+str(j),(s*x,y,z),(s*.12,-.82,-.58),(s,.15,.10),.55,.75,.12,'plate' if j%2 else 'moss','neck' if j<4 else 'core')
        for j,(xx,y,z,w,l) in enumerate([(.74,2.76,1.15,.70,.96),(.82,2.58,.82,.73,.96),(.85,2.42,.51,.62,.90),(.75,2.59,-1.26,.63,.88),(.83,2.37,-1.52,.60,.77)]):
            P(side+' armadura do flanco '+str(j),(s*xx,y,z),(s*.08,-.80,-.60),(s,.23,.16),w,l,.14,'moss' if j%3==0 else 'plate','core')
        # Four weight-bearing feet with a forward-bending elbow and a backward hock.
        for back in (False,True):
            suffix=('hind' if back else 'fore')+side; upper=suffix; lower=suffix+'Shin'
            if back:
                rows=[(.66,2.12,-1.26,.48,.54),(.78,1.80,-1.22,.44,.5),(.84,1.32,-.94,.35,.34),(.87,1.13,-1.12,.29,.27),(.89,.80,-1.70,.23,.22),(.91,.62,-1.84,.19,.21),(.93,.30,-1.69,.15,.16),(.96,.21,-1.60,.17,.16)]
                mid=rows[4][:3]; foot=-1.58; h=2.12
            else:
                rows=[(.67,2.42,.94,.46,.48),(.80,2.08,1.02,.43,.43),(.86,1.67,.91,.32,.34),(.86,1.36,.70,.26,.24),(.91,1.06,.94,.23,.25),(.97,.70,1.13,.18,.20),(1.00,.30,1.17,.16,.17),(1.0,.20,1.21,.17,.16)]
                mid=rows[3][:3]; foot=1.24; h=2.42
            bones[upper]=('core',(s*.67,h,rows[0][2]));bones[lower]=(upper,(s*mid[0],mid[1],mid[2]))
            limb('perna '+suffix,rows,'body',[upper,upper,upper,{upper:.65,lower:.35},lower,lower,lower,lower],13,3)
            E(side+' palma '+suffix,(s*.97,.22,foot),(.26,.19,.39),'body',lower)
            for k in range(3):
                dx=(k-1)*.166
                limb('dedo '+suffix+str(k),[(.97+dx*.64,.21,foot+.1,.112),(.97+dx,.14,foot+.31,.107),(.97+dx*1.29,.115,foot+.48-(abs(k-1)*.05),.077)],'plate',lower,8,2)
                limb('unha '+suffix+str(k),[(.97+dx*1.22,.16,foot+.41,.080),(.97+dx*1.35,.12,foot+.50,.068),(.97+dx*1.48,.055,foot+.63-(abs(k-1)*.045),.005)],'tip',lower,7,2)
            for jj,u in enumerate([.18,.28,.42,.55,.67,.77,.87]):
                for kk,angle in enumerate([.10,-.86]):
                    sl=[(s*r[0],*r[1:]) for r in rows]
                    pp,nn,dd=skin(sl,u,angle if s>0 else math.pi-angle)
                    wh=(.41 if u<.5 else .26)
                    P(side+' couraça '+suffix+str(jj)+str(kk),pp+nn*.012,dd,nn,wh,wh*1.57,.079,
                      'plate' if (jj+kk)%3 else 'moss',upper if u<.43 else lower)
            limb('espora '+suffix,[(.89,1.42,(-1.12 if back else .78),.13),(.92,1.48,(-1.36 if back else .57),.115),(.94,1.61,(-1.54 if back else .38),.007)],'horn',upper,8,2)
        # Six-limbed silhouette; deployable wings are separate from the four ground limbs.
        upper='wing'+side;finger='fan'+side
        wrist=(3.37,5.03,.24);bones[upper]=('core',(s*.64,2.71,.45));bones[finger]=(upper,(s*wrist[0],wrist[1],wrist[2]))
        limb('braço alar',[(.57,2.64,.47,.29),(.99,2.90,.23,.34),(1.60,3.13,-.13,.27),(2.07,3.24,-.54,.21),(2.35,3.56,-.45,.17),(2.79,4.27,-.19,.15),(3.37,5.03,.24,.15)],'body',upper,12,3)
        rays=[[(4.44,5.05,-.06),(5.48,4.72,-.55),(6.35,4.22,-1.13),(6.85,3.49,-1.76)],
              [(4.25,4.53,-.57),(4.96,3.91,-1.46),(5.41,3.04,-2.25),(5.62,2.38,-2.69)],
              [(3.75,4.35,-.87),(3.92,3.65,-1.83),(4.00,2.88,-2.62),(3.95,2.18,-3.10)],
              [(3.06,4.13,-.94),(2.78,3.30,-1.87),(2.46,2.67,-2.46),(2.21,2.03,-2.84)],
              [(2.53,4.12,-.25),(1.88,3.43,-.52),(1.19,2.93,-.95),(.67,2.39,-1.31)]]
        # Front half of dactylopatagium over the bent arm. Outer fan is complete to the flank.
        mirror=lambda p:(s*p[0],p[1],p[2])
        add(membrane(side+' patágio',mirror(wrist),[[mirror(p) for p in r] for r in rays],.94,s,upper,finger,('rim','red','rose')))
        f=Form(side+' membrana axilar')
        outer=[(.63,2.66,.47),(1.60,3.13,-.13),(2.07,3.24,-.54),(2.79,4.27,-.19),wrist]
        inner=list(reversed(rays[-1]))+[wrist];prev=None
        for j,(pa,pb) in enumerate(zip(outer,inner)):
            line=[]
            for k in range(4):
                u=k/3;pp=blend(vec(pa),vec(pb),u);pp.y+=.065*math.sin(u*math.pi)*(1-j/4)
                line.append(f.point(mirror(pp),'red',{upper:1-j/4,finger:j/4}))
            if prev:
                for k in range(3):
                    if j==4:f.tri(prev[k],line[k],prev[k+1])
                    else:f.quad(prev[k],line[k],line[k+1],prev[k+1])
            prev=line
        add(f)
        for j,r in enumerate(rays[:-1]):
            pts=[wrist]+r
            limb('dedo alar '+str(j),[(*p,a) for p,a in zip(pts,[.15,.12,.090,.058,.008] if j==0 else [.105,.085,.062,.035,.005])], 'rib' if j<2 else 'shade',finger,8,2)
        limb('polegar alar',[(*wrist,.14),(3.37,5.15,.40,.13),(3.27,5.25,.58,.085),(3.18,5.23,.76,.03),(3.16,5.18,.80,.003)],'horn',finger,8,2)
    # Pointed head crown (absent on a hatchling).
    if not young:
        for i,(y,z,w) in enumerate([(5.05,3.08,.24),(5.10,2.84,.26),(5.09,2.58,.26)]):
            T('Coroa %s'%i,[(0,y-.10,z,.11,.16),(0,y+.025,z-.055,.10,.13),(0,y+w,z-.20,.005,.005)],'horn','skull',7,2)
    for f in parts:f.v=[morph(p) for p in f.v]
    return parts,{k:(parent,morph(p)) for k,(parent,p) in bones.items()}

