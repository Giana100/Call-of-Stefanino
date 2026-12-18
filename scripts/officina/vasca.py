"""Assestamento PBD deterministico nell'invaso dell'UV-48.
Da Blender, con la cartella del progetto come root. Nessuna mutazione della scena.
"""
import bpy
import json
from pathlib import Path
import numpy as np

def riempi(n,rad,seed):
    rng=np.random.default_rng(seed)
    raggi=rad*rng.uniform(.88,1.11,n)
    a=rng.uniform(0,6.284,n)
    r=np.sqrt(rng.random(n))*(56.-raggi)
    xyz=np.stack([r*np.cos(a),rng.random(n)*168+11,r*np.sin(a)],axis=1)
    velocita=np.zeros_like(xyz)
    i0,j0=np.triu_indices(n,k=1)
    for t in range(520):
        # Lista di vicinanza con margine di moto. Il rallentamento finale evita
        # che il piccolo gioco fra acini risulti visibile a ingrandimenti elevati.
        if t%6==0:
            vicino=(np.square(xyz[i0]-xyz[j0]).sum(1)<(2.8*rad+9)**2)
            i,j=i0[vicino],j0[vicino]
            sep=raggi[i]+raggi[j]
        g=.15 if t<315 else max(.0005,.15*(1-(t-315)/205)**2)
        prima=xyz.copy()
        velocita[:,1]-=g
        xyz+=velocita
        for _ in range(5):
            ab=xyz[i]-xyz[j]
            dist=np.sqrt((ab*ab).sum(1))
            ok=dist<sep
            sposta=ab[ok]*((sep[ok]-dist[ok])*.398/dist[ok])[:,None]
            np.add.at(xyz,i[ok],sposta)
            np.add.at(xyz,j[ok],-sposta)
            rr=np.sqrt(xyz[:,0]**2+xyz[:,2]**2)
            f=np.minimum(1.,(57.91-raggi)/rr)
            xyz[:,0]*=f
            xyz[:,2]*=f
            xyz[:,1]=np.maximum(xyz[:,1],raggi)
        velocita=(xyz-prima)*(.82 if t<316 else .55)
    q=np.argsort(xyz[:,1])
    tab=np.column_stack([xyz,raggi])[q]
    altezza=round(float((xyz[:,1]+raggi).max()),3)
    invasione=round(float(np.max(raggi[i0]+raggi[j0]-np.linalg.norm(xyz[i0]-xyz[j0],axis=1))),4)
    return (tab*100).round().astype(int).ravel().tolist(),[n,altezza,invasione]

def riempi_tutto(root):
    tracce=[]
    data=[]
    for n,r in [(192,8.88),(96,11.34),(48,13.77)]:
        a,t=riempi(n,r,1275+n)
        data.append(a)
        tracce.append(t)
    (Path(root)/'assets'/'uvetta.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
    return dict(blender=bpy.app.version_string,misure=tracce)
