/** 替身：卡片跳出畫面，留下縫起來的布娃娃頂著，縫完就回來（改寫自 Moveset UI 的 Refresh，MIT）。自給自足。 */
import type { Core, Sprite } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function decoy(K: Core, d: MoveData): Move {
  const { C, clamp, hex, noise } = K;
  const W = 150;
  const H = 66;
  const X = 150 + W / 2;
  const Y = 86;
  const BY = 57;
  const DROP = 380;
  const LAND = DROP + 300;
  const SEW = LAND + 620;
  const LOAD = Math.round(clamp(d.amount || 2.6, 1, 10) * 1000);
  const BACK = SEW + LOAD;
  const HIT = BACK + 230;
  const END = HIT + 420;
  const h = K.hue(d.hue);
  const name = K.cut(d.name, 98, 1);
  const bw = K.buttonWidth(name);
  /* ---- 卡片：頭像、名字、一行字、HP ---- */
  const face = (x: number, y: number) => {
    const ink = hex(K.pal().ink);
    for (let j = 0; j < 27; j++)
      for (let i = 0; i < 27; i++) {
        const u = (i - 13) / 1.22;
        const v = (j - 13) / 1.22;
        const r = Math.hypot(u, v);
        if (r > 11) continue;
        const f = Math.hypot(u * 1.1, v - 0.4);
        const c =
          r > 10.1
            ? ink
            : f < 5.4 && v > -3
              ? Math.abs(v - 0.6) < 0.5 && Math.abs(Math.abs(u) - 2.6) < 0.6
                ? C.ink
                : v > 3.6
                  ? hex('#e0a47c')
                  : hex('#f4c39a')
              : v > 6 && Math.abs(u) < 8
                ? hex(h.m)
                : Math.hypot(u, v + 1) < 7.2 && (v < -2.4 || (Math.abs(u) > 5 && v < 5))
                  ? hex('#4a2b4f')
                  : hex('#ffd766');
        K.p(x + i, y + j, c);
      }
  };
  const card = (after: boolean): Sprite =>
    K.sprite(W, H, () => {
      const c = K.pal();
      K.panel(0, 0, W, H, false, 3);
      face(8, 8);
      K.text(K.cut(d.a, W - 50), 42, 9, c.fg);
      K.text(K.cut(after ? d.c : d.b, W - 50), 42, 23, c.soft);
      const k = clamp((after ? d.to : d.from) / 100);
      K.box(8, 44, W - 16, 11, c.ink, 2);
      K.box(9, 45, W - 18, 9, c.edge, 1);
      const w = Math.round((W - 20) * k);
      const t =
        k > 0.5
          ? ['#a8ee8a', '#2fa35a']
          : k > 0.25
            ? ['#ffe9a0', '#e8a01c']
            : ['#ff9d8c', '#e63a3f'];
      if (w > 0) {
        K.rect(10, 46, w, 7, t[1]!);
        K.rect(10, 46, w, 2, t[0]!);
      }
    });
  /* ---- 布娃娃 ---- */
  const G = (W - 22) / 12;
  const seam: [number, number][] = [];
  for (let i = 0; i < 13; i++) seam.push([Math.round(11 + i * G), 6]);
  for (let i = 0; i < 4; i++) seam.push([W - 7, 15 + i * 11]);
  for (let i = 12; i >= 0; i--) seam.push([Math.round(11 + i * G), H - 7]);
  for (let i = 3; i >= 0; i--) seam.push([6, 15 + i * 11]);
  const cross = (x: number, y: number, c: number) => {
    for (let i = -2; i <= 2; i++) {
      K.p(x + i, y + i, c);
      K.p(x + i, y - i, c);
    }
  };
  const makeDoll = (): Sprite =>
    K.sprite(W, H, () => {
      const cloth = ['#fff6dd', '#f6dfb0', '#e3bf86', '#c08e58'].map(hex);
      const ink = hex('#4a2b2f');
      /* 針腳把邊緣拉進去，針腳之間鼓起來 */
      const lump = (a: number, n: number, g: number) =>
        a > 5 && a < n - 5
          ? 3.2 * (1 - Math.sqrt(Math.abs(Math.cos(((a - 11 + g / 2) * Math.PI) / g))))
          : 0;
      const inside = (i: number, j: number) => {
        const l = 1 + lump(j - 4, H, 11);
        const t = 1 + lump(i, W, G);
        if (i < l || i > W - 1 - l || j < t || j > H - 1 - t) return false;
        return (
          Math.hypot(Math.max(10 - i, i - (W - 11), 0), Math.max(10 - j, j - (H - 11), 0)) <= 9.4
        );
      };
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          if (!inside(i, j)) continue;
          const edge =
            !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 2);
          const near = Math.min(i, W - 1 - i, j, H - 1 - j);
          const s = clamp(
            0.7 +
              ((j / H) * 2 - 1) * 0.95 +
              ((i / W) * 2 - 1) * 0.3 +
              (near < 6 ? (j > H / 2 ? 0.45 : -0.35) : 0) +
              Math.max(0, 1 - Math.abs(near - 6) / 2) * 0.8 +
              (noise(i * 0.1, j * 0.14) - 0.5) * 0.7,
            0,
            2.99,
          );
          K.p(i, j, edge ? ink : cloth[Math.floor(s) + (s % 1 > K.dot(i, j) ? 1 : 0)]!);
        }
      /* 補丁：邊緣一圈，裡面一圈縫線 */
      const patch = (
        on: (i: number, j: number) => boolean,
        x: number,
        y: number,
        w: number,
        hh: number,
        col: (i: number, j: number) => string,
      ) => {
        const lone = (i: number, j: number, n: number) =>
          !on(i - n, j) || !on(i + n, j) || !on(i, j - n) || !on(i, j + n);
        for (let j = 0; j < hh; j++)
          for (let i = 0; i < w; i++)
            if (on(i, j))
              K.p(
                x + i,
                y + j,
                lone(i, j, 1) ? ink : lone(i, j, 2) && (i + j) % 4 < 2 ? cloth[0]! : hex(col(i, j)),
              );
      };
      const strip = (w: number, hh: number, b: number) => (i: number, j: number) => {
        const o = Math.round(Math.sin(i * 0.12 + b) * 1.1) + 1;
        return i >= 0 && i < w && j >= o && j < hh - 2 + o;
      };
      patch(
        (i, j) => Math.hypot(i - 11, j - 11) < 11,
        12,
        10,
        23,
        23,
        (_, j) => (j > 15 ? '#b5713f' : '#d08f56'),
      );
      for (const x of [18, 27]) {
        K.rect(x - 1, 17, 5, 5, ink);
        K.rect(x, 18, 3, 3, '#5b86d8');
        K.rect(x + 1, 19, 1, 1, ink);
      }
      K.rect(20, 26, 8, 1, ink);
      for (let i = 0; i < 3; i++) K.rect(21 + i * 3, 25, 1, 3, ink);
      patch(strip(W - 70, 13, 0), 42, 10, W - 70, 15, (i, j) =>
        ((i >> 2) + (j >> 2)) & 1 ? '#f29db5' : '#e2708f',
      );
      patch(strip(50, 11, 2), 42, 25, 50, 13, (i) => (i % 5 < 2 ? '#8fd3c4' : '#54ab9f'));
      patch(strip(W - 32, 17, 1), 14, 38, W - 32, 19, (i, j) =>
        (i % 8 < 2 && j % 6 < 2) || ((i + 4) % 8 < 2 && (j + 3) % 6 < 2) ? '#fff6dd' : '#f0b03f',
      );
      for (const [x, y] of seam) cross(x, y, hex('#a5714a'));
    });
  const CLOTH = ['#f6dfb0', '#e2708f', '#54ab9f', '#f0b03f'].map(hex);
  const puffs = (ms: number, y: number, n: number, up: number, seed: number) => {
    if (ms < 0 || ms > 800) return;
    for (let i = 0; i < n; i++) {
      const r = K.rand(seed * 77 + i);
      const side = i & 1 ? 1 : -1;
      const size = 3 + r() * 5;
      const k = ms / (350 + r() * 400);
      const x = X + side * (W / 2) * (0.5 + r() * 0.5);
      const q = (1 - Math.exp((-4 * ms) / 1000)) / 4;
      if (k < 1)
        K.puff(x + side * (20 + r() * 60) * q, y - r() * 3 - up * r() * q, size, k, K.DUST);
    }
  };
  const squash = (q: number, a: number) => 1 - a * Math.exp(-q / 95) * Math.cos(q / 42);
  let doll: Sprite | null = null;
  const plan = (_s: PlayState) => {
    const words = { 招: d.name, 名: d.a };
    const stitches: [number, string, number][] = [];
    for (let i = 0; i < seam.length; i += 2)
      stitches.push([SEW + (LOAD * i) / seam.length, 'stitch', i / seam.length]);
    return {
      ms: END,
      says: [
        [0, K.fill(d.says[0] ?? '', words)],
        [HIT, K.fill(d.says[1] ?? '', words)],
      ] as const,
      cues: [
        [0, 'leap'],
        [DROP, 'fall', 0.32],
        [LAND, 'thud'],
        [LAND, 'poof'],
        ...stitches,
        [BACK, 'fall', 0.24],
        [HIT, 'thud'],
        [HIT, 'poof'],
        [END, 'ready'],
      ] as [number, string, number?][],
      draw(e: number, T: number) {
        const prog = clamp((e - SEW) / LOAD);
        K.button(0, BY, name, h, {
          down: e >= 0 && e < 90,
          level: e < 0 || e >= END ? 1 : Math.max(0.02, prog * 0.98),
        });
        const old = card(e >= BACK);
        doll ??= makeDoll();
        if (e < 0) {
          K.blit(old, X, Y);
          K.cursor(-1, BY + 13, T);
          return;
        }
        const top = Y + K.OY;
        if (e < DROP) {
          const k = clamp(e / 150);
          const z = clamp((e - 150) / 150);
          K.blit(old, X, Y - z * z * (top + 120), 1 - 0.77 * k * k, 1 + 0.8 * k * k);
          if (z > 0)
            for (let i = 0; i < 9; i++) {
              const x = X - 16 + i * 4;
              for (let j = 0; j < 20 + ((i * 37) % 50); j++)
                if ((x + j) & 1 || j < 8)
                  K.p(
                    x,
                    Y - z * z * (top + 60) + j + ((i * 13) % 20),
                    K.dark ? C.cream : hex('#a79fce'),
                  );
            }
          return;
        }
        if (e < SEW) {
          const g = clamp((e - DROP) / 300);
          const q = e - LAND;
          const b = clamp(q / 260);
          const sy = q < 0 ? 1.12 : squash(q, 0.42);
          K.blit(
            doll,
            X,
            Y - (1 - g * g) * top - (q > 0 && b < 1 ? Math.sin(b * Math.PI) * 13 : 0),
            q < 0 ? 1 : 1 + (1 - sy) * 0.5,
            sy,
          );
          puffs(q, Y, 10, 40, 1);
          puffs(q - 260, Y, 4, 16, 2);
          return;
        }
        if (e < BACK) {
          const calm = K.calm ? 0 : 1;
          const sy = 1 + Math.sin(T * 3.4) * 0.022 * calm;
          const sx = 1 - Math.sin(T * 3.4) * 0.012 * calm;
          const lean = Math.sin(T * 1.9) * 0.045 * calm;
          K.blit(doll, X, Y, sx, sy, { lean });
          const at = ([a, b]: [number, number]): [number, number] => {
            const y = Y - (H - b) * sy;
            return [Math.round(X + (a - W / 2) * sx + lean * (Y - y)), Math.round(y)];
          };
          const n = Math.floor(prog * seam.length);
          const red = hex('#e63a3f');
          for (let i = 1; i < n; i++) {
            const [a, b] = at(seam[i]!);
            const [c, f] = at(seam[i - 1]!);
            if (Math.hypot(a - c, b - f) < 16) K.line(c, f, a, b, hex('#9c1f3d'));
          }
          for (let i = 0; i < n; i++) cross(...at(seam[i]!), red);
          if (n && n < seam.length) {
            const [a, b] = at(seam[n - 1]!);
            const [c, f] = at(seam[n]!);
            const z = (prog * seam.length) % 1;
            const x = a + (c - a) * z;
            const y = b + (f - b) * z;
            K.line(a, b, x, y, red);
            const A = Math.atan2(f - b, c - a);
            const w = Math.sin(z * 6.28) * 2;
            for (const [size, col] of [
              [3, C.ink],
              [1, hex('#ffffff')],
            ] as const)
              for (let i = 0; i < 13; i++)
                K.sq(x + Math.cos(A) * i, y + Math.sin(A) * i + w * (1 - i / 13), size, col);
          }
          return;
        }
        const g = clamp((e - BACK) / 230);
        const q = e - HIT;
        if (q < 0) {
          K.blit(doll, X, Y, 1 + g * 0.06, 1 - g * 0.1);
          K.blit(old, X, Y - (1 - g * g) * top, 0.86, 1.2);
          return;
        }
        const sy = q > 700 ? 1 : squash(q, 0.34);
        K.blit(old, X, Y, 1 + (1 - sy) * 0.4, sy);
        puffs(q, Y - 20, 18, 120, 3);
        K.burst(q, 70, 9, (r) => {
          const a = r() * 6.283;
          const v = 70 + r() * 170;
          return {
            x: X + Math.cos(a) * W * 0.45,
            y: Y - H / 2 + Math.sin(a) * H * 0.4,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v * 0.8 - 50,
            g: 330,
            l: 0.4 + r() * 0.5,
            c: CLOTH[Math.floor(r() * 4)]!,
            s: 1 + Math.floor(r() * 3),
          };
        });
      },
    };
  };
  return {
    start: () => ({ pick: 0, on: [], typed: '', from: 0, to: 0, mode: '' }),
    plan,
    hots: () => [{ id: 'go', label: d.name, role: 'button', x: 0, y: BY, w: bw, h: 29 }],
    act: (_id, s, e) => (e >= 0 ? null : { s, play: true }),
  };
}
