"""Normalizza le riprese e salva una traccia compatta per ogni azione.
Uso: python libreria.py fonti fbx destinazione. Richiede numpy e scipy.
"""
import hashlib
from pathlib import Path
import csv, json, base64, zlib, os, sys
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.signal import find_peaks
from sorgenti import bvh,acclaim,unit,local_points,retarget,heading,gaussian_filter1d

def select_cycle(q,track,yaw,fps,kind):
    backwards=kind[0]=='B'
    expected=np.array([1,0,0] if kind[0]=='S' else [0,0,-1 if backwards else 1])
    rate=np.gradient(gaussian_filter1d(track,5,axis=0),axis=0)*fps
    direction=local_points(rate[:,None,:],yaw)[:,0]@expected
    if kind[0]=='S' and np.median(direction)<0:
        expected=-expected
        direction=-direction
    d=(q[:,14]-q[:,15])@expected
    run=kind[-1]=='R'
    peaks=find_peaks(gaussian_filter1d(d,2),distance=fps*(.35 if run else .53),prominence=.09)[0]
    best=None
    for i,j in zip(peaks[:-1],peaks[1:]):
        if j-i>fps*2.5 or i<5 or j>=len(q)-5:continue
        speed=np.mean(direction[i:j])
        error=np.sqrt(np.mean((q[i]-q[j])**2))
        error+=np.sqrt(np.mean((q[i+4]-q[i]-q[j+4]+q[j])**2))
        error+=.05*np.std(yaw[i:j])+.06*np.std(direction[i:j])
        score=speed*.16-1.98*error+(d[i]-np.min(d[i:j]))*.1
        if best is None or score>best[0]:best=score,i,j
    if best is None:raise ValueError('Nessun passo completo')
    _,i,j=best
    return i,j,max(.3,np.linalg.norm(track[j]-track[i]))

def close_loop(q):
    q=q.copy()
    cut=min(10,max(3,len(q)//4))
    gap=(q[-1]-q[0])*.5
    for k in range(cut):
        d=(.5+.5*np.cos(np.pi*k/cut))*gap
        q[k]+=d
        q[-k-1]-=d
    return q

def compressed(q):
    low=np.floor(q.min(0)*1000).astype('<i2')
    span=np.maximum(2,np.ceil(q.max(0)*1000)-low).astype('<u2')
    buf=np.rint((q*1000-low)/span*255).astype('u1')
    # Errore misurato prima di scrivere. Ordine per canale per migliorare la compressione.
    error=np.max(np.abs(buf.astype(float)/255*span+low-q*1000))
    raw=low.tobytes()+span.tobytes()+buf.transpose(1,2,0).tobytes()
    return base64.b64encode(zlib.compress(raw,level=9)).decode(),round(error,3)

def compile(src,fbx,dest):
    picks=[];raw={};cached={};out={}
    def save(id,file,unit,q,fps,loop,start=0,stop=None,stride=0,action='',time=None):
        if stop is None:stop=len(q)-1
        if len(q)<3:return
        sec=time if time else (len(q)-1)/fps
        if loop:q=close_loop(q)
        t=np.linspace(0,1,len(q))
        rate=24 if sec<1.1 or unit=='CMU' else 18 if sec<3 else 14
        size=max(6,round(sec*rate)+1)
        output=CubicSpline(t,q)(np.linspace(0,1,size))
        if not np.isfinite(output).all() or np.max(np.abs(output))>2.2:raise ValueError(id)
        if id in out:raise ValueError('Identificatore ripetuto '+id)
        enc,error=compressed(output)
        if file not in cached:cached[file]=hashlib.sha256(file.read_bytes()).hexdigest()
        out[id]=[unit,round(sec,4),int(loop),round(float(stride),3),enc]
        raw[id]=output
        picks.append(dict(id=id,source=unit,file=file.name,action=action or file.stem,begin=int(start),end=int(stop),
            hz=fps,seconds=round(sec,4),loop=bool(loop),length=round(float(stride),3),samples=size,
            error_mm=error,sha256=cached[file]))
    spans={r['STYLE_NAME']:r for r in csv.DictReader((src/'Frame_Cuts.csv').open())}
    for file in sorted(src.glob('*.bvh')):
        style,kind=file.stem.split('_')
        cut=spans[style]
        x,fps=bvh(file)
        a,b=[int(cut[kind+'_'+k])for k in ('START','STOP')]
        assert 1<a<b<=len(x),(file,b,len(x))
        x=x[a:b]
        p,o,yaw=retarget(x,fps,'style')
        if kind=='ID':
            # La posa di riferimento e il ritorno in posa a T sono esclusi dal taglio.
            span=min(fps*4,len(p)-10)
            work=np.linalg.norm(np.diff(p[:,[2,6,7,8,9]],axis=0),axis=-1).mean(axis=1)
            local=np.convolve(work,np.ones(span),'valid')-.36*np.linalg.norm(p[span:,8]-p[:-span,8],axis=1)
            i=int(np.argmax(local))
            j=i+span;stride=0
        else:i,j,stride=select_cycle(p,o,yaw,fps,kind)
        save('xs_'+file.stem,file,'100STYLE',p[i:j+1],fps,True,a+i,a+j,stride)
    for file in sorted((src/'cmu').glob('*.amc')):
        x,fps=acclaim(file)
        p,o,yaw=retarget(x,fps,'cmu')
        if file.stem.startswith(('18','19')):
            # In una conversazione la direzione del busto viene conservata nel gesto.
            p,o,yaw=retarget(x,fps,'cmu',gaussian_filter1d(yaw,110))
        # Finestre di dialogo originali. Evita di ripetere l'intera conversazione per un gesto.
        count=len(p);k=file.stem
        if k[:2]in ('18','19') and k[-2:]in ('08','09','10','11'):
            edges=np.linspace(0,count-1,max(2,1+round(count/(fps*3.75)))).astype(int)
            for j,(lo,hi)in enumerate(zip(edges[:-1],edges[1:])):
                save('cmu_'+k+'_'+str(j),file,'CMU',p[lo:hi+1],fps,False,lo,hi)
        else:
            save('cmu_'+k,file,'CMU',p,fps,False)
    for meta in sorted(fbx.glob('*.json')):
        for label,data in json.loads(meta.read_text()).items():
            mode=data['mode'];file=src/data['source']
            fps=data['fps'];x=np.array(data['frames'])
            # I rig sul posto sono già orientati. Conserva le rotazioni complete.
            h=0  # la matrice di scena di Blender include già la correzione FBX
            q,o,yaw=retarget(x,fps,mode,np.full(len(x),h))
            source,key={'ken':('Kenney','ke_'),'kay':('KayKit','ky_'),'qua':('Quaternius','qu_')}[mode]
            name=key+label
            loop=any(a in label for a in ['Idle','Running','Walking','Working','Crawling','Sneaking','Holding','Lockpicking','Chopping'])
            if label in ['ZombieRun','ZombieWalk','ZombieCrawl','Walk','Run']:loop=True
            # Le pose disarticolate di evocazione sono pensate per scheletri separabili.
            if label.startswith(('Skeletons_Death','Skeletons_Spawn','Skeletons_Awaken')):continue
            if label.startswith(('Fishing','Pickaxe','Pickaxing','Dig','Saw')):continue
            if np.max(np.ptp(q,axis=0))<.015:continue
            save(name,file,source,q,fps,loop,action=label,time=data['duration'])
    original=fbx.parent/'luco.json'
    if original.exists():
        for name,seq in json.loads(original.read_text()).items():
            save('lu_'+name,original,'Luco',np.asarray(seq['points']),30,seq['loop'],action=name)
    dest.mkdir(exist_ok=True,parents=True)
    (dest/'banca.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
    (dest/'tracce.json').write_text('[\n'+',\n'.join(json.dumps(p,ensure_ascii=False)for p in picks)+'\n]\n')
    np.savez_compressed(fbx.parent/'pose.npz',**raw)
    from collections import Counter
    print(len(out),Counter(r['source'] for r in picks),sum(r['samples'] for r in picks),max(r['error_mm']for r in picks),round((dest/'banca.json').stat().st_size/1024),'KiB')
if __name__=='__main__':compile(*map(Path,sys.argv[1:4]))
