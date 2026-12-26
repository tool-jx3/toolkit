/** 把一張面板（或自己的圖）畫成停住的樣子 */
import type { AssetImageRef } from '@/core/assets';
import { type FontValue, fontCss } from '@/core/fonts';
import { type DrawableImage, imageOpaqueBounds, makeCanvas, type Rect } from '@/core/image';
import { hashUnit } from '@/core/timeline/random';
import { alpha, mix } from '@/core/vector/kit';
import { type Box, type Ctx, drawBack, drawLines, scaleOf } from './frames';
import { drawGauge } from './gauges';
import { type FontRole, type Item, type Layout, layoutPanel, type Measure } from './layout';
import type { Page, PopupDoc } from './model';

export type Bitmaps = ReadonlyMap<string, DrawableImage>;
type Canvas = ReturnType<typeof makeCanvas>;

const FACE: Record<FontRole, 'titleFont' | 'font' | 'codeFont'> = {
  title: 'titleFont',
  body: 'font',
  code: 'codeFont',
};
const weightOf = (f: FontValue, bold: boolean): FontValue =>
  bold ? { ...f, weight: Math.min(900, Math.max(700, f.weight + 200)) } : f;

let ruler: Ctx | null = null;
/** 用畫布量字寬；同一個字、同一種字型只量一次 */
export function measureWith(d: Pick<PopupDoc, 'titleFont' | 'font' | 'codeFont'>): Measure {
  ruler ??= makeCanvas(1, 1).getContext('2d') as Ctx | null;
  const ctx = ruler;
  const known = new Map<string, number>();
  return (role, text, size, bold) => {
    if (!ctx) return [...text].length * size;
    const key = `${role}${bold ? 1 : 0}${text}`;
    let w = known.get(key);
    if (w === undefined) {
      ctx.font = fontCss(weightOf(d[FACE[role]], bold), 100);
      w = ctx.measureText(text).width / 100;
      known.set(key, w);
    }
    return w * size;
  };
}
/** 圖上會用到的字（載字型用） */
export const lettersOf = (d: PopupDoc) => {
  const panels = d.pages.filter((p) => p.kind === 'panel');
  return {
    title: panels.map((p) => p.title + p.body).join(''),
    body: panels.map((p) => `${p.rows}${p.body}${p.buttons}—`).join(''),
    code: panels.map((p) => p.tag + p.foot).join(''),
  };
};
export const fontsOf = (d: PopupDoc) => {
  const t = lettersOf(d);
  return [
    { ...d.titleFont, text: t.title },
    { ...d.font, text: t.body },
    { ...weightOf(d.font, true), text: t.body },
    { ...d.codeFont, text: t.code },
  ];
};

/* ---------- 面板裡的東西 ---------- */
export interface Paint {
  d: PopupDoc;
  page: Page;
  layout: Layout;
  image: DrawableImage | null;
  box: Box;
}
const inkOf = ({ d: { colors: c } }: Paint, i: 'ink' | 'main' | 'alert' | 'dim' | 'base') =>
  i === 'dim' ? mix(c.base, c.main, 0.62) : c[i];

/** 圖染成一個顏色：亮的地方是主色，暗的地方是底色 */
function tinted(img: DrawableImage, w: number, h: number, at: Rect, d: PopupDoc): Canvas {
  const c = makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const ctx = c.getContext('2d') as Ctx | null;
  if (!ctx) return c;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, at.x, at.y, at.width, at.height);
  if (d.tint > 0) {
    const k = d.tint / 100;
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = k;
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = mix(d.colors.main, '#ffffff', 0.15);
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = mix(d.colors.base, d.colors.sub, 0.3);
    ctx.fillRect(0, 0, w, h);
    /* 上面三層會蓋到透明的地方，照原圖切回來 */
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(img, at.x, at.y, at.width, at.height);
  }
  return c;
}
function drawSlot(ctx: Ctx, p: Paint, it: Extract<Item, { kind: 'slot' }>): void {
  const { d, box, image } = p;
  const { u, c, glow } = box;
  const { x, y, w, h } = it;
  ctx.save();
  ctx.fillStyle = alpha(c.main, 0.07);
  ctx.fillRect(x, y, w, h);
  if (p.page.slot === 'image') {
    if (image) {
      const { width, height } = image as { width: number; height: number };
      const k = Math.max(w / width, h / height);
      const s = scaleOf(ctx);
      const [iw, ih] = [width * k * s, height * k * s];
      /* 人像的臉多半在上面，直的圖切下面 */
      const at = { x: (w * s - iw) / 2, y: (h * s - ih) * 0.22, width: iw, height: ih };
      ctx.drawImage(tinted(image, w * s, h * s, at, d), x, y, w, h);
    } else {
      ctx.strokeStyle = alpha(c.main, 0.4);
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y + h);
      ctx.moveTo(x + w, y);
      ctx.lineTo(x, y + h);
      ctx.stroke();
    }
  } else {
    ctx.save();
    ctx.translate(x, y);
    drawGauge(ctx, p.page.slot, {
      w,
      h,
      u: u * Math.min(1.2, w / (260 * u)),
      c,
      seed: d.seed,
      glow,
    });
    ctx.restore();
  }
  ctx.strokeStyle = alpha(c.main, 0.4);
  ctx.lineWidth = u;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = c.main;
  ctx.lineWidth = 3 * u;
  const l = Math.min(20 * u, w / 4, h / 4);
  ctx.beginPath();
  for (const [a, b, sx, sy] of [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x + w, y + h, -1, -1],
    [x, y + h, 1, -1],
  ] as const) {
    ctx.moveTo(a + l * sx, b);
    ctx.lineTo(a, b);
    ctx.lineTo(a, b + l * sy);
  }
  ctx.stroke();
  ctx.restore();
}

/** upto：打到第幾行（1.5＝第一行打完、第二行打到一半）；Infinity＝全部 */
export function drawItems(ctx: Ctx, p: Paint, upto = Number.POSITIVE_INFINITY): void {
  const { d, layout } = p;
  const { u, c, glow } = p.box;
  const k = scaleOf(ctx);
  ctx.save();
  ctx.textBaseline = 'middle';
  let cursor: { x: number; y: number; size: number } | null = null;
  /* 同一行分成幾段（重點換顏色）時，一段打完才打下一段 */
  const letters = new Map<number, number>();
  const count = (it: Item) => (it.kind === 'text' ? [...it.text].length : 0);
  for (const it of layout.items)
    if (it.order) letters.set(it.order, (letters.get(it.order) ?? 0) + count(it));
  const typed = new Map<number, number>();
  for (const it of layout.items) {
    /* 這一行打出來多少 */
    const part = it.order ? Math.min(1, upto - it.order + 1) : 1;
    if (part <= 0) continue;
    switch (it.kind) {
      case 'text': {
        const f = weightOf(d[FACE[it.role]], it.bold);
        ctx.font = fontCss(f, it.size);
        ctx.textAlign = it.align;
        let text = it.text;
        if (part < 1) {
          const all = [...text];
          const before = typed.get(it.order) ?? 0;
          typed.set(it.order, before + all.length);
          const now = Math.ceil((letters.get(it.order) ?? 0) * part) - before;
          if (now <= 0) break;
          text = all.slice(0, now).join('');
          const w = ctx.measureText(text).width;
          cursor = { x: it.x + w, y: it.y, size: it.size };
        }
        const color = inkOf(p, it.ink);
        const shine = glow * (it.role === 'title' ? 1 : it.ink === 'ink' ? 0.35 : 0.6);
        /* 中文字的視覺中心比畫布的中線高一點 */
        const y = it.y + it.size * 0.05;
        ctx.fillStyle = color;
        if (shine > 0 && it.ink !== 'dim' && it.ink !== 'base') {
          ctx.shadowColor = alpha(it.ink === 'ink' ? c.main : color, Math.min(1, 0.8 * shine));
          ctx.shadowBlur = it.size * 0.36 * k * Math.min(1.6, shine);
          ctx.fillText(text, it.x, y);
          ctx.shadowBlur = 0;
        }
        ctx.fillText(text, it.x, y);
        break;
      }
      case 'rule':
        ctx.fillStyle = alpha(c.main, it.strong ? 0.85 : 0.4);
        ctx.fillRect(it.x, it.y, it.w * part, (it.strong ? 2 : 1.4) * u);
        if (it.strong) {
          ctx.fillStyle = c.main;
          ctx.fillRect(it.x, it.y - 2 * u, it.w * 0.18, 6 * u);
        }
        break;
      case 'dot':
        ctx.fillStyle = inkOf(p, it.ink);
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-it.r, -it.r, it.r * 2, it.r * 2);
        ctx.restore();
        break;
      case 'row':
        ctx.fillStyle = alpha(c.main, 0.09 * part);
        ctx.fillRect(it.x, it.y, it.w, it.h);
        ctx.fillStyle = alpha(c.main, part);
        ctx.fillRect(it.x, it.y, 3 * u, it.h);
        break;
      case 'slot':
        drawSlot(ctx, p, it);
        break;
      case 'button': {
        ctx.globalAlpha = part;
        const cut = 12 * u;
        const b = new Path2D();
        b.moveTo(it.x + cut, it.y);
        b.lineTo(it.x + it.w, it.y);
        b.lineTo(it.x + it.w, it.y + it.h - cut);
        b.lineTo(it.x + it.w - cut, it.y + it.h);
        b.lineTo(it.x, it.y + it.h);
        b.lineTo(it.x, it.y + cut);
        b.closePath();
        ctx.fillStyle = it.strong ? c.main : alpha(c.main, 0.1);
        ctx.strokeStyle = c.main;
        ctx.lineWidth = 2 * u;
        ctx.fill(b);
        ctx.stroke(b);
        ctx.font = fontCss(weightOf(d.font, true), it.size);
        ctx.textAlign = 'center';
        ctx.fillStyle = it.strong ? c.base : c.main;
        ctx.fillText(it.text, it.x + it.w / 2, it.y + it.h / 2 + it.size * 0.05);
        ctx.globalAlpha = 1;
        break;
      }
      case 'bar': {
        /* 右下角一排長短不一的條子 */
        let x = it.x;
        for (let i = 0; x < it.x + it.w; i++) {
          const w = (2 + 7 * hashUnit(d.seed, i, 12)) * u;
          ctx.fillStyle = alpha(i % 9 === 4 ? c.alert : c.main, 0.75);
          ctx.fillRect(x, it.y, Math.min(w, it.x + it.w - x), it.h);
          x += w + 3.5 * u;
        }
        break;
      }
    }
  }
  if (cursor) {
    ctx.fillStyle = c.main;
    ctx.fillRect(cursor.x + 3 * u, cursor.y - cursor.size * 0.5, cursor.size * 0.5, cursor.size);
  }
  ctx.restore();
}

/* ---------- 一張 ---------- */
export interface Still {
  /** 整張畫布（含四周留的邊）、內容的框 */
  W: number;
  H: number;
  pad: number;
  w: number;
  h: number;
  /** 要打出來的字有幾行 */
  lines: number;
  /** 畫在內容的框裡（0,0～w,h）；上面已經縮放好 */
  paint: (ctx: Ctx, upto?: number) => void;
}
const trims = new WeakMap<DrawableImage, Rect>();
/** 去掉四周透明的邊 */
function trimOf(img: DrawableImage): Rect {
  let r = trims.get(img);
  if (!r) {
    const { width, height } = img as { width: number; height: number };
    r = imageOpaqueBounds(img, 8) ?? { x: 0, y: 0, width, height };
    trims.set(img, r);
  }
  return r;
}
const MAX_TALL = 2.4;
const framed = (d: PopupDoc, w: number, h: number) => {
  const pad = Math.round((Math.min(w, h) * d.margin) / 100);
  return { W: w + pad * 2, H: h + pad * 2, pad, w, h };
};
export function stillOf(
  d: PopupDoc,
  page: Page,
  bitmaps: Bitmaps,
  measure: Measure = measureWith(d),
): Still {
  const ref: AssetImageRef | null = page.image;
  const image = (ref && bitmaps.get(ref.id)) || null;
  if (page.kind === 'image') {
    const src = image
      ? trimOf(image)
      : { x: 0, y: 0, width: ref?.width ?? d.width, height: ref?.height ?? d.width * 0.75 };
    /* 圖比設定的寬度小時不放大；太長的圖照高度縮 */
    const k = Math.min(1, d.width / src.width, (d.width * MAX_TALL) / src.height);
    const w = Math.max(8, Math.round(src.width * k));
    const h = Math.max(8, Math.round(src.height * k));
    return {
      ...framed(d, w, h),
      lines: 0,
      paint: (ctx) => {
        if (!image) return;
        ctx.save();
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, src.x, src.y, src.width, src.height, 0, 0, w, h);
        ctx.restore();
      },
    };
  }
  const layout = layoutPanel(page, d, measure);
  const box: Box = { w: layout.w, h: layout.h, u: layout.u, c: d.colors, glow: d.glow / 100 };
  const p: Paint = { d, page, layout, image, box };
  return {
    ...framed(d, layout.w, layout.h),
    lines: layout.lines,
    paint: (ctx, upto) => {
      drawBack(ctx, d.frame, d.pattern, d.fill / 100, box, d.grain / 100);
      drawLines(ctx, d.frame, box);
      drawItems(ctx, p, upto);
    },
  };
}
