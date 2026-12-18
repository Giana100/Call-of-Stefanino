"""Sedi di rotazione reali per verificare le corse dei meccanismi del banco."""
import json,sys
import numpy as np
from mathutils.bvhtree import BVHTree
from pathlib import Path
src,dst=sys.argv[sys.argv.index('--')+1:]
p=Path(src)
d=json.loads((p/'matrici.json').read_text())
raw=(p/'geometrie.bin').read_bytes()
def read(part,k,fmt):
    a,n,_=part[k]
    return np.frombuffer(raw,dtype=fmt,count=n,offset=a)
out={}
for w in d['modelli']:
    o=out[w['chiave']]={}
    pezzi={}
    for part in w['parti']:
        i=part['i']
        pos=read(part,'pos','<f4').reshape(-1,3).astype('f8')+part['pivot']
        F=read(part,'idx','<u%d'%part['idx'][2]).reshape(-1,3).astype('i4')
        col=read(part,'col','u1').reshape(-1,4)
        F=F[~np.isin(col[F[:,0],3],[15,31])]
        if not len(F):continue
        pezzi[i]=(BVHTree.FromPolygons(pos.tolist(),F.tolist(),all_triangles=True),pos[np.unique(F)])
    for i,(b,v) in pezzi.items():
        for j,(q,punti) in pezzi.items():
            if j>=i:continue
            common=[]
            for xx,yy in [(b,punti),(q,v)]:
                for x in yy:
                    y,_,_,dist=xx.find_nearest(x,2.1)
                    if y is not None: common.append((x+np.array(y))*.5)
            if not common:continue
            a=np.asarray(common)
            r=[np.argmin(np.linalg.norm(a-a.mean(axis=0),axis=1)),*np.argmin(a,axis=0),*np.argmax(a,axis=0)]
            o[str(i)+'-'+str(j)]=np.round(a[r],1).tolist()
Path(dst).write_text(json.dumps(out))
