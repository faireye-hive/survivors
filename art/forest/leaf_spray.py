"""Paint a tiny original, opaque-cutout leaf spray for the Blender and WebGL meshes."""
import math,random

def paint(size=96):
    rng=random.Random(5339);pixels=[0]*(size*size)
    def mark(ix,iy,k):
        if 0<=ix<size and 0<=iy<size:pixels[ix+iy*size]=k
    def twig(x,y,X,Y,w):
        n=math.ceil(math.hypot(X-x,Y-y)*size*2)
        for j in range(n+1):
            t=j/max(1,n);u=x+(X-x)*t;v=y+(Y-y)*t
            for iy in range(int((v-w)*size),int((v+w)*size)+1):
                for ix in range(int((u-w)*size),int((u+w)*size)+1):
                    if (ix/size-u)**2+(iy/size-v)**2<w*w:mark(ix,iy,2)
    def leaf(x,y,dx,dy,length,width,tone):
        sx,sy=-dy,dx
        X=x+dx*length;Y=y+dy*length
        for iy in range(math.floor((min(y,Y)-width)*size),math.ceil((max(y,Y)+width)*size)):
            for ix in range(math.floor((min(x,X)-width)*size),math.ceil((max(x,X)+width)*size)):
                ox=(ix+.5)/size-x;oy=(iy+.5)/size-y
                t=(ox*dx+oy*dy)/length
                if not 0<t<1:continue
                b=(ox*sx+oy*sy)/width
                if abs(b)<math.sin(t*math.pi)**.8*(1+.10*math.sin(22*t)):
                    mark(ix,iy,min(15,max(2,tone+int(b>.02)+int(b>.4 and t>.25))))
    for index,(tx,ty) in enumerate([(.13,.64),(.21,.84),(.36,.92),(.50,.98),(.70,.90),(.83,.77),(.89,.54)]):
        sx,sy=.49,.02
        dx,dy=tx-sx,ty-sy
        L=math.hypot(dx,dy);nx,ny=dx/L,dy/L
        twig(sx,sy,tx,ty,.0082)
        for k in range(3,10):
            t=k/10
            for side in [-1,1]:
                rootx=sx+dx*t; rooty=sy+dy*t
                a=math.atan2(ny,nx)+side*(.68+rng.random()*.26)
                leng=(.147+.046*rng.random())*(1-.34*t)
                leaf(rootx,rooty,math.cos(a),math.sin(a),leng,.031+.007*rng.random(),6+(index+k+side)%7)
        leaf(tx-.06*nx,ty-.06*ny,nx,ny,.082,.021,11)
    # Dedicated white sample at (0.05, 0.05) for opaque wood and crown cores.
    for y in range(13):
        for x in range(13):mark(x,y,15)
    return size,pixels

def level(k):
    return (0.43+0.57*k/15) if k else 0.70
