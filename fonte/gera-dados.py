import sys,os,gzip,math,json,random,heapq,re
sys.path.insert(0,'/home/claude/mapa');os.chdir('/home/claude/mapa')
import mapbox_vector_tile as mvt, numpy as np
from tiles import tile
from trace import ll2t
from PIL import Image,ImageDraw
C=(-46.6915,-23.5955);cx,cy=ll2t(*C);MPT=40075016.7*math.cos(math.radians(C[1]))/2**14;E=140.;R=11.
def w(x,y):return ((x-cx)*MPT/E,(y-cy)*MPT/E)
pred=[];ruas={};rio=[];G={}
def no(p):return (round(p[0],3),round(p[1],3))
PESO={'motorway':1,'trunk':1.05,'primary':1.4,'secondary':1.7,'tertiary':2.1,'minor':3.2}
r=int(R*E/MPT)+1
for tx in range(int(cx)-r,int(cx)+r+1):
  for ty in range(int(cy)-r,int(cy)+r+1):
    d=mvt.decode(gzip.decompress(tile(14,tx,ty)),default_options={'y_coord_down':True})
    P=lambda p:w(tx+p[0]/4096,ty+p[1]/4096); dentro=lambda p:0<=p[0]<=4096 and 0<=p[1]<=4096
    for f in d.get('building',{'features':[]})['features']:
      g=f['geometry'];h=f['properties'].get('render_height',5)
      for pol in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
        q=np.array(pol[0][:-1],float)
        if len(q)<3 or not dentro(q.mean(0)):continue
        q=np.array([P(p) for p in q]);best=None
        for a in range(0,90,5):
          t=math.radians(a);m=np.array([[math.cos(t),-math.sin(t)],[math.sin(t),math.cos(t)]]);z=q@m;mn,mx=z.min(0),z.max(0);ar=np.prod(mx-mn)
          if best is None or ar<best[0]:best=(ar,(m@((mn+mx)/2)),mx-mn,t)
        ar,c,s,t=best
        if math.hypot(*c)<R and max(s)<2.2:pred.append((ar*(1+h/12),c[0],c[1],s[0],s[1],h,t))
    for f in d.get('water',{'features':[]})['features']:
      g=f['geometry']
      for pol in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
        rio.append([P(p) for p in pol[0]])
    for f in d['transportation']['features']:
      p=f['properties'];cl=p.get('class');g=f['geometry']
      if cl not in PESO:continue
      for l in ([g['coordinates']] if g['type']=='LineString' else g['coordinates']):
        q=[P(a) for a in l]
        for a,b in zip(q,q[1:]):
          if math.hypot(*a)>R and math.hypot(*b)>R:continue
          k=0 if cl in('motorway','trunk') else 1 if cl in('primary','secondary') else 2
          ruas.setdefault(k,[]).append((*a,*b));L=math.dist(a,b);A,B=no(a),no(b)
          G.setdefault(A,[]).append((B,L*PESO[cl]));G.setdefault(B,[])
          if p.get('oneway')!=1:G[B].append((A,L*PESO[cl]))
print(len(pred),{k:len(v) for k,v in ruas.items()},len(rio),len(G))
# junta nós quase iguais
ks=list(G);cel={}
for k in ks:cel.setdefault((round(k[0]/.03),round(k[1]/.03)),[]).append(k)
for k in ks:
  a,b=round(k[0]/.03),round(k[1]/.03)
  for i in(-1,0,1):
    for j in(-1,0,1):
      for o in cel.get((a+i,b+j),[]):
        if o!=k and math.dist(o,k)<.02:G[k].append((o,.0))
def perto(p):return min(ks,key=lambda k:math.dist(k,p)+(0 if G[k] else 9))
def cam(a,b,bl=None):
  D={a:0};V={};H=[(0,a)]
  while H:
    d,u=heapq.heappop(H)
    if u==b:break
    if d>D[u]:continue
    for v,c in G[u]:
      if bl and math.dist(v,bl)<.55:continue
      if d+c<D.get(v,1e9):D[v]=d+c;V[v]=u;heapq.heappush(H,(d+c,v))
  if b not in V:return None
  o=[b]
  while o[-1]!=a:o.append(V[o[-1]])
  return o[::-1]
def suave(l,n=140):
  l=[l[0]]+[b for a,b in zip(l,l[1:]) if math.dist(a,b)>1e-6];ac=[0]
  for a,b in zip(l,l[1:]):ac.append(ac[-1]+math.dist(a,b))
  o=[];j=0
  for i in range(n):
    t=ac[-1]*i/(n-1)
    while j<len(ac)-2 and ac[j+1]<t:j+=1
    f=(t-ac[j])/max(1e-9,ac[j+1]-ac[j]);o.append((l[j][0]+(l[j+1][0]-l[j][0])*f,l[j][1]+(l[j+1][1]-l[j][1])*f))
  for k in range(3):o=[o[0]]+[((a[0]+2*b[0]+c[0])/4,(a[1]+2*b[1]+c[1])/4) for a,b,c in zip(o,o[1:],o[2:])]+[o[-1]]
  return o,ac[-1]
random.seed(4);best=None
for k in range(260):
  a0=random.uniform(0,6.28);a=perto((math.cos(a0)*7.2,math.sin(a0)*7.2));b1=a0+random.uniform(2.3,4);b=perto((math.cos(b1)*7.2,math.sin(b1)*7.2));c=cam(a,b)
  if not c or len(c)<12:continue
  s,L=suave(c);m=min(range(35,105),key=lambda i:math.hypot(*s[i]));bl=s[m];c2=cam(a,b,bl)
  if not c2:continue
  s2,L2=suave(c2);sep=max(min(math.dist(p,q) for q in s2) for p in s[20:120]);sc=sep*1.6-abs(math.hypot(*bl))*.5-(L+L2)*.05-max(0,max(math.hypot(*p) for p in s2)-9)*2
  if sep>1 and (best is None or sc>best[0]):best=(sc,s,s2,bl,L,L2,sep)
print('rota',best[0],best[3:]);sc,s1,s2,bl,L1,L2,_=best
pred.sort(reverse=True);N=3000;pred=pred[:N];print('predios',len(pred),max(p[5] for p in pred))
f=lambda x:round(x,3)
D={'E':E,'R':R,'p':[v for q in pred for v in (f(q[1]),f(q[2]),f(q[3]),f(q[4]),int(q[5]),f(q[6]))],'ruas':[[v for q in ruas[k] for v in map(lambda x:round(x,2),q)] for k in (0,1,2)],
 'curta':[f(v) for q in s1 for v in q],'desvio':[f(v) for q in s2 for v in q],'ponte':[f(bl[0]),f(bl[1])],'km':[round(L1*E/1000,1),round(L2*E/1000,1)]}
# rio: rasteriza para textura
S=512;im=Image.new('L',(S*2,S*2),0);dr=ImageDraw.Draw(im)
for l in rio:
  dr.polygon([((x/R+1)*S,(y/R+1)*S) for x,y in l],fill=255)
im.resize((S,S),Image.LANCZOS).convert('RGB').save('/tmp/pecas/out/img/rio.webp',quality=70)
# globo
t=open('/home/claude/apk/x/assets/js/mundo-mapa.js').read();M=json.JSONDecoder().raw_decode(t[t.index('window.MUNDO_MAPA=')+18:])[0];q=M['q'];W=2880;im=Image.new('L',(W,W//2),0);dr=ImageDraw.Draw(im)
def rings(l):
  if isinstance(l[0],(int,float)):yield l
  else:
    for x in l:yield from rings(x)
for c in M['paises']:
  for g in rings(c[1]):
    x=y=0;pt=[]
    for i in range(0,len(g)-1,2):
      x,y=(g[0],g[1]) if i==0 else (x+g[i],y+g[i+1]);pt.append((x/q,y/q))
    if len(pt)>2:dr.polygon([((a+180)*W/360,(90-b)*W/360) for a,b in pt],fill=200 if c[0]=='br' else 100)
im.save('/tmp/globo.png');im=im.load();o=[];n=10400
for i in range(n):
  z=1-2*(i+.5)/n;lat=math.degrees(math.asin(z));lo=(i*137.50776405)%360-180;v=im[min(W-1,int((lo+180)*W/360)),min(W//2-1,int((90-lat)*W/360))]
  if v and lat>-60:o.append((round(lo,1),round(lat,1),1 if v>150 else 0))
print('globo',len(o),sum(x[2] for x in o));random.shuffle(o);D['g']=[v for x in o[:N] for v in x]
open('/tmp/pecas/src/dados.json','w').write(json.dumps(D,separators=(',',':')));print(os.path.getsize('/tmp/pecas/src/dados.json')//1024,'KB',D['km'])
im=Image.new('RGB',(900,900),(5,10,20));dr=ImageDraw.Draw(im);T=lambda x,y:((x/R+1)*450,(y/R+1)*450)
for k,c in((2,(30,45,70)),(1,(50,80,120)),(0,(90,120,160))):
  for a in ruas[k]:dr.line([T(a[0],a[1]),T(a[2],a[3])],fill=c)
dr.line([T(*p) for p in s1],fill=(255,80,80),width=4);dr.line([T(*p) for p in s2],fill=(80,220,255),width=4);dr.ellipse([T(bl[0]-.2,bl[1]-.2),T(bl[0]+.2,bl[1]+.2)],fill=(255,255,0));im.save('/tmp/ct.png')
