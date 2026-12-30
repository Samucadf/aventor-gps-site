from g import *
import numpy as np,base64,pickle
from shapely.geometry import MultiPolygon,Polygon
from shapely import affinity
CLS={'motorway':1,'trunk':1,'primary':1,'secondary':1.1,'tertiary':1.2,'minor':2,'service':6}
G=collections.defaultdict(list);pos={}
def k(p):
    q=(round(p[0]/1.2),round(p[1]/1.2));pos.setdefault(q,p);return q
from shapely.strtree import STRtree
ZB=box(-500,-500,1600,1500);C=collections.defaultdict(list)
for p,g in F['transportation']:
    c=p.get('class')
    if c in('trunk','primary','secondary','tertiary') and p.get('brunnel')!='tunnel' and 'Line' in g.geom_type and g.intersects(ZB):C[CLS[c]].append(g)
U=unary_union([g for v in C.values() for g in v])
idx=[(w,STRtree(v)) for w,v in C.items()]
for l in(U.geoms if hasattr(U,'geoms') else[U]):
    mp=l.interpolate(.5,normalized=True);w=min(w for w,t in idx if t.geometries[t.nearest(mp)].distance(mp)<.3) if any(t.geometries[t.nearest(mp)].distance(mp)<.3 for w,t in idx) else 1.5
    c=list(l.coords)
    for a,b in zip(c,c[1:]):
        d=math.dist(a,b)*w;A,B=k(a),k(b)
        if A!=B:G[A].append((B,d));G[B].append((A,d))
KS=np.array([pos[q] for q in pos if q in G]);KL=[q for q in pos if q in G]
def near(p):return KL[int(((KS-np.array(p))**2).sum(1).argmin())]
def dj(a,b):
    D={a:0};pr={};h=[(0,a)]
    while h:
        d,u=heapq.heappop(h)
        if u==b:break
        if d>D[u]:continue
        for v,w in G[u]:
            if d+w<D.get(v,1e18):D[v]=d+w;pr[v]=u;heapq.heappush(h,(d+w,v))
    o=[b]
    while o[-1]!=a:o.append(pr[o[-1]])
    return o[::-1]
W=[(2.2995,48.8720),(2.3040,48.8703),(2.3088,48.8690),(2.3045,48.8665),(2.3017,48.8650),(2.2997,48.8677),(2.2967,48.8715)]
N=[near(P(*w)) for w in W];R=[]
for a,b in zip(N,N[1:]+N[:1]):R+=dj(a,b)[:-1]
R=[pos[q] for q in R]
# tira espinhos (vai e volta)
ch=True
while ch:
    ch=False
    for i in range(len(R)):
        if math.dist(R[i-1],R[(i+1)%len(R)])<2.5:
            for j in sorted([i,(i+1)%len(R)],reverse=True):R.pop(j)
            ch=True;break
L=LineString(R+R[:1]);print('rota',round(L.length),L.is_simple,len(R))
n=int(L.length/4);Q=np.array([L.interpolate(i/n,normalized=True).coords[0] for i in range(n)])
for _ in range(3):Q=(np.roll(Q,1,0)+2*Q+np.roll(Q,-1,0))/4
L=LineString(list(map(tuple,Q))+[tuple(Q[0])])
T=P(2.2945,48.8584);print('eiffel',T)
Zn=L.buffer(430).union(L.convex_hull)
B=[];tot=0
for p,g in F['building']:
    for q in(g.geoms if hasattr(g,'geoms') else[g]):
        if q.geom_type!='Polygon' or q.area<25 or not q.intersects(Zn):continue
        if Point(T).distance(q)<90:continue
        h=p.get('render_height',10);m=p.get('render_min_height',0)
        q=q.simplify(.6)
        if q.geom_type!='Polygon' or q.is_empty:continue
        B.append((q,h,m));tot+=len(q.exterior.coords)+sum(len(i.coords) for i in q.interiors)
print('predios',len(B),tot)
RD=[]
WD={'motorway':16,'trunk':15,'primary':14,'secondary':12,'tertiary':10,'minor':7,'service':4,'path':2.4}
E=Zn.buffer(150)
for p,g in F['transportation']:
    c=p.get('class')
    if c not in WD or p.get('brunnel')=='tunnel' or (c=='path' and p.get('subclass') not in('pedestrian','footway')):continue
    for l in(g.geoms if hasattr(g,'geoms') else[g]):
        if l.geom_type=='LineString' and l.intersects(E):
            l=l.simplify(.8)
            RD.append((WD[c],l))
        elif l.geom_type=='Polygon' and l.intersects(E):RD.append((0,l))
def polys(it,a,s=1.5):
    u=unary_union([g for g in it if g.intersects(E)]).buffer(0).simplify(s)
    return [q for q in(u.geoms if hasattr(u,'geoms') else[u]) if q.geom_type=='Polygon' and q.area>a]
big=Point(T).buffer(2200)
E0=E;E=E.union(big)
AG=polys([g for p,g in F['water']],150)
E=E0
VE=polys([g for p,g in F['landcover'] if p.get('class') in('grass','wood')]+[g for p,g in F['park'] if p.get('class')=='public_park'],120)
print(len(RD),len(AG),len(VE))
pickle.dump((Q,B,RD,AG,VE,T),open('c.pkl','wb'))
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
f,a=plt.subplots(figsize=(11,11))
for q in AG:a.fill(*q.exterior.xy,c='#39f')
for q in VE:a.fill(*q.exterior.xy,c='#5b5')
for w,l in RD:
    if w>5:a.plot(*l.xy,c='#999',lw=w/8)
for q,h,m in B:a.fill(*q.exterior.xy,c=str(max(0,.8-h/60)))
a.plot(Q[:,0],Q[:,1],'r',lw=2);a.plot(Q[0,0],Q[0,1],'bo');a.plot(*T,'m*');a.set_aspect('equal');a.set_xlim(-900,1700);a.set_ylim(1900,-700);f.savefig('m.png',dpi=80)
