"""Suoni di Luco · IMA mono. Usare Python 3.13, numpy, piper-tts e FFmpeg.
La voce per il colle può essere sostituita con un take autorizzato via --why FILE.
Nessun download o accesso al microfono durante la generazione o in partita.
"""
import argparse
import json
import os
from pathlib import Path
import struct
import subprocess
import numpy as np

p = argparse.ArgumentParser()
p.add_argument("--italiano", type=Path, required=True)
p.add_argument("--inglese", type=Path)
p.add_argument("--why", type=Path)
p.add_argument("--ascolto", type=Path)
args = p.parse_args()
if not args.inglese and not args.why:
    p.error("Specificare --inglese o --why")

import onnxruntime as ort
from piper_tts import PiperVoice, SynthesisConfig
ort.disable_telemetry_events()
rng = np.random.default_rng(13411)
pi = np.pi
rate, block = 24000, 512
ff = [os.environ.get("FFMPEG", "ffmpeg"), "-loglevel", "error", "-nostdin"]
pcm = ["-f", "f32le", "-ar", str(rate), "-ac", "1"]

def onda(secs):
    return np.arange(round(secs * rate))/rate

def limita(x):
    return np.minimum(1, np.maximum(0, x))

def legato(t, attack, release):
    return limita(t/attack) * limita((t[-1]-t)/release)

def fruscio(t, lunghezza):
    x = np.convolve(rng.normal(size=len(t)), np.hanning(lunghezza), "same")
    return x/np.sqrt((x*x).mean())

def aggiungi(dst, src, sec, level=1):
    first = int(round(rate * sec))
    n = min(len(dst)-first, len(src))
    if n > 0:
        dst[first:first+n] += src[:n]*level

def parla(modello, testo, tempo=1, tono=1):
    samples = modello.synthesize(testo, SynthesisConfig(noise_scale=.39, noise_w_scale=.26,
                                   length_scale=tempo, sentence_silence=.09))
    x = np.concatenate([v.audio_float_array for v in samples])
    v = np.where(abs(x) > .005)[0]
    x = x[max(0,v[0]-1400):v[-1]+1800]
    t = onda(len(x)/(modello.config.sample_rate * tono))
    y = np.interp(t*(modello.config.sample_rate*tono), np.arange(len(x)), x)
    y = np.tanh(y*2.43) * legato(t,.018,.06)
    return y/abs(y).max()

def tono(t, freq, release=2.1, onset=.008, rel=.11, f=0):
    return np.sin(2*pi*freq*t+f)*np.exp(-t*release)*legato(t,onset,rel)

it = PiperVoice.load(str(args.italiano))
out = {}
if args.why:
    x = subprocess.check_output(ff+["-i",str(args.why),"-t","6","-af",
                                  "highpass=f=65,lowpass=f=9400"]+pcm+["-"])
    why = np.frombuffer(x,dtype="<f4")
    if not len(why) or abs(why).max()<.01:
        raise ValueError("Take vuoto")
    why = why/abs(why).max()
else:
    en = PiperVoice.load(str(args.inglese))
    why = parla(en, "But why?", 1.21, .957)

# Una raffica di vento sul crinale prima della frase. Le due riflessioni
# sono incluse nello stesso buffer del parlato, per un unico trigger spaziale.
t = onda(len(why)/rate + 1.558)
vento = (.042*fruscio(t,128)+.013*fruscio(t,24)+.006*fruscio(t,12))
v = vento * legato(t,.39,.94) * (.78+.29*np.sin(t*3.8))
aggiungi(v,why,.545)
aggiungi(v,why,.709,.134)
aggiungi(v,why,.908,.064)
out["pinguino"] = v

for id, line, length, pitch in [
    ("dogana","Un fiorino!",1.10,.876),
    ("gamba","Il mio falegname.",.97,.895),
    ("cartello","Poteva rimanere offeso.",1.02,1.06),
    ("skate","Saluta Andonio!",.945,1.08),
    ("citofono","Sapevatelo!",1.03,.905),
]:
    a = parla(it,line,length,pitch)
    if id=="citofono":
        # Una capsula economica, seguita dallo scatto del relè.
        a = np.frombuffer(subprocess.check_output(ff+pcm+["-i","-","-af",
             "highpass=f=390,lowpass=f=3180,volume=2.4"]+pcm+["-"],input=a.astype("<f4").tobytes()),dtype="<f4")
        a = np.tanh(a*1.4)
        t = onda(len(a)/rate+1.27)
        v = .48*tono(t,822,5)+.25*tono(t,1646,6.7)
        aggiungi(v,tono(t,609,4)+.24*tono(t,1218,7),.255,.43)
        aggiungi(v,fruscio(t,9)*np.exp(-t*50),.708,.081)
        aggiungi(v,a,.788)
    else:
        v=np.pad(a,(480,4200))
        aggiungi(v,a,.081,.106)
    out[id]=v
# La pianola ha un solo tasto. Due corde appena scordate su uno stesso La.
t = onda(3.25)
v = fruscio(t,19)*.047*np.exp(-70*t)
for k,gain in enumerate([.49,.31,.142,.055,.039,.026,.01],1):
    for f in (219.81,220.17):
        v += gain*tono(t,f*k*(1+.00014*k*k),.99+.33*k,.0036,.45,f=k*.43)
out["piano"]=v
# Due trombe di traghetto ad aria. Attacco di ottone e coda riflessa su una collina.
t = onda(4.82)
v = np.zeros_like(t)
for f,start,duration in [(73.416,.07,1.89),(110,.19,1.73),(98,2.14,1.45),(65.42,2.18,1.457)]:
    q=onda(duration)
    osc = q-.014*np.exp(-q*14)+.0007*np.sin(q*4.2)+.000146*np.sin(q*32)
    s=legato(q,.207,.44)*(.027*fruscio(q,17)+sum(
         g*np.sin(2*pi*f*k*osc+.47*k) for k,g in enumerate([.37,.43,.32,.19,.09,.046,.025],1)))
    for delay,mul in [(0,.67),(.197,.18),(.421,.09),(.688,.045)]:
        aggiungi(v,s,start+delay,mul)
out["nave"]=np.tanh(v*1.52)
t=onda(.734)
out["gatto"]=(.23*fruscio(t,13)+.19*fruscio(t,39))*legato(t,.027,.18)*np.exp(-t*13)+legato(t,.044,.29)*np.sin(2*pi*(532*t+33*np.cos(10*t)))*np.exp(-3.9*t)*.18
t=onda(.85)
out["idromiele"]=sum(.3*tono(t,491*k,5*k) for k in [1,2,3])
for j in range(3):
    q=onda(.138)
    aggiungi(out["idromiele"],np.sin(2*pi*(q*(121+j*24)+320*q*q))*legato(q,.034,.069),.146+j*.163,.4)
index={}
data=bytearray()
for k, v in out.items():
    v=np.array(v,dtype=float)
    v-=np.mean(v)
    v*=min(.15/np.sqrt(np.mean(v*v)),.94/abs(v).max())
    buf=v.astype("<f4").tobytes()
    wav=subprocess.check_output(ff+pcm+["-i","-","-acodec","adpcm_ima_wav","-block_size",
                              str(block),"-f","wav","-"],input=buf)
    if args.ascolto:
        args.ascolto.mkdir(parents=True,exist_ok=True)
        subprocess.run(ff+pcm+["-i","-","-y",str(args.ascolto/(k+".wav"))],input=buf,check=True)
    index[k]=[[len(data),len(v)]]
    data.extend(wav[wav.index(b"data")+8:])
    print(k,round(len(v)/rate,3),round(float(np.sqrt(np.mean(v*v))),3))
header=json.dumps([rate,block,index],separators=(",",":")).encode()
Path("assets/suono/paese.bin").write_bytes(b'IMA1'+struct.pack('<I',len(header))+header+data)
