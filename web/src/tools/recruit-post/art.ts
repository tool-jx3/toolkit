import {
  type Paint,
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  smooth,
  star,
  text,
} from '@/core/vector/kit';
import { notesOf, type RecruitDoc, rowsOf, SIZES } from './model';

export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
interface Look {
  ink: string;
  soft: string;
  accent: string;
  /** 欄位名稱底下的顏色與字 */
  chip: string;
  chipInk: string;
  family: string;
  titleFamily: string;
  back: (w: number, h: number) => Shape[];
  /** 主視覺和內容的交界往哪個顏色淡出 */
  fade: string;
  frame: (w: number, h: number) => Shape[];
}
const bg = (w: number, h: number, fill: Paint['fill']) => rect(0, 0, w, h, { fill });
const LOOKS: Record<RecruitDoc['style'], Look> = {
  fantasy: {
    ink: '#3b2412',
    soft: '#7a5a38',
    accent: '#8f2a1a',
    chip: '#6b3f1c',
    chipInk: '#fbeccb',
    family: PICTURE_SERIF,
    titleFamily: PICTURE_SERIF,
    fade: '#ecd6a4',
    back: (w, h) => [
      bg(w, h, '#ecd6a4'),
      ...paperGrain(w, h, 'guild', { amount: 1.6 }),
      bg(
        w,
        h,
        radial(
          w / 2,
          h / 2,
          Math.hypot(w, h) / 2,
          [0, alpha('#8a5a20', 0)],
          [0.6, alpha('#8a5a20', 0.08)],
          [1, alpha('#6b3d10', 0.55)],
        ),
      ),
    ],
    frame: (w, h) => [
      rect(26, 26, w - 52, h - 52, { stroke: '#6b3f1c', width: 5 }),
      rect(38, 38, w - 76, h - 76, { stroke: '#6b3f1c', width: 1.5 }),
      ...(
        [
          [38, 38],
          [w - 38, 38],
          [38, h - 38],
          [w - 38, h - 38],
        ] as const
      ).flatMap(([x, y]) => [
        circle(x, y, 17, { fill: '#ecd6a4', stroke: '#6b3f1c', width: 3 }),
        path(polygon(star(x, y, 13, 4, 4)), { fill: '#8f2a1a' }),
      ]),
    ],
  },
  horror: {
    ink: '#efe8dc',
    soft: '#a79e90',
    accent: '#d8433a',
    chip: '#5e1512',
    chipInk: '#ffe9dd',
    family: PICTURE_FONT,
    titleFamily: PICTURE_SERIF,
    fade: '#0e1012',
    back: (w, h) => {
      const r = createRandom('horror');
      const out: Shape[] = [
        bg(w, h, '#0e1012'),
        bg(
          w,
          h,
          radial(w * 0.5, h * 0.18, h * 0.7, [0, 'rgba(90,120,112,0.5)'], [1, 'rgba(10,14,16,0)']),
        ),
      ];
      /* 從底下伸上來的觸手 */
      for (let i = 0; i < 9; i++) {
        const x0 = ((i + 0.5) / 9) * w + r.signed() * 40;
        const len = r.range(0.14, 0.36) * h;
        const s = r.next() < 0.5 ? -1 : 1;
        const spine = Array.from(
          { length: 9 },
          (_, k) =>
            [x0 + Math.sin((k / 8) * 4.2) * s * 46 * (k / 8), h + 20 - (len * k) / 8] as const,
        );
        const fat = r.range(20, 38);
        const L = spine.map(([x, y], k) => [x - fat * (1 - k / 8.4), y] as const);
        const R = spine.map(([x, y], k) => [x + fat * (1 - k / 8.4), y] as const).reverse();
        out.push(path(smooth([...L, ...R], true), { fill: '#050607', opacity: 0.85 }));
      }
      return out;
    },
    frame: (w, h) => [rect(24, 24, w - 48, h - 48, { stroke: '#5e1512', width: 3 })],
  },
  neon: {
    ink: '#f0f6ff',
    soft: '#9fb0d8',
    accent: '#ff4fa3',
    chip: '#143a5e',
    chipInk: '#7df3ff',
    family: PICTURE_FONT,
    titleFamily: PICTURE_FONT,
    fade: '#0a0b1e',
    back: (w, h) => {
      let grid = '';
      const y0 = h * 0.62;
      for (let i = -14; i <= 14; i++)
        grid += `M${w / 2 + i * w * 0.028} ${y0}L${w / 2 + i * w * 0.16} ${h}`;
      for (let i = 1; i <= 11; i++) grid += `M0 ${y0 + (h - y0) * (i / 11) ** 2}H${w}`;
      return [
        bg(w, h, linear(0, 0, 0, h, [0, '#0a0b1e'], [0.6, '#231046'], [1, '#090a18'])),
        path(grid, { stroke: '#ff4fa3', width: 1.6, opacity: 0.28 }),
      ];
    },
    frame: (w, h) => [
      path(`M24 ${90}V24H${w * 0.36}M${w - 24} ${h - 90}V${h - 24}H${w * 0.64}`, {
        stroke: '#7df3ff',
        width: 5,
      }),
      path(`M${w - 24} 90V24H${w * 0.8}M24 ${h - 90}V${h - 24}H${w * 0.2}`, {
        stroke: '#ff4fa3',
        width: 5,
      }),
    ],
  },
  fresh: {
    ink: '#233043',
    soft: '#64748b',
    accent: '#0f7f88',
    chip: '#d5eef0',
    chipInk: '#0b5d64',
    family: PICTURE_FONT,
    titleFamily: PICTURE_FONT,
    fade: '#fbfcfd',
    back: (w, h) => [
      bg(w, h, '#fbfcfd'),
      circle(w * 0.95, h * 0.04, w * 0.24, { fill: '#d5eef0' }),
      circle(w * 0.02, h * 0.98, w * 0.2, { fill: '#fde7c8' }),
      circle(w * 0.9, h * 0.93, w * 0.03, { fill: '#f6b8a5', opacity: 0.8 }),
    ],
    frame: () => [],
  },
  news: {
    ink: '#1d1c1a',
    soft: '#5a5751',
    accent: '#1d1c1a',
    chip: '#1d1c1a',
    chipInk: '#f1ede2',
    family: PICTURE_SERIF,
    titleFamily: PICTURE_SERIF,
    fade: '#eae5d7',
    back: (w, h) => [
      bg(w, h, '#eae5d7'),
      ...paperGrain(w, h, 'news', { color: '#3a3833', amount: 2 }),
    ],
    frame: (w, h) => [
      rect(28, 28, w - 56, h - 56, { stroke: '#1d1c1a', width: 6 }),
      rect(40, 40, w - 80, h - 80, { stroke: '#1d1c1a', width: 1.5 }),
    ],
  },
};

export function recruitPicture(d: RecruitDoc, images: Images): Picture {
  const { w, h } = SIZES[d.size];
  const l = LOOKS[d.style];
  const items: Shape[] = l.back(w, h);
  const wide = d.size === 'wide';
  const img = d.image ? images.get(d.image.id) : undefined;
  const m = 72;
  /* 主視覺：直的放上面、橫的放右邊，往內容淡出 */
  const x0 = m;
  let x1 = w - m;
  let y = m + 34;
  if (img) {
    const box = wide
      ? { x: w * 0.52, y: 0, w: w * 0.48, h }
      : { x: 0, y: 0, w, h: h * (d.size === 'square' ? 0.34 : 0.42) };
    const k = Math.max(box.w / img.width, box.h / img.height);
    const [cw, ch] = [box.w / k, box.h / k];
    const f = d.focus / 100;
    /* 底紋先慢慢褪成單色再接主視覺，交界才不會有一條線 */
    const clear = alpha(l.fade, 0);
    items.push(
      wide
        ? rect(w * 0.2, 0, w * 0.8, h, {
            fill: linear(w * 0.2, 0, box.x, 0, [0, clear], [1, l.fade]),
          })
        : rect(0, 0, w, box.h + h * 0.25, {
            fill: linear(0, box.h, 0, box.h + h * 0.25, [0, l.fade], [1, clear]),
          }),
      {
        type: 'image',
        source: img,
        ...box,
        crop: {
          x: (img.width - cw) * (wide ? f : 0.5),
          y: (img.height - ch) * (wide ? 0.5 : f),
          w: cw,
          h: ch,
        },
      },
      wide
        ? rect(box.x - 1, 0, box.w * 0.45, h, {
            fill: linear(box.x, 0, box.x + box.w * 0.45, 0, [0, l.fade], [1, clear]),
          })
        : rect(0, box.h * 0.45, w, box.h * 0.56, {
            fill: linear(0, box.h * 0.45, 0, box.h, [0, clear], [1, l.fade]),
          }),
    );
    if (wide) x1 = w * 0.55;
    else y = box.h * (d.size === 'square' ? 0.66 : 0.74);
  }
  items.push(...l.frame(w, h));
  const W = x1 - x0;
  const cx = (x0 + x1) / 2;
  const middle = !wide;
  const anchor = middle ? 'middle' : 'start';
  const tx = middle ? cx : x0;
  const put = (
    t: string,
    size: number,
    p: Partial<Paint> & { weight?: number; family?: string } = {},
    gap = 1.35,
  ) => {
    items.push(
      text(t, tx, y + size / 2, size, { anchor, fill: l.ink, family: l.family, ...(p as object) }),
    );
    y += size * gap;
  };
  const head = d.head.trim();
  if (head) {
    const s = 30;
    const bw = [...head].length * s * 1.12 + 48;
    items.push(
      rect(middle ? cx - bw / 2 : x0, y, bw, 50, {
        fill: l.accent,
        radius: d.style === 'fresh' ? 25 : 3,
      }),
      text(head, (middle ? cx - bw / 2 : x0) + bw / 2, y + 26, s, {
        anchor: 'middle',
        fill: d.style === 'news' ? '#f1ede2' : '#ffffff',
        weight: 900,
        family: l.family,
      }),
    );
    y += 76;
  }
  const title = d.title.trim();
  if (title) {
    const big = d.size === 'square' ? 88 : 104;
    /* 太長分兩行 */
    const rows = [...title].length > 11 ? wrapEstimated(title, 74, W).slice(0, 2) : [title];
    const size = rows.length > 1 ? 74 : fitSize(title, big, W);
    for (const t of rows) {
      const s = fitSize(t, size, W);
      if (d.style === 'neon')
        items.push(
          text(t, tx + 4, y + s / 2 + 4, s, {
            anchor,
            fill: '#ff4fa3',
            weight: 900,
            family: l.titleFamily,
          }),
        );
      put(
        t,
        s,
        {
          weight: 900,
          family: l.titleFamily,
          ...(d.style === 'neon'
            ? { fill: '#eafcff' }
            : d.style === 'fantasy'
              ? { fill: l.accent }
              : {}),
        },
        1.22,
      );
    }
  }
  if (d.gm.trim()) put(d.gm.trim(), 30, { fill: l.soft }, 1.7);
  /* 內容：量好高度，太擠就整體縮小 */
  const rows = rowsOf(d);
  const notes = notesOf(d);
  const intro = d.intro.trim();
  const bottom = h - m - (d.tags.trim() && !wide ? 40 : 14);
  const two = d.size === 'square' && rows.length > 4;
  const layout = (k: number, draw: boolean): number => {
    let yy = y + 10;
    const s = 28 * k;
    if (intro) {
      for (const t of wrapEstimated(intro.replaceAll('\n', ' '), s, W)) {
        if (draw) items.push(text(t, x0, yy + s * 0.6, s, { fill: l.ink, family: l.family }));
        yy += s * 1.55;
      }
      yy += 14 * k;
    }
    if (draw && rows.length)
      items.push(line(x0, yy, x1, yy, { stroke: l.accent, width: 2.5, opacity: 0.8 }));
    yy += 18 * k;
    const rh = 58 * k;
    const cols = two ? 2 : 1;
    const cw = (W - (cols - 1) * 24) / cols;
    rows.forEach(([label, v], i) => {
      const cx0 = x0 + (i % cols) * (cw + 24);
      const cy = yy + Math.floor(i / cols) * rh;
      if (!draw) return;
      const lw = 92 * k;
      items.push(
        rect(cx0, cy + 5 * k, lw, rh - 14 * k, {
          fill: l.chip,
          radius: d.style === 'fresh' ? 12 : 3,
        }),
        text(label, cx0 + lw / 2, cy + rh / 2 - 1 * k, 25 * k, {
          anchor: 'middle',
          fill: l.chipInk,
          weight: 700,
          family: l.family,
        }),
        text(v, cx0 + lw + 18 * k, cy + rh / 2 - 1 * k, fitSize(v, 30 * k, cw - lw - 18 * k), {
          fill: l.ink,
          weight: 700,
          family: l.family,
        }),
      );
    });
    yy += Math.ceil(rows.length / cols) * rh;
    if (notes.length) {
      yy += 10 * k;
      if (draw)
        items.push(
          text('注意事項', x0, yy + 18 * k, 26 * k, {
            fill: l.accent,
            weight: 900,
            family: l.family,
          }),
        );
      yy += 44 * k;
      for (const n of notes)
        for (const [i, t] of wrapEstimated(n, 25 * k, W - 34).entries()) {
          if (draw) {
            if (!i) items.push(circle(x0 + 9, yy + 15 * k, 5 * k, { fill: l.accent }));
            items.push(text(t, x0 + 28, yy + 15 * k, 25 * k, { fill: l.ink, family: l.family }));
          }
          yy += 37 * k;
        }
    }
    return yy;
  };
  let k = 1.12;
  while (k > 0.4 && layout(k, false) > bottom) k -= 0.03;
  /* 還有空間時往下放一點，不要全擠在上面 */
  const spare = bottom - layout(k, false);
  y += Math.min(46, Math.max(0, spare / 2));
  layout(k, true);
  const tags = d.tags.trim();
  if (tags && !wide)
    items.push(
      text(tags, w / 2, h - 66, fitSize(tags, 24, W), {
        anchor: 'middle',
        fill: mix(l.soft, l.ink, 0.2),
        family: l.family,
      }),
    );
  return { width: w, height: h, items };
}
