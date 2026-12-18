"""Bake per vertice di DISPENSA. Blender in background, senza toccare la scena.
Input: directory di uno stampo da atlante.cjs, cartella cache, indice profilo.
Ogni pezzo in movimento conserva i contatti propri e una quota attenuata dei vicini.
"""
from math import cos,sin,sqrt,pi
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
import numpy as np
import json,sys,struct,time

def inforna(source,dest,livello,campioni=16):
    source,dest=Path(source),Path(dest)
    dest.mkdir(exist_ok=True,parents=True)
    data=json.loads((source/'matrici.json').read_text())
    raw=(source/'geometrie.bin').read_bytes()
    def read(part,k,fmt):
        a,n,_=part[k]
        return np.frombuffer(raw,dtype=fmt,count=n,offset=a)
    start=time.time()
    for art in data['modelli']:
        punti=[];facce=[];gruppi=[];pezzi=[]
        for b in art['parti']:
            i=b['i']
            if i==6:continue
            pos=read(b,'pos','<f4').reshape(-1,3).astype('f8')+b['pivot']
            n=read(b,'n','i1').reshape(-1,3).astype('f4')/127
            col=read(b,'col','u1').reshape(-1,4)[:,3]
            f=read(b,'idx','<u%d'%b['idx'][2]).reshape(-1,3).astype('i4')
            # Il pacco di scorta ha il proprio spazio di riposo. Niente proiezione
            # dell'ombra del pacco nel prodotto o sulle sue briciole.
            if i!=3:
                op=f[~np.isin(col[f[:,0]],[15,31,26])]
                facce.extend((op+len(punti)).tolist())
                gruppi.extend([i]*len(op))
                punti.extend(pos.tolist())
            pezzi.append((i,pos,n,col,f))
        tree=BVHTree.FromPolygons(punti,facce,all_triangles=True,epsilon=0)
        blob=bytearray()
        for i,p,n,c,f in pezzi:
            bvh=tree if i!=3 else BVHTree.FromPolygons(p.tolist(),f.tolist(),all_triangles=True)
            tr=bvh.ray_cast
            # Indirizzi deterministici di Hammersley avvolti con l'angolo aureo.
            # Distanza volutamente breve, falloff in millimetri.
            x=np.cross(n,[0.,1.,0.])
            pole=np.abs(n[:,1])>.95
            x[pole]=np.cross(n[pole],[1.,0.,0.])
            x/=np.maximum(1e-8,np.linalg.norm(x,axis=1,keepdims=True))
            y=np.cross(n,x)
            v=(p+n*.23).tolist()
            a=np.zeros(len(n),dtype='f4')
            for k in range(campioni):
                t=k*pi*(3-sqrt(5))
                u=(k+.5)/campioni
                r=sqrt(u)
                d=(x*(r*cos(t))+y*(r*sin(t))+n*sqrt(1-u)).tolist()
                for j,(pos,vec) in enumerate(zip(v,d)):
                    hit,_,fac,dist=tr(pos,vec,38.)
                    if fac is None:continue
                    # In unione rigida il contatto è permanente. Le scanalature
                    # mobili conservano buona parte della luce di rimbalzo.
                    a[j]+=(1.-dist/38.)**1.65*(1. if i==3 or gruppi[fac]==i else .48)
            # Lisciatura bilaterale lungo la sola topologia dello stampo.
            # Le normali di spigolo non condividono la media con il lato opposto.
            a/=campioni
            l=f.ravel();r=f[:,[1,2,0]].ravel()
            w=np.maximum(0,(n[l]*n[r]).sum(1))**3
            for _ in range(2):
                v=np.bincount(l,weights=w*a[r],minlength=len(a))
                den=np.bincount(l,weights=w,minlength=len(a))
                a=(v+4*a)/(4+den)
            valori=np.round(np.minimum(1,a*1.05)*15).astype('u1')
            valori[np.isin(c,[15,31,26,14])]=0
            if len(valori)%2:valori=np.append(valori,np.uint8(0))
            payload=(valori[::2]|(valori[1::2]<<4)).tobytes()
            # Versione geometrica basata sugli indici e sulle posizioni della mesh.
            sig=0
            for j in range(0,len(p),max(1,len(p)//67)):
                for co in p[j]:
                    sig=(sig*31+int(np.floor(co*8+.5))) & 0xffffffff
            blob.extend(struct.pack('<HBBIII',art['id'],livello,i,len(p),len(f),sig))
            blob.extend(payload)
        (dest/f"{livello}_{art['id']:03d}.ao").write_bytes(blob)
        print(art['numero'],art['chiave'],len(blob),round(time.time()-start,1),flush=True)

if __name__=='__main__':
    a,b,l,*n=sys.argv[sys.argv.index('--')+1:]
    inforna(a,b,int(l),int(n[0]) if n else 16)
