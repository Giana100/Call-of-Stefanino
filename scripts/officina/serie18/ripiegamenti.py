"""Test aggiuntivo sulle isole della geometria. Dati letti dal pacchetto di atlante.cjs.
Blender --background --factory-startup --python-exit-code 1 --python ... -- directory 0 3 1 4 5 2 6
"""
import sys,json,os
from pathlib import Path
import numpy as np
from mathutils.bvhtree import BVHTree

# Le due facce devono tagliare i rispettivi piani in entrambi i sensi.
# Esclude adiacenze, tangenti e cuciture di normali in due gruppi di vertici.
def profondita(a,b):
    n=np.cross(b[:,1]-b[:,0],b[:,2]-b[:,0])
    n/=np.maximum(1.e-11,np.linalg.norm(n,axis=1))[:,None]
    d=np.einsum('ijk,ik->ij',a-b[:,:1],n)
    return np.minimum(-d.min(axis=1),d.max(axis=1))

def controllo(sorgente,uscita):
    p=Path(sorgente)
    elenco=json.loads((p/'matrici.json').read_text())
    blob=(p/'geometrie.bin').read_bytes()
    def leggi(x,k,fmt):
        start,n,_=x[k]
        return np.frombuffer(blob,dtype=fmt,count=n,offset=start)
    nomi={v:k for k,v in elenco['M'].items()}
    risultato=[]
    for art in elenco['modelli']:
        difetti=[]
        for parte in art['parti']:
            f=leggi(parte,'idx','<u%d'%parte['idx'][2]).reshape(-1,3).astype('i4')
            v=leggi(parte,'pos','<f4').reshape(-1,3).astype('f8')+parte['pivot']
            m=leggi(parte,'col','u1').reshape(-1,4)[:,3]
            # Stessa nozione di componente della scomposizione interattiva.
            idv=np.arange(len(v),dtype='i4')
            a,b=f.ravel(),f[:,[1,2,0]].ravel()
            while len(a):
                i,j=idv[a],idv[b]
                np.minimum.at(idv,np.maximum(i,j),np.minimum(i,j))
                idv=idv[idv]
                segui=idv[a]!=idv[b]
                a,b=a[segui],b[segui]
            while np.any(idv!=idv[idv]):idv=idv[idv]
            indice=idv[f[:,0]]
            tree=BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True)
            coppie=np.array(tree.overlap(tree),dtype='i4')
            if not len(coppie): continue
            a,b=coppie.T
            selez=(a<b)&(indice[a]==indice[b])
            a,b=a[selez],b[selez]
            # Ignora le facce che condividono anche un solo vertice, inclusi i tappi.
            vicine=(f[a,:,None]==f[b,None,:]).any(axis=(1,2))
            a,b=a[~vicine],b[~vicine]
            if not len(a):continue
            piani_a,piani_b=v[f[a]],v[f[b]]
            profondi=np.minimum(profondita(piani_a,piani_b),profondita(piani_b,piani_a))
            for primo in np.unique(indice[a[profondi>.025]]):
                gruppo=np.flatnonzero((indice[a]==primo)&(profondi>.025))
                massimo=gruppo[profondi[gruppo].argmax()]
                posto=tuple(np.round(piani_a[massimo].mean(axis=0),2))
                difetti.append(dict(gruppo=parte['i'],primo=int(primo),materiale=nomi[int(m[primo])],
                    triangoli=int((indice==primo).sum()),coppie=len(gruppo),massimo=round(float(profondi[massimo]),3),
                    posizione=posto,facce=[int(a[massimo]),int(b[massimo])]))
        risultato.append(dict(numero=art['numero'],chiave=art['chiave'],segnali=difetti))
    Path(uscita).write_text(json.dumps(risultato,separators=(',',':')))
    print(Path(uscita).name,'isole da esaminare',sum(len(d['segnali']) for d in risultato))

if __name__=='__main__':
    for profilo in sys.argv[sys.argv.index('--')+2:]:
        pref=Path(sys.argv[sys.argv.index('--')+1])
        controllo(pref/(os.getenv('INPUT','Ultimo')+profilo+'Dati'),pref/(os.getenv('OUTPUT','Interni')+profilo+'.json'))
