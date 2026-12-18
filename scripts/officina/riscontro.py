"""Controllo isolato del banco. Blender --background --factory-startup --python-exit-code 1 --python scripts/officina/riscontro.py -- dati file.json [numeri].
Non crea datablock e non scrive sul .blend aperto. Coordinate del gioco in millimetri.
"""
import sys, json, math, os
from pathlib import Path
import numpy as np
from mathutils.bvhtree import BVHTree

def audit(source, dest=None, numbers=None):
    p=Path(source)
    data=json.loads((p/'matrici.json').read_text())
    raw=(p/'geometrie.bin').read_bytes()
    styles={i:k for k,i in data['M'].items()}
    def read(part,k,fmt):
        a,n,_=part[k]
        return np.frombuffer(raw,dtype=fmt,count=n,offset=a)
    def edges(F):
        return np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]])
    def groups(idx,n):
        # Etichettatura per connettività degli indici, senza saldare isole adiacenti.
        ids=np.arange(n,dtype=np.int32)
        ed=edges(idx)
        a,b=ed.T
        while len(a):
            v,w=ids[a],ids[b]
            np.minimum.at(ids,np.maximum(v,w),np.minimum(v,w))
            ids=ids[ids]
            mask=ids[a]!=ids[b]
            a,b=a[mask],b[mask]
        while not np.all(ids==ids[ids]):ids=ids[ids]
        labels=ids[idx[:,0]]
        order=np.argsort(labels,kind='stable')
        stops=np.flatnonzero(np.diff(labels[order]))+1
        return np.split(order,stops)
    out=[]
    def fmt(v):return [round(float(x),3) for x in v]
    for art in data['modelli']:
        if numbers and art['numero'] not in numbers: continue
        isole=[]
        registro=[]
        bounds=[]
        for part in art['parti']:
            indice=part['i']
            pos=read(part,'pos','<f4').reshape(-1,3).astype('f8')+part['pivot']
            F=read(part,'idx','<u%d'%part['idx'][2]).reshape(-1,3).astype('i4')
            col=read(part,'col','u1').reshape(-1,4)
            N=read(part,'n','i1').reshape(-1,3).astype('f4')/127
            assert np.isfinite(pos).all() and np.abs(pos).max()<=1600 and np.max(F)<len(pos), art["chiave"]
            a,b,c=pos[F].transpose(1,0,2)
            norm=np.cross(b-a,c-a)
            area=np.linalg.norm(norm,axis=1)
            dopp=np.where(area<=1e-6)[0]
            orient=np.einsum('ij,ij->i',norm,N[F].mean(axis=1))
            def uniq(A):
                A=np.ascontiguousarray(A)
                return np.unique(A.view(np.dtype((np.void,A.dtype.itemsize*A.shape[1]))),return_inverse=True,return_counts=True)
            Q=(pos*1000).round().astype('i4')
            _,ids,count=uniq(Q);ids=ids.ravel()
            FF=ids[F]
            _,_,rep=uniq(np.sort(FF,axis=1))
            E=edges(FF)
            _,_,cnt=uniq(np.sort(E,axis=1))
            _,_,same=uniq(np.concatenate((Q,col,N.round(3)*1000,read(part,'uv','<u2').reshape(-1,2)),axis=1).astype('i4'))
            if indice!=3:bounds.append([pos.min(0),pos.max(0)])
            centro=lambda v:fmt((v.min(0)+v.max(0))/2)
            dettaglio=dict(gruppo=indice,pivot=fmt(part['pivot']),min=fmt(pos.min(0)),max=fmt(pos.max(0)),vertici=len(pos),triangoli=len(F),degeneri=len(dopp),normaliNulle=int((np.linalg.norm(N,axis=1)<.75).sum()),versoOpposto=int((orient<-.01*area).sum()),facceRipetute=int(sum(rep-1)),verticiIdentici=int(sum(same-1)),verticiInCucitura=int(sum(count-1)),bordiAperti=int((cnt==1).sum()),bordiMultipli=int((cnt>2).sum()),materiali=[styles[t] for t in np.unique(col[:,3])])
            registro.append(dettaglio)
            for subset in groups(FF,len(count)):
                sub=F[subset]
                unique,reverse=np.unique(sub,return_inverse=True)
                vertices=pos[unique]
                tri=reverse.reshape(-1,3)
                iso=len(isole)
                style=styles[int(col[unique[0],3])]
                mid=vertices.mean(axis=0)
                # Il volume con segno ha significato solo sulle superfici chiuse.
                ranks=np.sort(edges(FF[subset]),axis=1)
                bars=ranks[:,0].astype('i8')*len(pos)+ranks[:,1]
                closed=bool((np.unique(bars,return_counts=True)[1]==2).all())
                volume=float(np.einsum('ij,ij->i',norm[subset],a[subset]-mid).sum()/6)
                isole.append(dict(id=iso,i=indice,min=vertices.min(0),max=vertices.max(0),v=vertices,f=tri,style=style,centro=centro(vertices),tree=None,volume=volume,chiusa=closed,indices=unique,primo=int(unique[0])))
        low=np.min([v[0] for v in bounds],axis=0)
        high=np.max([v[1] for v in bounds],axis=0)
        parent=list(range(len(isole)))
        def root(i):
            while parent[i]!=i:
                parent[i]=parent[parent[i]]
                i=parent[i]
            return i
        def tree(isola):
            if isola['tree'] is None:
                isola['tree']=BVHTree.FromPolygons(isola['v'].tolist(),isola['f'].tolist(),all_triangles=True,epsilon=.001)
            return isola['tree']
        def near(x,y,lim=10000):
            best=lim;pts=[]
            for p in x['v']:
                point,_,_,dist=tree(y).find_nearest(p,best)
                if point is not None and dist<best:
                    best=dist;pts=[fmt(p),fmt(point)]
            return best,pts
        def distanza(x,y,lim=10000,bidirezionale=False):
            if len(x['v'])>len(y['v']):
                a,b=near(y,x,lim);b=b[::-1]
            else:a,b=near(x,y,lim)
            if bidirezionale or (.4199<=a and lim==.42):
                if len(x['v'])>len(y['v']):d,v=near(x,y,a)
                else:d,v=near(y,x,a);v=v[::-1]
                if v:return d,v
            return a,b
        minimo=np.array([s['min'] for s in isole])
        massimo=np.array([s['max'] for s in isole])
        gap=np.maximum(minimo[:,None]-massimo[None,:],0)
        gap=np.linalg.norm(gap+gap.transpose(1,0,2),axis=-1)
        incroci=[];adesioni=0;medesimo=0;movimenti=[]
        for i,j in zip(*np.where(np.triu(gap<.42,1))):
            x,y=isole[i],isole[j]
            if x['i']==3 or y['i']==3:continue
            same=np.max(abs(x['min']-y['min']))<.002 and np.max(abs(x['max']-y['max']))<.002
            if same and len(x['v'])==len(y['v']) and np.allclose(x['v'],y['v'],atol=.0002):
                medesimo+=1
            hit=tree(x).overlap(tree(y)) if gap[i,j]<.003 else None
            if hit:
                incroci.append([int(i),int(j),len(hit)])
                if x['i']!=y['i']:movimenti.append([int(i),int(j),len(hit)])
            elif distanza(x,y,.42)[0]>=.42:continue
            else:adesioni+=1
            parent[root(int(j))]=root(int(i))
        famiglie={}
        for i,x in enumerate(isole):
            if x['i']!=3:famiglie.setdefault(root(i),[]).append(i)
        famiglie=sorted(famiglie.values(),key=lambda g:-sum(abs(isole[n]['volume']) for n in g))
        separati=[]
        for g in famiglie[1:]:
            limit=5000
            coppie=[]
            for i in g:
                for j in np.argsort(gap[i]):
                    if j in g or isole[j]['i']==3:continue
                    coppie.append((gap[i,j],i,int(j)))
            migliore=None
            for st,i,j in sorted(coppie):
                if st>limit:break
                x,y=isole[i],isole[j]
                d,v=distanza(x,y,limit,True)
                if v and d<limit:
                    limit=d;migliore=[i,j,*v]
            if migliore:
                separati.append(dict(isole=g,mm=round(float(limit),3),punti=migliore))
        # I profili economici inscrivono la superficie nel solido principale.
        # Riappoggia SOLO gli insiemi staccati dal corpo principale. Le due
        # impugnature dei Doppi sono indipendenti per costruzione.
        rettifiche=[]
        if os.getenv('RIAPPOGGIA') and art['chiave']!='doppi':
            separati_set={int(i) for d in separati for i in d['isole']}
            for d in separati:
                i,j,x,y=d['punti']
                if not .71<d['mm']<12 or j in separati_set:continue
                isole_da_muovere=[isole[k] for k in d['isole']]
                if any(t['i']==6 or (art['chiave']=='uvetta' and t['i']==1) for t in isole_da_muovere):continue
                v=(np.array(y)-np.array(x))*(1-.17/d['mm'])
                for idx in sorted(set(t['i'] for t in isole_da_muovere)):
                    u=np.unique(np.concatenate([s['indices'] for s in isole_da_muovere if s['i']==idx]))
                    intervalli=[int(z) for arr in np.split(u,np.flatnonzero(np.diff(u)>1)+1) for z in (arr[0],arr[-1]+1)]
                    rettifiche.append([idx,next(a['vertici'] for a in registro if a['gruppo']==idx),*fmt(v),*intervalli])
        pezzi=[dict(id=o['id'],i=o['i'],v=o['primo'],materiale=o['style'],min=fmt(o['min']),max=fmt(o['max']),volume=round(o['volume'],3),chiusa=o['chiusa'],triangoli=len(o['f'])) for o in isole]
        out.append(dict(id=art['id'],numero=art['numero'],nome=art['nome'],chiave=art['chiave'],dimensioni=fmt(high-low),min=fmt(low),max=fmt(high),origine=[0,0,0],impugnatura=art['grip'],uscita=art['end'],parti=registro,componenti=pezzi,incastri=incroci,traGruppi=movimenti,adiacenti=adesioni,duplicati=medesimo,distacchi=separati,appoggi=rettifiche))
        print(art['numero'],art['chiave'],len(isole),len(incroci),len(separati),medesimo,flush=True)
    if dest: Path(dest).write_text(json.dumps(out,separators=(',',':')))
    return out

if __name__=='__main__':
    d,f,*rest=sys.argv[sys.argv.index('--')+1:]
    audit(d,f,set(map(int,rest)))
