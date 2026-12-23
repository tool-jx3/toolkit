/** 幽靈：條件沒做完，按鈕就是幽靈，按下去會穿過去、飄去舔漏掉的那一項（改寫自 Moveset UI 的 Submit，MIT）。自給自足。 */
import type { Core, Sprite } from '../core';
import type { Move, MoveData, PlayState } from '../types';

export function ghost(K: Core, d: MoveData): Move {
  const { C, clamp, ease, hex, noise } = K;
  const LX = 150;
  const LW = 150;
  const STEP = 22;
  const H = 29;
  const BY = 57;
  const items = d.items;
  const LY = Math.round((94 - items.length * STEP) / 2) + 6;
  const HAUNT = 760;
  const TICK = HAUNT + 1900;
  const SOLID = 420;
  const G = ['#f4f4ff', '#c3c2ff', '#8a80ea', '#4f43b0', '#241c62'].map(hex);
  const h = K.hue(d.hue);
  const name = K.cut(d.name, 98, 1);
  const W = K.buttonWidth(name);
  let solidSpr: Sprite | null = null;
  let lineSpr: Sprite | null = null;
  const button = (down: boolean) => {
    if (down) return K.sprite(W, H, () => K.button(0, 0, name, h, { down }));
    solidSpr ??= K.sprite(W, H, () => K.button(0, 0, name, h));
    return solidSpr;
  };
  /** 只剩外框與字的樣子 */
  const outline = () => {
    lineSpr ??= K.sprite(W, H, () => {
      const c = hex(K.dark ? '#c3c2ff' : '#4f43b0');
      K.box(0, 0, W, H, c, 3);
      for (let j = 1; j < H - 1; j++)
        for (let i = 1; i < W - 1; i++)
          if (!((i < 3 && (j < 3 || j > H - 4)) || (i > W - 4 && (j < 3 || j > H - 4))))
            K.p(i, j, 0);
      K.text(name, Math.round((W - K.width(name, 1)) / 2), 7, c, { bold: 1 });
    });
    return lineSpr;
  };
  /** 幽靈本人：x 是中間、y 是裙擺；top 以下（clip）不畫 */
  const spook = (
    x0: number,
    y0: number,
    w: number,
    hh: number,
    t: number,
    o: { tongue?: number; fade?: number; clip?: number; look?: number } = {},
  ) => {
    const { tongue = 0, fade = 0, clip = 1e9, look = 0 } = o;
    const r = w / 2;
    const x = Math.round(x0);
    const y = Math.round(y0);
    const inside = (i: number, j: number) =>
      j >= 0 &&
      Math.abs(i) <= (j < r ? Math.sqrt(r * r - (r - j) * (r - j)) : r) &&
      j < hh - Math.round(Math.sin(i * 0.85 + t * 7) * 1.7 + 1.7);
    for (let j = 0; j < hh; j++)
      for (let i = -Math.ceil(r); i <= r; i++) {
        const X = x + i;
        const Y = y - hh + j;
        if (Y >= clip || !inside(i, j)) continue;
        const q = K.dot(X, Y);
        const k = j / hh;
        if (fade > q || (k > 0.62 && (k - 0.62) * 1.5 > q)) continue;
        const e = !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1);
        K.p(
          X,
          Y,
          e
            ? G[K.dark ? 2 : 4]!
            : i < -r * 0.3 && k < 0.5
              ? G[0]!
              : i > r * 0.45 || k > 0.6
                ? G[2]!
                : G[1]!,
        );
      }
    const ey = y - hh + Math.round(hh * 0.4);
    const ex = Math.round(r * 0.42);
    const put = (X: number, Y: number, c: number) => {
      if (Y < clip && fade < 0.5) K.p(X, Y, c);
    };
    for (const s of [-1, 1])
      for (let b = -3; b <= 2; b++)
        for (let a = -1; a <= 1; a++)
          if (b > -3 || !a)
            put(x + s * ex + a + look, ey + b, a < look && b < 0 && b > -3 ? G[0]! : G[4]!);
    for (let a = -3; a <= 3; a++)
      for (let b = 0; b < 3; b++)
        if (Math.abs(a) < 3 || b === 1) put(x + a + look, ey + 6 + b, G[4]!);
    lick(x + look, ey + 8, tongue, t);
  };
  const lick = (x: number, y: number, len: number, t: number) => {
    const n = Math.round(len);
    for (let j = 0; j < n; j++)
      for (let a = -2; a <= 2; a++)
        if (Math.abs(a) < 2 || j < n - 1)
          K.p(
            x + a + Math.round((Math.sin(t * 16) * 1.6 * j) / n),
            y + j,
            hex(a ? '#ff9ab8' : '#d8477b'),
          );
  };
  const ARROW = [
    '#.......',
    '##......',
    '#o#.....',
    '#oo#....',
    '#ooo#...',
    '#oooo#..',
    '#ooooo#.',
    '#oo####.',
    '#o#oo#..',
    '##.#o#..',
    '...##...',
  ];
  const arrow = (x: number, y: number, k: number) =>
    ARROW.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) {
        if (r[i] === '.') continue;
        const X = Math.round(x) + i;
        const Y = Math.round(y) + j;
        if (k <= 0.55 || (k - 0.55) * 2.3 <= K.dot(X, Y)) K.p(X, Y, r[i] === '#' ? C.ink : C.core);
      }
    });
  const plan = (s: PlayState) => {
    const film = s.mode === 'film';
    const haunt = film || s.mode === 'haunt';
    const send = s.mode === 'send';
    const solid = s.mode === 'solid';
    const it = items[s.pick] ?? items[0]!;
    const words = { 招: d.name, 項: it.text };
    const SOLID_AT = film ? TICK + 200 : 0;
    const full = items.every((_, i) => s.on[i]);
    const done = K.fill(d.says[1] ?? '', words);
    const works = K.fill(d.says[2] ?? '', words);
    return {
      ms: film ? SOLID_AT + SOLID + 1500 : haunt ? TICK + 400 : send ? 700 : SOLID,
      says: (film
        ? [
            [0, K.fill(d.says[0] ?? '', words)],
            [1420, K.fill(it.note, words)],
            [SOLID_AT + SOLID, done],
          ]
        : haunt
          ? [
              [0, K.fill(d.says[0] ?? '', words)],
              [1420, K.fill(it.note, words)],
            ]
          : send
            ? [[0, works]]
            : solid
              ? [[SOLID, done]]
              : []) as [number, string][],
      cues: [
        ...(haunt
          ? [
              [0, 'fall', 0.5],
              [HAUNT, 'waft', 0.6],
              [1420, 'lick'],
              [1640, 'lick'],
            ]
          : []),
        ...(film ? [[TICK, 'tick']] : []),
        ...(film || solid
          ? [
              [SOLID_AT + SOLID, 'thud'],
              [SOLID_AT + SOLID, 'ready'],
            ]
          : []),
        ...(send ? [[0, 'sunburst']] : []),
      ] as [number, string, number?][],
      draw(e: number, T: number) {
        /* 有多實：0 是幽靈、1 是真的按鈕 */
        const body = film || solid ? clamp((e - SOLID_AT) / SOLID) : full ? 1 : 0;
        const on = (i: number) => !!s.on[i] || (film && i === s.pick && e >= TICK);
        items.forEach((q, i) => {
          const y = LY + i * STEP;
          K.row(LX, y, LW, 20, false, q.text, '', 24);
          K.box(LX + 8, y + 4, 11, 11, K.pal().ink, 1);
          K.rect(LX + 9, y + 5, 9, 9, on(i) ? '#6f64dc' : K.pal().face);
          if (on(i))
            for (const [a, b] of [
              [1, 4],
              [2, 5],
              [3, 6],
              [4, 5],
              [5, 4],
              [6, 3],
              [1, 3],
              [2, 4],
              [3, 5],
              [4, 4],
              [5, 3],
              [6, 2],
            ] as const)
              K.rect(LX + 9 + a, y + 5 + b, 1, 1, '#ffffff');
        });
        const g = 1 - body;
        const Y0 = Math.round(BY + (K.calm ? 0 : Math.sin(T * 2.1) * 2 * g));
        const X0 = 2;
        const z = haunt ? e - HAUNT : -1;
        const away = z > 0 && z < 2300;
        if (haunt && e >= 0 && e < HAUNT) {
          const k = Math.sin(clamp(e / HAUNT) * Math.PI);
          spook(X0 + 22, Y0 + 24 - Math.min(1, k * 1.7) * 14, 22, 26, T, {
            tongue: e > 200 ? 5 : 0,
            clip: Y0 + 1,
            look: 1,
          });
        }
        const S = button(send && e >= 0 && e < 90);
        const L = outline();
        const mid = L.d[W * 12]!;
        for (let j = 0; j < H; j++) {
          const o = Math.round(Math.sin(j * 0.33 + T * 3.4) * 1.3 * g);
          for (let i = 0; i < W; i++) {
            const q = K.dot(X0 + i + o, Y0 + j);
            if (body >= 1 || body * 2 - j / H > q) {
              const c = S.d[j * W + i]!;
              if (c) K.p(X0 + i, Y0 + j, c);
              continue;
            }
            const hem = H - 1 - Math.round((Math.sin(i * 0.42 + T * 4) + 1) * 2.2 * g);
            if (j > hem) continue;
            const c = L.d[j * W + i]!;
            if ((c && j < hem) || (j === hem && i > 2 && i < W - 3)) {
              if (!away || q > 0.45) K.p(X0 + i + o, Y0 + j, c || mid);
            } else if (
              i > 1 &&
              i < W - 2 &&
              j > 1 &&
              !away &&
              noise(i * 0.07 + T * 0.6, j * 0.13 - T * 0.3) * 0.62 > q
            )
              K.p(X0 + i + o, Y0 + j, G[K.dark ? 3 : 1]!);
          }
        }
        if (haunt && e >= 0 && e < 620) {
          const q = e / 1000;
          arrow(X0 + W * 0.55, BY + 10 - 30 + 30 * q + 130 * q * q, e < 200 ? 0 : q / 0.62);
        }
        if (send && e >= 0)
          K.burst(e, 46, 14, (r, i) => {
            const a = (i / 46) * 6.283;
            return {
              x: X0 + W / 2 + Math.cos(a) * W * 0.5,
              y: BY + 14 + Math.sin(a) * 14,
              vx: Math.cos(a) * (60 + r() * 90),
              vy: Math.sin(a) * (50 + r() * 80),
              drag: 3,
              l: 0.4 + r() * 0.5,
              c: G[Math.floor(r() * 3)]!,
              s: 1 + Math.floor(r() * 2),
            };
          });
        const by = LY + s.pick * STEP;
        const tx = LX + 13;
        if (z > 0 && z < 660) {
          /* 影子滑過去 */
          const at = (k: number): [number, number] => [
            W * 0.8 + (tx - W * 0.8) * k + Math.sin(k * 9) * 5 * (1 - k),
            BY + 20 + (by - BY - 20) * k,
          ];
          const q = K.smooth(z / 640);
          for (let n = 6; n >= 0; n--) {
            const [x, y] = at(clamp(q - n * 0.045));
            const w = 11 - n;
            for (let b = -3; b <= 3; b++)
              for (let a = -w; a <= w; a++) {
                const X = Math.round(x + a);
                const Y = Math.round(y + b);
                if ((a * a) / w / w + (b * b) / 10 < 1 && n * 0.14 < K.dot(X, Y))
                  K.p(X, Y, G[n ? 3 : 4]!);
              }
          }
          const [x, y] = at(q);
          for (const o of [-4, 3]) K.rect(Math.round(x) + o, Math.round(y) - 1, 2, 2, G[0]!);
        } else if (z >= 660 && z < 2300) {
          const up = ease((z - 660) / 260);
          const gone = clamp((z - 1900) / 380);
          spook(tx + 1, by + 24 - up * 22 + gone * 4, 24, 30, T, { fade: gone, clip: by });
          if (up > 0.9 && !gone && !on(s.pick)) {
            const n = Math.round(Math.max(0, Math.sin((z - 860) / 105)) * 13);
            for (let j = 0; j < n + 3; j++)
              for (let a = -2; a <= 2; a++)
                if (Math.abs(a) < 2 || j < n + 2)
                  K.p(tx + a, by - 5 + j, hex(a ? '#ff9ab8' : '#d8477b'));
          }
          if (!on(s.pick) && !gone && Math.floor(z / 160) & 1) {
            K.rect(LX + 7, by + 3, 13, 1, G[2]!);
            K.rect(LX + 7, by + 15, 13, 1, G[2]!);
            K.rect(LX + 7, by + 3, 1, 13, G[2]!);
            K.rect(LX + 19, by + 3, 1, 13, G[2]!);
          }
        }
        if (e < 0) K.cursor(full ? X0 - 1 : LX - 3, full ? BY + 13 : by + 9, T);
      },
    };
  };
  const missing = (on: boolean[]) => items.findIndex((_, i) => !on[i]);
  return {
    /* 動畫：除了選到的那一項都打勾；amount 1 是最後補上，按鈕現形 */
    start: () => ({
      pick: clamp(d.pick, 0, items.length - 1),
      on: items.map((_, i) => i !== clamp(d.pick, 0, items.length - 1)),
      typed: '',
      from: 0,
      to: 0,
      mode: d.amount ? 'film' : 'haunt',
    }),
    plan,
    hots(s) {
      if (s.mode === 'send') return [];
      return [
        ...items.map((it, i) => ({
          id: `box${i}`,
          label: it.text,
          role: 'check' as const,
          x: LX,
          y: LY + i * STEP - 1,
          w: LW,
          h: STEP,
          checked: !!s.on[i],
        })),
        { id: 'go', label: d.name, role: 'button' as const, x: 2, y: BY, w: W, h: H },
      ];
    },
    act(id, s) {
      if (id !== 'go') {
        const i = Number(id.slice(3));
        const on = items.map((_, n) => (n === i ? !s.on[n] : !!s.on[n]));
        const left = missing(on);
        return {
          s: { ...s, on, pick: left < 0 ? i : left, mode: left < 0 ? 'solid' : 'rest' },
          play: left < 0,
        };
      }
      const left = missing(s.on);
      return {
        s: { ...s, pick: left < 0 ? s.pick : left, mode: left < 0 ? 'send' : 'haunt' },
        play: true,
      };
    },
  };
}
