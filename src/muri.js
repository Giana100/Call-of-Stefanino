// Regione Toscana • DBT2K 2009–2013 e CTR 20401 1998. Quote locali in metri.
// Gli assi sono ritagliati sui varchi liberi. Sezione e finitura sono stime C.
import dati from './muri.json' with { type: 'json' };

export function aggiungiMuri(T, scene, alt, rampicante) {
  const materiali = new Map(),
    gruppi = new Map(),
    collisioni = [];
  scene.traverse((o) => {
    if (o.isMesh && o.material?.map && o.material.vertexColors) materiali.set(o.material.name, o.material);
  });
  const colore = new T.Color();
  const luce = (hex) => colore.set('#' + hex).toArray();
  const scala = (t, k) => t.map((c) => c * k);
  const normale = (p, q) => {
    const dx = q[0] - p[0],
      dz = q[1] - p[1],
      L = Math.hypot(dx, dz);
    return [-dz / L, dx / L];
  };
  // Mitre the joins using the same cross-section for the wall and its coping.
  const giunto = (v, i) => {
    if (!i) return normale(v[0], v[1]);
    if (i === v.length - 1) return normale(v[i - 1], v[i]);
    const a = normale(v[i - 1], v[i]),
      b = normale(v[i], v[i + 1]);
    const k = 1 / Math.max(0.76, 1 + a[0] * b[0] + a[1] * b[1]);
    return [(a[0] + b[0]) * k, (a[1] + b[1]) * k];
  };
  function quad(m, a, b, c, d, t, u = 0, v = 1, y0 = 1, y1 = 0, shade = 1) {
    if (!gruppi.has(m)) gruppi.set(m, { p: [], i: [], uv: [], rgb: [] });
    const group = gruppi.get(m),
      i = group.p.length / 3;
    group.p.push(...a, ...b, ...c, ...d);
    group.uv.push(u, y0, v, y0, v, y1, u, y1);
    group.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
    const lower = scala(t, shade);
    group.rgb.push(...lower, ...lower, ...t, ...t);
  }
  function blocco(x, z, y, w, d, h, ang, t, m = 'Arredo') {
    const ca = Math.cos(ang),
      sa = Math.sin(ang);
    const p = (a, b, c) => [x + ca * a * w - sa * b * d, y + h * c, z + sa * a * w + ca * b * d];
    const low = [p(-0.5, -0.5, 0), p(-0.5, 0.5, 0), p(0.5, 0.5, 0), p(0.5, -0.5, 0)],
      high = low.map(([x, y, z]) => [x, y + h, z]);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      quad(m, low[k], low[j], high[j], high[k], t, 0, 1, 1, 0, 0.72);
    }
    quad(m, ...high, t);
    quad(m, ...low.reverse(), scala(t, 0.6));
  }
  for (const [id, code, tipo, h, w, hex, coords] of dati.assi) {
    const legno = tipo === 'staccionata',
      rete = code === '0502',
      siepe = code === '0503',
      secco = code === '0504';
    const m = rete ? 'Rete' : siepe ? 'Siepe' : tipo === 'intonaco' ? 'Calce' : 'Pietre';
    const tinta = luce(hex),
      t = m === 'Calce' ? tinta : tinta.map((c) => 0.64 + 0.4 * c);
    let dist = 0;
    for (let i = 1; i < coords.length; i++) {
      const p = coords[i - 1],
        q = coords[i],
        dx = q[0] - p[0],
        dz = q[1] - p[1],
        L = Math.hypot(dx, dz),
        a = Math.atan2(dz, dx);
      if (L < 0.001) continue;
      collisioni.push({ x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, w: L, d: w, a: -a, id });
      const n = normale(p, q);
      const tagli = Math.max(1, Math.ceil(L / (legno ? 2.44 : rete ? 2.35 : 1.55)));
      const sezione = (j) => {
        const x = p[0] + (dx * j) / tagli,
          z = p[1] + (dz * j) / tagli;
        const [u, v] = j === 0 ? giunto(coords, i - 1) : j === tagli ? giunto(coords, i) : n;
        const y = alt(x, z);
        return (s, b) => [x + s * u, y + b, z + s * v];
      };
      let l = sezione(0);
      for (let j = 1; j <= tagli; j++) {
        const r = sezione(j),
          start = i === 1 && j === 1,
          end = i === coords.length - 1 && j === tagli;
        const u = dist / 4,
          v = (dist + L / tagli) / 4;
        const section = (mat, half, lo, hi, color, lower, upper, shadow) => {
          quad(mat, l(half, lo), r(half, lo), r(half, hi), l(half, hi), color, u, v, lower, upper, shadow);
          quad(
            mat,
            r(-half, lo),
            l(-half, lo),
            l(-half, hi),
            r(-half, hi),
            color,
            -v,
            -u,
            lower,
            upper,
            shadow,
          );
          if (start)
            quad(
              mat,
              l(-half, lo),
              l(half, lo),
              l(half, hi),
              l(-half, hi),
              color,
              0,
              half * 0.5,
              lower,
              upper,
              shadow,
            );
          if (end)
            quad(
              mat,
              r(half, lo),
              r(-half, lo),
              r(-half, hi),
              r(half, hi),
              color,
              0,
              half * 0.5,
              lower,
              upper,
              shadow,
            );
          quad(
            mat,
            l(half, hi),
            r(half, hi),
            r(-half, hi),
            l(-half, hi),
            color,
            u,
            v,
            siepe ? 0.61 : 0.061,
            siepe ? 0.34 : 0.009,
          );
        };
        if (legno) {
          // Il tratto R030 delimita il prato con due correnti di legno.
          // I montanti appoggiano sul terreno, i correnti ne seguono la pendenza.
          const anello = Array.from({ length: 6 }, (_, j) => {
            const b = (j * Math.PI) / 3;
            return [Math.cos(b), Math.sin(b)];
          });
          const tappo = (p) => {
            quad('Arredo', p[0], p[1], p[2], p[3], scala(tinta, 1.23));
            quad('Arredo', p[3], p[4], p[5], p[0], scala(tinta, 1.15));
          };
          for (const k of start ? [l, r] : [r]) {
            const [px, py, pz] = k(0, 0);
            const cerchio = (altezza) =>
              anello.map(([u, v]) => [
                px + 0.067 * (u * Math.cos(a) - v * Math.sin(a)),
                py + altezza,
                pz + 0.067 * (u * Math.sin(a) + v * Math.cos(a)),
              ]);
            const basso = cerchio(-0.09),
              alto = cerchio(h);
            for (let n = 0; n < 6; n++) {
              const m = (n + 1) % 6;
              quad(
                'Arredo',
                basso[m],
                basso[n],
                alto[n],
                alto[m],
                scala(tinta, 0.86 + (n % 3) * 0.11),
                0,
                1,
                1,
                0,
                0.62,
              );
            }
            tappo(alto.reverse());
          }
          for (const y of [h * 0.35, h * 0.79]) {
            const verso = (k) => anello.map(([u, v]) => k(0.064 + u * 0.05, y + v * 0.05));
            const sx = verso(l),
              dx = verso(r);
            for (let n = 0; n < 6; n++) {
              const m = (n + 1) % 6;
              quad(
                'Arredo',
                sx[n],
                dx[n],
                dx[m],
                sx[m],
                scala(tinta, 0.97 + 0.16 * anello[n][1]),
                0,
                1,
                1,
                0,
                0.94,
              );
            }
            if (start) tappo(sx);
            if (end) tappo(dx.reverse());
          }
        } else if (rete) {
          quad(m, l(0, -0.08), r(0, -0.08), r(0, h), l(0, h), t, 0, 1, 0.497, 0.003, 0.7);
          for (const k of start ? [l, r] : [r]) {
            const [x, y, z] = k(0, -0.1);
            blocco(x, z, y, w, w, h + 0.14, a, tinta);
          }
        } else {
          const stone = m === 'Pietre';
          if (!siepe) rampicante?.(l, r, h, w);
          section(
            m,
            w / 2,
            -0.3,
            h,
            t,
            stone ? 0.82 : 0.98,
            stone ? Math.max(0.1, 0.82 - (h + 0.3) / 3) : 0.006,
            siepe ? 0.6 : 0.53,
          );
          if (!siepe && !secco) {
            section(
              'Arredo',
              w / 2 + 0.024,
              h - 0.017,
              h + 0.055,
              scala(luce('c9bfae'), code === '0506' ? 0.78 : 0.95),
              1,
              0,
              0.74,
            );
          }
        }
        l = r;
        dist += L / tagli;
      }
    }
  }
  for (const [id, x, z, kind, a, h] of dati.punti) {
    const y = alt(x, z),
      ca = Math.cos(a),
      sa = Math.sin(a);
    function box(b, w, d, dv, c, off = 0, s = 0) {
      blocco(x + ca * s - sa * off, z + sa * s + ca * off, y + b, w, d, dv, a, luce(c));
    }
    let w = 0.48,
      d = 0.48;
    if (kind === 'palo') {
      w = d = 0.205;
      box(-0.23, 0.205, 0.205, h * 0.41 + 0.23, '897e6c');
      box(h * 0.41, 0.16, 0.16, h * 0.59, 'a49b87');
      box(h - 0.37, 0.22, 0.21, 0.14, '605746');
      box(h - 0.27, 0.6, 0.075, 0.074, '504941');
      for (const s of [-0.22, 0.22]) box(h - 0.2, 0.075, 0.075, 0.132, '737665', 0, s);
    } else if (kind === 'croce') {
      box(-0.16, 0.48, 0.48, 0.28, 'a29a84');
      box(0.12, 0.37, 0.37, 0.49, 'aca38e');
      box(0.61, 0.445, 0.445, 0.085, 'c7bca5');
      box(0.695, 0.081, 0.081, h - 0.695, '574d43');
      box(h - 0.43, 0.77, 0.083, 0.075, '50443a');
    } else {
      w = 0.89;
      d = 0.61;
      box(-0.18, 0.87, 0.6, 0.35, '97856d');
      box(0.17, 0.73, 0.46, 1.04, 'cbb494');
      box(1.21, 0.86, 0.59, 0.08, 'ab9275');
      box(1.29, 0.78, 0.46, 0.8, 'd8c5a5');
      box(1.38, 0.51, 0.025, 0.61, '534940', 0.235);
      box(1.43, 0.42, 0.025, 0.5, '836b4e', 0.25);
      box(1.51, 0.04, 0.024, 0.33, 'd5b983', 0.27);
      box(1.72, 0.19, 0.026, 0.04, 'd5b983', 0.27);
      box(2.09, 0.9, 0.6, 0.075, 'c7ab87');
      box(2.165, 1.01, 0.72, h - 2.165, 'a35636');
    }
    collisioni.push({ id, x, z, w, d, a: -a });
  }
  for (const [nome, { p, i, uv, rgb }] of gruppi) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(i);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mat =
      materiali.get(nome) ??
      new T.MeshStandardMaterial({ name: nome, vertexColors: true, side: T.DoubleSide, roughness: 0.89 });
    const o = new T.Mesh(g, mat);
    o.name = 'Muri_' + nome;
    o.userData.livello = 'C';
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
  }
  return collisioni;
}
