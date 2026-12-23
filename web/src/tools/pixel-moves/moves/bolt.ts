/** 落雷：三道閃電把開關打過去，電流一路灌進電池（改寫自 Moveset UI 的 Toggle，MIT）。自給自足，會放進玩家的 HTML。 */
import type { Core } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function bolt(K: Core, d: MoveData): Move {
  const { clamp, hex } = K;
  const X = 6;
  const Y = 50;
  const BX = 168;
  const BY = 18;
  const GAP = 117;
  const HIT = [300, 300 + GAP, 300 + 2 * GAP];
  const POSE = HIT[2]! + 30;
  const FLOW = POSE + 330;
  const END = FLOW + 740;
  const V = K.RAMPS[d.ramp === 'auto' ? 'volt' : d.ramp] ?? K.RAMPS.volt!;
  const knob = (e: number, off: boolean) => {
    if (off) return e < 0 ? 1 : Math.exp(-e / 40);
    let k = 0;
    HIT.forEach((t, i) => {
      if (e >= t) k += ((i + 1) / 3 - k) * (1 - Math.exp(-(e - t) / 38));
    });
    return clamp(k);
  };
  const pill = (x: number, y: number, k: number, lit: boolean, pose: boolean) => {
    const ink = K.dark ? '#e6dffc' : '#241339';
    const off = ['#d8d1e2', '#bdb3ca', '#9d92ad'].map(hex);
    const gold = [V[1]!, V[3]!, V[4]!];
    const kx = 16.5 + 33 * k;
    for (let j = 0; j < 33; j++)
      for (let i = 0; i < 66; i++) {
        const px = i + 0.5;
        const py = j + 0.5;
        const r = Math.hypot(px - clamp(px, 16.5, 49.5), py - 16.5);
        if (r > 16.2) continue;
        const g = lit || (px < kx && k > 0.02) ? gold : off;
        let c = r > 15 ? (pose ? V[2]! : hex(ink)) : py < 5 ? g[2]! : py > 28 ? g[0]! : g[1]!;
        const e = Math.hypot(px - kx, py - 16.5);
        if (e < 12.4)
          c =
            e > 11.2
              ? hex(ink)
              : pose
                ? V[2]!
                : py > 23
                  ? hex(lit ? '#ffd95a' : '#d5cde2')
                  : py < 9 && e < 9.5
                    ? hex('#ffffff')
                    : hex(lit ? '#fff9c4' : '#f6f2fb');
        else if (pose && r <= 15) c = hex('#241339');
        K.p(x + i, y + j, c);
      }
  };
  const battery = (x: number, y: number, cells: number, lit: boolean) => {
    const c = K.pal();
    K.box(x, y, 124, 50, c.ink, 3);
    K.box(x + 2, y + 2, 120, 46, c.face);
    K.box(x + 2, y + 44, 120, 4, c.edge, 1);
    K.box(x + 124, y + 15, 7, 20, c.ink);
    K.rect(x + 123, y + 17, 6, 16, c.face);
    for (let i = 0; i < 5; i++) {
      const u = x + 6 + i * 23;
      const on = i < cells;
      K.rect(u, y + 6, 20, 36, on ? (lit ? V[4]! : '#2f8a55') : c.edge);
      if (on) {
        K.rect(u, y + 6, 20, 32, lit ? V[3]! : '#4fc47c');
        K.rect(u, y + 6, 20, 3, lit ? V[1]! : '#a5efbd');
        K.rect(u + 2, y + 12, 2, 18, lit ? V[1]! : '#a5efbd');
      }
    }
  };
  const plan = (s: PlayState) => {
    const off = s.mode === 'off';
    const words = { 招: d.name };
    const strikes = [
      { dx: -64, at: 0.3, w: K.calm ? 3 : 7 },
      { dx: 58, at: 0.65, w: K.calm ? 3 : 7 },
      { dx: -8, at: 0.75, w: K.calm ? 3 : 11 },
    ];
    return {
      ms: off ? 500 : END,
      says: off
        ? ([[0, K.fill(d.says[2] ?? '', words)]] as const)
        : ([
            [0, K.fill(d.says[0] ?? '', words)],
            [END - 60, K.fill(d.says[1] ?? '', words)],
          ] as const),
      cues: off
        ? ([[0, 'leak']] as const)
        : ([
            [0, 'tick'],
            [HIT[0]!, 'crack', 0.7],
            [HIT[1]!, 'crack', 0.7],
            [HIT[2]!, 'crack', 1],
            [FLOW, 'zap', 0.7],
            [END, 'ready'],
          ] as const),
      draw(e: number, T: number) {
        const lit = off ? e < 0 : e >= FLOW;
        const flow = !off && lit && e < END ? e - FLOW : -1;
        const k = knob(e, off);
        const pose = !off && e >= POSE && e < FLOW;
        let jolt = 0;
        if (!off) for (const t of HIT) if (e >= t) jolt = clamp(1 - (e - t) / 160);
        const [qx, qy] = K.quake(T, jolt * 1.3);
        const [bx, by] = flow >= 0 ? K.quake(T + 3, 0.7) : [0, 0];
        K.text(K.cut(d.name, 140), X, Y - 16, K.pal().fg);
        battery(
          BX + bx,
          BY + by,
          flow >= 0
            ? Math.floor(clamp(flow / 620) * 5.99)
            : lit
              ? Math.floor(T * 8) % 6
              : (Math.floor(T * 1.4) % 2) + 1,
          lit,
        );
        const cap = K.cut(lit && flow < 0 ? d.b : d.a, 128);
        K.text(cap, BX + 1, BY + 54, K.pal().soft);
        pill(X + qx, Y + qy + Math.round(jolt * 3), k, lit, pose);
        if (off) {
          K.burst(e, 14, 40, (r) => ({
            x: X + 20 + (r() - 0.5) * 30,
            y: Y + 33,
            vx: (r() - 0.5) * 30,
            vy: 10 + r() * 50,
            g: 160,
            l: 0.3 + r() * 0.3,
            c: V[r() < 0.5 ? 3 : 4]!,
          }));
          return;
        }
        if (e < 0) return;
        strikes.forEach((b, i) => {
          const a = e - HIT[i]!;
          const cx = X + 66 * b.at;
          const cy = Y + 16;
          K.burst(a, 16, 20 + i, (r) => {
            const z = -Math.PI * r();
            const v = 60 + r() * 130;
            return {
              x: cx,
              y: cy,
              vx: Math.cos(z) * v,
              vy: Math.sin(z) * v,
              g: 320,
              l: 0.25 + r() * 0.35,
              c: V[2 + Math.floor(r() * 3)]!,
              s: r() < 0.3 ? 2 : 1,
            };
          });
          if (a < 0 || a > 210) return;
          const f = a < 100 ? 1 : 1 - (a - 100) / 110;
          const sd = i * 61 + Math.floor(a / 45);
          const pts = K.jag(cx + b.dx, -K.OY - 6, cx, cy, 7, 17, sd);
          for (let q = 1; q < 6; q += 2) {
            const [x, y] = pts[q]!;
            const side = q & 2 ? 1 : -1;
            if (f > 0.5)
              K.volt(K.jag(x, y, x + side * (22 + q * 3), y + 30, 5, 6, sd + q * 9), 1, V, 0.4);
          }
          K.volt(pts, Math.max(1, Math.round(b.w * f)), V);
          K.orb(cx, cy, (6 + b.w * 0.7) * f, T, V, 13);
        });
        if (e >= FLOW)
          K.burst(e - FLOW, 34, 30, (r, i) => {
            const a = (i / 34) * 6.283;
            const v = 90 + r() * 70;
            return {
              x: X + 33 + 31 * Math.cos(a),
              y: Y + 16 + 15 * Math.sin(a),
              vx: Math.cos(a) * v,
              vy: Math.sin(a) * v,
              l: 0.28 + r() * 0.2,
              drag: 3,
              c: V[i % 2 ? 2 : 3]!,
              s: i % 3 ? 1 : 2,
            };
          });
        if (flow >= 0) {
          const ax = X + 64;
          const ay = Y + 16;
          const tx = BX;
          const ty = BY + 25;
          const reach = clamp(flow / 90);
          const f = flow > 600 ? 1 - (flow - 600) / 140 : 1;
          for (let i = 0; i < 3; i++)
            K.volt(
              K.jag(
                ax,
                ay,
                ax + (tx - ax) * reach,
                ay + (ty - ay) * reach,
                i ? 8 : 7,
                i ? 24 : 13,
                Math.floor(flow / 55) * 7 + i * 31,
                true,
              ),
              Math.max(1, Math.round((i ? 1 : 5) * f)),
              V,
              0.9,
            );
          K.orb(ax, ay, 7 * f, T, V, 11);
          if (reach >= 1) K.orb(tx, ty, 9 * f, T + 3, V, 13);
          K.stream(flow, 90, 600, 60, 33, (r) => ({
            x: tx,
            y: ty,
            vx: -40 - r() * 80,
            vy: (r() - 0.5) * 160,
            g: 200,
            l: 0.35,
            c: V[3]!,
          }));
        }
        /* 通電之後，偶爾有小電弧爬過開關 */
        if (e >= END + 500) {
          const n = Math.floor(e / 1100);
          const z = e % 1100;
          if (z < 150) {
            const a = K.pick256(n * 7);
            const y = a < 0.6 ? Y : Y + 33;
            K.volt(
              K.jag(X + 10 + a * 33, y, X + 30 + a * 33, y, 5, 6, n * 13 + Math.floor(z / 50)),
              1,
              V,
              1,
            );
          }
        }
      },
    };
  };
  return {
    start: () => ({ pick: 0, on: [], typed: '', from: 0, to: 0, mode: '' }),
    plan,
    hots: (s, e) => [
      {
        id: 'go',
        label: d.name,
        role: 'button',
        x: X,
        y: Y,
        w: 66,
        h: 33,
        checked: s.mode === 'off' ? e < 0 : e >= 0,
      },
    ],
    /* 開了可以再關，關了可以再開 */
    act: (_id, s, e, ms) =>
      e >= 0 && e < ms
        ? null
        : { s: { ...s, mode: e >= 0 && s.mode === '' ? 'off' : '' }, play: true },
  };
}
