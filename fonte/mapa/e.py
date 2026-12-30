import pickle,numpy as np,base64,json
Q,B,RD,AG,VE,T=pickle.load(open('c.pkl','rb'))
o=[]
def ring(c):
    c=[(round(x*4),round(y*4)) for x,y in c];o.append(len(c));px=py=0
    for x,y in c:o.extend((x-px,y-py));px,py=x,y
def poly(t,h,m,q):
    r=[q.exterior]+[i for i in q.interiors if i.length>12];o.extend((t,round(h*10),round(m*10),len(r)))
    for i in r:ring(list(i.coords)[:-1])
for q in AG:poly(1,0,0,q)
for q in VE:poly(2,0,0,q)
for w,l in RD:
    if w==0:poly(3,0,0,l)
    else:
        o.extend((4,round(w*10),0,1));ring(l.coords)
for q,h,m in B:poly(5,h,m,q)
o.extend((6,0,0,1));ring(Q[::2])
a=np.array(o);print(len(a),abs(a).max());a=np.clip(a,-32768,32767).astype('<i2')
import gzip;print(len(gzip.compress(a.tobytes())))
open('paris.bin','wb').write(a.tobytes())
