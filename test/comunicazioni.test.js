import assert from 'node:assert/strict';
import test from 'node:test';
import { Ray } from 'three';
import { CAMPIONI, MONO, nuovoFrame, comprimi, espandi, valido } from '../src/online/Segnale.js';
import { Campionatore } from '../src/online/AudioRete.js';
import { volumeVicino } from '../src/online/Voce.js';
import { inoltraVoce } from '../net/Fonia.js';
import { squadra } from './supporto12.js';
test('Voce · ricampionamento, qualità e dimensioni di un frame indipendente', () => {
  for (const rate of [44100, 48000, 96000]) {
    let n = 0,
      energy = 0,
      noise = 0;
    const sample = new Campionatore(rate);
    const data = Float32Array.from(
      { length: rate },
      (_, i) => 0.4 * Math.sin((i * 2 * Math.PI * 550) / rate),
    );
    for (let start = 0; start < rate; start += 128)
      sample.feed(data.subarray(start, start + 128), (pcm) => {
        const buf = comprimi(pcm, n++);
        assert(valido(buf));
        assert(!valido(buf.slice(1)));
        assert(!valido(buf.slice(0, -1)));
        const out = espandi(buf);
        for (let i = 0; i < CAMPIONI; i++) {
          energy += pcm[i] ** 2;
          noise += (pcm[i] - out[i]) ** 2;
        }
      });
    assert.equal(n * CAMPIONI, MONO);
    assert(10 * Math.log10(energy / noise) > 21);
  }
});
test('Voce · il relay riscrive la sorgente e filtra adesioni, mute, codec e code lente', () => {
  const { list } = squadra(8);
  const source = list[0].player;
  const packet = Buffer.from(nuovoFrame(1, true, 54));
  packet.writeUInt32LE(984, 2);
  const listen = (id, value = true, opus = true, muted = []) =>
    list[id].write('listen', { value, opus, muted });
  for (let i = 0; i < 8; i++) listen(i);
  assert.equal(inoltraVoce(source, packet), 0);
  list[0].write('mic', { value: true });
  assert.equal(inoltraVoce(source, packet), 7);
  assert.equal(packet.readUInt32LE(2), source.id);
  const isolated = squadra(1).list[0];
  isolated.write('listen', { value: true, opus: true, muted: [] });
  isolated.buf = null;
  list[1].queued = 32100;
  listen(2, false);
  listen(3, true, false);
  listen(4, true, true, [source.id]);
  for (const p of list) p.buf = null;
  assert.equal(inoltraVoce(source, packet), 3);
  assert.deepEqual(
    list.map((p) => !!p.buf),
    [false, false, false, false, false, true, true, true],
  );
  assert.equal(inoltraVoce(source, Buffer.from(comprimi(new Float32Array(CAMPIONI), 2))), 4);
  assert.equal(isolated.buf, null);
  assert.equal(inoltraVoce(source, Buffer.alloc(4080)), 0);
});
test('Prossimità · attenuazione con distanza, muri e tombini', () => {
  const player = { x: 0, y: 0, eye: 1.6, z: 0, layer: 0 };
  const vol = (x, wall = false, layer = 0) =>
    volumeVicino({ raycast: () => wall }, new Ray(), player, { ...player, x, layer });
  assert.equal(vol(1), 1);
  assert(vol(16) < vol(6));
  assert(vol(5, true) < vol(5));
  assert(vol(5, true, 1) < vol(5, true));
  assert.equal(vol(43), 0);
});
test('Gesti · invito individuale non riutilizzabile, passo laterale annulla il gesto', () => {
  const {
    list: [a, b, c],
    step,
    send,
  } = squadra(3);
  a.write('emote', { index: 18, to: b.player.id });
  const invite = b.events.findLast((e) => e.t === 'invite');
  assert(invite);
  c.write('accept', { id: invite.id, serial: invite.serial });
  b.write('accept', { id: invite.id, serial: invite.serial - 1 });
  assert(!a.player.emote);
  assert(!c.player.emote);
  b.write('accept', { id: invite.id, serial: invite.serial });
  assert(a.player.emote);
  assert.deepEqual(a.player.emote, b.player.emote);
  send(1, {}, mask.left);
  step();
  assert(!a.player.emote && !b.player.emote);
});
import { mask } from '../src/online/Protocollo.js';
test('Gesti · selfie con otto consensi e uscita di un partecipante', () => {
  const { list, step } = squadra(8);
  list[0].write('emote', { index: 22 });
  for (const q of list.slice(1)) {
    const e = q.events.findLast((m) => m.t === 'invite');
    assert(e);
    q.write('accept', { id: e.id, serial: e.serial });
  }
  for (const q of list) assert.equal(q.player.emote.group.length, 8);
  step(90);
  list[4].write('emote', { index: 7 });
  assert.equal(list[0].player.emote.group.length, 7);
  assert.equal(list[4].player.emote.code, 7);
  step(120);
  for (const q of list) assert(!q.player.emote);
});
