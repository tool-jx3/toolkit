/** 鋼鐵：拳套裝在彈簧上打過來，紙、木、石、鐵、鋼各有各的下場（改寫自 Moveset UI 的 Password，MIT）。自給自足。 */
import type { Core, Sprite } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function steel(K: Core, d: MoveData): Move {
  const { C, clamp, hex, noise } = K;
  const W = 176;
  const H = 42;
  const Y = 32;
  const F = 6;
  const WIND = 170;
  const HIT = WIND + 190;
  const h = K.hue(d.hue);
  const name = K.cut(d.name, 58, 1);
  const bw = K.buttonWidth(name);
  const BX = 300 - bw;
  const BY = Y + 7;
  const items = [0, 1, 2, 3, 4].map((i) => d.items[i] ?? { text: '', note: '' });
  const VOLT = K.RAMPS.volt!;
  /** 框的材質：0 紙、1 木、2 石、3 鐵、4 鋼 */
  const skin = (l: number, i: number, j: number): string => {
    const o = Math.min(i, W - 1 - i, j, H - 1 - j);
    const top = j < F && o === j;
    const low = j > H - 1 - F && o === H - 1 - j;
    const flat = top || low;
    const ci = Math.min(i, W - 1 - i);
    const cj = Math.min(j, H - 1 - j);
    if (o === 0 || o === F - 1 || (ci < 3 && cj < 3 && ci + cj <= 3))
      return l ? '#241339' : (i + j) % 5 < 3 ? '#a89c86' : '#ece4d2';
    if (l === 0) return noise(i * 0.3, j * 0.3) > 0.62 ? '#ddd2ba' : '#f6f0e2';
    if (l === 1) {
      const g = flat ? noise(i * 0.06, j * 1.3) : noise(i * 1.3, j * 0.06 + 9);
      return (flat ? i : j + 11) % 34 === 0
        ? '#5a3018'
        : g > 0.62
          ? '#8a4f26'
          : g > 0.4
            ? '#b06c34'
            : '#cf8b48';
    }
    if (l === 2) {
      const u = (flat ? i : j) + (o > 2 ? 6 : 0);
      return u % 12 === 0 || o === 3
        ? '#5f5a6e'
        : top && o < 3
          ? '#c6c2d0'
          : noise(i * 0.5, j * 0.5) > 0.6
            ? '#8d889c'
            : '#a8a3b5';
    }
    const bolt = (o === 2 || o === 3) && ((flat ? i : j) + 4) % (l === 3 ? 15 : 21) < 2;
    if (l === 3)
      return bolt
        ? o === 2
          ? '#c9d0dc'
          : '#2c3140'
        : o === 1
          ? low
            ? '#3a4152'
            : '#8f9ab0'
          : o === 4
            ? '#3a4152'
            : '#5f6a80';
    const s = (i + j * 0.9 + 400) % 62;
    return bolt
      ? o === 2
        ? '#ffffff'
        : '#3f6e96'
      : s < 7
        ? '#ffffff'
        : s < 12
          ? '#e2f3ff'
          : o === 1
            ? low
              ? '#5f93bd'
              : '#ffffff'
            : o === 4
              ? '#5f93bd'
              : '#a9d2ee';
  };
  /** 被打的東西；hole 破洞、dent 凹痕、cracked 裂開 */
  const target = (l: number, hole: number, dent: number, cracked: boolean): Sprite =>
    K.sprite(W, H, () => {
      const c = K.pal();
      for (let j = 0; j < H; j++) {
        const cut = j === 0 || j === H - 1 ? 3 : j < 3 || j > H - 4 ? 1 : 0;
        for (let i = cut; i < W - cut; i++) {
          const o = Math.min(i, W - 1 - i, j, H - 1 - j);
          if (hole) {
            const q =
              Math.hypot((W - i) * 0.95, (j - H / 2) * 1.1) +
              (noise(i * 0.45, j * 0.45) - 0.5) * 13;
            if (q < hole) continue;
            if (q < hole + 1.6) {
              K.p(i, j, hex(l ? '#5a3018' : '#a89c86'));
              continue;
            }
          }
          const x =
            dent && i > W - 30
              ? Math.round(
                  i - dent * Math.exp(-(((j - H / 2) / 9) ** 2)) * clamp((i - W + 30) / 22),
                )
              : i;
          K.p(x, j, hex(o >= F ? (o === F && j < H / 2 ? c.edge : c.face) : skin(l, i, j)));
        }
      }
      const t = K.cut(d.a, W - 44, 1);
      K.text(t, 15, 14, c.fg, { bold: 1 });
      if (cracked)
        for (let n = 0; n < 5; n++) {
          const r = K.rand(300 + n);
          const pts = K.jag(
            W - 3,
            H / 2,
            W - 28 - r() * 50,
            clamp(H / 2 + (n - 2) * 13, 1, H - 2),
            7,
            6,
            40 + n * 11,
            true,
          );
          K.path(
            pts.map(([a, b]) => [a, b + 1]),
            1,
            1,
            hex('#ffffff'),
          );
          K.path(pts, 2, 1, C.ink);
        }
    });
  let glove: Sprite | null = null;
  const makeGlove = () =>
    K.sprite(34, 30, () => {
      const q = K.hue('#e63a3f');
      for (let j = 0; j < 30; j++)
        for (let i = 0; i < 34; i++) {
          const a = Math.hypot((i - 20) / 13, (j - 14) / 13.5);
          const m = Math.min(a, Math.hypot((i - 13) / 8, (j - 20) / 9));
          const th = Math.hypot((i - 19) / 9, (j - 23) / 5);
          if (i < 9 && i >= 1 && j > 6 && j < 24 && m > 0.92) {
            K.p(
              i,
              j,
              hex(
                i === 1 || i === 8 || j === 7 || j === 23
                  ? '#241339'
                  : i < 4
                    ? '#d9d3e6'
                    : '#ffffff',
              ),
            );
            continue;
          }
          if (m > 1 && th > 1) continue;
          K.p(
            i,
            j,
            hex(
              Math.min(m, th) > 0.9
                ? '#4a1024'
                : th < 0.9 && th > 0.72 && j < 22
                  ? '#a3213c'
                  : (i - 15) ** 2 / 30 + (j - 7) ** 2 / 8 < 1
                    ? q.l
                    : j > 20 || (a > 0.78 && j > 14)
                      ? '#a3213c'
                      : q.m,
            ),
          );
        }
    });
  /** 轉一個角度畫；左邊中間是軸，sx、sy 是沿著與橫著的壓扁 */
  const turn = (S: Sprite, x: number, y: number, a: number, sx: number, sy: number) => {
    const R = Math.hypot(S.w * sx, (S.h * sy) / 2) + 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (let v = Math.floor(y - R); v <= y + R; v++)
      for (let u = Math.floor(x - R); u <= x + R; u++) {
        const dx = u + 0.5 - x;
        const dy = v + 0.5 - y;
        const p = (dx * c + dy * s) / sx;
        const q = ((dy * c - dx * s) / sy) * (c < -0.1 ? -1 : 1) + S.h / 2;
        if (p < 0 || q < 0 || p >= S.w || q >= S.h) continue;
        const k = S.d[Math.floor(q) * S.w + Math.floor(p)]!;
        if (k) K.p(u, v, k);
      }
  };
  const chips = () => {
    let x = 1;
    return items.map((it) => {
      const t = K.cut(it.text, 52);
      const w = K.width(t) + 10;
      const o = { t, x, w };
      x += w + 4;
      return o;
    });
  };
  const plan = (s: PlayState) => {
    const l = clamp(s.pick, 0, 4);
    const soft = l < 2;
    const STAY = HIT + (soft ? 200 : 110);
    const BACK = STAY + (l === 4 ? 620 : 300);
    const words = { 招: d.name, 名: d.a, 材: items[l]!.text };
    const whole = target(l, 0, 0, false);
    const after = target(l, soft ? 30 : 0, l === 3 ? 5 : 0, l === 2);
    const from: [number, number] = [BX, BY + 14];
    const to: [number, number] = [W, Y + H / 2];
    const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
    const D = Math.hypot(to[0] - from[0], to[1] - from[1]) - 30;
    return {
      ms: BACK + 200,
      says: [
        [0, K.fill(d.says[0] ?? '', words)],
        [HIT + 250, K.fill(items[l]!.note, words)],
      ] as const,
      cues: (l === 4
        ? [
            [0, 'boing'],
            [HIT, 'clang'],
          ]
        : [
            [0, 'boing'],
            [HIT, 'thud'],
            [HIT, l === 3 ? 'clang' : 'crack', 0.8],
          ]) as [number, string, number?][],
      draw(e: number, T: number) {
        const q = e - HIT;
        const jolt = q < 0 ? 0 : clamp(1 - q / 240) * (l === 4 ? 0.5 : 1.2);
        const [qx, qy] = K.quake(T, jolt);
        const kick = q < 0 ? 0 : Math.round(3 * clamp(1 - q / 220) * (l === 4 ? 0.3 : 1));
        K.blit(q >= 0 ? after : whole, W / 2 + qx - kick, Y + H + qy);
        const c = K.pal();
        chips().forEach((o, i) => {
          const on = i === l;
          K.box(o.x, Y + H + 6, o.w, 17, on ? '#2f6f9e' : c.edge, 2);
          if (on) K.box(o.x + 1, Y + H + 7, o.w - 2, 15, '#a9d2ee', 1);
          K.text(o.t, o.x + 5, Y + H + 8, on ? '#12344f' : c.soft);
        });
        const show = e >= 0 && e < BACK;
        if (show) {
          let k: number;
          let sx = 1;
          let sy = 1;
          let droop = 0;
          if (e < WIND) k = 0.06 - Math.sin((e / WIND) * Math.PI * 0.5) * 0.1;
          else if (e < HIT) {
            k = ((e - WIND) / 190) ** 3;
            sx = 1.12;
            sy = 0.92;
          } else if (e < STAY) {
            const z = (e - HIT) / (STAY - HIT);
            k = soft ? 1 + 0.32 * (1 - (1 - z) ** 2) : 1;
            if (!soft) {
              sx = l === 4 ? 0.5 : 0.7;
              sy = l === 4 ? 1.35 : 1.2;
            }
          } else {
            const z = (e - STAY) / (BACK - STAY);
            k = (soft ? 1.32 : 1) * (1 - z * z);
            if (l === 4) {
              sx = 0.5 + 0.5 * Math.min(1, z * 2) + Math.sin(z * 26) * 0.16 * (1 - z);
              sy = 2 - sx;
              droop = Math.sin(z * Math.PI) * 0.5;
            }
          }
          const far = Math.max(4, D * k);
          const an = a - droop;
          const hx = from[0] + Math.cos(an) * far;
          const hy = from[1] + Math.sin(an) * far;
          const n = Math.max(3, Math.round(4 + D / 12));
          for (const [w, col] of [
            [4, C.ink],
            [2, hex('#a9b2c4')],
          ] as const) {
            let p: [number, number] = from;
            for (let i = 1; i <= n; i++) {
              const u = i / n;
              const z = (i % 2 ? 1 : -1) * (i === n ? 0 : 6);
              const v: [number, number] = [
                from[0] + (hx - from[0]) * u - Math.sin(an) * z,
                from[1] + (hy - from[1]) * u + Math.cos(an) * z,
              ];
              K.line(p[0], p[1], v[0], v[1], col, w);
              p = v;
            }
          }
          glove ??= makeGlove();
          turn(glove, hx, hy, an, sx, sy);
          if (e > WIND && e < HIT)
            for (let i = 0; i < 5; i++)
              for (let u = 1; u < 8 + ((i * 13) % 14); u += 2)
                if (hx + 26 + u < from[0])
                  K.p(
                    hx + 26 + u,
                    Math.round(hy - 12 + i * 6),
                    hex(K.dark ? '#a79fce' : '#c9c2d8'),
                  );
        }
        K.button(BX, BY, name, h, { down: e >= 0 && e < 90 });
        if (e < 0) {
          K.cursor(BX - 3, BY + 13, T);
          return;
        }
        if (q < 0) return;
        if (l === 4) {
          if (q < 260) K.orb(to[0], to[1], 13 * (1 - (q / 260) ** 2), T, VOLT, 16);
          K.burst(q, 46, 17, (r) => {
            const b = a + Math.PI + (r() - 0.5) * 2.6;
            const v = 70 + r() * 200;
            return {
              x: to[0],
              y: to[1],
              vx: Math.cos(b) * v,
              vy: Math.sin(b) * v - 30,
              g: 300,
              l: 0.3 + r() * 0.5,
              c: VOLT[1 + Math.floor(r() * 4)]!,
              hot: true,
              s: 1 + Math.floor(r() * 2),
            };
          });
        }
        if (soft)
          K.burst(q, 170, 18, (r) => {
            const i = W - 34 + Math.floor(r() * 34);
            const j = Math.floor(r() * H);
            const v = 60 + r() * 170;
            const b = a + (r() - 0.5) * 2.4;
            return {
              x: i,
              y: Y + j,
              vx: Math.cos(b) * v,
              vy: Math.sin(b) * v - 70,
              g: 340,
              l: 0.5 + r() * 0.7,
              c: whole.d[j * W + i] || hex(skin(l, 1, 1)),
              s: 1 + Math.floor(r() * 3),
              drag: l ? 1.4 : 3,
            };
          });
        if (l === 2)
          K.burst(q, 26, 19, (r) => ({
            x: to[0],
            y: to[1] + (r() - 0.5) * 20,
            vx: 20 + r() * 100,
            vy: -r() * 110,
            g: 340,
            l: 0.4 + r() * 0.5,
            c: hex(['#c6c2d0', '#8d889c', '#5f5a6e'][Math.floor(r() * 3)]!),
            s: 1 + Math.floor(r() * 3),
          }));
      },
    };
  };
  return {
    start: () => ({ pick: clamp(d.pick, 0, 4), on: [], typed: '', from: 0, to: 0, mode: '' }),
    plan,
    hots: (s, e, ms) =>
      e >= 0 && e < ms
        ? []
        : [
            ...chips().map((o, i) => ({
              id: `mat${i}`,
              label: items[i]!.text,
              role: 'radio' as const,
              x: o.x,
              y: Y + H + 5,
              w: o.w,
              h: 19,
              checked: i === s.pick,
            })),
            { id: 'go', label: d.name, role: 'button' as const, x: BX, y: BY, w: bw, h: 29 },
          ],
    act(id, s, e, ms) {
      if (e >= 0 && e < ms) return null;
      return id === 'go'
        ? { s, play: true }
        : { s: { ...s, pick: Number(id.slice(3)) }, play: false };
    },
  };
}
