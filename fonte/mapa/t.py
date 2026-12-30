import requests,os,math,json,gzip
from pmtiles.reader import Reader
m=json.load(open('/home/claude/apk/manifest.json'))
fr=[p for p in m['packs'] if p['id']=='fr'][0]
parts=[f for f in fr['files'] if f['name'].startswith('mapa')]
print(parts)
B='https://github.com/aventorgo/aventor-mapas/releases/download/mapas/'
S=requests.Session();url={}
def one(i,o,n):
    f=parts[i]
    for k in range(5):
        if i not in url: url[i]=S.head(f.get('url') or B+'fr-'+f['name'],allow_redirects=True,timeout=60).url
        r=S.get(url[i],headers={'Range':f'bytes={o}-{o+n-1}'},timeout=90)
        if r.status_code==206:return r.content
        url.pop(i)
    raise Exception(r.status_code)
def get(o,n):
    out=b'';i=0
    while n>0:
        s=parts[i]['size']
        if o<s:
            k=min(n,s-o);out+=one(i,o,k);o+=k;n-=k
        o-=s;i+=1
        if i==len(parts):break
    return out
R=Reader(get)
def tile(z,x,y):
    f=f'/tmp/etoile/{z}_{x}_{y}'
    if not os.path.exists(f):open(f,'wb').write(R.get(z,x,y) or b'')
    d=open(f,'rb').read();return gzip.decompress(d) if d[:2]==b'\x1f\x8b' else d
if __name__=='__main__':
    import mapbox_vector_tile as V
    h=R.header();print({k:h[k] for k in('min_zoom','max_zoom')})
    z=h['max_zoom'];lon,lat=2.2950,48.8738
    x=int((lon+180)/360*2**z);y=int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z)
    d=V.decode(tile(z,x,y));print(z,x,y)
    for l,v in d.items():print(l,v['extent'],len(v['features']),v['features'][0]['properties'],v['features'][0]['geometry']['type'])
    b=d.get('building') or d.get('buildings')
    print([f['properties'] for f in b['features'][:12]])
