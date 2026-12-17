import { randomBytes, randomInt } from 'node:crypto';
import {
  PROTOCOLLO,
  CODICI,
  ROOM_RE,
  POSTI,
  HZ,
  parametri,
  divisa,
  normalizza,
  iniziali,
  testo,
  EMOTE,
  DUE,
  PING,
} from '../src/online/Protocollo.js';
const nonce = () => randomBytes(32).toString('base64url');
const seed = () => randomInt(0x100000000);
const codice = (prefix) =>
  prefix + Array.from({ length: 6 - prefix.length }, () => CODICI[randomInt(CODICI.length)]).join('');
const bool = (b) => typeof b === 'boolean';
const option = (v, max) => Number.isInteger(v) && v >= 0 && v < max;
export const send = (peer, type, fields = {}) => peer?.send({ ...fields, t: type });
function errore(peer, error) {
  send(peer, 'error', { error });
  return false;
}
export class Stanza {
  constructor(hub, code, settings) {
    this.hub = hub;
    this.code = code;
    this.settings = parametri(iniziali, settings);
    this.players = new Map();
    this.blocked = new Set();
    this.waiting = new Set();
    this.phase = 'lobby';
    this.round = 0;
    this.leader = 0;
    this.serial = 0;
    this.seed = seed();
    this.eid = 0;
    this.changed = true;
    this.clock = 0;
    this.lastSync = 0;
    this.until = 0;
    this.emptyAt = 0;
    this.votes = new Set();
    this.history = [];
    this.startedAt = 0;
  }
  get online() {
    return [...this.players.values()].filter((p) => p.peer);
  }
  view() {
    const list = Array.from(this.players.values(), (p) => ({
      id: p.id,
      slot: p.slot,
      profile: p.profile,
      ping: p.peer?.ping ?? null,
      online: !!p.peer,
      ready: p.ready,
      loaded: p.loaded,
      emote: p.emote,
      profileLevel: p.profileLevel,
      mic: !!p.mic,
      listen: !!p.listen,
      opus: !!p.opus,
      expires: p.peer ? 0 : p.until,
    })).sort((a, b) => a.slot - b.slot);
    return {
      code: this.code,
      phase: this.phase,
      leader: this.leader,
      round: this.round,
      settings: this.settings,
      players: list,
      until: this.until,
      seed: this.seed,
      now: this.hub.now(),
      votes: this.votes.size,
      majority: this.majority,
      choice:
        this.phase === 'over' ? list.map((p) => [p.id, this.players.get(p.id).choice || '']) : undefined,
      ...(this.final || this.game?.summary()),
    };
  }
  publish(message, omit = null) {
    for (const p of this.players.values()) if (p.peer && p !== omit) p.peer.send(message);
  }
  event(kind, d = {}, omit) {
    const msg = { t: 'event', id: ++this.eid, at: this.hub.now(), kind, d };
    this.publish(msg, omit);
    if (kind === 'chat') {
      this.history.push(msg);
      if (this.history.length > 28) this.history.shift();
    }
    return msg.id;
  }
  sync() {
    this.changed = false;
    this.lastSync = this.hub.now();
    const view = this.view();
    this.publish({ t: 'room', ...view });
    if (this.waiting.size) {
      const next = this.preview(view),
        key = JSON.stringify(next);
      if (this.lastPreview === key) return;
      this.lastPreview = key;
      for (const p of this.waiting) if (!(p.queued > 65536)) p.send(next);
    }
  }
  // Chi attende ha solo il riepilogo dell'invito. Non è seduto, non
  // riceve chat, audio, profili completi, inventari o coordinate.
  preview({ code, phase, settings, players, wave, elapsed, boss, level }) {
    return {
      t: 'preview',
      code,
      phase,
      settings,
      wave,
      elapsed,
      boss,
      level,
      players: players.map((p) => ({ name: p.profile.name, online: p.online })),
    };
  }
  // Un alias di stanza rende distinguibili anche otto profili appena creati.
  // Resta assegnato durante la riserva e non sovrascrive il salvataggio locale.
  uniform(raw, self) {
    const result = divisa(raw),
      base = result.name;
    const canonical = (name) => name.normalize('NFKC').toLocaleLowerCase('it').trim();
    const used = new Set(
      [...this.players.values()].filter((p) => p !== self).map((p) => canonical(p.profile.name)),
    );
    for (let i = 2; used.has(canonical(result.name)); i++) {
      const suffix = ' #' + i;
      result.name = testo(base, 20 - suffix.length).trimEnd() + suffix;
    }
    return result;
  }
  admit(peer, m, resume = false) {
    const now = this.hub.now();
    if (this.blocked.has(peer.device)) return errore(peer, 'kicked');
    let player;
    if (!resume && [...this.players.values()].some((p) => p.device != null && p.device === peer.device))
      return errore(peer, 'reserved');
    if (!resume && this.game?.retiredDevices?.has(peer.device)) return errore(peer, 'abandoned');
    if (!resume && this.phase === 'over') return errore(peer, 'finished');
    if (resume) {
      player = [...this.players.values()].find((p) => p.token === m.token);
      if (!player || (!player.peer && now > player.until)) return errore(peer, 'seat');
      if (player.peer) {
        const old = player.peer;
        old.player = null;
        old.close(4012, 'conflict');
      }
    } else {
      if (this.settings.locked) return errore(peer, 'closed');
      if (this.phase === 'countdown') return errore(peer, 'countdown');
      if (this.phase !== 'lobby' && !this.settings.late) return errore(peer, 'started');
      if (this.players.size >= this.settings.max) return errore(peer, 'full');
      const used = new Set([...this.players.values()].map((p) => p.slot));
      let slot = 0;
      while (used.has(slot)) slot++;
      const id = ++this.serial;
      player = {
        id,
        room: this,
        slot,
        profile: this.uniform(m.profile),
        profileLevel: option(m.level, 10000) ? m.level : 0,
        device: peer.device,
        token: nonce(),
        preset: option(m.preset, 3) ? m.preset : 0,
        ready: false,
        loaded: false,
        joined: now,
        emote: null,
        sinceChat: 0,
        sinceEmote: 0,
        sincePing: 0,
      };
      this.players.set(id, player);
    }
    this.hub.unwatch(peer);
    player.peer = peer;
    if (resume) player.device = peer.device;
    peer.player = player;
    player.until = 0;
    player.mic = player.listen = player.opus = false;
    player.muted = new Set();
    player.loaded = this.phase === 'lobby';
    this.votes.delete(player.id);
    player.lastCmd = 0;
    this.emptyAt = 0;
    if (!this.leader || !this.players.get(this.leader)?.peer) this.leader = player.id;
    if (this.game) this.game.enter(player, resume);
    send(peer, 'seat', {
      id: player.id,
      token: player.token,
      room: this.view(),
      history: this.history,
      resume,
    });
    this.game?.snapshot(player, true);
    this.event(resume ? 'back' : 'joined', { id: player.id, name: player.profile.name }, player);
    this.sync();
    return true;
  }
  remove(p, reason = 'lost') {
    if (!p || !this.players.has(p.id)) return;
    const now = this.hub.now(),
      temp = reason === 'lost';
    if (reason === 'kick') this.blocked.add(p.device);
    if (p.peer) {
      const old = p.peer;
      p.peer = null;
      old.player = null;
      if (reason === 'kick') old.close(4013, 'kicked');
      else if (reason === 'leave') send(old, 'left');
    }
    p.mic = p.listen = p.ready = p.loaded = false;
    p.muted?.clear();
    this.stopEmote(p);
    this.votes.delete(p.id);
    if (this.votes.size) this.countVotes();
    if (temp) p.until = now + this.hub.hold;
    else this.players.delete(p.id);
    this.game?.exit(p, temp);
    if (this.leader === p.id) this.leader = this.online.find((q) => !q.peer.fake)?.id || 0;
    if (!this.online.some((q) => !q.peer.fake) && reason !== 'timeout') {
      this.emptyAt = now;
      // Un'interruzione comune congela la stanza. Finché rimangono solo
      // posti riservati, conserva quelli ancora validi per l'intero abbandono.
      if (temp)
        for (const q of this.players.values()) {
          if (!q.peer && q.until > now) q.until = now + this.hub.abandoned;
        }
    }
    if (this.phase === 'countdown') this.lobby();
    this.event(temp ? 'lost' : 'left', { id: p.id, name: p.profile.name });
    this.sync();
  }
  release() {
    this.game?.dispose();
    this.game = null;
    for (const p of this.players.values()) {
      p.actor = p.state = p.invite = p.emote = null;
    }
  }
  lobby() {
    this.release();
    this.final = null;
    this.phase = 'lobby';
    this.clock = this.until = 0;
    this.votes.clear();
    this.changed = true;
    for (const p of this.players.values()) {
      p.ready = false;
      p.loaded = !!p.peer;
      p.choice = '';
    }
  }
  begin() {
    const last = this.seed;
    this.round++;
    do {
      this.seed = seed();
    } while (last === this.seed);
    this.phase = 'countdown';
    this.until = 0;
    this.deadline = this.hub.now() + 28000;
    this.clock = 0;
    this.votes.clear();
    this.changed = true;
    for (const p of this.players.values()) {
      p.loaded = false;
      p.emote = null;
      p.invite = null;
    }
  }
  loaded(p) {
    if (p.loaded) return;
    p.loaded = true;
    this.changed = true;
    if (this.phase === 'countdown' && [...this.players.values()].every((a) => a.loaded && a.peer)) {
      this.until = this.hub.now() + 5000;
      this.sync();
    } else if (this.game) {
      this.game.loaded?.(p);
      this.game.snapshot(p, true);
    }
  }
  get majority() {
    return Math.floor(this.online.filter((q) => q.loaded && !q.peer.fake).length / 2) + 1;
  }
  vote(p) {
    if (
      !p.loaded ||
      p.peer.fake ||
      (this.phase !== 'intro' &&
        !(this.phase === 'play' && ['rest', 'warning'].includes(this.game?.state?.phase)))
    )
      return;
    this.votes.add(p.id);
    this.changed = true;
    this.countVotes();
  }
  countVotes() {
    if (this.votes.size >= this.majority) {
      if (this.phase === 'intro') this.until = this.hub.now();
      else this.game.skipRest();
      this.votes.clear();
    }
  }
  logica() {
    const now = this.hub.now();
    for (const p of this.players.values()) {
      if (!p.peer && now >= p.until) this.remove(p, 'timeout');
      if (p.emote && p.emote.until <= now) {
        p.emote = null;
        this.changed = true;
      }
    }
    if (!this.online.some((q) => !q.peer.fake)) {
      if (![...this.players.values()].some((q) => !q.peer?.fake) || now - this.emptyAt > this.hub.abandoned)
        this.hub.expire(this);
      return;
    }
    if (this.phase === 'countdown') {
      if (this.hub.auto && !this.until)
        for (const q of this.online) if (q.peer.fake && !q.loaded) this.loaded(q);
      if (this.until && now >= this.until) {
        this.game = this.hub.game(this);
        this.phase = 'intro';
        this.until = this.hub.now() + 5700;
        this.changed = true;
        this.sync();
        for (const p of this.online) this.game.snapshot(p, true);
      } else if (!this.until && now > this.deadline) {
        this.lobby();
        this.publish({ t: 'error', error: 'load' });
      }
    }
    if (this.phase === 'intro' && now >= this.until) {
      this.votes.clear();
      this.phase = 'play';
      this.startedAt = now;
      this.until = 0;
      this.game.start();
      this.sync();
    }
    if (this.phase === 'play') {
      this.clock++;
      if (this.hub.auto) for (const q of this.online) if (q.peer.fake) this.hub.auto(q, this.clock);
      this.game.tick(1 / HZ);
      if (this.phase === 'over') {
        // Classifica, premi e prenotazioni bastano per rientrare sul risultato.
        // Lascia subito il posto a una nuova simulazione, anche se il gruppo
        // resta sulla classifica o apre il guardaroba.
        this.final = this.game.summary();
        this.release();
      }
    }
    if (this.changed || now - this.lastSync > (this.phase === 'play' ? 4500 : 2000)) this.sync();
  }

  stopEmote(p) {
    const e = p.emote;
    p.invite = null;
    p.emote = null;
    if (!e) return;
    this.changed = true;
    if (!e.group) return;
    const remaining = e.group.filter((id) => id !== p.id),
      continuePhoto = e.code === 22 && e.group[0] !== p.id && remaining.length > 1;
    for (const id of remaining) {
      const q = this.players.get(id);
      if (q?.emote?.group !== e.group) continue;
      if (continuePhoto) {
        q.emote.group = remaining;
        if (q.id === remaining[0] && q.invite) q.invite.accepted = remaining;
      } else {
        q.emote = null;
        q.invite = null;
      }
    }
  }
  emote(p, m) {
    const now = this.hub.now(),
      code = m.index;
    if (
      !['play', 'lobby'].includes(this.phase) ||
      (this.game && (!p.actor?.active || p.actor.helping || p.actor.carry || p.actor.s.climbing))
    )
      return;
    if (now - p.sinceEmote < 650 || !option(code, EMOTE.length)) return;
    p.sinceEmote = now;
    this.stopEmote(p);
    if (code < DUE) {
      p.emote = { code, at: now + 95, until: now + (code === 10 || code === 6 ? 7180 : 3130) };
    } else {
      const others = this.online.filter(
        (q) =>
          q !== p &&
          (!this.game || q.actor?.active) &&
          (code === 22 || q.id === m.to) &&
          (!this.game || this.game.close(p, q, code === 22 ? 6 : 2.05)),
      );
      if (!others.length) return errore(p.peer, 'range');
      p.invite = {
        code,
        serial: now,
        until: now + 8400,
        accepted: [p.id],
        targets: others.map((o) => o.id),
      };
      for (const q of others) send(q.peer, 'invite', { id: p.id, index: code, serial: now });
    }
    this.changed = true;
  }
  accept(p, id, serial) {
    const now = this.hub.now(),
      host = this.players.get(id),
      i = host?.invite;
    if (
      !host?.peer ||
      !i ||
      serial !== i.serial ||
      !i.targets.includes(p.id) ||
      i.accepted.includes(p.id) ||
      now > i.until
    )
      return;
    if (this.game && (!p.actor?.active || !host.actor?.active || this.phase !== 'play')) return;
    if (this.game && !this.game.close(host, p, i.code === 22 ? 6 : 2.05)) return errore(p.peer, 'range');
    if (i.at && i.at < now) return;
    this.stopEmote(p);
    i.at ??= now + (i.code === 22 ? 2400 : 350);
    i.accepted.push(p.id);
    for (const id of i.accepted) {
      const a = this.players.get(id);
      if (a) a.emote = { code: i.code, at: i.at, until: i.at + 3900, group: i.accepted };
    }
    this.changed = true;
  }
  command(p, m) {
    const peer = p.peer,
      leader = p.id === this.leader,
      now = this.hub.now();
    if (['settings', 'start', 'kick'].includes(m.t) && !leader) return errore(peer, 'denied');
    switch (m.t) {
      case 'leave':
        this.remove(p, 'leave');
        break;
      case 'kick': {
        const a = this.players.get(m.id);
        if (!a || a === p) return errore(peer, 'invalid');
        this.remove(a, 'kick');
        break;
      }
      case 'profile':
        if (!['lobby', 'over'].includes(this.phase)) return errore(peer, 'locked');
        p.profile = this.uniform(m.profile, p);
        p.ready = false;
        this.changed = true;
        break;
      case 'ready':
        if (this.phase !== 'lobby' || !bool(m.value)) return;
        p.ready = m.value;
        this.changed = true;
        break;
      case 'settings': {
        const s = m.value;
        if (!s || typeof s !== 'object') return;
        if (s.max < this.players.size) return errore(peer, 'full');
        const value = this.phase === 'lobby' ? s : { locked: s.locked, late: s.late, max: s.max };
        this.settings = parametri(this.settings, value, this.players.size);
        this.changed = true;
        break;
      }
      case 'start':
        if (this.phase !== 'lobby') return errore(peer, 'locked');
        if ([...this.players.values()].some((q) => !q.peer || !q.ready)) return errore(peer, 'ready');
        this.begin();
        break;
      case 'loaded':
        if (m.round === this.round) this.loaded(p);
        break;
      case 'again':
      case 'lobby':
        if (this.phase !== 'over') return errore(peer, 'locked');
        p.choice = m.t;
        this.changed = true;
        if (!leader && this.online.filter((q) => q.choice === m.t).length <= this.online.length / 2) break;
        this.lobby();
        if (m.t === 'again' && this.online.length === this.players.size) this.begin();
        break;
      case 'vote':
        this.vote(p);
        break;
      case 'chat': {
        const line = testo(m.line, 190);
        if (!line || now - p.sinceChat < 450) return;
        p.sinceChat = now;
        this.event('chat', { id: p.id, slot: p.slot, name: p.profile.name, line });
        break;
      }
      case 'listen': {
        if (
          !bool(m.value) ||
          !bool(m.opus) ||
          !Array.isArray(m.muted) ||
          m.muted.length > POSTI ||
          !m.muted.every(Number.isSafeInteger)
        )
          return;
        p.listen = m.value;
        p.opus = m.opus;
        p.muted = new Set(m.muted.filter((id) => this.players.has(id) && id !== p.id));
        this.changed = true;
        break;
      }
      case 'mic':
        if (!bool(m.value)) return;
        p.mic = m.value;
        this.changed = true;
        break;
      case 'emote':
        this.emote(p, m);
        break;
      case 'accept':
        this.accept(p, m.id, m.serial);
        break;
      case 'decline': {
        const host = this.players.get(m.id),
          i = host?.invite;
        if (
          i &&
          m.serial === i.serial &&
          i.until >= now &&
          i.targets.includes(p.id) &&
          !i.accepted.includes(p.id)
        ) {
          i.targets = i.targets.filter((n) => n !== p.id);
          send(host.peer, 'declined', { id: p.id });
        }
        break;
      }
      case 'mark':
        if (this.phase !== 'play' || !option(m.kind, PING.length) || now - p.sincePing < 568) return;
        p.sincePing = now;
        this.game.mark(p, m.kind);
        break;
      case 'state':
        if (this.game && (!p.lastState || now - p.lastState >= 1300)) {
          p.lastState = now;
          if (m.repair === true) p.repair = true;
          this.game.snapshot(p, true);
        }
        this.changed = true;
        break;
      case 'input':
        if (this.phase === 'play' && m.round === this.round && p.loaded) this.game.input(p, m);
        break;
      case 'act':
        if (
          this.phase !== 'play' ||
          !p.loaded ||
          m.round !== this.round ||
          !Number.isSafeInteger(m.seq) ||
          m.seq <= p.lastCmd
        )
          return;
        p.lastCmd = m.seq;
        {
          const error = this.game.action(p, m);
          send(peer, 'receipt', { seq: m.seq, error: error || null });
        }
        break;
      default:
        errore(peer, 'invalid');
    }
  }
}
export class Stanze {
  constructor({
    game,
    now = Date.now,
    hold = 120000,
    abandoned = 240000,
    limit = 36,
    capacity = 10,
    prefix = '',
    debug = false,
  } = {}) {
    this.rooms = new Map();
    this.expired = new Map();
    this.now = now;
    this.hold = Math.max(90000, hold);
    this.abandoned = Math.max(this.hold, abandoned);
    if (typeof prefix !== 'string' || prefix.length > 1 || !CODICI.includes(prefix))
      throw Error('Prefisso stanza non valido');
    Object.assign(this, { limit, game, capacity, debug, prefix });
  }
  unwatch(peer) {
    if (!peer.watching) return;
    peer.watching.waiting.delete(peer);
    peer.watching = null;
  }
  expire(room) {
    this.rooms.delete(room.code);
    for (const p of room.waiting) {
      this.unwatch(p);
      errore(p, 'expired');
    }
    room.game?.dispose();
    if (this.expired.size >= 4096) this.expired.delete(this.expired.keys().next().value);
    this.expired.set(room.code, this.now() + 1800000);
  }
  message(peer, m) {
    if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string')
      return errore(peer, 'invalid');
    const now = this.now();
    if (m.t === 'echo') {
      if (!Number.isSafeInteger(m.ts)) return;
      return send(peer, 'pong', { ts: m.ts, now });
    }
    if (m.t === 'hi') {
      if (m.v !== PROTOCOLLO) {
        errore(peer, 'version');
        peer.close(4002, 'version');
        return;
      }
      peer.version = true;
      return send(peer, 'hello', { v: PROTOCOLLO, now, dev: this.debug });
    }
    if (!peer.version) return errore(peer, 'version');
    const p = peer.player;
    if (p?.peer === peer) {
      if (m.t === 'dev' && this.debug) return this.dev?.(p, m);
      if (m.t === 'start' || m.t === 'again') {
        const n = [...this.rooms.values()].filter(
          (a) => a !== p.room && a.phase !== 'lobby' && a.phase !== 'over',
        ).length;
        if (n >= this.capacity) return errore(peer, 'busy');
      }
      return p.room.command(p, m);
    }
    if (m.t === 'unwatch') return this.unwatch(peer);
    if (m.t === 'peek' || m.t === 'create') this.unwatch(peer);
    if (m.t === 'create') {
      if (this.rooms.size >= this.limit) return errore(peer, 'busy');
      let code;
      do {
        code = codice(this.prefix);
      } while (this.rooms.has(code) || this.expired.has(code));
      const room = new Stanza(this, code, m.settings);
      this.rooms.set(code, room);
      return room.admit(peer, m);
    }
    if (!['peek', 'join', 'resume'].includes(m.t)) return errore(peer, 'invalid');
    const code = normalizza(m.code);
    if (!ROOM_RE.test(code)) return errore(peer, 'code');
    const room = this.rooms.get(code);
    if (!room) return errore(peer, this.expired.has(code) ? 'expired' : 'missing');
    if (m.t === 'peek') {
      if (room.blocked.has(peer.device)) return errore(peer, 'kicked');
      if (m.watch === true) {
        room.waiting.add(peer);
        peer.watching = room;
        room.lastPreview = null;
      }
      peer.send(room.preview(room.view()));
      return;
    }
    return room.admit(peer, m, m.t === 'resume');
  }
  leave(peer) {
    this.unwatch(peer);
    const p = peer.player;
    if (p?.peer === peer) p.room.remove(p);
  }
  tick() {
    for (const room of this.rooms.values()) {
      try {
        room.logica();
      } catch (e) {
        console.error('Partita interrotta', e.stack?.slice(0, 910));
        room.publish({ t: 'error', error: 'reboot' });
        for (const p of room.online) {
          p.peer.player = null;
          p.peer.close(4015, 'reboot');
        }
        this.expire(room);
      }
    }
    if (this.expired.size && this.expired.values().next().value < this.now())
      this.expired.delete(this.expired.keys().next().value);
  }
}
