// Solo nel Chrome di laboratorio, prima di importare il gioco. Registra i dati grezzi.
// L'ordine dei campi del vettore di ogni frame corrisponde a byCost in riepilogo.mjs.
(() => {
  const rnd = (s) => () => {
    let x = (s += 0x6d2b79f5);
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  Math.random = rnd(1974);
  const preset = window.preset13 || 'high';
  localStorage.setItem(
    'stefanino.1',
    JSON.stringify({
      opt: {
        quality: 2,
        ao: true,
        evening: false,
        blur: false,
        dynamic: false,
        preset,
        stats: false,
        goal: 0,
      },
    }),
  );
  const W = WebGL2RenderingContext.prototype;
  const now = () => performance.now();
  const state = (window.prof13 = {
    started: now(),
    mem: { buffers: 0, textures: 0 },
    shader: { compiled: 0, linked: 0, cpu: 0 },
    frames: [],
    requests: [],
    cost: {},
    cpu: 0,
    gputime: [],
    calls: 0,
    tri: 0,
    count: 0,
    canvas: {},
    sample: 0,
    compiles: [],
  });
  performance.setResourceTimingBufferSize(4000);
  new PerformanceObserver((list) => {
    for (const e of list.getEntries())
      state.requests.push([
        Math.round(e.startTime),
        e.name.replace(location.origin, ''),
        e.transferSize,
        e.encodedBodySize,
        e.duration,
        e.initiatorType,
      ]);
  }).observe({ type: 'resource', buffered: true });
  function use(name, wrap) {
    const old = W[name];
    if (old) W[name] = wrap(old);
  }
  const packed = new WeakMap();
  state.mem.bc = state.mem.bcExtra = 0;
  const sizes = new WeakMap(),
    tex = new WeakMap(),
    buf = new WeakMap();
  function set(key, obj, bytes, bc = 0) {
    // Il confronto conserva anche la stima RGBA della versione iniziale.
    // Quando sono disponibili BC1/BC3, usa la griglia di blocchi vera.
    if (obj && key === 'textures') {
      const prev = packed.get(obj);
      if (prev) {
        state.mem.bc -= prev;
        state.mem.bcExtra -= sizes.get(obj) - prev;
        packed.delete(obj);
      }
      if (bc) {
        packed.set(obj, bc);
        state.mem.bc += bc;
        state.mem.bcExtra += bytes - bc;
      }
    }
    if (obj && Number.isFinite(bytes)) {
      state.mem[key] += bytes - (sizes.get(obj) || 0);
      sizes.set(obj, bytes);
    }
  }
  for (const [name, key] of [
    ['deleteBuffer', 'buffers'],
    ['deleteTexture', 'textures'],
  ])
    use(
      name,
      (old) =>
        function (o) {
          set(key, o, 0);
          return old.call(this, o);
        },
    );
  use(
    'bindBuffer',
    (old) =>
      function (target, o) {
        let tracked = buf.get(this);
        if (!tracked) buf.set(this, (tracked = {}));
        tracked[target] = o;
        return old.call(this, target, o);
      },
  );
  use(
    'bufferData',
    (old) =>
      function (...args) {
        const v = args[1];
        set('buffers', buf.get(this)?.[args[0]], typeof v === 'number' ? v : v?.byteLength);
        return old.apply(this, args);
      },
  );
  use(
    'bindTexture',
    (old) =>
      function (target, o) {
        let tracked = tex.get(this);
        if (!tracked) tex.set(this, (tracked = {}));
        tracked[target] = o;
        return old.call(this, target, o);
      },
  );
  function bytes(format) {
    return format === 34842
      ? 8
      : format === 34836
        ? 16
        : format === 33321
          ? 1
          : format === 33323 || format === 33189 || format === 33325
            ? 2
            : 4;
  }
  for (const f of ['texStorage2D', 'texStorage3D'])
    use(
      f,
      (old) =>
        function (...a) {
          const [type, mips, format, w, h, depth = 1] = a;
          let block = [33776, 33777, 35916, 35917].includes(format)
            ? 8
            : [33778, 33779, 35918, 35919].includes(format)
              ? 16
              : 0;
          let bc = 0;
          if (block)
            for (let i = 0; i < mips; i++)
              bc +=
                block *
                Math.ceil(Math.max(1, w >> i) / 4) *
                Math.ceil(Math.max(1, h >> i) / 4) *
                depth *
                (type === 34067 ? 6 : 1);
          set(
            'textures',
            tex.get(this)?.[type],
            Math.round(bytes(format) * w * h * depth * (type === 34067 ? 6 : 1) * (mips > 1 ? 4 / 3 : 1)),
            bc,
          );
          return old.apply(this, a);
        },
    );
  use(
    'texImage2D',
    (old) =>
      function (...a) {
        if (!a[1]) {
          const el = a[5];
          let type = a[0],
            cube = type >= 34069 && type <= 34074;
          let w = a.length >= 9 ? a[3] : el?.width,
            h = a.length >= 9 ? a[4] : el?.height;
          set('textures', tex.get(this)?.[cube ? 34067 : type], bytes(a[2]) * w * h * (cube ? 6 : 1));
        }
        return old.apply(this, a);
      },
  );
  for (const f of ['compileShader', 'linkProgram'])
    use(
      f,
      (old) =>
        function (s) {
          const t = now();
          const r = old.call(this, s),
            dt = now() - t;
          state.shader[f === 'compileShader' ? 'compiled' : 'linked']++;
          state.shader.cpu += dt;
          if (state.collect) state.compiles.push([f, dt, state.count]);
          return r;
        },
    );
  for (const f of ['drawArrays', 'drawElements', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const idx = f.includes('Arrays') ? 2 : 1,
      inst = f.includes('Instanced') ? (idx === 2 ? 3 : 4) : -1;
    use(
      f,
      (old) =>
        function (...a) {
          if (state.collect) {
            const n = a[0] === 4 ? (a[idx] / 3) * (inst >= 0 ? a[inst] : 1) : 0;
            state.calls++;
            state.tri += n;
            const id = this.canvas.id || 'extra',
              entry = (state.canvas[id] ||= { calls: 0, tri: 0 });
            entry.calls++;
            entry.tri += n;
          }
          return old.apply(this, a);
        },
    );
  }
  const ws = window.WebSocket;
  state.net = { tx: 0, rx: 0, msg: 0 };
  window.WebSocket = class extends ws {
    constructor(...args) {
      super(...args);
      this.addEventListener('message', (e) => {
        state.net.rx += e.data.byteLength ?? e.data.size ?? new Blob([e.data]).size;
        state.net.msg++;
      });
    }
    send(v) {
      state.net.tx += v.byteLength ?? v.size ?? new Blob([v]).size;
      return super.send(v);
    }
  };
  const raf = requestAnimationFrame.bind(window);
  state.raf = raf;
  window.requestAnimationFrame = function (fn) {
    return raf((t) => {
      if (!state.collect) return fn(t);
      let a = now();
      let r = fn(t);
      state.cpu += now() - a;
      return r;
    });
  };
  state.init = () => {
    if (state.context) return;
    const r = L.engine.renderer,
      g = r.getContext();
    const info = g.getExtension('WEBGL_debug_renderer_info');
    state.gpu = info ? g.getParameter(info.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
    const timer = g.getExtension('EXT_disjoint_timer_query_webgl2');
    const pending = [];
    state.timer = !!timer;
    const measure = (obj, name, key, callback) => {
      const f = obj?.[name];
      if (!f || f.measured) return;
      obj[name] = function (...a) {
        if (!state.collect) return f.apply(this, a);
        let start = now(),
          query;
        if (callback && timer && pending.length < 4 && state.count % 4 === 0) {
          query = g.createQuery();
          g.beginQuery(timer.TIME_ELAPSED_EXT, query);
        }
        const v = f.apply(this, a);
        if (query) {
          g.endQuery(timer.TIME_ELAPSED_EXT);
          pending.push(query);
        }
        state.cost[key] = (state.cost[key] || 0) + now() - start;
        return v;
      };
      obj[name].measured = true;
    };
    state.attach = () => {
      measure(L.engine, 'draw', 'draw', true);
      measure(L.manager, 'step', 'systems');
      measure(L.manager.game, 'update', 'infection');
      measure(L.z, 'update', 'horde');
      measure(L.z.rig, 'draw', 'animation');
      measure(L.z.field, 'update', 'nav');
      measure(L.z, 'collect', 'collect');
      measure(L.z.ai, 'think', 'think');
      measure(L.z.ai, 'step', 'mind');
      measure(L.z, 'separate', 'steer');
      measure(L.c.traffic, 'update', 'cars');
      measure(L.c.paths, 'update', 'paths');
      measure(L.c.fx, 'update', 'effects');
      measure(L.z.rig, 'stepPhysics', 'ragdoll');
      measure(L.vm, 'update', 'hands');
      measure(L.c.operatore, 'tick', 'body');
      measure(L.c.player, 'update', 'player');
      measure(L.engine.renderer.shadowMap, 'render', 'shadows');
      measure(L.c.combat, 'tick', 'combat');
    };
    state.resolve = () => {
      if (timer) {
        const disjoint = g.getParameter(timer.GPU_DISJOINT_EXT);
        while (pending.length && (disjoint || g.getQueryParameter(pending[0], g.QUERY_RESULT_AVAILABLE))) {
          const q = pending.shift();
          if (!disjoint) state.gputime.push(g.getQueryParameter(q, g.QUERY_RESULT) / 1000000);
          g.deleteQuery(q);
        }
      }
    };
    state.attach();
    state.context = true;
  };
})();

(() => {
  const p = window.prof13;
  const mem = () => ({
    heap: performance.memory?.usedJSHeapSize,
    texture: p.mem.textures - p.mem.bcExtra,
    rgba: p.mem.textures,
    bc: p.mem.bc,
    buffer: p.mem.buffers,
  });
  function inventory() {
    const mats = new Set(),
      maps = new Set(),
      geos = new Set(),
      visible = new Set();
    for (const root of [L.engine.scene, L.vm?.scene])
      if (root) {
        root.traverse((o) => {
          if (o.material) {
            geos.add(o.geometry);
            for (const mat of [].concat(o.material)) {
              mats.add(mat);
              for (const item of Object.values(mat)) if (item?.isTexture) maps.add(item);
            }
          }
        });
        root.traverseVisible((o) => {
          if (o.isMesh) visible.add(o);
        });
      }
    const r = L.engine.renderer;
    return {
      mats: mats.size,
      textureRefs: maps.size,
      geo: geos.size,
      mesh: visible.size,
      ...r.info.memory,
      programs: r.info.programs.length,
      width: r.domElement.width,
      height: r.domElement.height,
    };
  }
  p.report = () => ({
    now: performance.now(),
    precache: L.assets,
    memory: mem(),
    inventory: inventory(),
    requests: p.requests,
    shader: p.shader,
    gpu: p.gpu,
    gpuTimer: p.timer,
    opt: L.c.opt,
    nav: performance.getEntriesByType('navigation')[0].toJSON(),
    resources: performance.getEntriesByType('resource').length,
    build: document.querySelector('meta[name=luco-build]')?.content,
  });
  p.run = (duration, kind, route) =>
    new Promise((resolve, reject) => {
      p.attach();
      p.resolve();
      const start = performance.now(),
        net = { ...p.net },
        frames = [],
        requests = p.requests.length;
      let last = start,
        t = 0;
      Object.assign(p, {
        calls: 0,
        tri: 0,
        cpu: 0,
        count: 0,
        cost: {},
        gputime: [],
        compiles: [],
        collect: true,
        canvas: {},
      });
      function step() {
        try {
          const now = performance.now();
          t = now - start;
          frames.push([
            now - last,
            p.cpu,
            p.calls,
            p.tri,
            L.z.count,
            p.cost.draw || 0,
            p.cost.animation || 0,
            p.cost.systems || 0,
            p.cost.infection || 0,
            p.cost.ragdoll || 0,
            p.cost.player || 0,
            p.cost.combat || 0,
            p.cost.shadows || 0,
            p.cost.hands || 0,
            p.cost.body || 0,
            performance.memory?.usedJSHeapSize,
            p.cost.horde || 0,
            p.cost.nav || 0,
            p.cost.cars || 0,
            p.cost.paths || 0,
            p.cost.effects || 0,
            p.cost.collect || 0,
            p.cost.think || 0,
            p.cost.mind || 0,
            p.cost.steer || 0,
          ]);
          last = now;
          p.count++;
          p.calls = p.tri = p.cpu = 0;
          p.cost = {};
          p.resolve();
          if (t >= duration) {
            p.collect = false;
            return resolve({
              kind,
              frames,
              elapsed: t,
              gputime: p.gputime,
              queries: p.timer,
              canvas: p.canvas,
              requests: p.requests.slice(requests),
              compiles: p.compiles,
              inventory: inventory(),
              memory: mem(),
              net: Object.fromEntries(Object.keys(net).map((k) => [k, p.net[k] - net[k]])),
              mode: L.mode,
              position: L.engine.cam.position.toArray(),
              fov: L.engine.cam.fov,
              weapon: L.s.weapon,
            });
          }
          if (route) route(t / duration, now);
          p.raf(step);
        } catch (e) {
          p.collect = false;
          reject(e);
        }
      }
      p.raf(step);
    });
})();
