"""Doppiaggio sintetico di fantasia, senza clonazione vocale.
Richiede l'ambiente offline di scripts/battute.py. Eseguire dalla radice del repository.
"""
from pathlib import Path
import subprocess,sys,os,struct,json,hashlib
import numpy as np
import onnxruntime as ort
from piper_tts import PiperVoice,SynthesisConfig
ort.disable_telemetry_events()
p=Path(sys.argv[1])
ref=json.loads(Path('assets/suono/battute.json').read_text())
def digest(f):
 return hashlib.sha256(f.read_bytes()).hexdigest()
assert digest(p)==ref['sha256_modello'] and digest(Path(str(p)+'.json'))==ref['sha256_config']
voice=PiperVoice.load(str(p))
frasi=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {BOSCAIOLI} from './src/boscaioli/Nomi.js';console.log(JSON.stringify(BOSCAIOLI))"]))
ff=[os.environ.get('FFMPEG','ffmpeg'),'-loglevel','error','-nostdin']
hz=16000
rng=np.random.default_rng(832)
def filtro(a,h,fx):
 b=subprocess.check_output(ff+['-f','f32le','-ar',str(h),'-ac','1','-i','-','-af',fx,'-f','f32le','-ar',str(hz),'-ac','1','-'],input=a.astype('<f4').tobytes())
 return np.frombuffer(b,dtype='<f4')
def abbaia(i):
 out=np.zeros(int(hz*1.26))
 for k in range([2,3,1,2][i]):
  t0=int(k*.365*hz);n=int(hz*(.721 if i==2 else .335))
  t=np.arange(n)/hz;u=t/t[-1]
  f=224+35*k+92*np.sin(np.pi*(u+.12))
  if i!=2:f+=92*np.exp(-((u-.1)/.15)**2)-105*u
  x=np.cumsum(f+rng.normal(0,13,n))*2*np.pi/hz
  amp=(1-np.exp(-u*32))*np.power(1-u,1.71)
  o=np.tanh(2.4*np.sin(x)+.91*np.sin(2*x)+.26*np.sin(x*.5)+rng.normal(0,.21,n))
  out[t0:t0+n]+=amp*o
 return filtro(out,hz,'highpass=f=115,lowpass=f=3790')
def take(id,i,frase,tono):
 if id=='cassano':a=abbaia(i)
 else:
  ss=voice.synthesize(frase,SynthesisConfig(noise_scale=.45,noise_w_scale=.39,length_scale=.924+.061*(i%2),sentence_silence=.09))
  y=np.concatenate([s.audio_float_array for s in ss])
  hot=np.where(np.abs(y)>.0065)[0]
  y=y[max(0,hot[0]-1590):hot[-1]+1920]
  z=filtro(y,voice.config.sample_rate,f'highpass=f=76,lowpass=f=7300,atempo={1/tono:.5f}')
  dur=int(len(z)/tono)
  t=np.arange(dur)/hz
  df=np.cumsum(tono+.0075*np.sin(17*t)+.008*np.sin(6*t+.6))
  a=np.interp(df*(len(z)-1)/df[-1],np.arange(len(z)),z)
  a=np.tanh(a*1.97)
  if id=='npc4' and i==0:a=filtro(a,hz,'highpass=f=285,lowpass=f=3160')+.005*rng.normal(size=len(a))
 a=np.pad(a,(0,round(hz*.14)))
 a[:240]*=np.linspace(0,1,240)
 a[-2600:]*=np.linspace(1,0,2600)
 a*=min(.124/np.sqrt(np.mean(a*a)),.935/np.abs(a).max())
 if os.environ.get('ASCOLTO'):subprocess.run(ff+['-f','f32le','-ar',str(hz),'-ac','1','-i','-','-y',str(Path(os.environ['ASCOLTO'])/(id+str(i)+'.wav'))],input=a.astype('<f4').tobytes(),check=True)
 wav=subprocess.check_output(ff+['-f','f32le','-ar',str(hz),'-ac','1','-i','-','-acodec','adpcm_ima_wav','-block_size','512','-f','wav','-'],input=a.astype('<f4').tobytes())
 return len(a),wav[wav.index(b'data')+8:]
toni=[.786,1.043,.754,.89,.94,.807,.682,.954,1,1.081,.916,.786,.861,.908,.976,.858,.831,.719,.799,.704,.761]
data=bytearray();indice={}
for spec,tono in zip(frasi,toni,strict=True):
 id=spec['id']
 print(id,flush=True)
 for i,f in enumerate(spec['frasi']):
  n,w=take(id,i,f,tono)
  indice[id+str(i)]=[[len(data),n]]
  data.extend(w)
header=json.dumps([hz,512,indice],separators=(',',':')).encode()
file=Path('assets/boscaioli/voci.bin')
file.write_bytes(b'IMA1'+struct.pack('<I',len(header))+header+data)
print(len(indice),file.stat().st_size)

