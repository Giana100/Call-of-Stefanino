"""Ricostruzione facoltativa della banca da una cartella con i file CC0
dell'inventario. Eseguire dalla radice del progetto con Python 3, NumPy e
FFmpeg. Il gioco e la build di produzione usano direttamente il binario.
"""
import hashlib
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
import numpy as np

HZ, BLOCK = 24000, 512
root = Path("assets/suono")
samples = Path(sys.argv[1])
ffmpeg = [os.environ.get("FFMPEG", "ffmpeg"), "-loglevel", "error", "-nostdin"]
pcm = ["-f", "f32le", "-ar", str(HZ), "-ac", "1"]
inventory = json.loads((root / "inventario.json").read_text())


def encode(row, name):
    path = samples / row["file"]
    if hashlib.sha256(path.read_bytes()).hexdigest() != row["sha256"]:
        raise ValueError(path)
    b = subprocess.check_output(ffmpeg + ["-i", str(path), "-af", "highpass=f=42"] + pcm + ["-"])
    a = np.frombuffer(b, dtype="<f4")
    idx = np.where(np.abs(a) > np.abs(a).max() * 0.017)[0]
    # Proteggi gli attacchi, limita il rumore di fondo e normalizza il livello
    # sul tratto di massima energia (36 ms), non sulla durata del silenzio.
    offset = max(0, idx[0] - int(HZ * .005))
    length = 1.87 if name in {"groan", "moan", "creak", "cough", "stalk", "release", "bell"} else 1.14
    a = a[offset:min(idx[-1] + HZ // 12, offset + int(length * HZ))].copy()
    size = min(864, len(a))
    power = np.cumsum(np.append(0., a * a))
    rms = np.sqrt((power[size:] - power[:-size]).max() / size)
    a *= min(.19 / rms, .99 / np.abs(a).max())
    fade = min(len(a) // 3, int(HZ * .063))
    a[:20] *= np.linspace(0, 1, 20)
    a[-fade:] *= np.linspace(1, 0, fade)
    wav = subprocess.check_output(ffmpeg + pcm + ["-i", "-", "-acodec", "adpcm_ima_wav",
                                  "-block_size", str(BLOCK), "-f", "wav", "-"], input=a.tobytes())
    data = wav[wav.index(b"data")+8:]
    assert len(data) % BLOCK == 0 and len(a) <= len(data) // BLOCK * ((BLOCK - 4) * 2 + 1)
    return len(a), data


bank, index = bytearray(), {}
for name, group in inventory["gruppi"].items():
    index[name] = []
    for row in group:
        size, data = encode(row, name)
        index[name].append([len(bank), size])
        bank.extend(data)
header = json.dumps([HZ, BLOCK, index], separators=(',', ':')).encode()
(root / 'luco.bin').write_bytes(b'IMA1' + struct.pack('<I', len(header)) + header + bank)
print(len(index), "famiglie,", sum(map(len, index.values())), "campioni,", len(bank), "byte")
