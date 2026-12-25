/** Y2K 裝飾素材的九種版面：標題、海報、立繪框、角色名牌、棋子框、光碟貼、分隔線、素材表、無縫底紋。版型都是自己排的。 */
import { cut, joined, type Loops, loopsPath, type Spot } from '@/core/path/clip';
import type { Gradient, Shape } from '@/core/vector';
import { createRandom, mix, num, path, rect } from '@/core/vector/kit';
import { type Look, pieceName, pieceShape, piecesOf, setName, setOf } from '@/core/y2k';
import { arc, box, disc, poly, range, ribbon, spin, taper } from '@/core/y2k/pen';
import {
  artShape,
  decoLook,
  type Env,
  ground,
  keep,
  type LayoutTable,
  note,
  photo,
  put,
  standing,
  title,
  wear,
} from './art';

const lines = (t: string, max: number) =>
  t
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, max);

type Place = readonly [x: number, y: number, size: number];
/** 點綴的小圖案：照「多少」取前幾個，排在前面的先出現 */
function decos(env: Env, places: readonly Place[]): Shape[] {
  const { d } = env;
  const look = decoLook(d);
  const shape = pieceShape(d.deco);
  return places
    .slice(0, Math.round((places.length * d.decoAmount) / 100))
    .map(([x, y, size], i) => put(env, shape, { x, y, size, look, phase: (i * 0.37) % 1 }));
}
/** 裝飾用的條碼：由文字決定粗細，不是真的條碼 */
function bars(x: number, y: number, w: number, h: number, seed: string, fill: string): Shape {
  const r = createRandom(`y2k-bars-${seed}`);
  const u = w / 120;
  let p = '';
  for (let at = 0; at < w; ) {
    const b = Math.min(w - at, r.pick([1, 1, 2, 3, 4]) * u);
    p += `M${num(x + at)} ${num(y)}h${num(b)}v${num(h)}h${num(-b)}Z`;
    at += b + r.pick([1, 2, 2, 3]) * u;
  }
  return path(p, { fill });
}
const thin = (x1: number, y: number, x2: number, w: number, fill: string): Shape =>
  rect(x1, y - w / 2, x2 - x1, w, { fill });
/** 四角切一刀的方框 */
const chamfer = (x: number, y: number, w: number, h: number, c: number): Loops =>
  poly(
    [x + c, y],
    [x + w - c * 0.3, y],
    [x + w, y + c * 0.3],
    [x + w, y + h - c],
    [x + w - c, y + h],
    [x + c * 0.3, y + h],
    [x, y + h - c * 0.3],
    [x, y + c],
  );

/** 以 (cx, cy) 為中心的圓角方框 */
const slab = (cx: number, cy: number, w: number, h: number, r = 0): Loops =>
  box(cx - w / 2, cy - h / 2, w, h, r);
/** 繞著標題的一圈：一邊粗一邊細；上半在字的後面、下半在前面（同一圈剪成兩半，接的地方看不出來） */
function halo(env: Env, cx: number, cy: number, rx: number, ry: number, w: number, tilt: number) {
  const at = (a: Loops) => spin(a, tilt).map((r) => r.map(([x, y]): Spot => [x + cx, y + cy]));
  const ring = keep(JSON.stringify(['halo', cx, cy, rx, ry, w, tilt]), () =>
    at(cut(disc(0, 0, rx, ry), disc(w * 0.1, -w * 0.42, rx - w * 0.55, ry - w * 0.55))),
  );
  const drawn = wear(env, ring, Math.max(0.6, w / 34));
  const half = (y: number): Shape => ({
    type: 'group',
    clip: loopsPath(at(slab(0, y, rx * 4, rx * 2))),
    items: [drawn],
  });
  return [half(-rx), half(rx)] as const;
}

/* ---------- 標題 ---------- */

const TITLE_DECOS: readonly Place[] = [
  [1330, 205, 190],
  [255, 640, 130],
  [1420, 640, 84],
  [420, 190, 92],
  [1190, 120, 56],
  [130, 480, 56],
  [1500, 420, 48],
  [560, 740, 40],
  [1060, 760, 60],
  [300, 130, 36],
];
/** 標題下面的小字與兩邊的線；沒有底時墊一圈底色，放在深色、淺色的背景上都看得到 */
function caption(env: Env, x: number, y: number): Shape[] {
  const { d } = env;
  if (!d.sub.trim()) return [];
  const all = [
    thin(x - 500, y, x - 330, 5, d.ink),
    thin(x + 330, y, x + 500, 5, d.ink),
    ...note(env, d.sub, { x, y, size: 40, max: 620, gap: 16 }),
  ];
  const under = all.map(
    (s): Shape =>
      s.type === 'group' || s.type === 'image'
        ? s
        : { ...s, fill: d.back, stroke: d.back, width: 8, join: 'round' },
  );
  return d.bg === 'none' ? [...under, ...all] : all;
}
const titleLayout: LayoutTable['title'] = (env) => {
  const { d } = env;
  const cy = 420;
  const tilt = -9;
  const ring = d.ring ? halo(env, 800, cy + 6, 740, 214, 46, tilt) : null;
  return [
    ...ground(env, 1600, 900),
    put(env, artShape(d), {
      x: 800,
      y: cy - 20,
      size: 760,
      opacity: 0.4,
      look: faint(d.look),
      phase: 0.5,
    }),
    ...(ring ? [ring[0]] : []),
    ...title(env, d.title, { x: 800, y: cy, size: 330, max: 1200 }),
    ...(ring ? [ring[1]] : []),
    ...caption(env, 800, 800),
    ...decos(env, TITLE_DECOS),
  ];
};
/** 放在字後面的主角：看得出來就好，不搶字 */
const faint = (look: Look): Look =>
  look.finish === 'outline'
    ? { ...look, line: 2 }
    : {
        ...look,
        finish: 'grid',
        main: look.sub,
        sub: mix(look.sub, look.main, 0.3),
        line: 3,
        amount: 82,
        border: 0,
      };

/* ---------- 海報 ---------- */

const POSTER_DECOS: readonly Place[] = [
  [880, 330, 190],
  [190, 690, 150],
  [930, 820, 96],
  [160, 300, 90],
  [320, 210, 52],
  [760, 190, 48],
  [980, 560, 54],
  [90, 500, 44],
];
const poster: LayoutTable['poster'] = (env) => {
  const { d } = env;
  const said = lines(d.body, 4);
  return [
    ...ground(env, 1080, 1350),
    thin(60, 112, 1020, 3, d.ink),
    ...note(env, d.sub, { x: 60, y: 76, size: 30, max: 640, gap: 6, anchor: 'start' }),
    ...note(env, d.number, { x: 1020, y: 76, size: 30, max: 260, gap: 6, anchor: 'end' }),
    put(env, artShape(d), {
      x: 540,
      y: 520,
      size: env.image ? 860 : 740,
      phase: 0.5,
      look: env.image ? faint(d.look) : d.look,
    }),
    ...standing(env, { x: 110, y: 150, w: 860, h: 900 }),
    ...decos(env, POSTER_DECOS),
    ...title(env, d.title, { x: 540, y: 1036, size: 236, max: 950 }),
    thin(60, 1188, 1020, 3, d.ink),
    ...said.flatMap((v, i) =>
      note(env, v, { x: 60, y: 1226 + i * 36, size: 26, max: 640, gap: 3, anchor: 'start' }),
    ),
    bars(800, 1212, 220, 62, d.title, d.ink),
    ...note(env, 'NO.2000', { x: 1020, y: 1298, size: 20, max: 220, gap: 8, anchor: 'end' }),
  ];
};

/* ---------- 立繪框 ---------- */

const frameLayout: LayoutTable['frame'] = (env) => {
  const { d } = env;
  const outer = keep('frame-outer', () => chamfer(40, 40, 920, 1320, 90));
  const hole = keep('frame-hole', () => chamfer(96, 130, 808, 980, 70));
  const rim = keep('frame-rim', () =>
    joined(
      cut(chamfer(40, 40, 920, 1320, 90), chamfer(58, 58, 884, 1284, 82)),
      cut(chamfer(80, 114, 840, 1012, 78), chamfer(100, 134, 800, 972, 70)),
    ),
  );
  const body = keep('frame-body', () => cut(outer, hole));
  return [
    ...photo(env, loopsPath(hole), { x: 96, y: 130, w: 808, h: 980 }),
    { type: 'group', clip: loopsPath(body), items: ground(env, 1000, 1400) },
    wear(env, rim, 1.1, { still: true }),
    ...note(env, d.sub, { x: 150, y: 88, size: 24, max: 480, gap: 10, anchor: 'start' }),
    ...note(env, d.number, { x: 890, y: 88, size: 24, max: 160, gap: 10, anchor: 'end' }),
    put(env, artShape(d), { x: 826, y: 1090, size: 300 }),
    ...decos(env, [
      [128, 1084, 170],
      [880, 180, 150],
      [780, 122, 60],
      [214, 1168, 70],
      [116, 250, 64],
      [890, 316, 48],
    ]),
    ...title(env, d.title, { x: 460, y: 1236, size: 128, max: 700 }),
    bars(740, 1290, 150, 34, `${d.title}${d.number}`, d.ink),
  ];
};

/* ---------- 角色名牌 ---------- */

const plate: LayoutTable['plate'] = (env) => {
  const { d } = env;
  const card = keep('plate-card', () => slab(600, 337.5, 1176, 651, 54));
  const rim = keep('plate-rim', () => cut(card, slab(600, 337.5, 1148, 623, 42)));
  const hole = keep('plate-hole', () => chamfer(66, 104, 380, 474, 48));
  const edge = keep('plate-edge', () =>
    cut(chamfer(54, 92, 404, 498, 54), chamfer(70, 108, 372, 466, 46)),
  );
  const rows = lines(d.body, 5);
  return [
    {
      type: 'group',
      clip: loopsPath(card),
      items: ground({ ...env, d: d.bg === 'none' ? { ...d, bg: 'plain' } : d }, 1200, 675),
    },
    wear(env, rim, 0.8, { still: true }),
    path(loopsPath(hole), { fill: mix(d.back2, d.ink, 0.14) }),
    ...(env.image
      ? photo(env, loopsPath(hole), { x: 66, y: 104, w: 380, h: 474 })
      : [put(env, artShape(d), { x: 256, y: 341, size: 300 })]),
    wear(env, edge, 0.8, { still: true }),
    ...note(env, d.sub, { x: 516, y: 96, size: 26, max: 470, gap: 10, anchor: 'start' }),
    ...note(env, d.number, { x: 1130, y: 96, size: 40, max: 130, gap: 4, anchor: 'end' }),
    thin(516, 128, 1130, 3, d.ink),
    ...title(env, d.title, { x: 512, y: 218, size: 132, max: 610, anchor: 'start' }),
    ...rows.flatMap((v, i) => {
      const y = 344 + i * 48;
      const [name, ...rest] = v.split(/[：:]/);
      const said = rest.join('：').trim();
      return [
        ...note(env, said ? name! : v, {
          x: 516,
          y,
          size: 30,
          max: said ? 150 : 600,
          gap: 2,
          anchor: 'start',
          fill: mix(d.ink, d.back, said ? 0.3 : 0),
        }),
        ...note(env, said, { x: 680, y, size: 32, max: 440, gap: 2, anchor: 'start' }),
        thin(516, y + 24, 1130, 1.5, mix(d.back, d.ink, 0.35)),
      ];
    }),
    bars(516, 592, 260, 28, d.title, d.ink),
    ...(env.image ? [put(env, artShape(d), { x: 1050, y: 560, size: 190 })] : []),
    ...decos(env, [
      [446, 560, 130],
      [70, 116, 84],
      [1080, 306, 60],
      [980, 588, 56],
      [470, 420, 44],
    ]),
  ];
};

/* ---------- 棋子框 ---------- */

const token: LayoutTable['token'] = (env) => {
  const { d } = env;
  const hole = keep('token-hole', () => disc(300, 300, 244));
  const rim = keep('token-rim', () =>
    joined(
      cut(disc(300, 300, 288), disc(300, 300, 250)),
      cut(disc(300, 300, 240), disc(300, 300, 232)),
    ),
  );
  const tag = keep('token-tag', () => slab(300, 512, 340, 82, 41));
  return [
    ...(env.image
      ? [
          { type: 'group', clip: loopsPath(hole), items: ground(env, 600, 600) } as Shape,
          ...photo(env, loopsPath(hole), { x: 56, y: 56, w: 488, h: 488 }),
        ]
      : [
          { type: 'group', clip: loopsPath(hole), items: ground(env, 600, 600) } as Shape,
          put(env, artShape(d), { x: 300, y: d.title.trim() ? 272 : 300, size: 320 }),
        ]),
    wear(env, rim, 0.8, { still: true }),
    ...decos(env, [
      [498, 118, 150],
      [96, 420, 96],
      [120, 128, 64],
      [404, 60, 44],
      [540, 300, 40],
    ]),
    ...(d.title.trim()
      ? [
          path(loopsPath(tag), { fill: d.back }),
          path(loopsPath(keep('token-line', () => cut(tag, slab(300, 512, 326, 68, 34)))), {
            fill: d.ink,
          }),
          ...note(env, d.title, { x: 300, y: 512, size: 44, max: 280, gap: 4 }),
        ]
      : []),
  ];
};

/* ---------- 光碟貼 ---------- */

/** 光碟的彩虹反光：一圈細的扇形 */
const HOLO = ['#ff8ad8', '#ffd27a', '#c8ff9a', '#7af0ff', '#8c9bff', '#e08cff', '#ff8ad8'];
function rainbow(cx: number, cy: number, r: number): Shape[] {
  const n = 120;
  return range(n, (i): Shape => {
    const t = ((i / n) * 2) % 1;
    const at = t * (HOLO.length - 1);
    const j = Math.floor(at);
    const [a, b] = [(i / n) * 360, ((i + 1.15) / n) * 360];
    const far = arc(r, a, b, { cx, cy });
    /* 兩邊淡、中間亮，像光打在碟面上 */
    const bright = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
    const fill: Gradient = {
      kind: 'radial',
      x: cx,
      y: cy,
      r,
      stops: [
        [0, mix(HOLO[j]!, '#ffffff', 0.7)],
        [1, mix(HOLO[j]!, HOLO[j + 1] ?? HOLO[0]!, at - j)],
      ],
    };
    return path(`${loopsPath([[[cx, cy], ...far]])}`, { fill, opacity: 0.12 + 0.5 * bright });
  });
}
const discLayout: LayoutTable['disc'] = (env) => {
  const { d } = env;
  const [c, r] = [500, 488];
  const face = keep('disc-face', () => cut(disc(c, c, r), disc(c, c, 74)));
  const print = keep('disc-print', () => cut(disc(c, c, 460), disc(c, c, 172)));
  const rim = keep('disc-rim', () =>
    joined(
      cut(disc(c, c, r), disc(c, c, r - 14)),
      cut(disc(c, c, 172), disc(c, c, 160)),
      cut(disc(c, c, 84), disc(c, c, 74)),
    ),
  );
  const songs = lines(d.body, 5);
  return [
    {
      type: 'group',
      clip: loopsPath(face),
      items: [rect(0, 0, 1000, 1000, { fill: '#dfe4ee' }), ...rainbow(c, c, r + 8)],
    },
    {
      type: 'group',
      clip: loopsPath(print),
      opacity: d.bg === 'none' ? 1 : 0.88,
      items: [
        ...ground(env, 1000, 1000),
        ...(env.image ? photo(env, 'M0 0H1000V1000H0Z', { x: 40, y: 40, w: 920, h: 920 }) : []),
      ],
    },
    ...(env.image ? [] : [put(env, artShape(d), { x: 770, y: 500, size: 240 })]),
    wear(env, rim, 0.7, { still: true }),
    ...title(env, d.title, { x: c, y: 226, size: 168, max: 600 }),
    ...note(env, d.sub, { x: c, y: 116, size: 22, max: 420, gap: 8 }),
    ...songs.flatMap((v, i) =>
      note(env, v, { x: c, y: 736 + i * 38, size: 32 - i, max: 480 - i * 40, gap: 2 }),
    ),
    ...note(env, d.number, { x: 226, y: 500, size: 92, max: 190 }),
    ...decos(env, [
      [300, 700, 110],
      [730, 338, 84],
      [250, 336, 70],
      [716, 690, 60],
      [360, 850, 44],
    ]),
  ];
};

/* ---------- 分隔線 ---------- */

const divider: LayoutTable['divider'] = (env) => {
  const { d } = env;
  const y = 120;
  const half = (side: 1 | -1, dy: number, from: number, to: number, w: number) =>
    ribbon(
      range(41, (i): Spot => [800 + side * (from + ((to - from) * i) / 40), y + dy]),
      (t) => w * Math.min(1, t * 9 + 0.15) * (1 - t) ** 0.8,
    );
  const line = keep('divider', () =>
    joined(
      ...([1, -1] as const).flatMap((s) => [
        half(s, 0, 134, 780, 16),
        half(s, -17, 190, 560, 8),
        half(s, 17, 190, 430, 8),
        slab(800 + s * 612, y, 20, 20, 10),
      ]),
      ribbon(
        range(3, (i): Spot => [800, y - 1 + i]),
        taper(0),
      ),
    ),
  );
  return [
    ...ground(env, 1600, 240),
    wear(env, line, 0.7),
    put(env, artShape(d), { x: 800, y, size: 214 }),
    ...decos(env, [
      [1190, y - 4, 74],
      [410, y - 4, 74],
      [1300, y - 40, 34],
      [300, y - 40, 34],
      [1000, y - 60, 34],
      [600, y - 60, 34],
    ]),
  ];
};

/* ---------- 素材表 ---------- */

const sheet: LayoutTable['sheet'] = (env) => {
  const { d } = env;
  const set = setOf(d.piece);
  const ids = piecesOf(set);
  const cols = ids.length > 16 ? 5 : ids.length > 9 ? 4 : 3;
  const rows = Math.ceil(ids.length / cols);
  const top = 300;
  const [w, h] = [1480 / cols, (1540 - top) / rows];
  return [
    ...ground(env, 1600, 1600),
    ...title(env, d.title, { x: 60, y: 130, size: 170, max: 1080, anchor: 'start' }),
    ...note(env, d.sub, { x: 1540, y: 96, size: 28, max: 380, gap: 8, anchor: 'end' }),
    ...note(env, `${setName(set)}　${ids.length}`, {
      x: 1540,
      y: 150,
      size: 34,
      max: 380,
      gap: 4,
      anchor: 'end',
    }),
    thin(60, 236, 1540, 4, d.ink),
    ...ids.flatMap((id, i) => {
      const x = 60 + w * ((i % cols) + 0.5);
      const y = top + h * (Math.floor(i / cols) + 0.5) - 16;
      return [
        put(env, pieceShape(id), { x, y, size: Math.min(w, h) * 0.66, phase: (i * 0.23) % 1 }),
        ...note(env, pieceName(id), { x, y: y + h * 0.42, size: 22, max: w * 0.9, gap: 2 }),
      ];
    }),
  ];
};

/* ---------- 無縫底紋 ---------- */

const pattern: LayoutTable['pattern'] = (env) => {
  const { d } = env;
  /* 底也要接得起來：格子、單色可以，其他一律當單色 */
  const flat = d.bg === 'none' || d.bg === 'grid' ? d.bg : 'plain';
  const [art, deco, look] = [artShape(d), pieceShape(d.deco), decoLook(d)];
  const out: Shape[] = [];
  /* 碰到邊的，對面再畫一次 */
  const wrap = (x: number, y: number, size: number, make: (x: number, y: number) => Shape) => {
    for (const dx of [-800, 0, 800])
      for (const dy of [-800, 0, 800]) {
        const [px, py] = [x + dx, y + dy];
        if (px > -size && px < 800 + size && py > -size && py < 800 + size) out.push(make(px, py));
      }
  };
  const main = (x: number, y: number, turn: number, phase: number) =>
    wrap(x, y, 340, (px, py) => put(env, art, { x: px, y: py, size: 340, turn, phase }));
  main(200, 200, -8, 0);
  main(600, 600, 8, 0.5);
  const small: readonly Place[] = [
    [600, 200, 170],
    [200, 600, 170],
    [400, 400, 80],
    [0, 0, 80],
    [400, 10, 56],
    [0, 400, 56],
    [400, 700, 40],
    [760, 130, 40],
  ];
  small.slice(0, Math.round((small.length * d.decoAmount) / 100)).forEach(([x, y, size], i) => {
    wrap(x, y, size, (px, py) =>
      put(env, deco, { x: px, y: py, size, look, phase: (i * 0.37) % 1 }),
    );
  });
  return [...ground({ ...env, d: { ...d, bg: flat } }, 800, 800), ...out];
};

export const LAYOUT_DRAW: LayoutTable = {
  title: titleLayout,
  poster,
  frame: frameLayout,
  plate,
  token,
  disc: discLayout,
  divider,
  sheet,
  pattern,
};
