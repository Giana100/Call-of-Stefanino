// Pilota per le prove locali in tempo reale. Muove gli assi come il gamepad,
// orienta la visuale e sceglie dalla mano presente sullo schermo. Nessun
// salto dell'orologio, rifornimento, potere o punto vita di laboratorio.
export function passeggiata(indice = 0, uscita = 2) {
  if (location.hostname !== '127.0.0.1' || !window.L) throw Error('Richiesto il laboratorio');
  const { abs, hypot, atan2, sin, cos, round, min, max } = Math;
  const priorita =
    'gorgonzola tornado lava zeus vampiro domino colazione leech second regen digestione campo double magnet scholar luck colesterolo hp armor dodge shock sfogo rimpallo gelo forno genetica dash adrenaline jump furia money falco diluvio'.split(
      ' ',
    );
  const ang = (x) => atan2(sin(x), cos(x)),
    limita = (v, k) => min(k, max(-k, v));
  const picchia = (k) => {
    L.action(L.binds[k], true);
    L.action(L.binds[k], false);
  };
  Object.assign(L.opt, {
    combattimento: 2,
    rapidaCarte: true,
    ricaricaAuto: true,
    cambioAuto: true,
    scavalcaAuto: true,
  });
  const ray = L.mira.ray.clone();
  const frame = [],
    inizio = performance.now();
  let passato = inizio,
    curva = 0,
    uscire = 0,
    giro = 0,
    combattimento = 0,
    tocca = 0,
    scatto = 0,
    salta = 0,
    fai = 0,
    pali = 0;
  let mano = null,
    scelta = 0,
    scelgo = 0,
    prossima = 0,
    aperture = 0,
    rifiuti = 0;
  const fasi = new Set(),
    capi = new Set(),
    poteri = [],
    viste = new Set();
  function guida(ms) {
    const dt = min(0.11, max(0.001, (ms - passato) / 1000));
    if (ms > passato) frame.push(ms - passato);
    passato = ms;
    if (L.mode === 'over') return;
    requestAnimationFrame(guida);
    if (L.mode !== 'play') return;
    const { s, c, controlli: h } = L,
      r = c.run,
      st = c.game.state,
      t = st.seconds;
    fasi.add(st.chapter);
    if (st.boss) capi.add(st.boss.id);
    for (const o of c.bosco.lista) if (o.stato === 'attivo') viste.add(o.id);
    if (st.finale && !st.scelta && t >= prossima) {
      c.fiera.scegli(uscita);
      prossima = t + 1;
    }
    if (!h.rapide.box.hidden && h.rapide.vista) {
      if (mano !== h.rapide.vista) {
        aperture++;
        mano = h.rapide.vista;
        const peso = (k) => {
          const n = priorita.indexOf(k.id);
          return n < 0 ? 100 - k.rarity : n;
        };
        scelta = mano.map((a, i) => ({ a, i })).sort((a, b) => peso(a.a) - peso(b.a))[0].i;
        scelgo = t + 1.45;
        poteri.push(mano[scelta].id);
      } else if (t >= scelgo) {
        h.rapide.conferma(scelta);
        if (!c.coop && c.run.hand?.cards === mano) rifiuti++;
        scelgo = t + 0.56;
      }
    }
    if (r.hp <= 0 || (c.coop && c.coop.me?.life !== 'up')) return;
    const d = (o) => hypot(o.x - s.x, o.z - s.z);
    const candidati = L.z.actors
      .filter((a) => !a.dead && !a.sospeso && !a.downUntil && !a.translucent && a.hp > 0 && a.birth > 0.29)
      .map((a) => {
        const x = a.x - s.x,
          z = a.z - s.z,
          y = a.y + (a.crawl ? 0.32 : 1.16) * a.scale - s.feet - s.eye,
          l = hypot(x, z);
        const mira = atan2(x, -z);
        return {
          x,
          y,
          z,
          l,
          mira,
          val: l + abs(ang(mira - s.yaw)) * (l < 2 ? 0.36 : 2.4) - (a.boss ? min(8, l * 0.65) : 0),
        };
      })
      .sort((a, b) => a.val - b.val);
    ray.origin.set(s.x, s.feet + s.eye, s.z);
    const mira = candidati.slice(0, 6).find((v) => {
      ray.direction.set(v.x, v.y, v.z).normalize();
      return v.l < 1.6 || (v.l < 33 && !c.raycast(ray, hypot(v.l, v.y) - 0.16));
    });
    // Un anello intorno al Valeri. Si devia per un alleato visibile,
    // per i cristalli rimasti a terra e per tenere a distanza l'orda.
    let x = 68.6 + 13 * sin(0.23 * t + indice * 2.35) - s.x,
      z = -136.2 + 10 * cos(0.19 * t + indice * 2.35) - s.z;
    const valore = (o) => d(o) + 0.4 * abs(o.y - s.feet);
    const vicino = (a, b) => valore(a) - valore(b);
    const orb = c.xp.orbs
      .filter((o) => o.live && !o.picked && o.layer === s.layer && d(o) > r.magnet * 0.68 && d(o) < 15)
      .sort(vicino)[0];
    const posti = c.bosco.attivi.length < c.bosco.limite;
    const amico =
      posti &&
      c.bosco.lista
        .filter((o) => o.stato === 'libero' && o.layer === s.layer && d(o) < 10 && t > pali)
        .sort(vicino)[0];
    const pacco =
      (!s.ammo || !c.loadout.reserve[s.weapon]) &&
      c.provviste.sacche.filter((o) => o.quanti && o.layer === s.layer && d(o) < 13).sort(vicino)[0];
    const vai = st.scelta === 1 ? { x: 48.61, z: -103.82 } : amico || pacco || orb;
    if (vai) {
      x = vai.x - s.x;
      z = vai.z - s.z;
    }
    let primo = Infinity;
    for (const v of candidati) {
      primo = min(primo, v.l);
      if (v.l < 4.65) {
        const w = (6 * (4.65 - v.l)) / max(0.68, v.l);
        x -= v.x * w;
        z -= v.z * w;
      }
    }
    let dir = atan2(x, -z);
    if (s.speed < 0.56 && t > 1 && t > uscire) {
      uscire = t + 1.4;
      giro = dir + (sin(4 * t) < 0 ? 1.81 : -1.92);
    }
    if (t < uscire) dir = giro;
    const punta = amico && primo > 4.4 && d(amico) < 3;
    const yaw = punta ? atan2(amico.x - s.x, s.z - amico.z) : (mira?.mira ?? dir);
    const pitch = punta ? -0.18 : mira ? atan2(mira.y, max(0.48, mira.l)) : -0.045;
    const rot = ang(yaw - s.yaw);
    s.yaw += limita(rot * (1 - Math.exp(-9 * dt)), (primo < 3 ? 4.1 : 3.04) * dt);
    s.pitch += limita((max(-0.88, min(0.86, pitch)) - s.pitch) * (1 - Math.exp(-8 * dt)), 2.4 * dt);
    const spinta = cos(dir - s.yaw);
    h.assi(sin(dir - s.yaw), spinta, !mira && spinta > 0.45);
    if (primo < (s.ammo ? 1.14 : 2.18) && t > combattimento) {
      picchia('melee');
      combattimento = t + 0.48;
    }
    if (primo < 2.45 && r.dashes && t > scatto) {
      picchia('dash');
      scatto = t + 0.7;
    }
    if ((primo < 3 || t < uscire) && t > salta) {
      picchia('jump');
      salta = t + 1.97;
    }
    const v = c.interactions.near;
    if (
      t > tocca &&
      (v?.tesoro || (v?.compagno && posti && t > pali) || v?.kind === 'estrai' || v?.kind === 'scorta')
    ) {
      picchia('interact');
      tocca = t + 0.65;
      if (v?.compagno) {
        pali = t + 10;
        fai++;
      }
    }
    if (c.game.piazza?.proposte && t > curva) {
      curva = t + 1;
      document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit1', key: '1', bubbles: true }));
    }
  }
  requestAnimationFrame(guida);
  window.leggiNotte = () => {
    const { s, c } = L,
      r = c.run,
      st = c.game.state;
    const fs = frame.splice(0).sort((a, b) => a - b),
      dur = fs.reduce((v, k) => v + k, 0),
      rr = L.engine.renderer.info;
    const at = (q) => +(fs[Math.floor(q * fs.length)] || 0).toFixed(2);
    return {
      ms: round(performance.now() - inizio),
      seed: c.seed,
      mode: L.mode,
      view: L.view,
      t: +st.seconds.toFixed(2),
      fasi: [...fasi],
      boss: st.boss?.id,
      capi: [...capi],
      finale: !!st.finale,
      scelta: st.scelta,
      estratto: !!st.estratto,
      hp: round(r.hp),
      x: round(s.x),
      z: round(s.z),
      metri: round(r.stat.metri),
      incontri: r.stat.incontri,
      reclute: r.stat.reclute,
      livello: r.level,
      uccisi: r.kills,
      infetti: L.z.count,
      compagni: [...viste],
      fai,
      tesori: r.stat.tesori,
      arma: s.weapon,
      colpi: s.shots,
      caricatore: s.ammo,
      riserva: c.loadout.reserve[s.weapon],
      carte: r.storia.length,
      attesa: r.pending.length,
      poteri: poteri.splice(0),
      aperture,
      rifiuti,
      geometrie: rr.memory.geometries,
      texture: rr.memory.textures,
      chiamate: rr.render.calls,
      triangoli: rr.render.triangles,
      memoria: round((performance.memory?.usedJSHeapSize || 0) / 1048576),
      frame: fs.length,
      hz: +((1000 * fs.length) / dur || 0).toFixed(1),
      mediana: at(0.5),
      p95: at(0.95),
      p99: at(0.99),
    };
  };
}
