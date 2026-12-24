/**
 * 向量圖（2026-12-22，密碼謎題、路線圖、光束機關、星域圖共用）：一張圖是一串圖元（路徑、圓、方框、文字、群組），
 * 同一份資料畫到 canvas（預覽、PNG、JPEG、WebP）或寫成 SVG，兩邊的樣子一致。純資料，Node 也能產生與檢查。
 *
 * - 路徑用 SVG 的 `d` 字串（canvas 用 Path2D 讀）；座標是圖的原始尺寸（px）。
 * - 文字的 y 是**文字框的中線**（canvas 的 textBaseline='middle'、SVG 的 dominant-baseline='central'），置中、靠左、靠右用 `anchor`。
 * - SVG 的文字保留成文字（不轉外框），字型用使用者電腦裡的；要保證一樣時匯出 PNG。
 */
import { canvasToBlob, makeCanvas } from '@/core/image';
import { facesReady, textFace } from './faces';

/** 漸層（座標同圖元自己的座標；2026-12-23 硬幣、新聞畫面、星空用） */
export type Gradient = {
  stops: readonly (readonly [offset: number, color: string])[];
} & (
  | { kind: 'linear'; x1: number; y1: number; x2: number; y2: number }
  | { kind: 'radial'; x: number; y: number; r: number }
);

export interface Paint {
  /** 顏色或漸層（文字只用顏色） */
  fill?: string | Gradient;
  stroke?: string;
  /** 線寬（預設 1） */
  width?: number;
  dash?: readonly number[];
  cap?: 'butt' | 'round' | 'square';
  join?: 'miter' | 'round' | 'bevel';
  /** 尖角最多伸出線寬的幾倍（預設照畫布的 10、SVG 的 4） */
  miter?: number;
  opacity?: number;
}

export type Shape =
  | ({ type: 'path'; d: string } & Paint)
  | ({ type: 'circle'; x: number; y: number; r: number } & Paint)
  | ({ type: 'rect'; x: number; y: number; w: number; h: number; radius?: number } & Paint)
  | ({
      type: 'text';
      x: number;
      y: number;
      text: string;
      size: number;
      weight?: number;
      anchor?: 'start' | 'middle' | 'end';
      family?: string;
      /** 度，繞著 (x, y) 順時針 */
      rotate?: number;
    } & Paint)
  | {
      /** 點陣圖（2026-12-23 線索板、紙立牌、鑑識比對）：存 SVG 時嵌成 PNG */
      type: 'image';
      source: CanvasImageSource;
      x: number;
      y: number;
      w: number;
      h: number;
      /** 只用來源的這個範圍（來源的 px） */
      crop?: { x: number; y: number; w: number; h: number };
      opacity?: number;
    }
  | {
      type: 'group';
      items: readonly Shape[];
      x?: number;
      y?: number;
      /** 度，順時針 */
      rotate?: number;
      scale?: number;
      /** 上下另外拉長的倍率（乘在 scale 上；2026-12-22 印章的字撐滿格子） */
      stretch?: number;
      /** 左右相反 */
      mirror?: boolean;
      /** 往右時往下斜幾度（做立體的面；在縮放之前；2026-12-23 書封） */
      skew?: number;
      opacity?: number;
      /** 只畫這個路徑裡面的部分（群組自己的座標；2026-12-22 紋章） */
      clip?: string;
    };

export interface Picture {
  width: number;
  height: number;
  /** 不給＝透明 */
  background?: string;
  items: readonly Shape[];
}

/** 圖上文字的預設字型（系統的繁中黑體） */
export const PICTURE_FONT =
  '"Noto Sans TC", "Noto Sans CJK TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
export const PICTURE_SERIF = '"Noto Serif TC", "Noto Serif CJK TC", "Songti TC", "PMingLiU", serif';
export const PICTURE_MONO =
  '"Noto Sans Mono CJK TC", "Cascadia Mono", Consolas, Menlo, "Noto Sans TC", monospace';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function canvasFill(ctx: Ctx, f: string | Gradient): string | CanvasGradient {
  if (typeof f === 'string') return f;
  const g =
    f.kind === 'linear'
      ? ctx.createLinearGradient(f.x1, f.y1, f.x2, f.y2)
      : ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, Math.max(0.01, f.r));
  for (const [at, color] of f.stops) g.addColorStop(at, color);
  return g;
}

function paintPath(ctx: Ctx, path: Path2D, p: Paint): void {
  if (p.fill) {
    ctx.fillStyle = canvasFill(ctx, p.fill);
    ctx.fill(path);
  }
  if (p.stroke) {
    ctx.strokeStyle = p.stroke;
    ctx.lineWidth = p.width ?? 1;
    ctx.setLineDash([...(p.dash ?? [])]);
    ctx.lineCap = p.cap ?? 'butt';
    ctx.lineJoin = p.join ?? 'miter';
    ctx.miterLimit = p.miter ?? 10;
    ctx.stroke(path);
  }
}

export function drawShape(ctx: Ctx, s: Shape): void {
  ctx.save();
  if (s.opacity !== undefined) ctx.globalAlpha *= s.opacity;
  if (s.type === 'group') {
    ctx.translate(s.x ?? 0, s.y ?? 0);
    if (s.rotate) ctx.rotate((s.rotate * Math.PI) / 180);
    if (s.skew) ctx.transform(1, Math.tan((s.skew * Math.PI) / 180), 0, 1, 0, 0);
    const k = s.scale ?? 1;
    ctx.scale(s.mirror ? -k : k, k * (s.stretch ?? 1));
    if (s.clip) ctx.clip(new Path2D(s.clip));
    for (const i of s.items) drawShape(ctx, i);
  } else if (s.type === 'text') {
    ctx.translate(s.x, s.y);
    if (s.rotate) ctx.rotate((s.rotate * Math.PI) / 180);
    const face = textFace(s, PICTURE_FONT, ctx);
    ctx.font = `${face.weight} ${face.size}px ${face.family}`;
    ctx.textAlign = s.anchor === 'middle' ? 'center' : s.anchor === 'end' ? 'right' : 'left';
    ctx.textBaseline = 'middle';
    if (s.stroke) {
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = s.width ?? 1;
      ctx.lineJoin = 'round';
      ctx.strokeText(s.text, 0, 0);
    }
    ctx.fillStyle = canvasFill(ctx, s.fill ?? '#000000');
    ctx.fillText(s.text, 0, 0);
  } else if (s.type === 'image') {
    ctx.imageSmoothingQuality = 'high';
    if (s.crop) ctx.drawImage(s.source, s.crop.x, s.crop.y, s.crop.w, s.crop.h, s.x, s.y, s.w, s.h);
    else ctx.drawImage(s.source, s.x, s.y, s.w, s.h);
  } else {
    const path = new Path2D(s.type === 'path' ? s.d : undefined);
    if (s.type === 'circle') path.arc(s.x, s.y, Math.max(0, s.r), 0, Math.PI * 2);
    else if (s.type === 'rect') path.roundRect(s.x, s.y, s.w, s.h, s.radius ?? 0);
    paintPath(ctx, path, s);
  }
  ctx.restore();
}

/** 畫到 canvas（scale：放大倍率；先清空） */
export function drawPicture(ctx: Ctx, pic: Picture, scale = 1): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (pic.background) {
    ctx.fillStyle = pic.background;
    ctx.fillRect(0, 0, pic.width, pic.height);
  }
  for (const s of pic.items) drawShape(ctx, s);
}

const esc = (v: string): string =>
  v
    // biome-ignore lint/suspicious/noControlCharactersInRegex: XML 不收控制字元
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** 數字寫成最多 2 位小數 */
export const num = (v: number): string => String(Math.round(v * 100) / 100 || 0);

/**
 * 寫 SVG 時的漸層定義：編號由內容算出來，好幾張 SVG 放在同一頁也不會拿到別張的漸層或裁切（2026-12-23），
 * 一樣的漸層只寫一次。
 */
interface SvgIds {
  defs: Map<string, string>;
}
function contentId(prefix: string, body: string): string {
  let h = 0x811c9dc5;
  let k = 5381;
  for (let i = 0; i < body.length; i++) {
    const c = body.charCodeAt(i);
    h = Math.imul(h ^ c, 0x01000193) >>> 0;
    k = (Math.imul(k, 33) + c) >>> 0;
  }
  return `${prefix}${h.toString(36)}${k.toString(36)}`;
}

function svgFill(f: string | Gradient, ids: SvgIds): string {
  if (typeof f === 'string') return f;
  const stops = f.stops
    .map(([at, color]) => `<stop offset="${num(at)}" stop-color="${esc(color)}"/>`)
    .join('');
  const [tag, at] =
    f.kind === 'linear'
      ? [
          'linearGradient',
          `x1="${num(f.x1)}" y1="${num(f.y1)}" x2="${num(f.x2)}" y2="${num(f.y2)}"`,
        ]
      : ['radialGradient', `cx="${num(f.x)}" cy="${num(f.y)}" r="${num(f.r)}"`];
  const id = contentId('fill', `${tag}${at}${stops}`);
  ids.defs.set(id, `<${tag} id="${id}" gradientUnits="userSpaceOnUse" ${at}>${stops}</${tag}>`);
  return `url(#${id})`;
}

/** 圖嵌進 SVG（只在瀏覽器） */
function imageHref(s: Extract<Shape, { type: 'image' }>): string {
  const src = s.source as { width: number; height: number };
  const c = s.crop ?? { x: 0, y: 0, w: Number(src.width), h: Number(src.height) };
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(c.w));
  canvas.height = Math.max(1, Math.round(c.h));
  canvas
    .getContext('2d')
    ?.drawImage(s.source, c.x, c.y, c.w, c.h, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

function paintAttrs(p: Paint, ids: SvgIds, text = false): string {
  let a = ` fill="${esc(svgFill(p.fill ?? (text ? '#000000' : 'none'), ids))}"`;
  if (p.stroke) {
    a += ` stroke="${esc(p.stroke)}" stroke-width="${num(p.width ?? 1)}"`;
    if (p.dash?.length) a += ` stroke-dasharray="${p.dash.map(num).join(' ')}"`;
    if (p.cap) a += ` stroke-linecap="${p.cap}"`;
    if (p.join || text) a += ` stroke-linejoin="${p.join ?? 'round'}"`;
    if (p.miter) a += ` stroke-miterlimit="${num(p.miter)}"`;
    if (text) a += ' paint-order="stroke"';
  }
  if (p.opacity !== undefined) a += ` opacity="${num(p.opacity)}"`;
  return a;
}

/** ids：這張圖用到的漸層（同一份圖每次寫出來都一樣） */
function shapeSvg(s: Shape, ids: SvgIds): string {
  switch (s.type) {
    case 'image':
      return `<image x="${num(s.x)}" y="${num(s.y)}" width="${num(s.w)}" height="${num(s.h)}" preserveAspectRatio="none"${
        s.opacity !== undefined ? ` opacity="${num(s.opacity)}"` : ''
      } href="${imageHref(s)}"/>`;
    case 'path':
      return `<path d="${esc(s.d)}"${paintAttrs(s, ids)}/>`;
    case 'circle':
      return `<circle cx="${num(s.x)}" cy="${num(s.y)}" r="${num(Math.max(0, s.r))}"${paintAttrs(s, ids)}/>`;
    case 'rect':
      return `<rect x="${num(s.x)}" y="${num(s.y)}" width="${num(s.w)}" height="${num(s.h)}"${
        s.radius ? ` rx="${num(s.radius)}"` : ''
      }${paintAttrs(s, ids)}/>`;
    case 'text': {
      const face = textFace(s, PICTURE_FONT);
      return `<text x="${num(s.x)}" y="${num(s.y)}" font-size="${num(face.size)}" font-weight="${
        face.weight
      }" font-family="${esc(face.family)}" text-anchor="${
        s.anchor ?? 'start'
      }" dominant-baseline="central"${
        s.rotate ? ` transform="rotate(${num(s.rotate)} ${num(s.x)} ${num(s.y)})"` : ''
      }${paintAttrs(s, ids, true)} xml:space="preserve">${esc(s.text)}</text>`;
    }
    case 'group': {
      const k = s.scale ?? 1;
      const t = [
        s.x || s.y ? `translate(${num(s.x ?? 0)} ${num(s.y ?? 0)})` : '',
        s.rotate ? `rotate(${num(s.rotate)})` : '',
        s.skew ? `skewY(${num(s.skew)})` : '',
        k !== 1 || s.mirror || s.stretch
          ? `scale(${s.mirror ? -k : k} ${k * (s.stretch ?? 1)})`
          : '',
      ]
        .filter(Boolean)
        .join(' ');
      const clip = s.clip ? contentId('clip', s.clip) : '';
      if (clip)
        ids.defs.set(clip, `<clipPath id="${clip}"><path d="${esc(s.clip ?? '')}"/></clipPath>`);
      const inner = s.items.map((i) => shapeSvg(i, ids)).join('');
      return `<g${t ? ` transform="${t}"` : ''}${
        s.opacity !== undefined ? ` opacity="${num(s.opacity)}"` : ''
      }>${clip ? `<g clip-path="url(#${clip})">${inner}</g>` : inner}</g>`;
    }
  }
}

export function pictureSvg(pic: Picture, title?: string): string {
  const w = num(pic.width);
  const h = num(pic.height);
  const ids: SvgIds = { defs: new Map() };
  const body = pic.items.map((i) => shapeSvg(i, ids)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${
    title ? `<title>${esc(title)}</title>` : ''
  }${
    pic.background ? `<rect width="${w}" height="${h}" fill="${esc(pic.background)}"/>` : ''
  }${ids.defs.size ? `<defs>${[...ids.defs.values()].join('')}</defs>` : ''}${body}</svg>`;
}

export type PictureFormat = 'png' | 'jpeg' | 'webp' | 'svg';

/** 點陣輸出的單邊與總像素上限（瀏覽器的 canvas 再大就畫不出來） */
export const PICTURE_MAX_SIDE = 16384;
export const PICTURE_MAX_PIXELS = 120_000_000;

/**
 * 畫好之後的加工（改像素，例如印章的缺墨）：畫布上是這張圖、scale 是放大倍率。只用在點陣輸出與預覽，SVG 沒有。
 */
export type PictureFinish = (ctx: Ctx, scale: number) => void;

export async function pictureBlob(
  pic: Picture,
  format: PictureFormat,
  scale = 1,
  finish?: PictureFinish,
): Promise<{ blob: Blob; width: number; height: number }> {
  await facesReady(() => [pic]);
  if (format === 'svg')
    return {
      blob: new Blob([pictureSvg(pic)], { type: 'image/svg+xml' }),
      width: pic.width,
      height: pic.height,
    };
  const width = Math.max(1, Math.round(pic.width * scale));
  const height = Math.max(1, Math.round(pic.height * scale));
  if (width > PICTURE_MAX_SIDE || height > PICTURE_MAX_SIDE || width * height > PICTURE_MAX_PIXELS)
    throw new Error(`圖太大（${width} × ${height} px），請降低倍率或改存 SVG。`);
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  drawPicture(ctx, pic, scale);
  finish?.(ctx, scale);
  /* JPEG 沒有透明：沒有背景時在後面鋪白底 */
  if (format === 'jpeg' && (finish || !pic.background)) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  const blob = await canvasToBlob(canvas, `image/${format}`, 0.92);
  return { blob, width, height };
}

/** 估計文字寬度（不需要畫布；全形 1 em、半形約 0.56 em） */
export function estimateTextWidth(text: string, size: number): number {
  let em = 0;
  for (const ch of text)
    em += (ch.codePointAt(0) ?? 0) > 0x2e7f ? 1 : /[mwMW@%]/.test(ch) ? 0.85 : 0.56;
  return em * size;
}

/** 依估計寬度換行：中文每個字都能斷，英數在空白斷，太長的字直接切開；保留原本的換行 */
export function wrapEstimated(text: string, size: number, maxWidth: number): string[] {
  const out: string[] = [];
  for (const raw of text.split('\n')) {
    let line = '';
    for (const part of raw.match(/[\u2e80-\u{10ffff}]|[^\s\u2e80-\u{10ffff}]+|\s+/gu) ?? []) {
      if (estimateTextWidth(line + part, size) <= maxWidth) {
        line += part;
        continue;
      }
      /* 行首不放標點：跟著上一個字 */
      if (line && /^[，。、；：！？」』）】〉》…]$/.test(part)) {
        line += part;
        continue;
      }
      if (line.trim()) out.push(line.trimEnd());
      line = /^\s+$/.test(part) ? '' : part;
      while (estimateTextWidth(line, size) > maxWidth && [...line].length > 1) {
        const chars = [...line];
        let n = chars.length - 1;
        while (n > 1 && estimateTextWidth(chars.slice(0, n).join(''), size) > maxWidth) n--;
        out.push(chars.slice(0, n).join(''));
        line = chars.slice(n).join('');
      }
    }
    out.push(line.trimEnd());
  }
  return out;
}
