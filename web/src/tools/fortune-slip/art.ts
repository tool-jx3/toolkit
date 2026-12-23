import { PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  type Pt,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  smooth,
  text,
  vertical,
} from '@/core/vector/kit';
import { numeral, parseItems, rankLevel } from './lots';
import type { FortuneDoc } from './model';

export const HAND = `"LXGW WenKai TC", ${PICTURE_SERIF}`;
const INK = '#2a201b';
const RED = '#b3231b';
const PAPERS = { pink: '#f2bcb2', yellow: '#f3d77d', white: '#f6f1e3' } as const;

function paper(w: number, h: number, base: string, seed: string, wear: number): Shape[] {
  const k = wear / 100;
  const r = createRandom(`fortune-${seed}`);
  const out: Shape[] = [
    rect(0, 0, w, h, { fill: base }),
    ...paperGrain(w, h, seed, { amount: 0.7 + k * 1.6 }),
  ];
  for (let i = 0; i < 12 * k; i++) {
    const [x, y, s] = [r.range(0, w), r.range(0, h), r.range(40, 200)];
    out.push(
      circle(x, y, s, {
        fill: radial(x, y, s, [0, alpha('#7a4a18', 0.2)], [1, alpha('#7a4a18', 0)]),
      }),
    );
  }
  if (k > 0) {
    for (const y of [h * 0.34, h * 0.67])
      out.push(
        line(0, y, w, y + r.signed() * 6, { stroke: '#ffffff', width: 3, opacity: 0.4 * k + 0.1 }),
        line(0, y + 3, w, y + 3, { stroke: '#3b2410', width: 2, opacity: 0.22 * k }),
      );
    out.push(
      rect(0, 0, w, h, {
        fill: radial(
          w / 2,
          h / 2,
          Math.hypot(w, h) / 2,
          [0, alpha('#6b3d10', 0)],
          [0.6, alpha('#6b3d10', 0.04 * k)],
          [1, alpha('#6b3d10', 0.45 * k)],
        ),
      }),
    );
  }
  return out;
}
const lines = (d: FortuneDoc) =>
  d.poem
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 6);
/** 直書，太長就縮 */
const column = (t: string, x: number, y: number, size: number, max: number, p = {}): Shape[] => {
  const n = [...t].length;
  const s = Math.min(size, max / Math.max(1, n) / 1.12);
  return vertical(t, x, y + s / 2, s, { fill: INK, family: PICTURE_SERIF, ...p });
};

/** 廟裡的籤詩：由右往左 */
function temple(d: FortuneDoc): Picture {
  const [w, h] = [760, 1440];
  const items = paper(w, h, PAPERS[d.paper], 'temple', d.wear);
  const m = 44;
  const red = { stroke: RED, width: 4 };
  items.push(
    rect(m, m, w - m * 2, h - m * 2, red),
    rect(m + 11, m + 11, w - (m + 11) * 2, h - (m + 11) * 2, { stroke: RED, width: 1.5 }),
  );
  const place = d.place.trim();
  items.push(
    text(place, w / 2, 120, fitSize(place, 54, w - 200), {
      anchor: 'middle',
      fill: RED,
      weight: 900,
      family: PICTURE_SERIF,
    }),
    line(m + 11, 180, w - m - 11, 180, red),
  );
  const no = `第${numeral(d.number)}籤`;
  const level = rankLevel(d.rank);
  items.push(
    text(no, 210, 238, fitSize(no, 50, 260), {
      anchor: 'middle',
      fill: INK,
      weight: 900,
      family: PICTURE_SERIF,
    }),
    text(d.rank.trim(), w - 210, 238, fitSize(d.rank.trim(), 54, 260), {
      anchor: 'middle',
      fill: level >= 3 ? INK : RED,
      weight: 900,
      family: PICTURE_SERIF,
    }),
    line(w / 2, 180, w / 2, 294, { stroke: RED, width: 2 }),
    line(m + 11, 294, w - m - 11, 294, red),
  );
  const ps = lines(d);
  const cw = (w - m * 2 - 40) / Math.max(4, ps.length);
  ps.forEach((t, i) => {
    const x = w - m - 20 - cw * (i + 0.5) - ((Math.max(4, ps.length) - ps.length) * cw) / 2;
    items.push(...column(t, x, 334, 76, 610, { weight: 700, family: HAND }));
    if (i)
      items.push(line(x + cw / 2, 316, x + cw / 2, 940, { stroke: RED, width: 1.5, opacity: 0.6 }));
  });
  items.push(line(m + 11, 962, w - m - 11, 962, red));
  /* 解曰：最右邊一欄；其餘是分項 */
  const list = parseItems(d.items);
  const say = d.say.trim();
  const top = 984;
  const foot = h - m - 30;
  const n = list.length + (say ? 2.2 : 0);
  const col = Math.min(90, (w - m * 2 - 24) / Math.max(1, n));
  let x = w - m - 12;
  if (say) {
    const rows = 13;
    const cs = [...say];
    const cols = Math.ceil(cs.length / rows);
    const s = Math.min(27, (col * 2.2 - 40) / Math.max(2, cols) / 1.15);
    items.push(...column('解曰', x - 24, top + 4, 34, 120, { fill: RED, weight: 900 }));
    for (let i = 0; i < cols; i++)
      items.push(
        ...vertical(
          cs.slice(i * rows, (i + 1) * rows).join(''),
          x - 62 - i * s * 1.3,
          top + 18,
          s,
          { fill: INK, family: HAND },
        ),
      );
    x -= col * 2.2;
    items.push(line(x, 962, x, h - m - 11, { stroke: RED, width: 1.5 }));
  }
  for (const [k, v] of list) {
    items.push(
      ...column(k, x - col / 2, top + 4, 32, 110, { fill: RED, weight: 900 }),
      ...column(v, x - col / 2, top + 134, 30, foot - top - 134, { family: HAND }),
    );
    x -= col;
    items.push(line(x, 962, x, h - m - 11, { stroke: RED, width: 1, opacity: 0.55 }));
  }
  return { width: w, height: h, items };
}

/** 神社的御神籤 */
function shrine(d: FortuneDoc): Picture {
  const [w, h] = [620, 1500];
  const items = paper(w, h, d.paper === 'white' ? '#fbf7ec' : PAPERS[d.paper], 'shrine', d.wear);
  const place = d.place.trim();
  const level = rankLevel(d.rank);
  /* 鳥居 */
  items.push(
    {
      type: 'group',
      x: w / 2,
      y: 96,
      items: [
        path(
          'M-120 -44Q0 -26 120 -44L126 -26Q0 -8 -126 -26ZM-100 0H100V14H-100ZM-78 -16H-60V86H-78ZM60 -16H78V86H60ZM-8 -14H8V2H-8Z',
          { fill: RED },
        ),
      ],
    },
    text(place, w / 2, 226, fitSize(place, 40, w - 120), {
      anchor: 'middle',
      fill: INK,
      weight: 700,
      family: PICTURE_SERIF,
    }),
    rect(60, 262, w - 120, 66, { fill: RED }),
    text(`御神籤　第${numeral(d.number)}番`, w / 2, 296, 36, {
      anchor: 'middle',
      fill: '#fff6ea',
      weight: 700,
      family: PICTURE_SERIF,
    }),
  );
  const rank = d.rank.trim();
  items.push(
    circle(w / 2, 446, 92, { stroke: level >= 3 ? INK : RED, width: 5 }),
    circle(w / 2, 446, 82, { stroke: level >= 3 ? INK : RED, width: 1.5 }),
    text(rank, w / 2, 448, fitSize(rank, 74, 144), {
      anchor: 'middle',
      fill: level >= 3 ? INK : RED,
      weight: 900,
      family: PICTURE_SERIF,
    }),
  );
  const ps = lines(d);
  ps.forEach((t, i) => {
    items.push(
      ...column(t, w / 2 + ((ps.length - 1) / 2 - i) * 84, 568, 46, 392, { family: HAND }),
    );
  });
  const say = d.say.trim();
  items.push(line(60, 978, w - 60, 978, { stroke: RED, width: 2 }));
  if (say) {
    const cs = [...say];
    const per = 21;
    for (let i = 0; i * per < cs.length; i++)
      items.push(
        text(cs.slice(i * per, (i + 1) * per).join(''), w / 2, 1014 + i * 34, 23, {
          anchor: 'middle',
          fill: INK,
          family: HAND,
        }),
      );
  }
  const top = 1086;
  items.push(line(60, top - 14, w - 60, top - 14, { stroke: RED, width: 2 }));
  const list = parseItems(d.items);
  const col = Math.min(74, (w - 120) / Math.max(1, list.length));
  list.forEach(([k, v], i) => {
    const x = w / 2 + ((list.length - 1) / 2 - i) * col;
    items.push(
      ...column(k, x, top + 6, 28, 84, { fill: RED, weight: 700 }),
      ...column(v, x, top + 108, 26, h - top - 170, { family: HAND }),
    );
    if (i)
      items.push(
        line(x + col / 2, top, x + col / 2, h - 60, { stroke: RED, width: 1, opacity: 0.4 }),
      );
  });
  return { width: w, height: h, items };
}

/** 毛筆的一筆：中間粗、收尾細 */
function stroke(pts: readonly Pt[], w: number, r: ReturnType<typeof createRandom>): string {
  const n = pts.length;
  const left: Pt[] = [];
  const right: Pt[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(n - 1, i + 1)]!;
    const g = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const u = i / (n - 1);
    const k =
      w *
      (0.55 + 0.45 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.8 + 0.35)) *
      (0.86 + r.next() * 0.24) *
      (u > 0.88 ? 0.55 : 1);
    left.push([p[0] - Math.sin(g) * k, p[1] + Math.cos(g) * k]);
    right.unshift([p[0] + Math.sin(g) * k, p[1] - Math.cos(g) * k]);
  });
  return smooth([...left, ...right], true);
}

/** 符咒：上面是敕令，中間左右對稱的盤繞筆畫夾著字，下面收在一起 */
function charm(d: FortuneDoc): Picture {
  const c = d.charm;
  const [w, h] = [620, 1500];
  const cx = w / 2;
  const items = paper(
    w,
    h,
    d.paper === 'white' ? PAPERS.white : d.paper === 'pink' ? '#eda79b' : '#f0c94e',
    'charm',
    d.wear,
  );
  const r = createRandom(`charm-${c.seed}`);
  const ink = d.paper === 'pink' ? '#4c100c' : '#b01e14';
  const draw = (pts: Pt[], k: number, both = true) => {
    const one = (m: 1 | -1) => {
      const list = pts.map(([x, y]) => [cx + x * m, y] as const);
      items.push(path(stroke(list, k, r), { fill: ink, opacity: 0.94 }));
    };
    one(1);
    if (both) one(-1);
  };
  const curve = (pts: Pt[]): Pt[] => {
    /* 折線細分後取平滑 */
    const out: Pt[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const g = (k: number) => pts[Math.min(pts.length - 1, Math.max(0, k))]!;
      const [a, b, q, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
      for (let t = 0; t < 1; t += 0.125) {
        const f = (p: 0 | 1) =>
          0.5 *
          (2 * b[p] +
            (q[p] - a[p]) * t +
            (2 * a[p] - 5 * b[p] + 4 * q[p] - e[p]) * t * t +
            (3 * b[p] - a[p] - 3 * q[p] + e[p]) * t ** 3);
        out.push([f(0), f(1)]);
      }
    }
    out.push(pts[pts.length - 1]!);
    return out;
  };
  items.push(
    rect(30, 30, w - 60, h - 60, { stroke: ink, width: 5 }),
    rect(42, 42, w - 84, h - 84, { stroke: ink, width: 1.5 }),
  );
  /* 三個點（三清）與勾 */
  for (const x of [-84, 0, 84]) {
    items.push(circle(cx + x, 104, 15, { fill: ink }));
    items.push(
      path(
        stroke(
          curve([
            [cx + x, 116],
            [cx + x - 15, 138],
            [cx + x - 34, 146],
          ]),
          6,
          r,
        ),
        { fill: ink },
      ),
    );
  }
  const head = c.head.trim();
  items.push(...column(head, cx, 176, 128, 270, { fill: ink, weight: 900, family: HAND }));
  /* 頂：像屋簷一樣罩下來 */
  const top =
    176 + Math.min(128, 270 / Math.max(1, [...head].length) / 1.12) * 1.12 * [...head].length + 24;
  draw(
    curve([
      [0, top],
      [90, top + 12],
      [186, top + 46],
      [222, top + 104],
      [202, top + 150],
    ]),
    10,
  );
  /* 中間：左右盤繞 */
  const y0 = top + 74;
  const y1 = 1190;
  const loops = 2 + Math.round((c.busy / 100) * 4);
  const pitch = (y1 - y0) / loops;
  const pts: Pt[] = [[r.range(96, 120), y0]];
  for (let i = 0; i < loops; i++) {
    const y = y0 + pitch * i;
    const out = r.range(178, 226);
    const inn = r.range(88, 112);
    if (r.next() < 0.55)
      pts.push(
        [out, y + pitch * 0.16],
        [out - 8, y + pitch * 0.5],
        [inn + 14, y + pitch * 0.44],
        [inn, y + pitch * 0.72],
        [out - 40, y + pitch * 0.96],
      );
    else
      pts.push(
        [out - 20, y + pitch * 0.1],
        [out, y + pitch * 0.42],
        [inn + 8, y + pitch * 0.66],
        [inn + 20, y + pitch * 0.94],
      );
  }
  pts.push([150, y1 + 20]);
  draw(curve(pts), 9);
  for (let i = 0; i < Math.round((c.busy / 100) * 7); i++) {
    const y = r.range(y0 + 40, y1 - 80);
    const s = r.range(16, 30);
    if (r.next() < 0.5) {
      const x = r.range(196, 226);
      items.push(
        ...([1, -1] as const).map((m) =>
          circle(cx + x * m, y, s * 0.55, { stroke: ink, width: 6 }),
        ),
      );
    } else
      draw(
        curve([
          [r.range(120, 150), y],
          [r.range(170, 190), y + s * 0.4],
          [r.range(200, 232), y - s],
        ]),
        6,
      );
  }
  /* 中間的字 */
  const words = c.words.trim();
  items.push(
    ...column(words, cx, y0 + 26, 112, y1 - y0 - 40, { fill: ink, weight: 900, family: HAND }),
  );
  /* 收尾：往中間捲，壓一個大字 */
  draw(
    curve([
      [150, y1 + 20],
      [206, y1 + 70],
      [170, y1 + 150],
      [86, y1 + 176],
      [48, y1 + 130],
    ]),
    10,
  );
  draw(
    curve([
      [0, y1 + 8],
      [5, y1 + 34],
      [-4, y1 + 58],
    ]),
    9,
    false,
  );
  const foot = c.foot.trim();
  if (foot)
    items.push(
      text(foot, cx, y1 + 118, fitSize(foot, 116, 150), {
        anchor: 'middle',
        fill: ink,
        weight: 900,
        family: HAND,
      }),
    );
  items.push(
    path(
      stroke(
        curve([
          [cx, y1 + 176],
          [cx + 4, y1 + 210],
          [cx - 3, h - 66],
        ]),
        9,
        r,
      ),
      { fill: ink },
    ),
  );
  /* 印 */
  const seal = [...c.seal.trim()];
  if (seal.length) {
    const s = 118;
    const [x, y] = [cx + 118, h - 176];
    const q = seal.length <= 1 ? 1 : 2;
    items.push({
      type: 'group',
      x,
      y,
      rotate: r.signed() * 5,
      opacity: 0.9,
      items: [
        rect(-s / 2, -s / 2, s, s, { stroke: '#d0271b', width: 7, radius: 5 }),
        ...seal.map((ch, i) => {
          const rows = Math.ceil(seal.length / q);
          const cell = (s - 18) / Math.max(q, rows);
          return text(
            ch,
            (q === 1 ? 0 : i < rows ? 1 : -1) * cell * 0.5,
            ((i % rows) - (rows - 1) / 2) * cell,
            cell * 0.94,
            { anchor: 'middle', fill: '#d0271b', weight: 900, family: PICTURE_SERIF },
          );
        }),
      ],
    });
  }
  items.push(
    path(
      polygon([
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ]),
      {
        fill: linear(
          0,
          0,
          w,
          0,
          [0, 'rgba(255,255,255,0)'],
          [0.4, 'rgba(255,255,255,0.09)'],
          [1, 'rgba(0,0,0,0.05)'],
        ),
      },
    ),
  );
  return { width: w, height: h, items };
}
export const fortunePicture = (d: FortuneDoc): Picture =>
  d.kind === 'temple' ? temple(d) : d.kind === 'shrine' ? shrine(d) : charm(d);
