import { CAMPIONI, MONO, HEADER, nuovoFrame, comprimi, espandi } from './Segnale.js';
const configIn = { codec: 'opus', sampleRate: 48000, numberOfChannels: 1 };
const configOut = {
  codec: 'opus',
  sampleRate: MONO,
  numberOfChannels: 1,
  bitrate: 22000,
  opus: { format: 'opus', frameDuration: 20000 },
};
export async function supportaOpus() {
  try {
    if (
      !globalThis.AudioDecoder ||
      !globalThis.AudioEncoder ||
      !globalThis.AudioData ||
      !globalThis.EncodedAudioChunk
    )
      return false;
    const checks = await Promise.all([
      AudioEncoder.isConfigSupported(configOut),
      AudioDecoder.isConfigSupported(configIn),
    ]);
    return checks.every((r) => r.supported);
  } catch {
    return false;
  }
}
// Riduzione a mono a 16 kHz per pacchetti da 40 ms. Lo stato fra blocchi
// conserva il resto anche quando la scheda audio opera a 44.1 kHz.
export class Campionatore {
  constructor(rate) {
    this.rate = rate;
    this.samples = new Float32Array(640);
    this.i = 0;
    this.f = 0;
    this.sum = 0;
    this.weight = 0;
  }
  feed(input, send) {
    for (let j = 0; j < input.length; j++) {
      const n = input[j];
      const part = Math.min(16000, this.rate - this.f);
      this.sum += n * part;
      this.f += part;
      if (this.f >= this.rate) {
        this.samples[this.i++] = this.sum / this.rate;
        this.f = 16000 - part;
        this.sum = n * this.f;
        if (this.i === 640) {
          const buf = this.samples;
          this.samples = new Float32Array(640);
          this.i = 0;
          send(buf);
        }
      }
    }
  }
}
export async function cattura(ctx, stream, block) {
  const src = ctx.createMediaStreamSource(stream);
  let mic;
  if (ctx.audioWorklet && globalThis.AudioWorkletNode) {
    try {
      if (!ctx.lucoWorklet) {
        const source = `const Resample=${Campionatore.toString()};
          registerProcessor('luco-audio',class extends AudioWorkletProcessor{
            constructor(){super();this.r=new Resample(sampleRate);this.send=x=>this.port.postMessage(x,[x.buffer])}
            process(inputs){const data=inputs[0]?.[0];if(data)this.r.feed(data,this.send);return true}
          })`;
        const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
        try {
          await ctx.audioWorklet.addModule(url);
          ctx.lucoWorklet = true;
        } finally {
          URL.revokeObjectURL(url);
        }
      }
      mic = new AudioWorkletNode(ctx, 'luco-audio', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [1],
        channelCount: 1,
      });
      mic.port.onmessage = (event) => block(event.data);
    } catch {
      mic = null;
    }
  }
  if (!mic) {
    const r = new Campionatore(ctx.sampleRate);
    mic = ctx.createScriptProcessor(2048, 1, 1);
    mic.onaudioprocess = (event) => r.feed(event.inputBuffer.getChannelData(0), block);
  }
  const mute = ctx.createGain();
  mute.gain.value = 0;
  src.connect(mic).connect(mute).connect(ctx.destination);
  return () => {
    if (mic.port) {
      mic.port.onmessage = null;
      mic.port.close();
    } else mic.onaudioprocess = null;
    src.disconnect();
    mic.disconnect();
    mute.disconnect();
  };
}
export class Trasmettitore {
  constructor(send) {
    this.send = send;
    this.serial = 0;
    this.stamp = 0;
  }
  close() {
    if (this.encoder && this.encoder.state !== 'closed') this.encoder.close();
    this.encoder = null;
  }
  push(data, opus) {
    if (opus && !this.failed) {
      try {
        if (!this.encoder) {
          const enc = (this.encoder = new AudioEncoder({
            output: (chunk) => {
              if (this.encoder !== enc || chunk.byteLength > 384) return;
              const frame = nuovoFrame(++this.serial, true, chunk.byteLength);
              chunk.copyTo(frame.subarray(HEADER));
              this.send(frame);
            },
            error: () => {
              if (this.encoder === enc) {
                this.failed = true;
                this.close();
              }
            },
          }));
          enc.configure(configOut);
        }
        if (this.encoder.encodeQueueSize > 5) return;
        const sample = new AudioData({
          format: 'f32',
          sampleRate: MONO,
          numberOfFrames: CAMPIONI,
          numberOfChannels: 1,
          timestamp: this.stamp,
          data,
        });
        this.stamp += 40000;
        try {
          this.encoder.encode(sample);
        } finally {
          sample.close();
        }
        return;
      } catch {
        this.close();
        this.failed = true;
      }
    }
    if (this.encoder) this.close();
    this.send(comprimi(data, ++this.serial));
  }
}
export class Altoparlante {
  constructor(ctx, mix, onError) {
    this.ctx = ctx;
    this.volume = ctx.createGain();
    this.volume.gain.value = 0;
    this.volume.connect(mix);
    this.until = 0;
    this.next = 0;
    this.stamp = 0;
    this.sources = new Set();
    this.onError = onError;
    this.decoded = 0;
  }
  set(value) {
    if (value === this.gain) return;
    this.gain = value;
    this.volume.gain.setTargetAtTime(value, this.ctx.currentTime, 0.026);
  }
  schedule(samples, rate) {
    const { ctx } = this;
    const now = ctx.currentTime;
    if (ctx.state !== 'running' || this.next > now + 0.23 || samples.length > rate * 0.12 || this.closed)
      return;
    if (this.next < now + 0.006) this.next = now + 0.068;
    const b = ctx.createBuffer(1, samples.length, rate);
    b.copyToChannel(samples, 0);
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.connect(this.volume);
    this.sources.add(src);
    src.onended = () => {
      this.sources.delete(src);
      src.disconnect();
    };
    src.start(this.next);
    this.next += b.duration;
    this.decoded++;
    this.until = performance.now() + 290;
  }
  read(packet) {
    if (!packet[1]) {
      this.schedule(espandi(packet), MONO);
      return;
    }
    if (!this.decoder) {
      this.decoder = new AudioDecoder({
        output: (audio) => {
          try {
            if (audio.numberOfFrames > audio.sampleRate * 0.12) return;
            const samples = new Float32Array(audio.numberOfFrames);
            audio.copyTo(samples, { planeIndex: 0, format: 'f32-planar' });
            this.schedule(samples, audio.sampleRate);
          } finally {
            audio.close();
          }
        },
        error: () => {
          if (!this.closed) this.onError();
        },
      });
      this.decoder.configure(configIn);
    }
    if (this.decoder.decodeQueueSize > 8) return;
    this.decoder.decode(
      new EncodedAudioChunk({ type: 'key', timestamp: this.stamp, data: packet.subarray(HEADER) }),
    );
    this.stamp += 20000;
  }
  close() {
    this.closed = true;
    this.volume.disconnect();
    for (const s of this.sources) {
      s.stop();
      s.disconnect();
    }
    this.sources.clear();
    if (this.decoder && this.decoder.state !== 'closed') this.decoder.close();
    this.decoder = null;
  }
}
