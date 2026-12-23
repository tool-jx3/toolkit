/** 異常狀態：睡眠、冰凍、麻痺、灼傷、混亂丟到名牌上（改寫自 Moveset UI 的 Save，MIT）。自給自足。 */
import type { Core, Sprite } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function status(K: Core, d: MoveData): Move {
  const { C, clamp, hex, noise } = K;
  const FIRE = K.RAMPS.fire!;
  const VOLT = K.RAMPS.volt!;
  const LX = 150;
  const LW = 150;
  const STEP = 19;
  const LAND = 390;
  const H = 29;
  const name = K.cut(d.name, 98, 1);
  const W = Math.max(84, K.buttonWidth(name) + 12);
  const cx = Math.max(56, W / 2);
  const cy = 62;
  const h_ = (l: string, m: string, dd: string, s: string) => ({ l, m, d: dd, s });
  const ILL = [
    { hue: h_('#b9a9d6', '#8a78ad', '#574a7a', '#4a3e6a'), c: '#8a78ad', cue: 'lull' },
    { hue: h_('#f0fdff', '#7fc8ea', '#3f86bc', '#3a78ac'), c: '#3f9ad0', cue: 'chill' },
    { hue: h_('#fff3a6', '#ffc928', '#c2781a', '#a8631a'), c: '#e08a1c', cue: 'zap' },
    { hue: h_('#a8623a', '#6b3a2a', '#33201f', '#2a1818'), c: '#e8502a', cue: 'flare' },
    { hue: h_('#ffb3d0', '#f0609a', '#a82f6c', '#95285f'), c: '#e052a0', cue: 'dizzy' },
  ];
  const ICON = [
    ['#####....', '...#.....', '..#......', '.#...####', '#####..#.', '......#..', '.....####'],
    [
      '....#....',
      '.#..#..#.',
      '..#.#.#..',
      '...###...',
      '#########',
      '...###...',
      '..#.#.#..',
      '.#..#..#.',
      '....#....',
    ],
    ['....###..', '...###...', '..###....', '.######..', '...###...', '..###....', '..#......'],
    ['....#....', '...##....', '..###.#..', '.#######.', '.##.####.', '.##..###.', '..#..##..'],
    ['....#....', '....#....', '.#######.', '..#####..', '..#####..', '.##...##.', '.#.....#.'],
  ];
  const icon = (k: number, x: number, y: number, c: number) =>
    ICON[k]!.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] === '#') K.p(x + i, y + j, c);
    });
  const items = ILL.map((_, i) => d.items[i] ?? { text: '', note: '' });
  const skins = new Map<string, Sprite>();
  const skin = (k: number, down: boolean): Sprite => {
    const id = `${k}${down}`;
    let s = skins.get(id);
    if (!s) {
      s = K.sprite(W, H, () =>
        K.button(0, 0, name, k < 0 ? K.hue(d.hue) : ILL[k]!.hue, { w: W, down }),
      );
      skins.set(id, s);
    }
    return s;
  };
  /** 名牌與它身上的狀態；since 是中招之後幾毫秒，poke 是被按之後幾毫秒 */
  const plate = (k: number, since: number, poke: number, T: number) => {
    const calm = K.calm;
    const S = skin(k, poke >= 0 && poke < 90 && k !== 1);
    const shake = (m: number) => (calm ? 0 : Math.round((K.pick256(Math.floor(T * 50)) - 0.5) * m));
    let dx = 0;
    let dy = 0;
    let tilt = 0;
    let sy = 1;
    const torn = k === 2 && poke >= 0 && poke < 380;
    if (k === 0) {
      tilt = 0.1;
      sy = 1 + (calm ? 0 : Math.sin(T * 1.9) * 0.05);
      if (poke >= 0 && poke < 500) dx = Math.round(Math.sin(poke / 40) * 2 * (1 - poke / 500));
    }
    if (k === 4) {
      tilt = calm ? -0.08 : Math.sin(T * 2.6) * 0.13;
      dx = calm ? 0 : Math.round(Math.sin(T * 1.7) * 3);
      if (poke >= 0 && poke < 900) {
        const a = poke / 900;
        dx += Math.round(Math.sin(a * Math.PI * 2) * 22 * (1 - a * 0.4));
        dy -= Math.abs(Math.sin(a * Math.PI * 4)) * 9;
      }
    }
    if (k === 2 && (T * 1.3) % 1 < 0.12) dx = shake(4);
    if ((k === 1 && since >= 0 && since < 160) || (k === 3 && poke >= 0 && poke < 300))
      dx = shake(5);
    const X0 = Math.round(cx - W / 2 + dx);
    const Yf = Math.round(cy + H / 2 + dy);
    const h = Math.round(H * sy);
    for (let j = 0; j < h; j++) {
      const v = Math.min(H - 1, Math.floor((j * H) / h));
      const g = torn ? Math.round((noise(j * 0.3, Math.floor(poke / 40) * 3) - 0.5) * 26) : 0;
      for (let i = 0; i < W; i++) {
        let c = S.d[v * W + i]!;
        if (!c) continue;
        if (k >= 0 && since >= 0 && since < 90) c = C.core;
        else if (k === 3 && noise(i * 0.22, v * 0.3 + 5) > 0.67 + Math.sin(T * 4 + i) * 0.06)
          c = FIRE[3 + ((i + v + Math.floor(T * 6)) % 3)]!;
        K.p(X0 + i + g, Yf - h + j + Math.round(tilt * (i - W / 2)), c);
      }
    }
    if (k === 0)
      for (let i = 0; i < 3; i++) {
        const z = (T * 0.38 + i / 3) % 1;
        if (z > 0.9 && Math.floor(T * 20) & 1) continue;
        K.text(
          'Z',
          X0 + W - 14 + z * 26 + Math.sin(z * 8 + i) * 4,
          Yf - H - 10 - z * 40,
          K.dark ? '#d8ccf4' : '#574a7a',
          { z: z < 0.45 ? 1 : 2, bold: 1 },
        );
      }
    if (k === 1) {
      const w = W + 18;
      const hh = 43;
      const x = Math.round(cx - w / 2 + dx);
      const y = Math.round(cy - hh / 2);
      const I = ['#ffffff', '#dff7fd', '#b4e6f6', '#7fc8ea', '#2f6fa6'].map(hex);
      for (let j = 0; j < hh; j++) {
        const lip = j < 3 || j > hh - 4 ? 3 - Math.min(j, hh - 1 - j) : 0;
        const a = lip + Math.round(noise(j * 0.3, 3) * 2);
        const b = w - lip - Math.round(noise(j * 0.3, 8) * 2);
        for (let i = a; i < b; i++) {
          const over = i > 9 && i < w - 10 && j > 8 && j < hh - 8;
          const st = (i + j * 0.8 + 200) % 46;
          const c =
            i === a || i === b - 1 || j === 0 || j === hh - 1
              ? I[4]
              : j === 7
                ? I[0]
                : j < 7
                  ? I[st < 9 ? 0 : 1]
                  : i < a + 3 || j > hh - 5
                    ? I[3]
                    : st < 5
                      ? I[0]
                      : st < 11
                        ? (i + j) & 1
                          ? I[1]
                          : over
                            ? 0
                            : I[2]
                        : !over || !((i + 2 * j) % 5)
                          ? I[2]
                          : 0;
          if (c) K.p(x + i, y + j, c);
        }
      }
      if (poke >= 0)
        for (let i = 0; i < 4; i++) {
          const a = i * 1.6 + 0.5;
          const pts = K.jag(
            cx + dx + 8,
            cy - 3,
            cx + dx + clamp(Math.cos(a) * 60, -W / 2 - 8, W / 2 + 8),
            cy + clamp(Math.sin(a) * 40, -21, 21),
            5,
            5,
            60 + i * 7,
            true,
          );
          K.path(
            pts.map(([u, v]) => [u + 1, v + 1]),
            1,
            1,
            I[0]!,
          );
          K.path(pts, 2, 1, I[4]!);
        }
      const g = (T * 0.4) % 1;
      if (!calm && g < 0.8)
        for (let j = -2; j <= 2; j++) {
          K.p(x + g * w + j, y + 3, I[0]!);
          K.p(x + g * w, y + 3 + j, I[0]!);
        }
    }
    if (k === 2) {
      const n = torn ? 11 : 3;
      const seed = Math.floor(T * 14);
      for (let i = 0; i < n; i++) {
        if (!torn && (seed + i * 5) % 7 > 3) continue;
        const a = ((seed * 13 + i * 97) % 628) / 100;
        const at = (z: number, u: number, v: number): [number, number] => [
          cx + Math.cos(z) * W * u,
          cy + clamp(Math.sin(z) * 2, -1, 1) * H * v,
        ];
        K.volt(
          K.jag(...at(a, 0.5, 0.5), ...at(a + 0.4, 0.72, 0.98), 5, 7, seed + i * 17, true),
          1,
          VOLT,
          0.8,
        );
      }
    }
    if (k === 3) {
      const boost = poke >= 0 ? 1 + clamp(1 - Math.abs(poke - 350) / 350) * 1.2 : 1;
      for (let i = -2; i < W + 2; i++) {
        const f =
          noise(i * 0.11, T * 2.4) * noise(i * 0.33 + 40, T * 6.5) * 30 * boost +
          noise(i * 0.6, T * 9) * 3 -
          3;
        const top = Yf - H + (i < 2 || i > W - 3 ? 3 : 1);
        for (let j = 0; j < f && f >= 1; j++) {
          const z = j / f;
          K.p(
            X0 + i + Math.round(Math.sin(T * 7 + j * 0.3 + i * 0.1) * z * 2),
            top - j,
            FIRE[z < 0.28 ? 1 : z < 0.5 ? 2 : z < 0.7 ? 3 : z < 0.9 ? 4 : 5]!,
          );
        }
      }
      const ms = T * 1000 + 5000;
      K.stream(ms, 0, 1e9, 16, 71, (r) => ({
        x: X0 + r() * W,
        y: Yf - H,
        vx: (r() - 0.5) * 20,
        vy: -30 - r() * 40,
        drag: 0.3,
        l: 0.6 + r() * 0.5,
        c: FIRE[3 + Math.floor(r() * 3)]!,
      }));
      const ash = (
        K.dark ? ['#6d6585', '#575070', '#3d3752'] : ['#cfc7d8', '#a59bb3', '#776d87']
      ).map(hex);
      K.each(ms, 0, 1e9, 3.5, 1.1, 72, (r, z, age) =>
        K.puff(
          X0 + 10 + r() * (W - 20) + Math.sin(z * 6) * 3,
          Yf - H - 14 - 26 * age,
          2 + r() * 3,
          clamp(z + 0.25),
          ash,
        ),
      );
    }
    if (k === 4)
      for (let i = 0; i < 4; i++) {
        const a = T * 3 + (i * Math.PI) / 2;
        const X = Math.round(cx + dx + Math.cos(a) * W * 0.46);
        const Y = Math.round(Yf - H - 9 + Math.sin(a) * 6);
        for (let q = 1; q < 7; q += 2)
          K.p(
            cx + dx + Math.cos(a - q * 0.07) * W * 0.46,
            Yf - H - 9 + Math.sin(a - q * 0.07) * 6,
            hex('#e08a1c'),
          );
        for (const [u, v] of [
          [-1, 0],
          [1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          icon(4, X - 4 + u, Y - 3 + v, hex(K.dark ? '#5a2c12' : '#8a4a10'));
        icon(4, X - 4, Y - 3, hex(Math.sin(a) > 0 ? '#ffe066' : '#ffb938'));
      }
  };
  const plan = (s: PlayState) => {
    const k = clamp(s.pick, 0, 4);
    const it = items[k]!;
    const was = s.from - 1;
    const words = { 名: d.name, 狀: it.text };
    const poke = s.mode === 'poke';
    const cure = s.mode === 'cure';
    return {
      ms: poke ? 900 : cure ? 600 : LAND + 500,
      says: [
        [
          poke || cure ? 0 : LAND,
          K.fill(poke ? (d.says[0] ?? '') : cure ? (d.says[1] ?? '') : it.note, words),
        ],
      ] as const,
      cues: (poke
        ? [[0, k === 1 ? 'ping' : ILL[k]!.cue]]
        : cure
          ? [[0, 'back']]
          : [
              [0, 'leap'],
              [LAND, ILL[k]!.cue],
            ]) as [number, string][],
      draw(e: number, T: number) {
        const hit = !poke && !cure ? e - LAND : -1;
        const has = poke ? k : cure ? (e < 0 ? k : -1) : hit >= 0 ? k : was;
        items.forEach((q, i) => {
          const on = cure ? false : i === k && (e >= 0 || poke);
          const y = i * STEP - 2;
          K.panel(LX, y, LW, 18, on);
          icon(i, LX + 7, y + (i === 1 ? 4 : 5), hex(ILL[i]!.c));
          K.text(K.cut(q.text, LW - 30), LX + 22, y + 2, K.pal().fg);
        });
        plate(has, hit, poke ? e : -1, T);
        if (e < 0) {
          if (!poke && !cure) K.cursor(LX - 3, k * STEP + 7, T);
          return;
        }
        if (cure) K.twinkle(e, cx - W / 2, cy - H / 2, W, H, 8);
        if (poke || cure) return;
        if (hit < 0) {
          for (let i = 0; i < 4; i++) {
            const z = clamp(e / (LAND - 30 + i * 12));
            const q = z * z * 0.5 + z * 0.5;
            const x = Math.round(LX + 12 + (cx - LX - 12) * q);
            const y = Math.round(
              k * STEP +
                7 +
                (cy - k * STEP - 7) * q -
                Math.sin(z * Math.PI) * (28 + i * 8) +
                Math.sin(z * 9 + i) * 3,
            );
            for (const [u, v] of [
              [-1, 0],
              [1, 0],
              [0, 1],
              [0, -1],
            ] as const)
              icon(k, x - 4 + u, y - 4 + v, hex(K.pal().back));
            icon(k, x - 4, y - 4, hex(i & 1 && !K.dark ? ILL[k]!.hue.d : ILL[k]!.c));
          }
          return;
        }
        const R = [null, K.RAMPS.ward, VOLT, FIRE, null][k];
        if (R && hit < 280) K.orb(cx, cy, 24 * (1 - (hit / 280) ** 2), T, R, 16);
        if (!R && hit < 600)
          for (let i = 0; i < 10; i++) {
            const r = K.rand(500 + i);
            const a = (i / 10) * 6.283;
            const z = hit / (300 + r() * 300);
            if (z < 1)
              K.puff(
                cx + Math.cos(a) * (W * 0.45 + 22 * z),
                cy + Math.sin(a) * (H * 0.5 + 22 * z),
                3 + r() * 4,
                z,
                K.DUST,
              );
          }
      },
    };
  };
  return {
    start: () => ({ pick: clamp(d.pick, 0, 4), on: [], typed: '', from: 0, to: 0, mode: '' }),
    plan,
    hots(s, e) {
      const ill = s.mode === 'poke' || (s.mode === '' && e >= 0);
      return [
        ...items.map((it, i) => ({
          id: `ill${i}`,
          label: it.text,
          role: 'radio' as const,
          x: LX,
          y: i * STEP - 2,
          w: LW,
          h: STEP,
          checked: ill && i === s.pick,
        })),
        ...(ill
          ? [
              {
                id: 'poke',
                label: d.name,
                role: 'button' as const,
                x: cx - W / 2,
                y: cy - H / 2,
                w: W,
                h: H,
              },
            ]
          : []),
      ];
    },
    /* 點狀態就中招，再點一次治好；點名牌看他怎麼了 */
    act(id, s, e, ms) {
      if (e >= 0 && e < ms) return null;
      if (id === 'poke') return { s: { ...s, mode: 'poke' }, play: true };
      const i = Number(id.slice(3));
      const ill = s.mode === 'poke' || (s.mode === '' && e >= 0);
      if (ill && i === s.pick) return { s: { ...s, from: 0, mode: 'cure' }, play: true };
      return { s: { ...s, from: ill ? s.pick + 1 : 0, pick: i, mode: '' }, play: true };
    },
  };
}
