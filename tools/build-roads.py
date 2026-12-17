# Build offline road graph from US Census TIGER/Line 2025 Onondaga County Roads shapefile.
# Run with Python GDAL bindings: /usr/bin/python3 tools/build-roads.py path/to/roads.shp
from osgeo import ogr
import json,sys
ds=ogr.Open(sys.argv[1]);l=ds.GetLayer(0)
l.SetSpatialFilterRect(-76.205,42.995,-76.093,43.087)
nodes=[];lookup={};names=[];nameids={};edges=[];seen=set()
def node(x,y):
 k=(round(y*1e6),round(x*1e6))
 if k not in lookup:lookup[k]=len(nodes);nodes.append(k)
 return lookup[k]
for f in l:
 c=f.GetField('MTFCC');name=f.GetField('FULLNAME')
 if c not in ['S1400','S1200','S1710','S1720'] or not name:continue
 # local and non-limited access named streets and named mapped pedestrian paths only.
 if name not in nameids:nameids[name]=len(names);names.append(name)
 geom=f.GetGeometryRef()
 if not geom:continue
 for i in range(geom.GetPointCount()-1):
  a=geom.GetPoint(i);b=geom.GetPoint(i+1)
  if not all(-76.205<=p[0]<=-76.093 and 42.995<=p[1]<=43.087 for p in [a,b]):continue
  u=node(a[0],a[1]);v=node(b[0],b[1])
  if u==v or (min(u,v),max(u,v),nameids[name]) in seen:continue
  seen.add((min(u,v),max(u,v),nameids[name]));edges.append([u,v,nameids[name]])
open('dist/roads.js','w').write('const roadData='+json.dumps({'nodes':nodes,'names':names,'edges':edges},separators=(',',':'))+';\n')
print(len(nodes),'nodes;',len(edges),'segments;',len(names),'street names')
