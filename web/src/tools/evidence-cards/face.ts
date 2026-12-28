/** 一張卡的正面與背面：由下往上疊底、花紋、徽記、圖、外框、角落、標題、內文 */
import { contrastRatio } from '@/core/color';
import { type FontValue, fontFamilyCss } from '@/core/fonts';
import { createCanvasMeasure } from '@/core/lyricfx/measure';
import { layoutRich, type RichDoc, type RichRow, type RichRun } from '@/core/richtext';
import { estimateTextWidth, type Picture, type Shape } from '@/core/vector';
import {
  circle,
  coverImage,
  createRandom,
  linear,
  mix,
  num,
  path,
  radial,
  rect,
  text,
} from '@/core/vector/kit';
import { centreShapes } from './art/centres';
import { cornerShapes, cornerSize } from './art/corners';
import { frameBand, frameShapes } from './art/frames';
import { type GroundId, groundShapes, groundSize } from './art/grounds';
import { type HeadArt, headRoom, headShapes } from './art/heads';
import { iconShapes } from './art/icons';
import { createPen, disc, group, type Pen } from './art/pen';
import { scatterShapes } from './art/scatter';
import { sceneShapes } from './art/scenes';
import { textureShapes } from './art/textures';
import { type Design, isDark, type Look, lookOf, readable, sizeOf } from './look';
import type { Card } from './model';
import type { GradientId } from './themes';

export interface Photo {
  source: CanvasImageSource;
  width: number;
  height: number;
}
export type Photos = (id: string | undefined) => Photo | null;
export interface Face {
  picture: Picture;
  /** 內文縮到最小還是放不下 */
  tight: boolean;
}
type Pic = Shape[];

/* ---------- 底 ---------- */

/** 圖形很滿的底紋要再淡一半 */
const HEAVY: readonly GroundId[] = [
  'stripes',
  'check',
  'uroko',
  'damask',
  'rays',
  'houndstooth',
  'yagasuri',
  'plaid',
  'argyle',
  'regency',
  'diamonds',
  'medallion',
];
function gradientShapes(id: GradientId, w: number, h: number, look: Look, power: number): Pic {
  const { ground, metal, second, accent } = look.tones;
  const dark = isDark(ground);
  const k = power / 50;
  const m = (c: string, t: number) => mix(ground, c, Math.min(0.9, t * k));
  const light = m('#ffffff', dark ? 0.12 : 0.5);
  const deep = m(dark ? '#000000' : metal, dark ? 0.42 : 0.24);
  const R = Math.hypot(w, h) / 2;
  const all = (fill: ReturnType<typeof linear>): Pic => [rect(0, 0, w, h, { fill })];
  switch (id) {
    case 'none':
      return [];
    case 'glow':
      return all(radial(w / 2, h / 2, R, [0, light], [0.55, ground], [1, deep]));
    case 'spot':
      return all(
        radial(
          w / 2,
          h * 0.36,
          R * 1.15,
          [0, light],
          [0.35, ground],
          [1, m(dark ? '#000000' : metal, dark ? 0.7 : 0.42)],
        ),
      );
    case 'top':
      return all(linear(0, 0, 0, h, [0, m(second, 0.4)], [0.55, ground], [1, light]));
    case 'bottom':
      return all(linear(0, 0, 0, h, [0, light], [0.45, ground], [1, m(metal, 0.42)]));
    case 'slant':
      return all(linear(0, 0, w, h, [0, light], [0.5, ground], [1, deep]));
    case 'duo':
      return all(linear(0, 0, w, h, [0, m(metal, 0.36)], [0.5, ground], [1, m(second, 0.42)]));
    default:
      return all(
        linear(
          0,
          0,
          0,
          h,
          [0, m('#000000', dark ? 0.4 : 0.16)],
          [0.55, ground],
          [1, m(accent, 0.3)],
        ),
      );
  }
}
function backdrop(d: Design, look: Look, w: number, h: number, pen: Pen, big: boolean): Pic {
  const u = Math.min(w, h) / 100;
  const { ground, metal } = look.tones;
  const dark = isDark(ground);
  const seed = `${d.theme}-${d.seed}`;
  const out: Pic = [
    rect(0, 0, w, h, { fill: ground }),
    ...gradientShapes(look.gradient, w, h, look, d.gradientPower),
  ];
  const heavy = HEAVY.includes(look.ground);
  const strength =
    (dark ? 0.22 : 0.2) * (d.groundPower / 50) * (heavy ? 0.42 : 1) * (big ? 1.35 : 1);
  const marks = groundShapes(look.ground, {
    w,
    h,
    u,
    p: groundSize(look.ground) * u * (d.groundSize / 100),
    color: metal,
    rand: createRandom(`${seed}-g`),
    icon: look.icon,
  });
  if (marks.length && strength > 0)
    out.push(group(marks, 0, 0, 1, 0, { opacity: Math.min(1, strength) }));
  out.push(
    ...textureShapes(
      look.texture,
      w,
      h,
      Math.min(1, (d.texturePower / 100) * (dark ? 0.8 : 1.1)),
      mix(ground, dark ? '#000000' : mix(metal, '#2a1a0c', 0.5), dark ? 0.8 : 0.85),
    ),
  );
  if (look.scene !== 'none' && !big && d.scenePower > 0) {
    const near = dark ? mix(ground, '#000000', 0.5) : mix(ground, metal, 0.72);
    const far = mix(ground, metal, dark ? 0.26 : 0.36);
    out.push(
      group(
        sceneShapes(look.scene, {
          w,
          h,
          u,
          near,
          far,
          light: dark ? '#ffd98a' : '#fff0b8',
          rand: createRandom(`${seed}-s`),
        }),
        0,
        0,
        1,
        0,
        { opacity: d.scenePower / 100 },
      ),
    );
  }
  if (look.centre !== 'none' && !big && d.centrePower > 0) {
    const size = 74 * (d.centreSize / 100) * u;
    out.push(
      group(
        centreShapes(look.centre, {
          color: metal,
          rand: createRandom(`${seed}-m`),
          icon: look.icon,
          fine: d.fine / 100,
        }),
        w / 2,
        h / 2,
        size / 200,
        0,
        { opacity: Math.min(1, (dark ? 0.24 : 0.2) * (d.centrePower / 50)) },
      ),
    );
  }
  out.push(
    ...scatterShapes(look.scatter, {
      w,
      h,
      u,
      tones: pen.tones,
      amount: d.scatterPower / 50,
      rand: createRandom(`${seed}-p`),
      icon: look.icon,
    }),
  );
  if (d.vignette > 0) {
    const c = dark ? '#000000' : mix(metal, '#2a1a0a', 0.6);
    const a = (t: number) =>
      `${c}${Math.round(255 * t * (d.vignette / 100))
        .toString(16)
        .padStart(2, '0')}`;
    out.push(
      rect(0, 0, w, h, {
        fill: radial(
          w / 2,
          h / 2,
          Math.hypot(w, h) / 2,
          [0, a(0)],
          [0.6, a(0)],
          [1, a(dark ? 0.85 : 0.6)],
        ),
      }),
    );
  }
  return out;
}

/* ---------- 花飾 ---------- */

interface Room {
  /** 邊線往內多少才是可以放字的地方 */
  inset: number;
  /** 上下兩邊的角落花飾佔多大（px，0＝沒有） */
  topCorner: number;
  bottomCorner: number;
  /** 左右有圓徽時多留的寬 */
  sideRoom: number;
}
function ornaments(
  d: Design,
  look: Look,
  w: number,
  h: number,
  pen: Pen,
): { items: Pic; room: Room } {
  const u = Math.min(w, h) / 100;
  const seed = `${d.theme}-${d.seed}`;
  const b = frameBand(look.frame) * u * (d.band / 100);
  const m = 2.2 * u;
  const items: Pic = [];
  if (look.frame !== 'none')
    items.push(
      ...frameShapes(look.frame, {
        w,
        h,
        u,
        b,
        m,
        pen,
        rand: createRandom(`${seed}-f`),
        fine: d.fine / 100,
      }),
    );
  const cs = cornerSize(look.corner) * u * (d.orn / 100);
  let topCorner = 0;
  let bottomCorner = 0;
  if (look.corner !== 'none' && cs > 0) {
    const edge =
      look.corner === 'photo' || look.corner === 'tape'
        ? 0.6 * u
        : b >= 4 * u
          ? m + b + 0.4 * u
          : look.frame === 'none'
            ? 2.4 * u
            : m * 0.55;
    const spot = look.cornerAt;
    /* 左上、右上、右下、左下 */
    const show = [
      spot !== 'bottom' && spot !== 'back',
      spot === 'four' || spot === 'top' || spot === 'back',
      spot === 'four' || spot === 'bottom' || spot === 'slash',
      spot === 'four' || spot === 'bottom' || spot === 'back',
    ];
    const k = cs / 100;
    const at: [number, number, number, boolean][] = [
      [edge, edge, 0, false],
      [w - edge, edge, 0, true],
      [w - edge, h - edge, 180, false],
      [edge, h - edge, 180, true],
    ];
    at.forEach(([x, y, turn, mirror], i) => {
      if (!show[i]) return;
      items.push(
        group(
          cornerShapes(look.corner, {
            pen,
            rand: createRandom(`${seed}-c`),
            rich: d.rich / 100,
            icon: look.icon,
          }),
          x,
          y,
          k,
          turn,
          { mirror },
        ),
      );
    });
    if (show[0] || show[1]) topCorner = edge + cs;
    if (show[2] || show[3]) bottomCorner = edge + cs;
  }
  let sideRoom = 0;
  if (look.sides !== 'none') {
    const r = 5 * u * (d.orn / 100);
    const badge = (x: number, y: number) =>
      group(
        [
          ...pen.body(disc(0, 0, 46), [-46, -46, 46, 46]),
          path(disc(0, 0, 37), { fill: look.tones.panel }),
          group(iconShapes(look.icon, readable(look.tones.metal, look.tones.panel, 2)), 0, 0, 0.58),
        ],
        x,
        y,
        r / 46,
      );
    const e = Math.max(m + b / 2, r + 0.8 * u);
    if (look.sides !== 'y') {
      items.push(badge(e, h / 2), badge(w - e, h / 2));
      sideRoom = Math.max(0, e + r - m - b);
    }
    if (look.sides !== 'x') items.push(badge(w / 2, e), badge(w / 2, h - e));
  }
  const y = look.sides === 'y' || look.sides === 'four';
  return { items, room: { inset: m + b + (y ? 7 : 3) * u, topCorner, bottomCorner, sideRoom } };
}

/* ---------- 字 ---------- */

type Width = (ch: string, size: number, f: FontValue, bold?: boolean) => number;
function ruler(): Width {
  const env = createCanvasMeasure();
  return (ch, size, f, bold) =>
    (env.advance(
      ch,
      `${bold ? Math.max(700, f.weight) : f.weight} 100px ${fontFamilyCss(f.family)}`,
    ) *
      size) /
      100 || estimateTextWidth(ch, size);
}
const lineWidth = (t: string, size: number, f: FontValue, width: Width, gap = 0): number =>
  [...t].reduce((s, c) => s + width(c, size, f) + gap, 0) - (t ? gap : 0);
/** 一行字；有字距時一個字一個字排 */
function writeLine(
  t: string,
  x: number,
  y: number,
  size: number,
  f: FontValue,
  width: Width,
  gap: number,
  p: { fill: string; stroke?: string; width?: number; opacity?: number },
): Pic {
  const face = { family: fontFamilyCss(f.family), weight: f.weight, ...p };
  if (!gap) return [text(t, x, y, size, { anchor: 'middle', ...face })];
  let at = x - lineWidth(t, size, f, width, gap) / 2;
  return [...t].map((c) => {
    const w = width(c, size, f);
    const s = text(c, at + w / 2, y, size, { anchor: 'middle', ...face });
    at += w + gap;
    return s;
  });
}
interface Titled {
  items: Pic;
  /** 佔的高度 */
  height: number;
}
function titleBlock(
  d: Design,
  look: Look,
  pen: Pen,
  o: {
    name: string;
    tag: string;
    x: number;
    y: number;
    max: number;
    u: number;
    left: boolean;
    width: Width;
    size?: number;
  },
): Titled {
  const { u, width } = o;
  const lines = o.name
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean);
  const tag = o.tag.trim();
  const { tones } = look;
  if (!lines.length && !tag) return { items: [], height: 0 };
  const items: Pic = [];
  let y = o.y;
  const tagSize = 3.1 * u;
  if (tag) {
    const gap = 0.5 * u;
    const w = lineWidth(tag, tagSize, look.body, width, gap);
    const x = o.left ? o.x + w / 2 : o.x;
    items.push(
      ...writeLine(tag, x, y + tagSize * 0.6, tagSize, look.body, width, gap, {
        fill: readable(mix(tones.metal, tones.ink, 0.35), tones.ground),
      }),
    );
    y += tagSize * 1.2 + (lines.length ? 1.2 * u : 0);
  }
  if (lines.length) {
    let size = (o.size ?? 8.4) * u * (d.titleSize / 100);
    const gapOf = (s: number) => (d.spaced ? s * 0.22 : 0);
    const widest = (s: number) =>
      Math.max(...lines.map((l) => lineWidth(l, s, look.title, width, gapOf(s))));
    const pad = [
      'none',
      'under',
      'double',
      'marker',
      'seal',
      'rules',
      'divider',
      'flourish',
    ].includes(look.head)
      ? 2
      : ['flank', 'leaves', 'stars', 'ribbon', 'cartouche', 'tag'].includes(look.head)
        ? 19
        : 11;
    const room = Math.max(o.max * 0.5, o.max - pad * u);
    const w0 = widest(size);
    if (w0 > room) size *= room / w0;
    const gap = gapOf(size);
    const tw = widest(size);
    const step = size * 1.24;
    const th = step * (lines.length - 1) + size;
    const [up, down] = headRoom(look.head);
    y += up * u;
    const cx = o.left ? o.x + tw / 2 + (pad > 2 ? (pad / 2) * u * 0.8 : 0) : o.x;
    const art: HeadArt = headShapes(look.head, {
      pen,
      x: cx,
      y: y + th / 2,
      tw,
      th,
      u,
      max: o.max,
      icon: look.icon,
      rand: createRandom(`${d.theme}-${d.seed}-h`),
    });
    items.push(...art.items);
    const under = art.plate ?? tones.ground;
    /* 標題夠大：中間調的牌子寧可用淺色字（對比 3 以上） */
    const light = [tones.panel, tones.ground, tones.ink].filter((c) => !isDark(c));
    const own = [
      ...light.filter((c) => contrastRatio(c, under) >= 3),
      tones.ink,
      '#ffffff',
      '#1c1613',
    ];
    const ink =
      d.titleInk ||
      (art.plate
        ? (own.find((c) => contrastRatio(c, under) >= 3) ?? readable(tones.ink, under))
        : readable(
            isDark(under) ? mix(tones.metal, '#ffffff', 0.3) : mix(tones.metal, tones.ink, 0.45),
            under,
            5,
          ));
    const back = isDark(ink) ? '#ffffff' : mix(under, '#000000', 0.7);
    lines.forEach((l, i) => {
      const ly = y + size / 2 + i * step;
      const put = (dx: number, dy: number, p: Parameters<typeof writeLine>[7]) =>
        items.push(...writeLine(l, cx + dx, ly + dy, size, look.title, width, gap, p));
      if (d.titleFx === 'glow')
        for (const [k, a] of [
          [0.34, 0.14],
          [0.2, 0.22],
          [0.09, 0.4],
        ] as const)
          put(0, 0, {
            fill: look.tones.metal,
            stroke: look.tones.metal,
            width: size * k,
            opacity: a,
          });
      if (d.titleFx === 'shadow')
        put(size * 0.045, size * 0.055, {
          fill: isDark(ink) ? mix(under, '#000000', 0.28) : '#000000',
          opacity: 0.55,
        });
      if (d.titleFx === 'emboss') {
        put(-size * 0.022, -size * 0.022, {
          fill: isDark(ink) ? '#000000' : '#000000',
          opacity: 0.5,
        });
        put(size * 0.022, size * 0.022, { fill: '#ffffff', opacity: 0.6 });
      }
      put(
        0,
        0,
        d.titleFx === 'outline' ? { fill: ink, stroke: back, width: size * 0.16 } : { fill: ink },
      );
    });
    y += th + down * u;
  }
  return { items, height: y - o.y };
}
interface Block {
  rows: RichRow[];
  size: number;
  height: number;
  tight: boolean;
}
/** 置中時一行不要只剩一兩個字：行數不變的前提下，盡量把欄寬縮窄 */
function even(rows: RichRow[], w: number, lay: (width: number) => RichRow[]): RichRow[] {
  let best = rows;
  let [lo, hi] = [w * 0.55, w];
  for (let i = 0; i < 6; i++) {
    const mid = (lo + hi) / 2;
    const next = lay(mid);
    if (next.length <= rows.length) {
      best = next;
      hi = mid;
    } else lo = mid;
  }
  return best;
}
function fitBody(
  doc: RichDoc,
  d: Design,
  look: Look,
  w: number,
  h: number,
  u: number,
  width: Width,
  base = 5.3,
): Block | null {
  if (!doc.lines.some((l) => l.runs.some((r) => r.text.trim()))) return null;
  let size = base * u * (d.bodySize / 100);
  const min = Math.min(size, 2 * u);
  for (;;) {
    const s = size;
    const rows = layoutRich(doc, {
      width: w,
      advance: (ch, bold) => width(ch, s, look.body, bold),
      wrap: 'word',
    });
    const height = rows.length * s * (d.leading / 100);
    if (height <= h || size <= min)
      return {
        rows:
          d.align === 'center'
            ? even(rows, w, (n) =>
                layoutRich(doc, {
                  width: n,
                  advance: (ch, bold) => width(ch, s, look.body, bold),
                  wrap: 'word',
                }),
              )
            : rows,
        size,
        height,
        tight: height > h + 0.5,
      };
    size = Math.max(min, size * Math.min(0.96, Math.sqrt(h / height) * 1.01));
  }
}
/** 往右斜（群組只有上下斜，轉 90 度再斜就是左右斜） */
const lean = (s: Shape, x: number, y: number): Shape => ({
  type: 'group',
  x,
  y,
  rotate: 90,
  skew: 12,
  items: [{ type: 'group', rotate: -90, items: [s] }],
});
function bodyShapes(
  doc: RichDoc,
  b: Block,
  d: Design,
  look: Look,
  x: number,
  y: number,
  w: number,
  under: string,
): Pic {
  const out: Pic = [];
  const step = b.size * (d.leading / 100);
  const ink = readable(look.tones.ink, under);
  const accent = readable(look.tones.accent, under, 3.6);
  const family = fontFamilyCss(look.body.family);
  const colorOf = (r: RichRun) => r.color || (r.underline ? accent : ink);
  b.rows.forEach((row, i) => {
    const cy = y + step * (i + 0.5);
    const real = row.width - row.trail;
    const align = doc.lines[row.line]?.align ?? d.align;
    let at = x + (align === 'center' ? (w - real) / 2 : align === 'right' ? w - real : 0);
    /* 左右對齊：一行的字平均撐開，每段最後一行不撐 */
    const chars = row.runs.reduce((s, r) => s + [...r.text].length, 0);
    const spread = align === 'justify' && !row.last && chars > 1 ? (w - real) / (chars - 1) : 0;
    for (const r of row.runs) {
      const n = [...r.text].length;
      const rw = r.width + spread * n;
      const fill = colorOf(r);
      const weight = r.bold ? Math.max(700, look.body.weight) : look.body.weight;
      if (r.highlight)
        out.push(rect(at, cy - b.size * 0.58, rw, b.size * 1.16, { fill: r.highlight }));
      const put = (t: string, px: number, py: number) =>
        out.push(
          r.italic
            ? lean(text(t, 0, 0, b.size, { fill, family, weight }), px, py)
            : text(t, px, py, b.size, { fill, family, weight }),
        );
      if (spread) {
        let cx = at;
        for (const c of r.text) {
          put(c, cx, cy);
          cx += r.width / n + spread;
        }
      } else put(r.text, at, cy);
      const bar = (py: number) =>
        out.push(
          path(`M${num(at)} ${num(py)}H${num(at + rw)}`, { stroke: fill, width: b.size * 0.06 }),
        );
      if (r.underline) bar(cy + b.size * 0.62);
      if (r.strike) bar(cy);
      at += rw;
    }
  });
  return out;
}

/* ---------- 組起來 ---------- */

/** 圖的框：金屬細線＋圓角 */
function photoShapes(
  photo: Photo,
  x: number,
  y: number,
  w: number,
  h: number,
  pen: Pen,
  u: number,
): Pic {
  return [
    group([coverImage(photo, x, y, w, h)], 0, 0, 1, 0, {
      clip: `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}Z`,
    }),
    path(`M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}Z`, {
      stroke: pen.tones.metal,
      width: 0.6 * u,
    }),
    path(`M${num(x - u)} ${num(y - u)}h${num(w + 2 * u)}v${num(h + 2 * u)}h${num(-w - 2 * u)}Z`, {
      stroke: pen.tones.metal,
      width: 0.2 * u,
    }),
  ];
}
const rounded = (w: number, h: number, r: number): string =>
  `M${num(r)} 0H${num(w - r)}A${num(r)} ${num(r)} 0 0 1 ${num(w)} ${num(r)}V${num(h - r)}A${num(r)} ${num(r)} 0 0 1 ${num(w - r)} ${num(h)}H${num(r)}A${num(r)} ${num(r)} 0 0 1 0 ${num(h - r)}V${num(r)}A${num(r)} ${num(r)} 0 0 1 ${num(r)} 0Z`;
function finishCard(d: Design, w: number, h: number, items: Pic, tight = false): Face {
  const r = (Math.min(w, h) * d.radius) / 1000;
  return {
    tight,
    picture: {
      width: w,
      height: h,
      items: [
        r > 0
          ? group(items, 0, 0, 1, 0, { clip: rounded(w, h, r) })
          : group(items, 0, 0, 1, 0, { clip: `M0 0H${w}V${h}H0Z` }),
      ],
    },
  };
}
interface Words {
  tag: string;
  name: string;
  body: RichDoc;
  foot: string;
}

/** 風景有多高（短邊的 %），小字放在它上面；沒列的是 21.5 */
const SCENE_TOP: Readonly<Record<string, number>> = {
  mansion: 27,
  school: 27,
  castle: 27,
  shrine: 31,
  church: 34,
};
function textFace(card: Card, words: Words, photo: Photo | null, big = false): Face {
  const d = card.design;
  const [w, h] = sizeOf(d);
  const u = Math.min(w, h) / 100;
  if (photo && card.photoAt === 'whole')
    return finishCard(d, w, h, [coverImage(photo, 0, 0, w, h), ...labelShapes(card, w, h, u)]);
  const look = lookOf(d);
  const pen = createPen(look.tones, look.finish);
  const width = ruler();
  const items = backdrop(d, look, w, h, pen, big);
  const cover = photo && card.photoAt === 'cover';
  if (cover) items.push(coverImage(photo, 0, 0, w, h));
  const { items: trims, room } = ornaments(d, look, w, h, pen);
  const pad = room.inset + room.sideRoom;
  const left = d.layout === 'left';
  const boxW = w - 2 * pad - 4 * u;
  const max = Math.min(w - 2 * room.inset, Math.max(w * 0.56, w - 2 * room.topCorner * 0.78));
  const titleX = left ? pad + 2 * u : w / 2;
  const footSize = 2.9 * u;
  const foot = words.foot.trim();
  /* 底邊有風景時，小字與內文都放在風景上面 */
  const low =
    look.scene !== 'none' && look.scene !== 'stage' && d.scenePower > 0
      ? Math.max(room.inset, (SCENE_TOP[look.scene] ?? 21.5) * u)
      : room.inset;
  const footY = h - low - footSize * 0.8;
  const bottom = h - low - 1.5 * u - (foot ? footSize * 1.9 : 0);
  const topLimit = room.inset + 2.2 * u;
  /* 先量標題多高，置中排版時再決定從哪裡開始 */
  const head = (y: number) =>
    titleBlock(d, look, pen, {
      name: words.name,
      tag: words.tag,
      x: titleX,
      y,
      max: left ? boxW : max,
      u,
      left,
      width,
    });
  const measured = head(topLimit).height;
  const gap = measured ? 3 * u : 0;
  const photoIn = photo && !cover ? card.photoAt : null;
  const ph = photoIn === 'top' ? ((bottom - topLimit - measured - gap) * card.photoSize) / 100 : 0;
  const pw = photoIn === 'left' || photoIn === 'right' ? (boxW * card.photoSize) / 100 : 0;
  const bodyW = boxW - (pw ? pw + 3 * u : 0);
  const room2 = Math.max(6 * u, bottom - topLimit - measured - gap - (ph ? ph + 3 * u : 0));
  const block = fitBody(words.body, d, look, bodyW, room2, u, width);
  let y = topLimit;
  if (d.layout === 'centre')
    y = Math.max(
      topLimit,
      (topLimit + bottom - measured - gap - (ph ? ph + 3 * u : 0) - (block?.height ?? 0)) / 2,
    );
  const title = head(y);
  const area = {
    x: pad + 2 * u + (photoIn === 'left' ? pw + 3 * u : 0),
    y: y + measured + gap + (ph ? ph + 3 * u : 0),
    w: bodyW,
  };
  const areaH = Math.max(0, bottom - area.y);
  const by = !block
    ? area.y
    : d.layout === 'centre' || d.valign === 'top'
      ? area.y
      : d.valign === 'middle'
        ? area.y + Math.max(0, areaH - block.height) / 2
        : area.y + Math.max(0, areaH - block.height);
  const plate = d.plate === 'auto' && cover ? 'panel' : look.plate;
  let under = look.tones.ground;
  if (plate === 'soft' && block) {
    const g = look.tones.ground;
    const rx = Math.min(w * 0.5, bodyW * 0.62);
    const ry = Math.min(h * 0.42, block.height * 0.62 + 7 * u);
    items.push(
      group(
        [
          circle(0, 0, 100, {
            fill: radial(0, 0, 100, [0, `${g}d9`], [0.55, `${g}b8`], [1, `${g}00`]),
          }),
        ],
        area.x + bodyW / 2,
        by + block.height / 2,
        rx / 100,
        0,
        { stretch: ry / rx },
      ),
    );
  } else if (plate === 'panel' && (block || cover)) {
    under = look.tones.panel;
    const py = cover ? y - 1.5 * u : by - 2 * u;
    const phh = Math.min(bottom + 1.5 * u, (block ? by + block.height : y + measured) + 2 * u) - py;
    items.push(
      rect(area.x - 2 * u, py, bodyW + 4 * u, phh, { fill: under, opacity: 0.86, radius: 0.8 * u }),
      rect(area.x - 1.2 * u, py + 0.8 * u, bodyW + 2.4 * u, phh - 1.6 * u, {
        stroke: look.tones.metal,
        width: 0.2 * u,
        opacity: 0.7,
        radius: 0.5 * u,
      }),
    );
  }
  if (photoIn && photo) {
    if (ph)
      items.push(...photoShapes(photo, pad + 4 * u, y + measured + gap, boxW - 4 * u, ph, pen, u));
    else
      items.push(
        ...photoShapes(
          photo,
          photoIn === 'left' ? pad + 3 * u : w - pad - 3 * u - pw,
          area.y + u,
          pw,
          Math.max(6 * u, areaH - 2 * u),
          pen,
          u,
        ),
      );
  }
  items.push(...trims, ...title.items);
  if (block) items.push(...bodyShapes(words.body, block, d, look, area.x, by, bodyW, under));
  if (foot) {
    /* 圖鋪滿時，小字在底板外面，墊一塊才看得清楚 */
    if (cover) {
      const fw = Math.min(boxW, lineWidth(foot, footSize, look.body, width, 0.3 * u) + 4 * u);
      items.push(
        rect(w / 2 - fw / 2, footY - footSize * 0.95, fw, footSize * 1.9, {
          fill: look.tones.ground,
          opacity: 0.86,
          radius: footSize * 0.95,
        }),
      );
    }
    items.push(
      ...writeLine(foot, w / 2, footY, footSize, look.body, width, 0.3 * u, {
        fill: readable(mix(look.tones.metal, look.tones.ink, 0.4), look.tones.ground),
      }),
    );
  }
  items.push(...labelShapes(card, w, h, u, look));
  return finishCard(d, w, h, items, !!block?.tight);
}
function labelShapes(card: Card, w: number, h: number, u: number, look = lookOf(card.design)): Pic {
  return card.labels
    .filter((l) => l.text.trim())
    .map((l) =>
      text(l.text, l.x * w, l.y * h, l.size * u, {
        anchor: 'middle',
        family: fontFamilyCss(look.title.family),
        weight: look.title.weight,
        fill: l.color || look.tones.ink,
        ...(l.rotate ? { rotate: l.rotate } : {}),
      }),
    );
}
export const frontFace = (card: Card, photos: Photos): Face =>
  textFace(card, card, photos(card.photo?.id));

/** 背面；沒有背面時回傳 null */
export function backFace(card: Card, photos: Photos): Face | null {
  const d = card.design;
  const [w, h] = sizeOf(d);
  if (card.back === 'none') return null;
  if (card.back === 'image') {
    const p = photos(card.backPhoto?.id);
    if (p) return finishCard(d, w, h, [coverImage(p, 0, 0, w, h)]);
  }
  const plain: Card = { ...card, labels: [], photo: null };
  if (card.back === 'text')
    return textFace(plain, { tag: '', name: card.backName, body: card.backBody, foot: '' }, null);
  /* 大徽記 */
  const u = Math.min(w, h) / 100;
  const look = lookOf(d);
  const pen = createPen(look.tones, look.finish);
  const items = backdrop(d, look, w, h, pen, true);
  const { items: trims, room } = ornaments(d, look, w, h, pen);
  const name = card.backName.trim();
  const width = ruler();
  const head = name
    ? titleBlock({ ...d, layout: 'top' }, look, pen, {
        name,
        tag: '',
        x: w / 2,
        y: 0,
        max: Math.min(w - 2 * room.inset, Math.max(w * 0.5, w - 2 * room.bottomCorner * 0.9)),
        u,
        left: false,
        width,
        size: 7,
      })
    : null;
  const headH = head ? head.height + 3 * u : 0;
  const free = h - 2 * room.inset - headH;
  const size = Math.min(w - 2 * room.inset, free) * 0.86 * Math.min(1.15, d.centreSize / 100);
  const cy = room.inset + free / 2;
  const strong = readable(look.tones.metal, look.tones.ground, 2.4);
  const g = look.tones.ground;
  items.push(
    circle(w / 2, cy, size * 0.62, {
      fill: radial(w / 2, cy, size * 0.62, [0, `${g}e6`], [0.72, `${g}cc`], [1, `${g}00`]),
    }),
  );
  items.push(
    group(
      centreShapes(look.centre === 'none' ? 'iconRing' : look.centre, {
        color: strong,
        line: g,
        rand: createRandom(`${d.theme}-${d.seed}-m`),
        icon: look.icon,
        fine: d.fine / 100,
      }),
      w / 2,
      cy,
      size / 200,
    ),
  );
  items.push(...trims);
  if (head) items.push(group(head.items, 0, h - room.inset - head.height - 1.5 * u));
  return finishCard(d, w, h, items);
}
/** 盤面的底 */
export function boardGround(d: Design, bare: boolean, w: number, h: number): Pic {
  const look = lookOf(d);
  const pen = createPen(look.tones, look.finish);
  return [
    ...backdrop(d, look, w, h, pen, false),
    ...(bare ? [] : ornaments(d, look, w, h, pen).items),
  ];
}
