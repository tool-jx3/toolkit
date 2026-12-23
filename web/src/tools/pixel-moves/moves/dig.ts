/** 挖洞：信鑽進時間軸，拱起一條土往前跑，在選的那一站冒出來（改寫自 Moveset UI 的 Snooze，MIT）。自給自足。 */
import type { Core, Sprite } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function dig(K: Core, d: MoveData): Move {
  const { clamp, hex, noise } = K;
  const LY = 62;
  const W = 108;
  const H = 38;
  const BASE = LY - 8;
  const items = d.items;
  const n = items.length;
  const slot = 300 / n;
  const xs = items.map((_, i) => Math.round(slot * (i + 0.5)));
  const tag = Math.min(76, Math.floor(slot) - 6);
  const IN = 470;
  const E = ['#f0c48c', '#c98a55', '#8f5630', '#5e3520', '#35190f'].map(hex);
  const DUST = ['#f3e2cc', '#d9b48c', '#a87a54'].map(hex);
  const keep = (x: number) => clamp(x, W / 2, 300 - W / 2);
  const mail = (): Sprite =>
    K.sprite(W, H, () => {
      const c = K.pal();
      K.panel(0, 0, W, H, false, 3);
      K.rect(7, 10, 21, 15, c.ink);
      K.rect(8, 11, 19, 13, '#ffd98a');
      for (let i = 0; i < 10; i++) {
        K.rect(8 + i, 11 + Math.round(i * 0.8), 1, 1, '#c98a55');
        K.rect(26 - i, 11 + Math.round(i * 0.8), 1, 1, '#c98a55');
      }
      K.rect(16, 17, 3, 3, '#e63a3f');
      K.text(K.cut(d.a, W - 46), 34, 5, c.fg);
      K.text(K.cut(d.b, W - 40), 34, 19, c.soft);
      K.rect(W - 10, 6, 4, 4, '#e63a3f');
    });
  const plan = (s: PlayState) => {
    const from = clamp(s.from, 0, n - 1);
    const to = clamp(s.pick, 0, n - 1);
    const a = xs[from]!;
    const b = xs[to]!;
    const run = 620 + Math.abs(to - from) * 330;
    const OUT = IN + 60 + run;
    const END = OUT + 810;
    let S: Sprite | null = null;
    const words = { 名: d.a, 項: items[to]!.text, 時: items[to]!.note };
    const clods = (ms: number, x: number, count: number, up: number, wide: number, seed: number) =>
      K.burst(ms, count, seed, (r) => ({
        x: x + (r() - 0.5) * 26 * wide,
        y: LY - 1,
        vx: (r() - 0.5) * 150 * wide,
        vy: -up * (0.35 + r() * 0.65),
        g: 420,
        drag: 0.6,
        l: 0.45 + r() * 0.5,
        c: E[Math.floor(r() * 4)]!,
        s: 1 + Math.floor(r() * 4),
      }));
    const dust = (ms: number, x: number, y: number, count: number, w: number, seed: number) => {
      if (ms < 0 || ms > 800) return;
      for (let i = 0; i < count; i++) {
        const r = K.rand(seed * 91 + i);
        const side = i & 1 ? 1 : -1;
        const size = 2 + r() * 4;
        const k = ms / (400 + r() * 400);
        if (k < 1) K.puff(x + side * (r() * w + 14 * k), y - 2 - (12 * ms) / 1000, size, k, DUST);
      }
    };
    return {
      ms: END,
      says: [
        [0, K.fill(d.says[0] ?? '', words)],
        [OUT, K.fill(d.says[1] ?? '', words)],
      ] as const,
      cues: [
        [0, 'leap'],
        [IN - 90, 'thud'],
        [IN, 'rumble', (run + 100) / 1000],
        [OUT, 'crack', 0.7],
        [OUT, 'thud'],
        [OUT + 430, 'thud'],
        [END, 'ready'],
      ] as [number, string, number?][],
      draw(e: number, T: number) {
        S ??= mail();
        const c = K.pal();
        const ink = hex(c.ink);
        let mx: number | null = null;
        let amp = 0;
        let prog = e < 0 ? a : b;
        if (e < 0) K.blit(S, keep(a), BASE);
        else if (e < OUT) {
          const k = K.smooth((e - IN + 90) / (run + 90));
          mx = a + (b - a) * k;
          amp = clamp((e - IN + 60) / 120) * 8.5;
          prog = mx;
          if (e < 210) {
            const q = Math.sin(((e / 210) * Math.PI) / 2);
            K.blit(S, keep(a) + (a - keep(a)) * q, BASE - 18 * q, 1 - q * 0.62, 1 + q * 0.16);
          } else if (e < IN) {
            const q = (e - 210) / (IN - 210);
            K.blit(
              S,
              a,
              BASE - 18 + q * q * 76,
              0.38 * (0.35 + 0.65 * Math.abs(Math.cos(e / 19))),
              1.16,
              { under: LY - 1 },
            );
          } else {
            /* 走到哪一站 */
            let near = 0;
            for (let i = 0; i < n; i++)
              if (Math.abs(xs[i]! - mx) < Math.abs(xs[near]! - mx)) near = i;
            const t = K.cut(items[near]!.note || items[near]!.text, 90);
            const w = K.width(t) + 9;
            const x = clamp(Math.round(mx - w / 2), 0, 300 - w);
            const y = Math.round(LY - amp - 24);
            K.box(x, y, w, 17, ink, 1);
            K.box(x + 1, y + 1, w - 2, 15, c.face, 0);
            K.text(t, x + 5, y + 2, c.fg);
          }
        } else {
          const q = e - OUT;
          const up = clamp(q / 260);
          const k = clamp((q - 260) / 170);
          const g = clamp((q - 90) / 230);
          const r = q - 430;
          const foot =
            k > 0 ? BASE - 20 * (1 - k * k) : LY + 48 - (1 - (1 - up) ** 2) * (48 + 20 + 8);
          const sy =
            r > 0
              ? r > 900
                ? 1
                : 1 - 0.3 * Math.exp(-r / 80) * Math.cos(r / 38)
              : 1.18 - 0.18 * g;
          K.blit(S, b + (keep(b) - b) * g, foot, r > 0 ? 1 + (1 - sy) * 0.4 : 0.4 + 0.6 * g, sy, {
            under: r > 0 ? 1e9 : LY - 1,
          });
          dust(q - 430, keep(b), BASE + 2, 6, W / 2, 4);
        }
        /* 時間軸：底下有東西的地方會拱起來 */
        const lumps = [
          { x: a, e: e < 0 ? -1 : e - IN + 90 },
          { x: b, e: e - OUT },
        ];
        const lift = (x: number) => {
          let v = 0;
          if (mx !== null)
            v =
              amp *
              Math.exp(-(((x - mx) / 10) ** 2) * 1.3) *
              (1 + (noise(x * 0.5, T * 12) - 0.5) * 0.5);
          for (const l of lumps) {
            const z = Math.abs(x - l.x);
            if (l.e < 0 || l.e > 2600 || z >= 13) continue;
            const g = clamp((2600 - l.e) / 700) * clamp(l.e / 80);
            v = Math.max(
              v,
              g *
                (z < 5
                  ? 1 + noise(x * 0.7, 2)
                  : 4.5 * Math.sin(clamp((z - 4) / 9) * Math.PI) * (0.7 + noise(x * 0.6, 5) * 0.7)),
            );
          }
          return Math.round(v);
        };
        for (let x = 0; x < 300; x++) {
          const v = lift(x);
          const p = lift(x - 1);
          const col = x <= prog ? E[1]! : ink;
          for (let j = 0; j < v; j++)
            K.p(
              x,
              LY - j,
              E[j === v - 1 ? 0 : noise(x * 0.4, j * 0.5) > 0.6 ? 3 : j > v * 0.55 ? 1 : 2]!,
            );
          for (let j = Math.min(v, p); j <= Math.max(v, p); j++)
            K.p(x, LY - j, v || p ? E[4]! : col);
          K.p(x, LY + 1, v ? E[4]! : col);
        }
        const now = e < 0 ? from : e >= OUT ? to : -1;
        xs.forEach((x, i) => {
          const on = i === (e < 0 ? from : to);
          if (!lift(x)) {
            for (let j = -3; j <= 4; j++)
              for (let k = -3; k <= 4; k++) {
                const r = Math.hypot(j - 0.5, k - 0.5);
                if (r < 4)
                  K.p(x + k - 1, LY + j, r > 2.8 ? (x <= prog + 1 ? E[1]! : ink) : hex(c.back));
              }
            if (i === now) K.sq(x, LY + 1, 3, hex('#e63a3f'));
          }
          K.panel(x - Math.floor(tag / 2), LY + 9, tag, 19, on);
          const t = K.cut(items[i]!.text, tag - 6);
          K.text(t, x - Math.round(K.width(t) / 2), LY + 11, c.fg);
        });
        if (e < 0) {
          if (to !== from)
            for (let j = 0; j < 4; j++)
              for (let k = -j; k <= j; k++)
                K.p(b + k, LY + 30 + (Math.floor(T * 2.9) % 2) + j, K.dark ? K.C.gold : K.C.ink);
          return;
        }
        clods(e - IN + 90, a, 34, 190, 1, 22);
        dust(e - IN + 90, a, LY, 8, 16, 1);
        if (mx !== null) {
          const at = (t: number) => a + (b - a) * K.smooth((t - IN + 90) / (run + 90));
          K.each(e, IN, OUT, 40, 0.95, 23, (r, _k, age, i) =>
            K.fly(age, {
              x: at(IN + i * 25) + (r() - 0.5) * 13,
              y: LY - 8,
              vx: (r() - 0.5) * 75,
              vy: -80 * (0.35 + r() * 0.65),
              g: 420,
              drag: 0.6,
              l: 0.45 + r() * 0.5,
              c: E[Math.floor(r() * 4)]!,
              s: 1 + Math.floor(r() * 4),
            }),
          );
          K.each(e, IN, OUT, 14, 0.7, 24, (r, k, age, i) =>
            K.puff(
              at(IN + (i * 1000) / 14) - Math.sign(b - a) * 8,
              LY - 2 - 12 * age,
              2 + r() * 4,
              k,
              DUST,
            ),
          );
        }
        clods(e - OUT, b, 60, 250, 1.3, 25);
        dust(e - OUT, b, LY, 12, 26, 2);
      },
    };
  };
  return {
    start: () => ({
      pick: clamp(d.pick, 0, n - 1),
      on: [],
      typed: '',
      from: d.pick === 0 ? n - 1 : 0,
      to: 0,
      mode: '',
    }),
    plan,
    hots: (s, e, ms) =>
      e >= 0 && e < ms
        ? []
        : xs.map((x, i) => ({
            id: `stop${i}`,
            label: items[i]!.text,
            role: 'radio',
            x: x - tag / 2,
            y: LY - 4,
            w: tag,
            h: 33,
            checked: i === (e < 0 ? s.from : s.pick),
          })),
    act(id, s, e, ms) {
      if (e >= 0 && e < ms) return null;
      const at = e < 0 ? s.from : s.pick;
      const to = Number(id.slice(4));
      return to === at ? null : { s: { ...s, from: at, pick: to }, play: true };
    },
  };
}
