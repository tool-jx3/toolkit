import type { Picture, Shape } from '@/core/vector';
import { circle, fitSize, line, path, rect, smooth, text } from '@/core/vector/kit';
import { baseDepth, FOOT, type Layout, NAME, PAD, type Placed } from './layout';
import { type Mini, type MiniDoc, paperOf } from './model';

/** 一公釐畫幾個單位 */
export const MM = 10;
export type Art = CanvasImageSource & { width: number; height: number };
export interface Images {
  get(id: string): Art | undefined;
  /** 剪影 */
  shadow(id: string): Art | undefined;
  /** 還沒放圖的棋子站的示範人物 */
  person?(m: Mini, shadow: boolean): Art | undefined;
}
const CUT = '#8a8a8a';
const FOLD = '#6a6a6a';

/** 還沒放圖時的人形 */
const FIGURE = 0.46;
export const ratioOf =
  (images: Images) =>
  (m: Mini): number => {
    const img = m.image ? images.get(m.image.id) : images.person?.(m, false);
    return img ? Math.min(3, img.width / img.height) : FIGURE;
  };
function figure(x: number, y: number, w: number, h: number, fill: string): Shape[] {
  const cx = x + w / 2;
  const r = h * 0.105;
  const body = smooth(
    (
      [
        [-0.05, 0.22],
        [-0.17, 0.27],
        [-0.2, 0.55],
        [-0.13, 0.57],
        [-0.11, 0.98],
        [-0.015, 0.98],
        [0, 0.63],
        [0.015, 0.98],
        [0.11, 0.98],
        [0.13, 0.57],
        [0.2, 0.55],
        [0.17, 0.27],
        [0.05, 0.22],
      ] as const
    ).map(([a, b]) => [cx + a * h, y + b * h] as const),
    true,
  );
  return [circle(cx, y + r + h * 0.01, r, { fill }), path(body, { fill })];
}

/** 一個攤平的紙棋子，座標從左上角起 */
export function pieceShapes(d: MiniDoc, p: Placed, images: Images): Shape[] {
  const { mini } = p;
  const fw = p.face.w * MM;
  const fh = p.face.h * MM;
  const pad = PAD * MM;
  const strip = d.names || d.numbers ? NAME * MM : 0;
  const foot = (d.base === 'tent' ? 6 : d.baseSize) * MM;
  const end = (d.base === 'tent' ? baseDepth(d) : d.baseSize) * MM;
  const out: Shape[] = [rect(0, 0, fw, p.h * MM, { fill: d.paperColor })];
  const front = mini.image ? images.get(mini.image.id) : images.person?.(mini, false);
  const h = mini.height * MM;
  const label = [
    d.names ? mini.name.trim() : '',
    d.numbers && mini.copies > 1 ? String(p.copy) : '',
  ]
    .filter(Boolean)
    .join(' ');
  /** 一面：頭頂在上，畫在 (0, 0)～(fw, fh) */
  const face = (back: boolean): Shape[] => {
    const items: Shape[] = [];
    const kind = back ? mini.back : null;
    const own = kind === 'image' && mini.backImage ? images.get(mini.backImage.id) : undefined;
    const dark = mini.image ? images.shadow(mini.image.id) : images.person?.(mini, true);
    const src = kind === 'shadow' ? dark : (own ?? front);
    if (kind !== 'none') {
      if (kind === 'image' && !own)
        items.push(
          text('背面的圖', fw / 2, pad + h / 2, fitSize('背面的圖', 40, fw - 20), {
            anchor: 'middle',
            fill: '#999999',
          }),
        );
      else if (src) {
        const k = Math.min((fw - pad * 2) / src.width, h / src.height);
        const [w1, h1] = [src.width * k, src.height * k];
        items.push({
          type: 'group',
          x: fw / 2,
          y: pad + h,
          mirror: back && kind !== 'image',
          items: [{ type: 'image', source: src, x: -w1 / 2, y: -h1, w: w1, h: h1 }],
        });
      } else
        items.push(
          ...figure(
            0,
            pad,
            fw,
            h,
            kind === 'shadow'
              ? '#1b1b1b'
              : ['#5b7db1', '#a4574e', '#5a8f6a', '#9a7bb0'][p.index % 4]!,
          ),
        );
    }
    if (strip && label)
      items.push(
        rect(0, fh - strip, fw, strip, { fill: '#2b2b2b' }),
        text(label, fw / 2, fh - strip / 2, fitSize(label, 32, fw - 12), {
          anchor: 'middle',
          fill: '#ffffff',
          weight: 700,
        }),
      );
    return items;
  };
  /* 上面是背面（倒過來），下面是正面：從中間的頭頂對摺 */
  out.push(
    {
      type: 'group',
      x: fw,
      y: foot + fh,
      rotate: 180,
      items: face(true),
      clip: `M0 0H${fw}V${fh}H0Z`,
    },
    { type: 'group', x: 0, y: foot + fh, items: face(false), clip: `M0 0H${fw}V${fh}H0Z` },
  );
  const fold = (y: number) => line(0, y, fw, y, { stroke: FOLD, width: 1.6, dash: [14, 9] });
  out.push(fold(foot + fh), fold(foot), fold(foot + fh * 2));
  const small = (t: string, y: number, room: number) =>
    out.push(
      text(t, fw / 2, y, Math.min(24, room * 0.5, fitSize(t, 24, fw - 16)), {
        anchor: 'middle',
        fill: '#9a9a9a',
      }),
    );
  if (d.base === 'tent') {
    small('黏貼處', foot / 2, foot);
    small('底', foot + fh * 2 + end / 2, end);
  } else {
    const t = d.base === 'fold' ? '往外摺' : '插進底座';
    small(t, foot / 2, foot);
    small(t, foot + fh * 2 + end / 2, end);
  }
  if (d.border) out.push(rect(0, 0, fw, p.h * MM, { stroke: CUT, width: 1.8 }));
  return out;
}

/** 頁尾：校正用的尺（5 公分）與頁碼 */
function footer(d: MiniDoc, no: number, total: number): Shape[] {
  const paper = paperOf(d);
  const x = d.margin * MM;
  const y = (paper.height - d.margin - FOOT + 8) * MM;
  let ticks = `M${x} ${y}H${x + 500}`;
  for (let i = 0; i <= 50; i++)
    ticks += `M${x + i * MM} ${y}v${i % 10 === 0 ? -34 : i % 5 === 0 ? -24 : -14}`;
  return [
    path(ticks, { stroke: '#222222', width: 1.6 }),
    ...[0, 1, 2, 3, 4, 5].map((i) =>
      text(String(i * 10), x + i * 100, y + 20, 22, { anchor: 'middle', fill: '#222222' }),
    ),
    text('這把尺量起來是 50 公釐，大小才對（列印選 100%，不要縮放）', x + 540, y - 12, 26, {
      fill: '#444444',
    }),
    text(`${no} / ${total}`, (paper.width - d.margin) * MM, y + 20, 26, {
      anchor: 'end',
      fill: '#444444',
    }),
  ];
}
export function pagePicture(d: MiniDoc, l: Layout, i: number, images: Images): Picture {
  const paper = paperOf(d);
  const [w, h] = [paper.width * MM, paper.height * MM];
  const items: Shape[] = [rect(0, 0, w, h, { fill: '#ffffff' })];
  for (const p of l.pages[i] ?? []) {
    const s = pieceShapes(d, p, images);
    items.push(
      p.turned
        ? { type: 'group', x: (p.x + p.h) * MM, y: p.y * MM, rotate: 90, items: s }
        : { type: 'group', x: p.x * MM, y: p.y * MM, items: s },
    );
  }
  items.push(...footer(d, i + 1, Math.max(1, l.pages.length)));
  return { width: w, height: h, items };
}

/** 摺好的樣子（示意） */
export function foldedPicture(d: MiniDoc, p: Placed, images: Images): Picture {
  const w = p.face.w * MM;
  const h = p.face.h * MM;
  const W = w + 300;
  const H = h + 190;
  const flat = pieceShapes({ ...d, border: false }, p, images);
  const foot = (d.base === 'tent' ? 6 : d.baseSize) * MM;
  const x = 150;
  const y = 60;
  const items: Shape[] = [
    path(
      `M${x - 70} ${y + h + 40}L${x - 10} ${y + h - 12}H${x + w + 70}L${x + w + 20} ${y + h + 40}Z`,
      { fill: '#000000', opacity: 0.13 },
    ),
    d.base === 'slot'
      ? path(
          `M${x - 26} ${y + h - 4}h${w + 52}v26a14 14 0 0 1 -14 14h${-(w + 24)}a14 14 0 0 1 -14 -14Z`,
          { fill: '#3a3a3a' },
        )
      : path(`M${x} ${y + h}h${w}l-26 40h${-w}Z`, { fill: d.paperColor, stroke: CUT, width: 2 }),
    {
      type: 'group',
      x,
      y: y - (foot + h),
      clip: `M0 ${foot + h}H${w}V${foot + h * 2}H0Z`,
      items: flat,
    },
    rect(x, y, w, h, { stroke: CUT, width: 2.5 }),
  ];
  return { width: W, height: H, items };
}
