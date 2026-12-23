/** 藤蔓吸取：種子落到對方身上，藤蔓纏住，一點一點吸過來養大自己的花（改寫自 Moveset UI 的 Transfer，MIT）。自給自足。 */
import type { Core, Point } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function drain(K: Core, d: MoveData): Move {
  const { clamp, hex, noise } = K;
  const W = 98;
  const H = 44;
  const Y = 46;
  const BX = 202;
  const SEED = 430;
  const GAP = 95;
  const DRY = 470 + 10 * GAP + 560;
  const END = SEED + DRY + 420;
  const G = ['#e9ffb8', '#a6e35a', '#4fb548', '#1f7f49', '#0d3f33'].map(hex);
  const GOLD = ['#fff6c0', '#ffd24a', '#e08a1c', '#8a4a10'].map(hex);
  const EARTH = ['#c98a55', '#8f5630', '#4a2a1c'].map(hex);
  const h = K.hue(d.hue);
  const name = K.cut(d.name, 78, 1);
  const bw = K.buttonWidth(name);
  const GX = Math.round(150 - bw / 2);
  const full = Math.max(1, d.from + d.amount);
  const STEM: Point = [Math.round(W * 0.72), Y];
  const card = (x: number, who: string, v: number, tint: string) => {
    const c = K.pal();
    K.panel(x, Y, W, H, false, 3);
    K.rect(x + 3, Y + 6, 2, H - 14, tint);
    K.text(K.cut(who, W - 18), x + 10, Y + 5, c.soft);
    const n = String(v);
    K.text(n, x + 10, Y + 16, c.fg, { z: 2 });
    K.text(K.cut(d.c, 30), x + 14 + K.width(n) * 2, Y + 23, c.soft);
  };
  const leaf = (x: number, y: number, a: number, len: number, w = 0.34) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (const ink of [1, 0])
      for (let u = 0; u <= Math.ceil(len) * 2; u++) {
        const q = u / 2;
        const th = Math.sin(clamp(q / len) ** 0.8 * Math.PI) * len * w + (ink ? 1.2 : 0);
        for (let v = -th; v <= th; v += 0.5)
          K.p(
            Math.round(x + c * q - s * v),
            Math.round(y + s * q + c * v),
            ink
              ? G[4]!
              : Math.abs(v) < 0.5 && q > 1
                ? G[3]!
                : (c > 0 ? v < 0 : v > 0)
                  ? G[1]!
                  : G[2]!,
          );
      }
  };
  /** size 0.6～7；pop 是剛喝到一口之後幾毫秒。6 以上會開花 */
  const plant = (size: number, pop: number, T: number) => {
    const [x, y] = STEM;
    const hh = 7 + size * 4.2;
    const b = pop >= 0 && pop < 260 ? Math.sin((pop / 260) * Math.PI) * 2.4 : 0;
    const sway = K.calm ? 0 : Math.sin(T * 1.7) * 0.05;
    const at = (u: number): Point => [
      x + Math.sin(u * 2.6) * 2.4 + sway * hh * u * u * 3,
      y - u * (hh + b),
    ];
    for (const [w, c] of [
      [4, G[4]!],
      [2, G[3]!],
    ] as const)
      for (let i = 0; i <= hh; i++) K.sq(...at(i / hh), w, c);
    const n = Math.max(1, Math.round(size));
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / (n + 0.6);
      const len = (6 + (1 - u) * 6 + b) * Math.min(1, size - i + 0.3);
      if (len > 1)
        leaf(
          ...at(u),
          i & 1 ? -0.42 - u * 0.3 + sway * 3 : Math.PI + 0.42 + u * 0.3 + sway * 3,
          len,
        );
    }
    const [X, Z] = at(1);
    if (size >= 5.9) {
      for (const [s, c] of [
        [5, '#8c2450'],
        [3, '#ff9ac0'],
      ] as const)
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * 6.283 + sway * 4;
          K.sq(X + Math.cos(a) * 4, Z - 2 + Math.sin(a) * 4, s, hex(c));
        }
      K.sq(X, Z - 2, 4, GOLD[1]!);
      K.p(X - 1, Z - 3, GOLD[0]!);
    } else {
      leaf(X, Z + 1, -Math.PI / 2 - 0.5, 5 + b, 0.3);
      leaf(X, Z + 1, -Math.PI / 2 + 0.5, 5 + b, 0.3);
    }
    for (let i = -6; i <= 6; i++)
      for (let j = 0; j < 3 - Math.abs(i) / 3; j++)
        K.p(x + i, y - j, EARTH[j === 0 ? 2 : (i * 7 + j * 3) % 5 ? 1 : 0]!);
  };
  /** 吸過來的一點生命 */
  const drop = (x: number, y: number, a: number) => {
    const w = Math.max(1, Math.abs(Math.cos(a)) * 4.4);
    for (let j = -5; j <= 5; j++)
      for (let i = -6; i <= 6; i++) {
        const r = Math.hypot((i / w) * 4.4, j);
        if (r < 5.2)
          K.p(
            Math.round(x) + i,
            Math.round(y) + j,
            GOLD[r > 4 ? 3 : i < 0 && r > 2.6 ? 0 : r < 1.4 && w > 2.4 ? 2 : 1]!,
          );
      }
  };
  const plan = (s: PlayState) => {
    const sum = Math.min(d.amount, s.to);
    const words = { 招: d.name, 甲: d.a, 乙: d.b, 量: sum, 單: d.c };
    const size = (v: number) => clamp((v / full) * 6.2, 0.6, 7);
    const tx = BX + W / 2;
    const top: Point = [STEM[0], STEM[1] - 7 - size(s.from) * 4.2];
    const path = (i: number, q: number): Point => {
      const x0 = tx + ((i * 37) % 50) - 25;
      return [
        x0 + (top[0] - x0) * q,
        Y + (top[1] - Y) * q - Math.sin(q * Math.PI) * (22 + (i % 3) * 5),
      ];
    };
    const cues: [number, string, number?][] = [
      [0, 'leap'],
      [SEED, 'thud'],
    ];
    for (let i = 0; i < 10; i++)
      cues.push([SEED + 470 + i * GAP, 'gulp', i], [SEED + 1030 + i * GAP, 'stitch', i / 12]);
    cues.push([END, 'ready']);
    return {
      ms: END,
      says: [
        [0, K.fill(d.says[0] ?? '', words)],
        [SEED + 470, K.fill(d.says[1] ?? '', words)],
        [END, K.fill(d.says[2] ?? '', words)],
      ] as const,
      cues,
      draw(e: number, T: number) {
        const z = e - SEED;
        const sent = e < 0 ? 0 : clamp(Math.floor((z - 470) / GAP) + 1, 0, 10);
        const got = e < 0 ? 0 : clamp(Math.floor((z - 470 - 560) / GAP) + 1, 0, 10);
        const mine = Math.round(s.from + (sum * got) / 10);
        const smooth = s.from + sum * clamp((z - 1030 + GAP) / (GAP * 10));
        card(0, d.a, mine, '#2fa35a');
        card(BX, d.b, Math.round(s.to - (sum * sent) / 10), '#e63a3f');
        K.button(GX, Y + 8, name, h, {
          down: e >= 0 && e < 90,
          level: e < 0 || e >= END ? 1 : clamp(e / END, 0.02, 0.98),
        });
        const pop = got && got < 10 ? (z - 1030) % GAP : got === 10 ? z - 1030 - 9 * GAP : -1;
        plant(size(e < 0 ? s.from : smooth), pop, T);
        if (e < 0) {
          K.cursor(GX - 2, Y + 21, T);
          return;
        }
        if (z < 0) {
          const k = e / SEED;
          leaf(
            top[0] + (tx - top[0]) * k,
            top[1] + (Y - top[1]) * k - Math.sin(k * Math.PI) * 30,
            T * 14,
            8,
            0.4,
          );
          return;
        }
        K.burst(z, 16, 21, (r) => ({
          x: tx,
          y: Y,
          vx: (r() - 0.5) * 120,
          vy: -20 - r() * 90,
          g: 320,
          l: 0.3 + r() * 0.4,
          c: G[1 + Math.floor(r() * 3)]!,
          s: 1 + Math.floor(r() * 2),
        }));
        const dead = clamp((z - DRY) / 420);
        if (dead < 1) {
          const wide = clamp(z / 460);
          const reach = (W + H) * (1 - (1 - wide) ** 2) * 0.97;
          const at = (a: number, g: number): [number, number, number, number] => {
            const w = Math.sin(a * 0.34) * 1.4;
            if (a < W / 2) return [tx + g * a, Y - 1 + w, 0, -1];
            if (a < W / 2 + H) return [tx + g * (W / 2 + w), Y + a - W / 2, g, 0];
            return [tx + g * (W / 2 - (a - W / 2 - H)), Y + H + w, 0, 1];
          };
          const fall = dead * dead * 26;
          const gone = (a: number, g: number) => dead > 0 && noise(a * 0.3, g + 3) < dead;
          const beat = (a: number) => !dead && (a * 0.08 + T * 7) % 3 < 0.5;
          for (const w of [4, 2])
            for (const g of [-1, 1])
              for (let a = 0; a < reach; a++) {
                if (gone(a, g)) continue;
                const [x, y] = at(a, g);
                K.sq(
                  x,
                  y + fall,
                  w + (beat(a) ? 2 : 0),
                  dead ? EARTH[w === 4 ? 2 : 1]! : w === 4 ? G[4]! : beat(a) ? G[1]! : G[3]!,
                );
              }
          for (const g of [-1, 1])
            for (let a = 9; a < reach - 4; a += 15) {
              if (gone(a, g)) continue;
              const [x, y, nx, ny] = at(a, g);
              if (dead) K.sq(x + nx * 3, y + ny * 3 + fall, 3, EARTH[0]!);
              else
                leaf(
                  x,
                  y,
                  Math.atan2(ny, nx) + (Math.floor(a / 15) & 1 ? 0.7 : -0.7),
                  7 * clamp((reach - a) / 14) + 1,
                );
            }
        }
        for (let i = 0; i < 10; i++) {
          const k = (z - 470 - i * GAP) / 560;
          if (k >= 1) {
            K.burst((k - 1) * 560, 4, 220 + i, (r) => ({
              x: top[0],
              y: top[1],
              vx: (r() - 0.5) * 70,
              vy: -20 - r() * 40,
              g: 160,
              l: 0.35,
              c: GOLD[Math.floor(r() * 2)]!,
            }));
            continue;
          }
          if (k < 0) continue;
          const q = K.smooth(k);
          for (let j = 4; j > 0; j--)
            K.sq(...path(i, clamp(q - j * 0.035)), 2, GOLD[j < 3 ? 2 : 3]!);
          drop(...path(i, q), T * 11 + i);
        }
      },
    };
  };
  return {
    start: () => ({ pick: 0, on: [], typed: '', from: d.from, to: d.to, mode: '' }),
    plan,
    hots: (s, e) =>
      (e < 0 ? s.to : s.to - Math.min(d.amount, s.to)) > 0
        ? [{ id: 'go', label: d.name, role: 'button', x: GX, y: Y + 8, w: bw, h: 29 }]
        : [],
    act(_id, s, e, ms) {
      if (e < 0) return { s, play: true };
      if (e < ms) return null;
      const sum = Math.min(d.amount, s.to);
      return s.to - sum > 0
        ? { s: { ...s, from: s.from + sum, to: s.to - sum }, play: true }
        : null;
    },
  };
}
