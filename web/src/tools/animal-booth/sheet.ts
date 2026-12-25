/** 相紙：版面、邊框、濾鏡、下面的字。只管把拍好的格子貼上去。 */
import { type Ctx, drawBack, type Picture } from './backdrop';
import type { Back } from './types';

type Box = readonly [x: number, y: number, w: number, h: number];
export interface Layout {
  label: string;
  w: number;
  h: number;
  cells: readonly Box[];
  /** 寫字的地方 */
  foot: Box;
  /** 滿版：字疊在照片上 */
  bleed?: boolean;
}
const grid = (
  label: string,
  w: number,
  h: number,
  cols: number,
  rows: number,
  cw: number,
  ch: number,
  top: number,
  gap = 24,
): Layout => {
  const left = (w - cols * cw - (cols - 1) * gap) / 2;
  const end = top + rows * ch + (rows - 1) * gap;
  return {
    label,
    w,
    h,
    cells: Array.from(
      { length: cols * rows },
      (_, i): Box => [
        left + (i % cols) * (cw + gap),
        top + Math.floor(i / cols) * (ch + gap),
        cw,
        ch,
      ],
    ),
    foot: [left, end, w - left * 2, h - end],
  };
};
export const LAYOUT_LIST = {
  strip4: grid('直條四格', 600, 1800, 1, 4, 528, 374, 40),
  strip3: grid('直條三格', 600, 1800, 1, 3, 528, 500, 40),
  grid4: grid('兩排四格', 1200, 1800, 2, 2, 540, 734, 48),
  grid6: grid('兩排六格', 1200, 1800, 2, 3, 540, 486, 48),
  big: {
    label: '一大三小',
    w: 1200,
    h: 1800,
    cells: [
      [48, 48, 1104, 1000],
      [48, 1072, 352, 470],
      [424, 1072, 352, 470],
      [800, 1072, 352, 470],
    ],
    foot: [48, 1542, 1104, 258],
  },
  square4: grid('方形四格', 1200, 1200, 2, 2, 540, 486, 48),
  wide4: grid('橫條四格', 1800, 600, 4, 1, 408, 436, 40),
  polaroid: grid('拍立得', 1000, 1200, 1, 1, 904, 904, 48),
  square: {
    label: '方形滿版',
    w: 1200,
    h: 1200,
    cells: [[0, 0, 1200, 1200]],
    foot: [60, 1000, 1080, 180],
    bleed: true,
  },
  phone: {
    label: '手機桌布',
    w: 1080,
    h: 1920,
    cells: [[0, 0, 1080, 1920]],
    foot: [60, 1640, 960, 220],
    bleed: true,
  },
} as const satisfies Record<string, Layout>;
export type LayoutId = keyof typeof LAYOUT_LIST;
export const LAYOUTS = Object.keys(LAYOUT_LIST) as LayoutId[];
export const layoutOf = (id: LayoutId): Layout => LAYOUT_LIST[id];
/** 文件裡永遠有這麼多格，版面用到幾格算幾格 */
export const MAX_CUTS = 6;

export const SHAPE_LABEL = { round: '圓角', arch: '拱門', scallop: '花邊', oval: '橢圓' } as const;
export type CellShape = keyof typeof SHAPE_LABEL;
export const TRIM_LABEL = {
  none: '沒有',
  line: '細線',
  stitch: '縫線',
  film: '底片孔',
  lace: '蕾絲',
} as const;
export type Trim = keyof typeof TRIM_LABEL;

export const FILTER_LABEL = {
  none: '原本的',
  milk: '奶油',
  peach: '蜜桃',
  mint: '薄荷',
  film: '底片',
  retro: '復古',
  dream: '夢幻',
  mono: '黑白',
  sepia: '老照片',
} as const;
export type FilterId = keyof typeof FILTER_LABEL;
interface Look {
  /** 顏色矩陣：三列，每列 r、g、b、加多少（0～255） */
  m: readonly number[];
  grain?: number;
  /** 四周變暗 */
  edge?: number;
  /** 柔光 */
  glow?: number;
}
const LOOKS: Record<Exclude<FilterId, 'none'>, Look> = {
  milk: { m: [0.92, 0.04, 0.02, 16, 0.02, 0.93, 0.03, 13, 0.02, 0.05, 0.86, 14] },
  peach: { m: [0.98, 0.04, 0, 12, 0.03, 0.92, 0.02, 8, 0.05, 0.03, 0.88, 14], glow: 0.18 },
  mint: { m: [0.88, 0.05, 0.03, 8, 0.02, 0.96, 0.03, 10, 0.02, 0.06, 0.93, 12] },
  film: { m: [1.06, 0, 0, -6, 0, 1.0, 0.02, 0, 0, 0.05, 0.88, 14], grain: 16, edge: 0.22 },
  retro: {
    m: [0.95, 0.12, 0, 10, 0.03, 0.88, 0.05, 10, 0.03, 0.1, 0.68, 22],
    grain: 12,
    edge: 0.3,
  },
  dream: { m: [0.96, 0.02, 0.05, 10, 0.02, 0.92, 0.06, 8, 0.04, 0.02, 0.98, 14], glow: 0.42 },
  mono: { m: [0.36, 0.56, 0.12, 2, 0.36, 0.56, 0.12, 2, 0.36, 0.56, 0.12, 2], grain: 9 },
  sepia: {
    m: [0.42, 0.56, 0.14, 14, 0.34, 0.5, 0.14, 6, 0.26, 0.38, 0.14, 0],
    grain: 12,
    edge: 0.3,
  },
};
/** 一格拍好之後的濾鏡（直接改畫布） */
export function develop(c: Ctx, w: number, h: number, id: FilterId): void {
  if (id === 'none') return;
  const { m, grain = 0, edge = 0, glow = 0 } = LOOKS[id];
  const img = c.getImageData(0, 0, w, h);
  const d = img.data;
  const [a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3] = m as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  let s = 7919;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] as number;
    const g = d[i + 1] as number;
    const b = d[i + 2] as number;
    s = (s * 48271) % 2147483647;
    const n = grain ? ((s % 1000) / 1000 - 0.5) * grain : 0;
    d[i] = a0 * r + a1 * g + a2 * b + a3 + n;
    d[i + 1] = b0 * r + b1 * g + b2 * b + b3 + n;
    d[i + 2] = c0 * r + c1 * g + c2 * b + c3 + n;
  }
  c.putImageData(img, 0, 0);
  if (glow) {
    const small = document.createElement('canvas');
    small.width = Math.max(2, Math.round(w / 14));
    small.height = Math.max(2, Math.round(h / 14));
    const x = small.getContext('2d');
    if (x) {
      x.imageSmoothingQuality = 'high';
      x.drawImage(c.canvas, 0, 0, small.width, small.height);
      c.save();
      c.globalAlpha = glow;
      c.globalCompositeOperation = 'screen';
      c.imageSmoothingQuality = 'high';
      c.drawImage(small, 0, 0, w, h);
      c.restore();
    }
  }
  if (edge) {
    const g = c.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.42,
      w / 2,
      h / 2,
      Math.hypot(w, h) * 0.56,
    );
    g.addColorStop(0, 'rgba(40,20,20,0)');
    g.addColorStop(1, `rgba(40,20,20,${edge})`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
}

export interface PaperDoc {
  layout: LayoutId;
  back: Back;
  shape: CellShape;
  /** 圓角，0～100 */
  corner: number;
  /** 邊框再粗一點，-16～40 */
  thick: number;
  trim: Trim;
  trimInk: string;
  filter: FilterId;
  caption: string;
  note: string;
  ink: string;
  /** 字的大小，倍率 */
  size: number;
}
/** 這個版面每一格真正的位置 */
export function cellsOf(p: Pick<PaperDoc, 'layout' | 'thick'>): Box[] {
  const l = layoutOf(p.layout);
  if (l.bleed) return [...l.cells];
  const t = p.thick / 2;
  return l.cells.map(([x, y, w, h]) => [x + t, y + t, w - t * 2, h - t * 2]);
}
export function cellPath(c: Ctx, [x, y, w, h]: Box, shape: CellShape, corner: number): void {
  c.beginPath();
  if (shape === 'oval') {
    c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    return;
  }
  if (shape === 'arch') {
    const r = Math.min(w / 2, h * 0.5);
    const q = (Math.min(w, h) * corner) / 300;
    c.moveTo(x + q, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - q);
    c.lineTo(x, y + r);
    c.bezierCurveTo(x, y + r * 0.3, x + w * 0.2, y, x + w / 2, y);
    c.bezierCurveTo(x + w * 0.8, y, x + w, y + r * 0.3, x + w, y + r);
    c.lineTo(x + w, y + h - q);
    c.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
    c.closePath();
    return;
  }
  if (shape === 'scallop') {
    const nx = Math.max(4, Math.round(w / 52));
    const ny = Math.max(4, Math.round(h / 52));
    const [dx, dy] = [w / nx, h / ny];
    const r = 0.5;
    const pad = Math.min(dx, dy) * 0.28;
    const [l, t, R, B] = [x + pad, y + pad, x + w - pad, y + h - pad];
    const [sx, sy] = [(R - l) / nx, (B - t) / ny];
    for (let i = 0; i < nx; i++) c.arc(l + (i + r) * sx, t, sx / 2, Math.PI, 0);
    for (let i = 0; i < ny; i++) c.arc(R, t + (i + r) * sy, sy / 2, -Math.PI / 2, Math.PI / 2);
    for (let i = nx - 1; i >= 0; i--) c.arc(l + (i + r) * sx, B, sx / 2, 0, Math.PI);
    for (let i = ny - 1; i >= 0; i--) c.arc(l, t + (i + r) * sy, sy / 2, Math.PI / 2, -Math.PI / 2);
    c.closePath();
    return;
  }
  c.roundRect(x, y, w, h, (Math.min(w, h) * corner) / 200);
}
function trim(c: Ctx, l: Layout, p: PaperDoc, cells: readonly Box[]): void {
  if (p.trim === 'none') return;
  c.save();
  c.strokeStyle = c.fillStyle = p.trimInk;
  const u = Math.min(l.w, l.h) / 600;
  if (p.trim === 'line' || p.trim === 'stitch') {
    c.lineWidth = (p.trim === 'line' ? 3 : 3.4) * u;
    if (p.trim === 'stitch') {
      c.setLineDash([13 * u, 9 * u]);
      c.lineCap = 'round';
    }
    const g = (p.trim === 'line' ? 5 : 8) * u;
    if (l.bleed) {
      c.beginPath();
      c.roundRect(26 * u, 26 * u, l.w - 52 * u, l.h - 52 * u, 18 * u);
      c.stroke();
    } else
      for (const [x, y, w, h] of cells) {
        cellPath(c, [x - g, y - g, w + g * 2, h + g * 2], p.shape, p.corner);
        c.stroke();
      }
  }
  if (p.trim === 'film') {
    /* 直的放左右兩邊，橫的放上下兩邊 */
    const tall = l.h >= l.w;
    const long = tall ? l.h : l.w;
    const n = Math.round(long / (46 * u));
    const s = long / n;
    for (let i = 0; i < n; i++)
      for (const side of [0, 1]) {
        const a = (i + 0.5) * s;
        const b = side ? (tall ? l.w : l.h) - 13 * u : 13 * u;
        const [x, y] = tall ? [b, a] : [a, b];
        c.beginPath();
        c.roundRect(
          x - (tall ? 7 : 11) * u,
          y - (tall ? 11 : 7) * u,
          (tall ? 14 : 22) * u,
          (tall ? 22 : 14) * u,
          4 * u,
        );
        c.fill();
      }
  }
  if (p.trim === 'lace') {
    const r = 15 * u;
    const nx = Math.round(l.w / (r * 1.8));
    const ny = Math.round(l.h / (r * 1.8));
    const dot = (x: number, y: number, a: number, b: number) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.moveTo(x + a * r * 0.35 + r * 0.24, y + b * r * 0.35);
      c.arc(x + a * r * 0.35, y + b * r * 0.35, r * 0.24, 0, Math.PI * 2, true);
      c.fill('evenodd');
    };
    for (let i = 0; i <= nx; i++) {
      dot((i * l.w) / nx, 0, 0, 1);
      dot((i * l.w) / nx, l.h, 0, -1);
    }
    for (let i = 1; i < ny; i++) {
      dot(0, (i * l.h) / ny, 1, 0);
      dot(l.w, (i * l.h) / ny, -1, 0);
    }
  }
  c.restore();
}
function words(c: Ctx, l: Layout, p: PaperDoc, font: (px: number) => string): void {
  const [x, y, w, h] = l.foot;
  const lines = p.caption
    .split('\n')
    .slice(0, 3)
    .filter((s, i, a) => s || a.length > 1 || i);
  const note = p.note.trim();
  if (!lines.some((s) => s.trim()) && !note) return;
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = p.ink;
  if (l.bleed) {
    c.shadowColor = 'rgba(50,20,40,.45)';
    c.shadowBlur = l.w * 0.012 * c.getTransform().a;
  }
  const measure = (s: string, px: number) => {
    c.font = font(px);
    return c.measureText(s).width;
  };
  const full = Math.min(h * 0.38, l.w * 0.13) * p.size;
  const big = Math.min(
    lines.length ? full : 0,
    ...lines.map((s) => (full * w * 0.98) / Math.max(1, measure(s, full))),
    (h * (note ? 0.62 : 0.84)) / Math.max(1, lines.length) / 1.1,
  );
  const small0 = Math.min(h * 0.17, l.w * 0.05) * Math.min(1.3, p.size);
  const small = note
    ? Math.min(small0, (small0 * w * 0.96) / Math.max(1, measure(note, small0)))
    : 0;
  const space = note && lines.length ? h * 0.06 : 0;
  const all = lines.length * big * 1.1 + space + small;
  let at = y + (h - all) / 2;
  c.font = font(big);
  for (const s of lines) {
    c.fillText(s, x + w / 2, at + big * 0.56);
    at += big * 1.1;
  }
  if (note) {
    c.font = font(small);
    c.globalAlpha = 0.82;
    c.fillText(note, x + w / 2, at + space + small * 0.55);
  }
  c.restore();
}

/** 畫一張：座標用版面的單位（外面先縮放好）。塗鴉與貼紙由 over 畫 */
export function drawSheet(
  c: Ctx,
  p: PaperDoc,
  o: {
    cut: (i: number) => CanvasImageSource | null;
    image: Picture | null;
    font: (px: number) => string;
    over?: () => void;
  },
): void {
  const l = layoutOf(p.layout);
  c.save();
  c.beginPath();
  c.rect(0, 0, l.w, l.h);
  c.clip();
  if (!l.bleed) drawBack(c, l.w, l.h, p.back, o.image);
  const cells = cellsOf(p);
  c.imageSmoothingQuality = 'high';
  for (const [i, box] of cells.entries()) {
    c.save();
    if (!l.bleed) {
      cellPath(c, box, p.shape, p.corner);
      c.clip();
    }
    const src = o.cut(i);
    if (src) c.drawImage(src, ...box);
    else {
      c.fillStyle = '#ffffff';
      c.fillRect(...box);
    }
    c.restore();
  }
  trim(c, l, p, cells);
  words(c, l, p, o.font);
  o.over?.();
  c.restore();
}
