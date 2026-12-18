"""Doppiaggio originale da generare facoltativamente fuori dal browser.
Python 3.13, piper-tts 1.9.2, numpy e FFmpeg.
Indicare il file it_IT-paola-medium.onnx, con la sua configurazione a fianco.
Nessun modello vocale o interprete Python è richiesto dal gioco.
"""
import hashlib
import json
import os
from pathlib import Path
import struct
import subprocess
import sys

import numpy as np
import onnxruntime as ort
from piper_tts import PiperVoice, SynthesisConfig

ort.disable_telemetry_events()
base = Path("assets/suono")
modello = Path(sys.argv[1])
config = Path(str(modello) + '.json')
def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

if digest(modello) != "f9b8658aa8c01f8280aa88488f6e7643a639b6225a81514c40440a01f6364a20":
    raise ValueError("Modello diverso dalla voce di riferimento")
if digest(config) != "10e46e8534dd2d4051f1534ba6542f189f854454acea44a6d45ff464a83260fa":
    raise ValueError("Configurazione della voce di riferimento non trovata")
voce = PiperVoice.load(str(modello))
rng = np.random.default_rng(7241)
battute = {
    # Testo, rapporto di altezza iniziale e finale, durata, prima riflessione, subarmonica
    'specchio': ('Ti sei vestito proprio come me.', .84, .54, 2.93, .051, .23),
    'campanaro': ('Son già le sei. Da trent’anni.', .75, .494, 3.21, .182, .32),
    'merenda': ('Il conto lo segno a te, vero?', .77, .584, 2.98, .075, .26),
    'edicola': ('Edizione straordinaria. Sei rimasto solo!', 1.03, .752, 3.42, .064, .14),
    'nebbia': ('La strada è sempre la stessa. O forse no?', .906, .563, 3.49, .114, .21),
    'chiamata': ('Stefanino! Vieni qui. È pronto.', 1.016, .91, 3.37, .094, .067),
    'chiamata2': ('Oh, Stefano. Ti s’è lasciato aperto.', .88, .81, 3.42, .123, .15),
    'chiamata3': ('Stefanino? Ma dove sei finito?', .991, .811, 2.84, .077, .038),
    'radio1': ('Qui Luco. Non scendete sotto la piazza.', .831, .739, 3.63, .084, .051),
    'radio2': ('Pronto? La porta è aperta. Non sono stata io.', .978, .737, 4.42, .137, .048),
    'radio3': ('Le campane. Le sentite anche voi?', .842, .712, 3.87, .075, .07),
}
ff = [os.environ.get("FFMPEG", "ffmpeg"), "-loglevel", "error", "-nostdin"]
hz, block = 24000, 512
pcm = ["-f", "f32le", "-ar", str(hz), "-ac", "1"]

def filtro(a, hz_in, fx):
    b = subprocess.check_output(ff + ["-f", "f32le", "-ar", str(hz_in), "-ac", "1",
                                  "-i", "-", "-af", fx] + pcm + ["-"], input=a.astype("<f4").tobytes())
    return np.frombuffer(b, dtype="<f4")

def take(key, spec):
    testo, tono, fine, durata, eco, fondo = spec
    seg = voce.synthesize(testo, SynthesisConfig(noise_scale=.46, noise_w_scale=.28, length_scale=1., sentence_silence=.11))
    a = np.concatenate([q.audio_float_array for q in seg])
    # Si toglie il silenzio prima di rimodellare il tempo delle sillabe.
    hot = np.where(np.abs(a) > .007)[0]
    a = a[max(0,hot[0]-2990):hot[-1]+1900]
    sr = voce.config.sample_rate
    n = round(durata*hz)
    tempo = np.arange(n)/hz
    u = np.clip((tempo/durata-.26)/.74,0,1)
    cambio = u*u*(3-2*u)
    passo = tono+(fine-tono)*cambio + .013*np.sin(tempo*14.7)*u
    idx = np.cumsum(passo)
    d = len(a)*hz/(sr*idx[-1])
    a = filtro(a,sr,f"highpass=f=65,lowpass=f=8300,atempo={d}")
    idx *= (len(a)-1)/idx[-1]
    b = np.interp(idx,np.arange(len(a)),a)
    basso = np.interp(np.cumsum(.769*passo),np.arange(len(a)),a)
    doppio = np.interp(idx*(1+.0048*np.cos(7.3*tempo)),np.arange(len(a)),a)
    v = b + fondo*basso*cambio + fondo*(.61+.9*cambio)*doppio
    if key.startswith('radio'):
        a = filtro(v,hz,'highpass=f=357,lowpass=f=2960')
        segnale = .68+.18*np.sin(tempo*71.2)+.17*np.cos(tempo*24.7)
        disturbo = .44+.56*np.tanh(np.sin(tempo*4.7+.87)*6.)
        v = np.tanh(a*5.64)*.61*segnale*(.72+.25*disturbo)+.024*rng.normal(size=n)*(.44+.58*disturbo)
    else:
        v = np.tanh(v*(1.46+cambio*.92))*(1.-.147*cambio)
    v = np.pad(v,(0,round(.248*hz)))
    for j in [1,2,3]:
        p = int(hz*j*eco)
        v[p:] += v[:-p]*(.199**j)
    v[:336] *= np.linspace(0,1,336)
    v[-3360:] *= np.linspace(1,0,3360)
    v *= min(.102/np.sqrt(np.mean(v*v)),.94/np.abs(v).max())
    wav = subprocess.check_output(ff + pcm + ["-i","-","-acodec","adpcm_ima_wav",
                                  "-block_size",str(block),"-f","wav","-"],input=v.astype("<f4").tobytes())
    if os.environ.get("ASCOLTO"):
        subprocess.run(ff+pcm+["-i","-","-y",str(Path(os.environ["ASCOLTO"])/(key+".wav"))],
                       input=v.astype("<f4").tobytes(),check=True)
    return len(v),wav[wav.index(b"data")+8:]

dati = bytearray()
indice = {}
for k,v in battute.items():
    size, chunk = take(k,v)
    indice[k] = [[len(dati),size]]
    dati.extend(chunk)
    print(k,len(chunk))
header = json.dumps([hz,block,indice],separators=(',',':')).encode()
file = base/'battute.bin'
file.write_bytes(b'IMA1'+struct.pack('<I',len(header))+header+dati)
meta = dict(sintesi='Piper 1.9.2 offline',modello=modello.name,
            origine='https://huggingface.co/rhasspy/piper-voices/tree/main/it/it_IT/paola/medium',
            scheda='https://huggingface.co/rhasspy/piper-voices/blob/main/it/it_IT/paola/medium/MODEL_CARD',
            licenza_dataset='CC0',licenza_repository_modello='MIT',
            sha256_modello=digest(modello), sha256_config=digest(config),
            sha256_banca=digest(file),testi={k:v[0] for k,v in battute.items()})
(base/'battute.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
