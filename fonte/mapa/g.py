import sys;sys.path.insert(0,'/tmp/etoile')
from t import *
import mapbox_vector_tile as V,heapq,collections
from shapely.geometry import shape,LineString,Point,box,mapping
from shapely.ops import unary_union,transform
from shapely.validation import make_valid
Z=14;LON,LAT=2.2950,48.8738
def px(lon,lat):return (lon+180)/360*2**Z,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**Z
CX,CY=px(LON,LAT);M=40075016.686/2**Z*math.cos(math.radians(LAT))
def P(lon,lat):
    a,b=px(lon,lat);return ((a-CX)*M,(b-CY)*M)
F=collections.defaultdict(list)
for x in range(8295,8299):
  for y in range(5634,5638):
    d=V.decode(tile(Z,x,y),default_options={'y_coord_down':True})
    cl=box(0,0,4096,4096)
    for l in('building','transportation','water','landcover','park','landuse','transportation_name'):
      for f in d.get(l,{'features':[]})['features']:
        g=shape(f['geometry'])
        if not g.is_valid:g=make_valid(g)
        if l!='transportation' :g=g.intersection(cl)
        if g.is_empty:continue
        g=transform(lambda a,b,z=None:((x+a/4096-CX)*M,(y+b/4096-CY)*M),g) if 0 else __import__('shapely').affinity.affine_transform(g,[M/4096,0,0,M/4096,(x-CX)*M,(y-CY)*M])
        F[l].append((f['properties'],g))
if __name__=='__main__':
  print({k:len(v) for k,v in F.items()})
  print(collections.Counter((p.get('class'),p.get('subclass')) for p,g in F['transportation']).most_common(40))
  print(collections.Counter(p.get('name') for p,g in F['transportation_name'] if p.get('class') in('primary','secondary','trunk','tertiary')).most_common(40))
  print([ (p,round(g.area)) for p,g in F['building'] if g.distance(Point(0,0))<60][:6])
