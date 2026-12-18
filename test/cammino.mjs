import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// Si controllano solamente i tasti associati e la direzione di sguardo.
// Il percorso è calcolato su una griglia più larga della capsula di gioco.
// Ogni richiesta di scavalco viene fatta con Spazio dal client WebGL.
function cammina(secondi) {
  const { s, c, engine, level } = L,
    v = c.fisica;
  const { sin, cos, atan2, hypot, min, max, abs, round, floor, PI } = Math;
  const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
  const memo = new Map(),
    scala = 0.58;
  const start = s.time;
  const esiti = (window.giro = {
    via: [],
    frame: 0,
    start,
    tempo: 0,
    metri: 0,
    settori: {},
    salti: [],
    tipi: {},
    fasce: {},
    anomalie: [],
    collisioni: [],
    stop: [],
    zone: [],
    massimo: 0,
    meta: 0,
  });
  const bloccati = new Set(),
    vietati = new Set();
  const id = (u, j) => u * 10000 + j;
  function libera(i, j) {
    const k = id(i, j);
    if (bloccati.has(k)) return false;
    if (memo.has(k)) return memo.get(k);
    const x = i * scala,
      z = j * scala,
      y = c.traversal.ground(x, z);
    const ok = !level.blocked(x, z) && v.libero(s, x, z, y + 0.24, 1.72, 0.329);
    memo.set(k, ok);
    return ok;
  }
  function trovarotta(goal) {
    const x = round(s.x / scala),
      z = round(s.z / scala);
    const coda = [],
      peso = new Map();
    function add(i, j, cost, padre) {
      const k = id(i, j);
      if (peso.get(k) <= cost || (padre && !libera(i, j))) return;
      peso.set(k, cost);
      const d = hypot(goal.x - i * scala, goal.z - j * scala);
      const nodo = { i, j, d, padre, cost, q: cost + (1.32 * d) / scala };
      let a = coda.length;
      while (a > 0 && coda[(a - 1) >> 1].q > nodo.q) {
        const b = (a - 1) >> 1;
        coda[a] = coda[b];
        a = b;
      }
      coda[a] = nodo;
    }
    add(x, z, 0, null);
    // In uscita da un portone stretto può mancare il primo centro di griglia.
    if (!libera(x, z))
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) if (libera(x + i, z + j)) add(x + i, z + j, hypot(i, j), null);
    let migliore;
    for (let k = 0; k < 5100 && coda.length; k++) {
      const a = coda[0],
        last = coda.pop();
      if (coda.length) {
        let i = 0;
        while (i * 2 + 1 < coda.length) {
          let p = i * 2 + 1;
          if (p + 1 < coda.length && coda[p + 1].q < coda[p].q) p++;
          if (coda[p].q > last.q) break;
          coda[i] = coda[p];
          i = p;
        }
        coda[i] = last;
      }
      if (a.cost > peso.get(id(a.i, a.j))) continue;
      if (!migliore || migliore.d > a.d) migliore = a;
      if (a.d < 0.49) break;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          if (!i && !j) continue;
          if (i && j && (!libera(a.i + i, a.j) || !libera(a.i, a.j + j))) continue;
          add(a.i + i, a.j + j, a.cost + (i && j ? 1.414 : 1), a);
        }
    }
    const path = [];
    if (!migliore || migliore.d > max(1.4, dist(s, goal) - 1.1)) return path;
    if (migliore.d <= 1.34) path.push(goal);
    for (let a = migliore; a; a = a.padre) path.push({ x: a.i * scala, z: a.j * scala });
    return path.reverse();
  }
  const aperti = new Set([
    'car',
    'cofano',
    'recinto',
    'gate',
    'muro',
    'panca',
    'tavolo',
    'cestino',
    'cassonetto',
    'crate',
    'barrel',
    'balcony',
    'pedana',
    'banco',
    'generator',
    'portiera',
    'tramezzo',
    'ringhiera',
    'davanzale',
  ]);
  const punti = [
    [93, -170],
    [116, -125],
    [53, -132],
    [81, -126],
    [96, -132],
    [70, -103],
    [60, -143],
    [31, -161],
    [135, -96],
    [185, -250],
    [275, -400],
    [35, -120],
    [-5, -10],
    [-187, 107],
    [-273, 355],
    [-476, 477],
    [-329, 540],
    [-57, 285],
    [-20, 73],
    [108, -56],
    [351, -126],
    [536, -450],
    [105, -155],
    [66, -134],
  ];
  let turno = 0;
  function ostacolo(raggio) {
    const vicino = Array.from(
      new Set([...v.map.vicini(s.x, s.z, raggio), ...v.locali, ...v.ripari]),
    ).filter(
      (o) =>
        aperti.has(o.kind) &&
        !(vietati.has(o) || o.disabled || !o.solid || o.ghost || o.layer < 0) &&
        o.h < 2.42 &&
        dist(o, s) < raggio,
    );
    const score = (o) =>
      dist(o, s) * (esiti.tipi[o.kind] ? 3 : o.notturno ? 0.23 : 1) +
      (esiti.tipi[o.kind] || 0) * 16 +
      (o.kind === 'muro' || o.kind === 'recinto' ? 2 : 0);
    vicino.sort((a, b) => score(a) - score(b));
    for (const o of vicino.slice(0, 58)) {
      if ((esiti.tipi[o.kind] || 0) > 2 && (o.h < 1.85 || esiti.fasce.presa > 1)) continue;
      vietati.add(o);
      let intenti = [];
      for (let [u, j, l] of [
        [o.n, o.m, o.hd],
        [o.m, -o.n, o.hw],
      ])
        for (let verso of [-1, 1]) {
          const dx = u * verso,
            dz = j * verso;
          const x = o.x - (l + 0.82) * dx,
            z = o.z - (l + 0.82) * dz;
          const t = {
            x,
            z,
            feet: c.traversal.ground(x, z),
            posture: 0,
            phase: 0,
            onGround: true,
            layer: 0,
          };
          if (!v.libero(t, x, z, t.feet + 0.18, 1.76, 0.281) || level.blocked(x, z)) continue;
          const e = c.traversal.vault(t, dx, dz);
          if (!e || !aperti.has(e.kind)) continue;
          const tipo = e.kind;
          intenti.push({ x, z, attacco: { yaw: atan2(dx, -dz), tipo, fascia: e.fascia } });
        }
      intenti.sort((a, b) => dist(s, a) - dist(s, b));
      for (const q of intenti) {
        const path = trovarotta(q);
        if (path.at(-1) === q) return { path, q };
      }
    }
  }
  let x = s.x,
    z = s.z,
    feet = s.feet,
    clock = start,
    goal,
    route = [],
    tempoTarget = 0;
  let lastVia = -1,
    prova = -1,
    libero = -1,
    fisso = 0,
    retry = 0,
    salto = null,
    avanti = false,
    ultimoTentativo = -15;
  const premi = (chiave, on = true) => L.action(L.binds[chiave], on);
  const vai = (on = true, forte = false, piano = false) => {
    if (avanti !== on) premi('forward', (avanti = on));
    premi('sprint', on && forte);
    premi('walk', on && piano);
  };
  const prossimo = () => {
    const test = s.time - start < 125 || s.time - ultimoTentativo > 16;
    if (test) {
      ultimoTentativo = s.time;
      const scelto = ostacolo(s.time - start < 78 ? 44 : 27);
      if (scelto) {
        route = scelto.path;
        goal = scelto.q;
        return;
      }
    }
    if (!goal || goal.attacco || dist(s, goal) < 3.8 || retry > 3) {
      const [x, z] = punti[turno++ % punti.length];
      goal = { x, z };
      retry = 0;
      esiti.zone.push([Math.floor(s.time - start), x, z]);
    }
    route = trovarotta(goal);
    if (!route.length) {
      retry++;
      goal = null;
    }
  };
  const posizione = () => [+esiti.tempo.toFixed(2), +s.x.toFixed(2), +s.z.toFixed(2), +s.feet.toFixed(2)];
  function misura() {
    const dt = s.time - clock;
    clock = s.time;
    esiti.tempo = s.time - start;
    const d = hypot(s.x - x, s.z - z),
      delta = hypot(d, s.feet - feet);
    esiti.frame++;
    esiti.metri += d;
    if (!Number.isFinite(delta + s.yaw + s.eye + s.vault)) throw Error('Posa non finita');
    if (delta > max(0.74, dt * 19)) esiti.anomalie.push(['spostamento', ...posizione(), delta, dt]);
    esiti.massimo = max(esiti.massimo, delta);
    x = s.x;
    z = s.z;
    feet = s.feet;
    if (s.traverse) {
      const e = s.traverse;
      if (!salto) {
        const tipo = e.window ? 'finestra' : (e.kind ?? 'struttura');
        esiti.tipi[tipo] = (esiti.tipi[tipo] || 0) + 1;
        esiti.fasce[e.fascia] = (esiti.fasce[e.fascia] || 0) + 1;
        salto = {
          tipo,
          fascia: e.fascia,
          animazione: e.entry?.name,
          pos: posizione(),
          altezza: e.height,
          durata: e.duration,
          x: e.x,
          z: e.z,
          y: e.y,
          t: 0,
          frame: 0,
        };
        esiti.salti.push(salto);
      }
      if (e.t < salto.t || !s.grips || !s.rungs) esiti.anomalie.push(['posa', ...posizione()]);
      salto.t = e.t;
      salto.frame++;
    } else if (salto) {
      salto.delta = hypot(s.x - salto.x, s.z - salto.z, s.feet - salto.y);
      if (salto.delta > 0.141 || salto.t < 0.72)
        esiti.anomalie.push(['arrivo', ...posizione(), salto.delta, salto.t]);
      salto = null;
      route = [];
      goal = null;
      libero = s.time + 0.095;
    }
    if (avanti && !s.traverse && d < 0.42 * dt && s.onGround) fisso += dt;
    else fisso = 0;
    if (lastVia < s.time) {
      lastVia = s.time + 0.25;
      esiti.via.push(posizione());
      const k = [floor(s.x / 100), floor(s.z / 100)].join('/');
      esiti.settori[k] = 1;
      if (s.onGround && !s.traverse && !v.libero(s, s.x, s.z, s.feet + 0.31, 1.43, 0.145))
        esiti.collisioni.push(posizione());
    }
    return dt;
  }
  // L'auto occupa più celle contigue della griglia di cammino. Per rientrare
  // in strada si gira la visuale e si scende a piedi dal lato praticabile.
  function scendi() {
    const at = [];
    for (let j = 0; j < 36; j++) {
      const a = s.yaw + (PI * 2 * j) / 36,
        u = sin(a),
        w = -cos(a);
      for (let t = 0.14; t <= 3.8; t += 0.14) {
        const x = s.x + t * u,
          z = s.z + t * w;
        if (!v.libero(s, x, z, s.feet + 0.17, 1.6, 0.182)) break;
        if (t < 0.55 || !libera(round(x / scala), round(z / scala))) continue;
        if (!v.libero(s, x, z, c.traversal.ground(x, z) + 0.26, 1.6, 0.31)) continue;
        at.push({ x: x + 0.34 * u, z: z + 0.34 * w, p: t - 0.21 * cos(a - s.yaw) });
        break;
      }
    }
    return at.sort((a, b) => a.p - b.p)[0];
  }
  function frame() {
    if (L.mode !== 'play') {
      if (L.view === 'cards') c.gui.action('card0');
      requestAnimationFrame(frame);
      return;
    }
    try {
      const dt = misura();
      if (esiti.tempo >= secondi && !s.traverse) {
        vai(false);
        esiti.completo = true;
        return;
      }
      if (!dt) {
        requestAnimationFrame(frame);
        return;
      }
      if (s.time > prova + 0.079) premi('jump', false);
      if (s.traverse) {
        vai(false);
        return requestAnimationFrame(frame);
      }
      if (s.time < libero || !s.onGround) {
        vai(true);
        return requestAnimationFrame(frame);
      }
      if (fisso > 0.46) {
        const dx = sin(s.yaw),
          dz = -cos(s.yaw),
          e = c.traversal.vault(s, dx, dz);
        esiti.stop.push([...posizione(), e?.kind || v.collisione?.kind || 'angolo']);
        fisso = 0;
        if (e || s.time - prova > 1.81) {
          premi('jump');
          prova = s.time;
          libero = s.time + 0.23;
        }
        const j = id(round((s.x + dx * 0.57) / scala), round((s.z + dz * 0.57) / scala));
        bloccati.add(j);
        retry++;
        route = [];
      }
      if (!route.length || s.time - tempoTarget > 24) {
        const scalo = s.feet - c.traversal.ground(s.x, s.z) > 0.31 && scendi();
        if (scalo) route = [scalo];
        else prossimo();
        tempoTarget = s.time;
        if (!route.length) {
          const rientro = scendi();
          if (rientro) route = [rientro];
          else {
            s.yaw += 1.31;
            if (s.time - prova > 1.18) {
              premi('jump');
              prova = s.time;
            }
            libero = s.time + 0.37;
            vai(true);
          }
          return requestAnimationFrame(frame);
        }
      }
      while (route.length > 1 && dist(s, route[0]) < 0.73) route.shift();
      let a = route[0];
      if (route.length > 1 && dist(s, route[1]) < 1.1) a = route[1];
      const d = dist(s, a);
      let ang = atan2(a.x - s.x, s.z - a.z),
        giro = false;
      if (route.length === 1 && d < (a.attacco ? 0.32 : 0.76)) {
        if (a.attacco) {
          ang = a.attacco.yaw;
          giro = true;
        } else {
          route = [];
          esiti.meta++;
          return requestAnimationFrame(frame);
        }
      }
      const diff = atan2(sin(ang - s.yaw), cos(ang - s.yaw));
      s.yaw += min(1, dt * 15) * diff;
      s.pitch += min(1, dt * 6) * ((a.attacco ? -0.23 : -0.068) - s.pitch);
      if (giro) {
        vai(false);
        if (abs(diff) < 0.041 && hypot(s.vx, s.vz) < 0.68) {
          const e = c.traversal.vault(s, sin(s.yaw), -cos(s.yaw));
          if (e) {
            premi('jump');
            prova = s.time;
            libero = s.time + 0.14;
          } else esiti.stop.push([...posizione(), 'assenza di presa', a.attacco.tipo]);
          goal = null;
          route = [];
        }
      } else vai(abs(diff) < 0.85, route.length > 6 && abs(diff) < 0.17, !!a.attacco || abs(diff) > 0.35);
      requestAnimationFrame(frame);
    } catch (e) {
      vai(false);
      esiti.errore = e.stack;
    }
  }
  requestAnimationFrame(frame);
}

const secondi = Number(process.argv[2]) || 622;
const dir = 'dist/cammino-' + secondi;
await mkdir(dir, { recursive: true });
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1366, 768, { opt: { preset: 'medium', dynamic: false, goal: 0 } });
    await p.wait('!!window.L');
    await p.hit('#night');
    await p.hit('#skip');
    await p.wait("L.mode==='play'");
    await p.ev("L.play();L.c.game.spawn=3000;L.c.run.timer('grace',1800);true");
    await p.sleep(903);
    await p.ev('(' + cammina.toString() + ')(' + secondi + ');true');
    let ultimo = -1,
      n = 0;
    const inizio = Date.now();
    while (Date.now() - inizio < (secondi * 1.45 + 16) * 1000) {
      await p.sleep(Math.min(4700, secondi * 59));
      const {
        completo,
        errore,
        tempo,
        metri,
        salti,
        stop,
        via,
        anomalie,
        collisioni,
        tipi,
        fasce,
        meta,
        zone,
        settori,
      } = await p.ev('window.giro');
      console.log(
        'Cammino',
        round(tempo),
        round(metri),
        via.at(-1),
        'appoggi',
        salti.length,
        'aree',
        Object.keys(settori).length,
        'soste',
        stop.length,
        'arrivi',
        meta,
        'contatti',
        collisioni.length,
        'errori',
        anomalie.length,
      );
      if (ultimo !== salti.length || n % 6 === 0) {
        const { data } = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 87 });
        await writeFile(
          dir + '/cammino-' + String(n).padStart(3, '0') + '.jpg',
          Buffer.from(data, 'base64'),
        );
      }
      if (ultimo !== salti.length) console.log(tipi, fasce);
      ultimo = salti.length;
      n++;
      if (errore) throw Error(errore);
      if (completo || n % 3 === 1)
        await writeFile(dir + '/traccia.json', JSON.stringify(await p.ev('window.giro')));
      if (completo) {
        console.log(
          'Tempo reale',
          (Date.now() - inizio) * 0.001,
          's. Distanza',
          metri,
          'm',
          tipi,
          fasce,
          stop.slice(0, 4),
          anomalie.slice(0, 4),
          collisioni.slice(0, 4),
        );
        assert.equal(anomalie.length, 0);
        assert.equal(collisioni.length, 0);
        assert(salti.length >= minimo(secondi));
        assert(metri > secondi * 1.87);
        return;
      }
    }
    throw Error('Tempo scaduto');
  }),
);
function round(n) {
  return Math.round(n * 10) / 10;
}
function minimo(d) {
  return Math.min(12, Math.floor(d / 10));
}
