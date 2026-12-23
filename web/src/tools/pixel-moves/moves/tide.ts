/** 海浪：量表是一條海，推過去就掀起浪、停下來就碎掉（改寫自 Moveset UI 的 Volume，MIT）。自給自足。 */
import type { Core, Point } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function tide(K: Core, d: MoveData): Move {
  const { clamp, hex, noise } = K;
  const X = 48;
  const W = 222;
  const Y = 62;
  const KN = 11;
  const RUN = 950;
  const BREAK = 420;
  const FADE = 378;
  const own = d.ramp === 'auto' ? null : K.RAMPS[d.ramp];
  const SEA = own
    ? [own[0]!, own[1]!, own[2]!, own[3]!, own[4]!, own[5]!, own[6]!]
    : ['#f8feff', '#cdeef7', '#86cfe6', '#3f9fcb', '#226fa8', '#184a80', '#0f2a52'].map(hex);
  const DEEP = 11;
  type Curve = readonly Point[];
  /** 平滑地穿過每一點 */
  const curve = (c: Curve, s: number): Point => {
    const n = c.length - 1;
    const i = Math.min(n - 1, Math.floor(s * n));
    const u = s * n - i;
    const [p0, p1, p2, p3] = [c[Math.max(0, i - 1)]!, c[i]!, c[i + 1]!, c[Math.min(n, i + 2)]!];
    const g = (k: 0 | 1) =>
      0.5 *
      (2 * p1[k] +
        (p2[k] - p0[k]) * u +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u +
        (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u * u * u);
    return [g(0), g(1)];
  };
  const blend = (a: Curve, b: Curve, k: number): Curve =>
    a.map((q, i) => [q[0] + (b[i]![0] - q[0]) * k, q[1] + (b[i]![1] - q[1]) * k]);
  /* 浪背與浪面各三個姿勢：隆起、捲起、倒下 */
  const back = (l: number): Curve[] => [
    [
      [-l, 0],
      [-0.62 * l - 0.15, 0.1],
      [-0.98, 0.36],
      [-0.68, 0.62],
      [-0.47, 0.77],
      [-0.35, 0.84],
      [-0.26, 0.87],
      [-0.2, 0.86],
    ],
    [
      [-l, 0],
      [-0.62 * l - 0.15, 0.14],
      [-0.98, 0.48],
      [-0.55, 0.86],
      [-0.12, 1.02],
      [0.26, 0.95],
      [0.54, 0.72],
      [0.6, 0.5],
    ],
    [
      [-l, 0],
      [-0.62 * l - 0.15, 0.12],
      [-0.9, 0.34],
      [-0.4, 0.62],
      [0.1, 0.74],
      [0.58, 0.62],
      [0.92, 0.3],
      [1.0, 0.02],
    ],
  ];
  const FACE: Curve[] = [
    [
      [0.16, 0],
      [0.12, 0.1],
      [0.05, 0.25],
      [-0.02, 0.42],
      [-0.08, 0.58],
      [-0.12, 0.7],
      [-0.15, 0.8],
      [-0.2, 0.86],
    ],
    [
      [0.16, 0],
      [-0.08, 0.03],
      [-0.29, 0.18],
      [-0.33, 0.42],
      [-0.17, 0.64],
      [0.12, 0.76],
      [0.38, 0.7],
      [0.6, 0.5],
    ],
    [
      [0.16, 0],
      [0.05, 0.02],
      [-0.05, 0.12],
      [0.02, 0.28],
      [0.24, 0.4],
      [0.52, 0.38],
      [0.8, 0.2],
      [1.0, 0.02],
    ],
  ];
  const water = (wx: number, y: number, t: number): number => {
    const q = noise(wx * 0.07 - t * 1.3, y * 0.4 + 40) * 3 - y * 0.1;
    return SEA[q < 1.05 ? 2 : q < 2.2 ? 3 : 4]!;
  };
  /** 一整片水：從量表底部到浪尖。回傳浪尖與浪頂 */
  const sea = (
    x0: number,
    x1: number,
    y1: number,
    H: number,
    c: number,
    f: number,
    rest: (x: number) => number,
    t: number,
  ): Point[] => {
    const on = H > 3;
    const w = Math.ceil(x1 - x0 + 4 + (on ? H * 1.3 + 22 : 2));
    const h = Math.ceil((on ? H * 1.15 : 0) + 24 + DEEP);
    const ox = x1 - x0 + 2;
    const oy = h - 1 - DEEP;
    const tmp = new Uint32Array(w * h);
    const put = (x: number, y: number, q: number) => {
      const u = Math.round(ox + x);
      const v = Math.round(oy - y);
      if (u >= 0 && v >= 0 && u < w && v < h) tmp[v * w + u] = q;
    };
    const l = clamp((x1 - x0) / Math.max(1, H), 0.7, 2.5);
    const bs = back(l);
    const B = blend(blend(bs[0]!, bs[1]!, c), bs[2]!, f);
    const F = blend(blend(FACE[0]!, FACE[1]!, c), FACE[2]!, f);
    if (on) {
      const N = Math.ceil(H * 4.8) + 40;
      const bands = 5 + H * 0.07;
      for (let i = 0; i <= N; i++) {
        const s = i / N;
        const a = curve(B, s);
        const b = curve(F, s);
        const px = a[0] * H;
        const py = a[1] * H + rest(px + x1) * Math.max(0, 1 - s * 2.6);
        const qx = b[0] * H;
        const qy = b[1] * H;
        const th = Math.hypot(px - qx, py - qy);
        const M = Math.ceil(th * 1.15) + 1;
        const foam = 1 + clamp(s * 2 - 0.5) * 3.4 * noise(s * 26 - t * 3, 7);
        let wob = 0;
        for (let j = 0; j <= M; j++) {
          const r = j / M;
          const z = r * th;
          const y = py + (qy - py) * r;
          const x = px + (qx - px) * r;
          if (!(j % 3)) wob = noise(s * 9 - t * 2.4, r * 5) - 0.5;
          if (
            z < foam ||
            (s > 0.74 && noise(s * 40 - t * 4, r * 6) > 0.42 + (r > 0.5 ? 0.22 : 0))
          ) {
            put(x, y, SEA[0]!);
            continue;
          }
          if (z < Math.min(5 + s * 3, 2 + Math.max(0, y) * 0.22)) {
            put(x, y, SEA[1 + (wob > 0.1 || y < 5 ? 1 : 0)]!);
            continue;
          }
          const X_ = Math.round(x + x1);
          const Y_ = Math.round(y);
          const deep = (y - 2) / (9 + H * 0.16);
          if (deep < 1 && deep < K.dot(X_, Y_) * 0.9 + 0.1) {
            put(x, y, water(X_, Y_, t));
            continue;
          }
          const fr = (((r * bands + wob * 1.5) % 1) + 1) % 1;
          put(
            x,
            y,
            SEA[fr < 0.2 ? 5 : fr < 0.46 ? 4 : fr < 0.72 ? 3 : fr < 0.86 ? 2 : r > 0.72 ? 4 : 3]!,
          );
        }
      }
    }
    /* 海面後畫：浪站著的地方沒有泡沫線，接起來是同一片水 */
    for (let x = x0 - x1; x <= 0; x++) {
      const e = x - x0 + x1;
      const top0 = Math.round(rest(x + x1));
      const lo = e === 0 ? DEEP - 2 : e === 1 ? DEEP - 1 : DEEP;
      let k = 0;
      for (let i = 1; i < 8 && !k; i++) if (tmp[(oy - top0 - i) * w + Math.round(ox + x)]) k = i;
      const top = k ? top0 + k - 1 : top0;
      for (let y = -lo; y <= (e === 0 ? -2 : top); y++)
        put(x, y, k || y < top - 2 ? water(x + x1, y, t) : SEA[top - y]!);
    }
    const ends: Point[] = [];
    if (on) {
      const blob = (x: number, y: number, r: number) => {
        for (let j = -5; j <= 5; j++)
          for (let i = -5; i <= 5; i++)
            if (Math.hypot(i, j) <= r) put(x + i, y - j, SEA[j > r * 0.35 ? 1 : 0]!);
      };
      const k = clamp(c * 1.3 + f) * clamp(H / 24);
      for (let i = 0; i < 16; i++) {
        const q = curve(B, Math.min(1, 0.5 + i / 32 + 0.015 * Math.sin(t * 5 + i * 2)));
        const z = (1.4 + noise(i * 3.1, t * 2.2) * 3.4) * (0.5 + H / 90) * k;
        if (z > 0.8) blob(q[0] * H, q[1] * H + z * 0.3, z);
      }
      for (let i = 0; i < 9; i++) {
        const q = curve(B, Math.min(1, 0.8 + i * 0.025));
        const len = ((4 + noise(i * 5, t * 3) * 9) * k * H) / 60;
        const bend = 0.8 + noise(i, t) * 0.8;
        for (let j = 0; j < len; j++) {
          const u = j / len;
          const x = q[0] * H + Math.sin(u * bend * 1.9) * 5 + 1;
          put(x, q[1] * H - j, SEA[0]!);
          if (u < 0.6) put(x - 1, q[1] * H - j, SEA[1]!);
        }
      }
      for (let i = 0; i < 5; i++) {
        const z = (1.2 + noise(i * 7, t * 4) * 3) * clamp(H / 40);
        blob((-0.16 + i * 0.08) * H, z * 0.5 + 1, z);
      }
      for (const s of [1, 0.6]) {
        const q = curve(B, s);
        ends.push([x1 + q[0] * H, y1 - q[1] * H]);
      }
    }
    const ink = K.dark ? SEA[5]! : SEA[6]!;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const q = tmp[y * w + x]!;
        const u = x1 - ox + x;
        const v = y1 - oy + y;
        if (q) {
          K.p(u, v, q);
          continue;
        }
        if (y > oy) continue;
        const lf = x && tmp[y * w + x - 1];
        const rt = x < w - 1 && tmp[y * w + x + 1];
        const up = y && tmp[(y - 1) * w + x];
        const dn = y < h - 1 && tmp[(y + 1) * w + x];
        if (lf && rt && up && dn) K.p(u, v, lf);
        else if (lf || rt || up || dn) K.p(u, v, ink);
      }
    return ends;
  };
  /** 一格：pos 0～1，A 浪高，c 捲了多少，f 倒了多少，swell 海面的起伏 */
  const paint = (
    pos: number,
    A: number,
    c: number,
    f: number,
    swell: number,
    T: number,
    spray: boolean,
  ) => {
    const p = K.pal();
    const top = Y + 8;
    K.text(K.cut(d.name, X - 8), 0, Y + 7, p.fg);
    K.box(X, Y + 8, W, 13, p.ink, 3);
    K.box(X + 1, Y + 9, W - 2, 11, p.edge, 2);
    K.box(X + 1, Y + 11, W - 2, 9, p.face, 2);
    K.text(String(Math.round(pos * 100)), X + W + 8, Y + 7, p.fg, { bold: 1 });
    const kx = X + KN + pos * (W - 2 * KN);
    const H = (38 + 42 * pos) * A;
    const x0 = X + 1;
    const rest = (x: number) =>
      Math.max(
        0,
        (1.5 +
          Math.sin(x * 0.13 - T * 5) * (0.7 + swell * 1.6) +
          Math.sin(x * 0.31 - T * 8) * (0.4 + swell * 1.2) +
          swell * 4 * clamp((x - x0) / 40)) *
          clamp((x - x0) / 9),
      );
    if (pos > 0.004) {
      const ends = sea(x0, Math.round(kx), top, H, c, f, rest, T);
      const [tip, crown] = ends;
      if (spray && tip && crown && H > 8 && c > 0.3) {
        const ms = T * 1000 + 3000;
        K.stream(ms, 0, 1e9, 46, 81, (r) => ({
          x: tip[0] - r() * 10,
          y: tip[1] - r() * 6,
          vx: 30 + r() * 70,
          vy: -30 - r() * 60,
          g: 260,
          l: 0.4 + r() * 0.5,
          c: SEA[Math.floor(r() * 3)]!,
          s: 1 + Math.floor(r() * 2),
        }));
        K.stream(ms, 0, 1e9, 18, 82, (r) => ({
          x: crown[0] - 10 + r() * 20,
          y: crown[1] - 2,
          vx: -20 + r() * 30,
          vy: -20 - r() * 40,
          g: 200,
          l: 0.4 + r() * 0.4,
          c: SEA[1]!,
        }));
      }
    }
    const ink = hex(K.dark ? '#ffe9e2' : '#241339');
    const hue = K.hue(d.hue);
    for (let j = -11; j <= 11; j++)
      for (let i = -11; i <= 11; i++) {
        const r = Math.hypot(i, j);
        if (r > 10.4) continue;
        K.p(
          Math.round(kx) + i,
          Y + 14 + j,
          r > 9.3
            ? ink
            : Math.hypot(i + 3.5, j + 4) < 2.4
              ? hex('#ffffff')
              : Math.hypot(i + 1.5, j + 2) > 8.6
                ? hex(hue.d)
                : Math.hypot(i + 2.5, j + 3) < 5.2
                  ? hex(hue.l)
                  : hex(hue.m),
        );
      }
  };
  const splash = (ms: number, x: number, n: number, power: number, seed: number) =>
    K.burst(ms, n, seed, (r) => {
      const a = -Math.PI * (0.12 + r() * 0.7);
      const q = power * (0.3 + r());
      return {
        x: x + (r() - 0.5) * 16,
        y: Y + 9,
        vx: Math.cos(a) * q,
        vy: Math.sin(a) * q,
        g: 330,
        drag: 0.8,
        l: 0.5 + r() * 0.6,
        c: SEA[Math.floor(r() * 4)]!,
        s: 1 + Math.floor(r() * 2.6),
      };
    });
  const place = (v: number) => X + KN + v * (W - 2 * KN);
  const curl = (A: number) => clamp(A * 1.7 - 0.35);
  /* ---- 玩家拉的時候：浪跟著手的速度，只有這裡要累加 ---- */
  const live = {
    pos: 0,
    v: 0,
    A: 0,
    swell: 0,
    last: -1,
    quiet: 0,
    brk: null as null | { e: number; A: number; x: number; hit: number },
  };
  const drag = (s: PlayState, e: number, T: number, says: [number, string][]) => {
    const dt = clamp(T - live.last, 0, 0.04);
    live.last = T;
    const was = live.pos;
    live.v += ((s.to / 100 - live.pos) * 160 - live.v * 24) * dt;
    live.pos = clamp(live.pos + live.v * dt);
    const vx = dt ? ((live.pos - was) / dt) * (W - 2 * KN) : 0;
    const goal = K.calm || live.brk ? 0 : Math.max(clamp(vx / 190), clamp(-vx / 300) * 0.22);
    live.A += (goal - live.A) * (1 - Math.exp(-dt * (goal > live.A ? 8 : live.brk ? 0 : 1.5)));
    live.swell += (clamp(Math.abs(vx) / 260) - live.swell) * (1 - Math.exp(-dt * 4));
    const still = Math.abs(s.to / 100 - live.pos) < 0.006;
    if (!live.brk && live.A > 0.42 && goal < 0.12 && still)
      live.brk = { e, A: live.A, x: place(live.pos), hit: 0 };
    let { A } = live;
    let c = curl(A);
    let f = 0;
    if (live.brk) {
      const b = live.brk;
      const z = (e - b.e) / BREAK;
      c = curl(b.A);
      f = K.smooth(z);
      A = b.A * (1 - 0.12 * clamp(z));
      if (z >= 1) {
        const k = clamp((e - b.e - BREAK) / FADE);
        A *= (1 - k) ** 1.6;
        live.swell = Math.max(live.swell, 1 - k);
        if (k >= 1 && !b.hit) {
          b.hit = 1;
          live.A = 0;
        }
        if (e - b.e - BREAK > 1300) live.brk = null;
      }
    }
    live.quiet = still && !(live.brk && !live.brk.hit) ? live.quiet + dt : 0;
    if (live.quiet > 0.3 && says.length === 1) says.push([e, result(s.from, s.to)]);
    paint(live.pos, A, c, f, live.swell, T, !live.brk);
    if (live.brk) {
      const b = live.brk;
      const H = (38 + 42 * live.pos) * b.A;
      splash(e - b.e - BREAK, b.x + H, Math.round(90 * b.A), 170, 5);
      splash(e - b.e - BREAK, b.x + H * 0.5, Math.round(40 * b.A), 110, 6);
    }
  };
  const result = (from: number, to: number) =>
    K.fill((to >= from ? d.says[1] : d.says[2]) ?? '', {
      名: d.name,
      值: to,
      差: Math.abs(to - from),
    });
  const plan = (s: PlayState) => {
    const says: [number, string][] = [[0, K.fill(d.says[0] ?? '', { 名: d.name })]];
    if (s.mode === 'live')
      return {
        ms: 0,
        says,
        cues: [[0, 'surf', 0.8]] as [number, string, number?][],
        draw: (e: number, T: number) => drag(s, Math.max(0, e), T, says),
      };
    const from = s.from / 100;
    const to = s.to / 100;
    const up = to > from;
    const amp = K.calm
      ? 0
      : up
        ? clamp(0.35 + (to - from) * 1.7, 0.4, 1)
        : clamp((from - to) * 0.7, 0, 0.3);
    const breaks = amp > 0.35;
    says.push([RUN + (breaks ? BREAK + 300 : 150), result(s.from, s.to)]);
    return {
      ms: RUN + (breaks ? BREAK + FADE : 200),
      says,
      cues: (breaks
        ? [
            [0, 'surf', (RUN + BREAK) / 1000],
            [RUN + BREAK, 'thud'],
            [RUN + BREAK, 'poof'],
          ]
        : [[0, 'surf', 0.8]]) as [number, string, number?][],
      draw(e: number, T: number) {
        const pos = e < 0 ? from : from + (to - from) * K.smooth(e / RUN);
        let A = 0;
        let f = 0;
        let swell = 0;
        if (e >= 0) {
          A = amp * K.ease(e / 620);
          swell = clamp(e / 250) * Math.exp(-Math.max(0, e - RUN - BREAK) / 380);
          const b = e - RUN;
          if (b > 0 && breaks) {
            f = K.smooth(b / BREAK);
            A = amp * (1 - 0.12 * clamp(b / BREAK)) * (1 - clamp((b - BREAK) / FADE)) ** 1.6;
          } else if (b > 0) A = amp * Math.exp(-b / 200);
        }
        paint(pos, A, breaks ? curl(e < RUN ? A : amp) : 0, f, swell, T, breaks && e < RUN + BREAK);
        if (breaks && e >= RUN + BREAK) {
          const H = (38 + 42 * to) * amp;
          splash(e - RUN - BREAK, place(to) + H, Math.round(90 * amp), 170, 5);
          splash(e - RUN - BREAK, place(to) + H * 0.5, Math.round(40 * amp), 110, 6);
        }
        if (e < 0) K.cursor(place(from) + (up ? 22 : -14), Y + 14, T);
      },
    };
  };
  return {
    start: () => ({ pick: 0, on: [], typed: '', from: d.from, to: d.to, mode: '' }),
    plan,
    hots: (s, e) => [
      {
        id: 'range',
        label: d.name,
        role: 'range',
        x: X,
        y: Y - 2,
        w: W,
        h: 30,
        value: s.mode === 'live' || e >= 0 ? s.to : s.from,
      },
    ],
    act(_id, s, e, ms, value) {
      if (s.mode !== 'live' && e >= 0 && e < ms) return null;
      const to = Math.round(clamp(Number(value) || 0, 0, 100));
      const cur = s.mode === 'live' || e >= 0 ? s.to : s.from;
      if (s.mode !== 'live')
        Object.assign(live, {
          pos: cur / 100,
          v: 0,
          A: 0,
          swell: 0,
          last: -1,
          quiet: 0,
          brk: null,
        });
      const fresh = s.mode !== 'live' || live.quiet > 0.3;
      if (fresh) live.quiet = 0;
      return { s: { ...s, from: fresh ? cur : s.from, to, mode: 'live' }, play: fresh };
    },
  };
}
