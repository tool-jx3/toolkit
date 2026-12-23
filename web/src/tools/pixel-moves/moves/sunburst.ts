/** 日光束：按住吸收光，放出去之後灰色的風景上色、長出花（改寫自 Moveset UI 的 Publish，MIT）。自給自足。 */
import type { Core, Point } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function sunburst(K: Core, d: MoveData): Move {
  const { clamp, ease, hex } = K;
  const W = 140;
  const H = 74;
  const X = 160;
  const Y = 14;
  const BY = 57;
  const HOLD = Math.round(clamp(d.amount || 1.5, 0.6, 6) * 1000);
  const FLY = HOLD + 150;
  const HIT = FLY + 380;
  const END = HIT + 820;
  const R = K.RAMPS[d.ramp === 'auto' ? 'sun' : d.ramp] ?? K.RAMPS.sun!;
  const h = K.hue(d.hue);
  const name = K.cut(d.name, 98, 1);
  const bw = K.buttonWidth(name);
  const cx = bw / 2;
  const cy = BY + 13;
  const DAY = [
    '#fff3b8',
    '#ffc98a',
    '#f58f7c',
    '#8fe0a0',
    '#3aa56a',
    '#2f8f62',
    '#17604f',
    '#fffef2',
  ].map(hex);
  const DULL = [
    '#ded8ea',
    '#cfc7dd',
    '#bdb4cf',
    '#b3a9c6',
    '#a096b6',
    '#93889f',
    '#7f7490',
    '#f4f0fa',
  ].map(hex);
  const land = (i: number, j: number): number => {
    const b = K.dot(i, j);
    const far = 24 - Math.sin(i * 0.045 + 0.6) * 7 - Math.sin(i * 0.11) * 1.6;
    const near = 31 - Math.sin(i * 0.035 + 2.9) * 6;
    if (j > near) return (j - near) / 9 > b ? 6 : 5;
    if (j > far) return (j - far) / 12 > b ? 4 : 3;
    if (Math.hypot(i - 92, j - 17) < 7.5) return 7;
    const s = j / 14 + (b - 0.5) * 0.8;
    return s < 0.8 ? 0 : s < 1.7 ? 1 : 2;
  };
  const card = (x: number, y: number, bloom: number, grow: number) => {
    const c = K.pal();
    K.panel(x, y, W, H, false, 3);
    for (let j = 0; j < 40; j++)
      for (let i = 0; i < W - 4; i++) {
        if (j < 1 && (i < 1 || i > W - 6)) continue;
        const e = bloom * 160 - Math.hypot(i - W / 2, (j - 20) * 1.4);
        const n = land(i, j);
        K.p(
          x + i + 2,
          y + j + 2,
          bloom > 0 && e > 0
            ? bloom < 1 && e < 4
              ? R[0]!
              : bloom < 1 && e < 9
                ? R[2]!
                : DAY[n]!
            : DULL[n]!,
        );
      }
    const live = bloom > 0.5;
    const tag = K.cut(live ? d.c : d.b, 50);
    const w = K.width(tag) + 10;
    K.text(K.cut(d.a, W - w - 20), x + 8, y + 50, c.fg);
    K.box(x + W - w - 7, y + 48, w, 17, live ? '#14624a' : c.ink);
    K.box(x + W - w - 6, y + 49, w - 2, 15, live ? '#8fe04e' : c.face, 1);
    K.text(tag, x + W - w - 2, y + 50, live ? '#123f33' : c.soft);
    if (grow > 0.02)
      [9, 22, 37, 54, 71, 86, 101, 116, 130].forEach((u, i) => {
        const k = clamp(grow * 1.6 - i * 0.06);
        const z = Math.round(
          (5 + ((i * 7) % 8)) * (k < 1 ? k * (1 + 0.5 * Math.sin(k * Math.PI)) : 1),
        );
        if (z < 1) return;
        K.rect(x + u, y - z, 1, z + 1, '#14624a');
        if (z > 3) {
          K.rect(x + u + 1, y - z + 3, 2, 1, '#3fbf5a');
          K.rect(x + u - 2, y - z + 4, 2, 1, '#3fbf5a');
        }
        if (z > 4) {
          const f = ['#ffb938', '#ff8fb0', '#f6ffc4'][i % 3]!;
          K.rect(x + u - 1, y - z - 2, 3, 3, f);
          K.rect(x + u - 2, y - z - 1, 5, 1, f);
          K.rect(x + u, y - z - 3, 1, 5, f);
          K.rect(x + u, y - z - 1, 1, 1, '#a8431a');
        }
      });
  };
  /** 光從四面八方彎進來，越近越快 */
  const gather = (T: number, lvl: number) => {
    const dark = K.dark;
    const n = Math.round(26 * clamp(0.35 + lvl));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + 0.4;
      const ph = (T * (0.62 + ((i * 37) % 50) / 100) + i * 0.618) % 1;
      for (let j = 0; j < 46; j++) {
        const k = ph * 1.4 - j * 0.0088;
        if (k <= 0 || k >= 1) continue;
        const r = (1 - k) ** 1.25 * 130 * (0.75 + (i % 4) * 0.13);
        const w = a + (i % 3 ? 1 : -1) * (1 - k) * (1 - k) * 1.2;
        const x = cx + Math.cos(w) * (r + bw * 0.41);
        const y = cy + Math.sin(w) * (r * 0.82 + 15);
        if (j > 34 && Math.floor(x + y) & 1) continue;
        K.sq(
          x,
          y,
          j < 14 && k > 0.4 ? 3 : j < 28 ? 2 : 1,
          R[j < 6 ? (dark ? 0 : 2) : j < 18 ? (dark ? 2 : 3) : j < 32 ? 4 : 5]!,
        );
      }
    }
    for (let i = 0; i < 9; i++) {
      const f = T * 0.9 + i * 0.37;
      const s = Math.floor(f) * 7 + i * 13;
      const x = Math.round(cx + Math.cos(s * 2.4) * (40 + ((s * 29) % 70)) * 1.2);
      const y = Math.round(cy + Math.sin(s * 2.4) * (40 + ((s * 29) % 70)) * 0.7);
      const z = Math.round(Math.sin((f % 1) * Math.PI) * 3 * lvl);
      for (let j = -z; j <= z; j++) {
        K.p(x + j, y, R[dark ? 2 : 4]!);
        K.p(x, y + j, R[dark ? 2 : 4]!);
      }
    }
  };
  const ring = (T: number, lvl: number) => {
    if (lvl < 0.25) return;
    const rx = bw / 2 + 13 - lvl * 5;
    const ry = 9 + 3 * Math.sin(T * 5);
    let q: Point | null = null;
    for (let i = 0; i <= 60; i++) {
      const a = Math.PI + (Math.PI * i) / 30;
      const z: Point = [cx + Math.cos(a) * rx, cy + 3 + Math.sin(a) * ry];
      const front = i > 30;
      if (q && (front || Math.abs(z[0] - cx) > bw / 2 + 1)) {
        K.line(q[0], q[1], z[0], z[1], R[front ? 1 : 3]!);
        K.line(q[0], q[1] + 1, z[0], z[1] + 1, R[5]!);
      }
      q = z;
    }
  };
  const plan = (_s: PlayState) => {
    const words = { 招: d.name, 名: d.a };
    const notes: [number, string, number][] = [];
    for (let i = 1; i < 14; i++) notes.push([(HOLD * i) / 14, 'stitch', (i / 14) * 1.4]);
    return {
      ms: END,
      hold: HOLD,
      says: [
        [HOLD * 0.1, K.fill(d.says[0] ?? '', words)],
        [HOLD, K.fill(d.says[1] ?? '', words)],
        [HIT + 700, K.fill(d.says[2] ?? '', words)],
      ] as const,
      cues: [...notes, [HOLD, 'leap'], [HIT, 'sunburst'], [END, 'ready']] as [
        number,
        string,
        number?,
      ][],
      draw(e: number, T: number) {
        const lvl = e < 0 ? 0 : e < HOLD ? e / HOLD : clamp(1 - (e - HOLD) / 140);
        const holding = e >= 0 && e < HOLD;
        const be = e - HIT;
        const bloom = be < 0 ? 0 : ease((be - 60) / 620);
        const grow = clamp((be - 240) / 560);
        const [sx, sy] = be >= 0 ? K.quake(T, clamp(1 - be / 380) * 1.4) : [0, 0];
        const [qx, qy] = holding ? K.quake(T, lvl * 0.5) : [0, 0];
        card(X + sx, Y + sy, bloom, grow);
        if (e < HOLD) K.text(K.cut(d.items[0]?.text ?? '', 130), 1, BY - 15, K.pal().soft);
        K.button(qx, BY + qy, name, h, { down: holding, level: e < HOLD ? 1 : 0, light: lvl, T });
        if (e < 0) return;
        if (holding && lvl > 0.02) {
          gather(T, lvl);
          ring(T, lvl);
        }
        const bx = X + W / 2;
        const by = Y + 34;
        if (e >= HOLD && be < 0) {
          const wind = ease((e - HOLD) / 150);
          const k = clamp((e - FLY) / 380);
          const at = (q: number): Point => {
            const z = q * q * (1.6 - 0.6 * q);
            return [
              cx + (bx - cx) * z,
              cy - 8 + (by - cy + 8) * z - Math.sin(q * Math.PI) * 46 - wind * 16 * (1 - z),
            ];
          };
          if (k > 0.04)
            K.volt(
              Array.from({ length: 16 }, (_, i) => at(Math.max(0, k - i * 0.02))),
              9,
              R,
              0.08,
            );
          K.orb(...at(k), 5 + wind * 6, T, R, 12);
        }
        if (be < 0) return;
        const f = be < 110 ? 0.7 + be / 370 : 1 - ease((be - 110) / 420);
        if (f > 0.02) K.orb(bx, by, 24 * f, T, R, 18);
        K.burst(be, 60, 12, (r) => {
          const a = r() * 6.283;
          const v = 60 + r() * 200;
          return {
            x: bx,
            y: by,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            drag: 3,
            g: 60,
            l: 0.4 + r() * 0.7,
            c: R[1 + Math.floor(r() * 4)]!,
            s: r() < 0.35 ? 2 : 1,
          };
        });
      },
    };
  };
  return {
    start: () => ({ pick: 0, on: [], typed: '', from: 0, to: 0, mode: '' }),
    plan,
    hots: () => [{ id: 'go', label: d.name, role: 'hold', x: 0, y: BY, w: bw, h: 29 }],
    act: (_id, s, e) => (e >= 0 ? null : { s, play: true }),
  };
}
