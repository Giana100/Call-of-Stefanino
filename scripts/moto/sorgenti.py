"""Importatori FK delle misure originali. Nessuna mesh della banca dati viene distribuita."""
from pathlib import Path
import json
import re
import csv
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.ndimage import gaussian_filter1d

def length(v):
    return np.linalg.norm(v,axis=-1,keepdims=True)

def unit(v):
    return v / np.maximum(length(v),1e-8)

def xyz(rot,point):
    return np.einsum('tij,...j->ti',rot,point) if point.ndim==1 else np.einsum('tij,tj->ti',rot,point)

def bvh(file):
    """100STYLE. Le colonne di Eulero sono intrinseche nell'ordine indicato dal BVH."""
    hierarchy,rows=file.read_text().split('MOTION',1)
    rows=rows.strip().split('\n')
    fps=round(1/float(rows[1].split(':')[1]))
    data=np.fromstring(' '.join(rows[2:]),sep=' ').reshape((int(rows[0].split(':')[1]),-1))
    pos,axes,stack={}, {}, []
    column=0
    for row in hierarchy.splitlines():
        a=row.split()
        if not a:continue
        cmd=a[0]
        if cmd in ('ROOT','JOINT','End'):
            stack.append(a[1] if cmd!='End' else stack[-1]+'End')
        elif cmd=='}':stack.pop()
        elif cmd=='OFFSET':base=np.array([float(x) for x in a[1:]])
        elif cmd=='CHANNELS':
            n=int(a[1])
            seq=''.join(x[0]for x in a[-3:])
            R=Rotation.from_euler(seq,data[:,column+n-3:column+n],degrees=True).as_matrix()
            k=stack[-1]
            if len(stack)==1:pos[k]=data[:,:3];axes[k]=R
            else:
                p=stack[-2]
                pos[k]=pos[p]+xyz(axes[p],base)
                axes[k]=axes[p]@R
            column+=n
    assert column==data.shape[1]
    pos['Gaze']=pos['Head']+axes['Head'][:,:,2]*15
    named=[s+k for k in ('Shoulder','Elbow','Wrist','Hip','Knee','Ankle','Toe')for s in ('Right','Left')]
    points=np.stack([pos[k] for k in ['Hips','Chest4','Head','Gaze']+named],axis=1)*.01
    points[:,1]=points[:,4:6].mean(axis=1)
    return points,fps

def acclaim(file):
    """CMU. Rotazioni espresse nel riferimento locale definito da ogni osso ASF."""
    asf=file.with_name(file.stem.split('_')[0]+'.asf').read_text()
    cm=.0254/float(re.search(r'length\s+([\d.]+)',asf)[1])
    defs,hier=asf.split(':bonedata')[1].split(':hierarchy')
    definitions={}
    for block in re.findall(r'begin\s+(.*?)\s+end',defs,re.S):
        d={a[0]:a[1:] for a in map(str.split,block.splitlines())if a}
        definitions[d['name'][0]]=d
    dofs={}
    for row in file.read_text().splitlines():
        a=row.split()
        if not a or not a[0].isalpha():continue
        dofs.setdefault(a[0],[]).append([float(x) for x in a[1:]])
    root=np.array(dofs['root'])
    axes={'root':Rotation.from_euler('xyz',root[:,3:],degrees=True).as_matrix()}
    pos={'root':root[:,:3]*cm}
    for row in hier.strip().splitlines()[1:-1]:
        if not row.strip(): continue
        parent,*children=row.split()
        for k in children:
            d=definitions[k]
            axis=Rotation.from_euler('xyz',list(map(float,d['axis'][:3])),degrees=True).as_matrix()
            delta=np.zeros((len(root),3))
            for j,axisname in enumerate(d.get('dof',[])):
                delta[:,'xyz'.index(axisname[1])]=np.asarray(dofs[k])[:,j]
            R=Rotation.from_euler('xyz',delta,degrees=True).as_matrix()
            axes[k]=axes[parent]@axis@R@axis.T
            position=np.array(list(map(float,d['direction'])))*float(d['length'][0])*cm
            pos[k]=pos[parent]+xyz(axes[k],position)
    pos['face']=pos['upperneck']*.42+pos['head']*.58
    pos['view']=pos['face']+axes['head'][:,:,2]*.15
    named=[s+k for k in ('clavicle','humerus','radius','hipjoint','femur','tibia','foot')for s in 'rl']
    points=np.stack([pos[k]for k in ['root','thorax','face','view']+named],axis=1)
    points[:,1]=points[:,4:6].mean(axis=1)
    return points,120

def with_y(v,h):
    v[:,1]=h
    return v

def heading(x,sigma=4):
    span=unit(x[:,11]-x[:,10])*.71+unit(x[:,5]-x[:,4])*.29
    yaw=np.unwrap(np.arctan2(-span[:,2],span[:,0]))
    return gaussian_filter1d(yaw,sigma)

def local_points(x,yaw):
    c,s=np.cos(yaw[:,None]),np.sin(yaw[:,None])
    result=x.copy()
    result[:,:,0]=x[:,:,0]*c-x[:,:,2]*s
    result[:,:,2]=x[:,:,2]*c+x[:,:,0]*s
    return result

def retarget(points,fps,mode,face_yaw=None):
    x=points.astype(np.float64).copy()
    pelvis=x[:,10:12].mean(axis=1)
    x[:,0]=pelvis
    bones=np.median(length(x[:,12]-x[:,10])+length(x[:,14]-x[:,12]))
    scaling=.835/bones
    x*=scaling
    origin=x[:,0].copy()
    ground=np.percentile(x[:,16:,1],1.1)
    # Restituisce la rotazione ai fianchi, evita di trasferire le curve della pista al controller.
    if face_yaw is None:face_yaw=heading(x,.19*fps)
    x=local_points(x-origin[:,None,:],face_yaw)
    left=unit(x[:,11]-x[:,10])
    p=np.zeros_like(x)
    p[:,1]=unit(x[:,1])*.458
    p[:,2]=p[:,1]+unit(x[:,2]-x[:,1])*.216
    gaze=unit(x[:,3]-x[:,2])
    # Calibrazione delle basi locali del capo. Kenney usa un asse FBX diverso
    # in ogni take. In 100STYLE la posa neutra guarda 22 gradi verso il basso.
    if mode in ('ken','style'):
        yaw=np.unwrap(np.arctan2(gaze[:,0],gaze[:,2]))
        pitch=np.arcsin(np.clip(gaze[:,1],-1,1))
        if mode=='ken':yaw-=np.median(yaw[:max(1,fps//5)])
        if mode=='style':pitch=np.minimum(1.45,pitch+.339)
        gaze=np.stack((np.sin(yaw)*np.cos(pitch),np.sin(pitch),np.cos(yaw)*np.cos(pitch)),axis=1)
    p[:,3]=p[:,2]+gaze*.147
    p[:,5]=p[:,1]+unit(x[:,5]-x[:,4])*.191
    p[:,4]=p[:,1]*2-p[:,5]
    p[:,10]=-left*.095
    p[:,11]=left*.095
    for k,parent,size in [(6,4,.299),(8,6,.266),(12,10,.417),(14,12,.418),(16,14,.181)]:
        p[:,k:k+2]=p[:,parent:parent+2]+unit(x[:,k:k+2]-x[:,parent:parent+2])*size
    # Corrige le diverse proporzioni di gamba, caviglia e punta della scarpa.
    projected=np.minimum(p[:,14:16,1].min(axis=1)-.081,p[:,16:18,1].min(axis=1)-.027)
    native=np.minimum(x[:,14:16,1].min(axis=1)-.081,x[:,16:18,1].min(axis=1)-.027)
    clearance=origin[:,1]+native-ground
    clearance-=np.percentile(clearance,12)
    p[:,0,1]=-projected+clearance
    smooth=gaussian_filter1d(origin,max(1,fps*.28),axis=0)
    sway=local_points((origin-smooth)[:,None],face_yaw)[:,0]
    p[:,0,0]=np.clip(sway[:,0],-.135,.135)
    p[:,0,2]=np.clip(sway[:,2],-.12,.12)
    p[:,0,1]=np.clip(gaussian_filter1d(p[:,0,1],max(.51,fps*.016)),.11,1.71)
    return p,origin,face_yaw
