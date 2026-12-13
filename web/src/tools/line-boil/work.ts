/**
 * 作業用的圖（規格 3.2）：把原圖縮到長邊上限、透明的圖四周留白，和固定筆刷的遮罩。
 *
 * - 長邊超過上限時等比縮小（每邊至少 16 px；分段縮，比較不會鋸齒）；原尺寸也不超過 ORIGINAL_MAX_PIXELS。
 * - 四周留白：沿四邊每 4 px 看一點，不透明度 < 32 的超過 25 % 就算「去背的圖」，四周各留 12 px 透明
 *   （抖動時線可以晃到圖外，不會被切掉）。
 * - 固定筆刷的一筆存原圖的座標；換長邊上限時照新的縮放比例重畫，遮罩跟著圖走。
 */
import { type BrushRect, makeCanvas, resizeImage, StrokePainter } from '@/core/image';
import { clampStrokeSize, type FixStroke, type MaxSide, ORIGINAL_MAX_PIXELS } from './model';

/** 去背的圖四周留白的寬度（px） */
export const CUTOUT_PAD = 12;
/** 留白的判斷：四邊每隔幾 px 看一點、多透明算透明、超過幾成算去背的圖 */
const EDGE_STEP = 4;
const EDGE_ALPHA = 32;
const EDGE_SHARE = 0.25;
/** 每邊至少 */
const MIN_SIDE = 16;

export interface WorkGeometry {
  /** 作業圖（含留白）的大小 */
  width: number;
  height: number;
  /** 四周留白（px） */
  pad: number;
  /** 圖本身的大小（不含留白） */
  contentWidth: number;
  contentHeight: number;
  /** 作業圖 px ÷ 原圖 px */
  scale: number;
}

export interface WorkImage extends WorkGeometry {
  rgba: Uint8ClampedArray<ArrayBuffer>;
}

/** 依長邊上限決定圖本身的大小 */
export function contentSize(
  width: number,
  height: number,
  maxSide: MaxSide,
): { width: number; height: number } {
  const long = Math.max(width, height);
  let ratio = 1;
  if (maxSide > 0 && long > maxSide) ratio = maxSide / long;
  else if (maxSide === 0 && width * height > ORIGINAL_MAX_PIXELS)
    ratio = Math.sqrt(ORIGINAL_MAX_PIXELS / (width * height));
  if (ratio >= 1) return { width, height };
  return {
    width: Math.max(MIN_SIDE, Math.round(width * ratio)),
    height: Math.max(MIN_SIDE, Math.round(height * ratio)),
  };
}

/** 四邊透明的點超過 25 %：去背的圖（純函式；rgba 是圖本身） */
export function isCutout(rgba: ArrayLike<number>, width: number, height: number): boolean {
  let clear = 0;
  let total = 0;
  for (let x = 0; x < width; x += EDGE_STEP) {
    total += 2;
    if (rgba[x * 4 + 3] < EDGE_ALPHA) clear++;
    if (rgba[((height - 1) * width + x) * 4 + 3] < EDGE_ALPHA) clear++;
  }
  for (let y = 0; y < height; y += EDGE_STEP) {
    total += 2;
    if (rgba[y * width * 4 + 3] < EDGE_ALPHA) clear++;
    if (rgba[(y * width + width - 1) * 4 + 3] < EDGE_ALPHA) clear++;
  }
  return clear > total * EDGE_SHARE;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function ctxOf(c: HTMLCanvasElement | OffscreenCanvas): Ctx {
  const ctx = c.getContext('2d', { willReadFrequently: true }) as Ctx | null;
  if (!ctx) throw new Error('無法建立畫布');
  return ctx;
}

/** 做作業用的圖（主執行緒或 Worker 都可以：用 makeCanvas） */
export function prepareWork(
  image: CanvasImageSource & { width: number; height: number },
  maxSide: MaxSide,
): WorkImage {
  const src = { width: image.width, height: image.height };
  const size = contentSize(src.width, src.height, maxSide);
  const scaled =
    size.width === src.width && size.height === src.height
      ? null
      : resizeImage(image as ImageBitmap, size.width, size.height, { quality: 'smooth' });
  const probe = makeCanvas(size.width, size.height);
  const pctx = ctxOf(probe);
  pctx.drawImage(scaled ?? image, 0, 0);
  const content = pctx.getImageData(0, 0, size.width, size.height);
  const pad = isCutout(content.data, size.width, size.height) ? CUTOUT_PAD : 0;
  const width = size.width + pad * 2;
  const height = size.height + pad * 2;
  let rgba: Uint8ClampedArray<ArrayBuffer>;
  if (!pad) rgba = content.data as Uint8ClampedArray<ArrayBuffer>;
  else {
    rgba = new Uint8ClampedArray(width * height * 4);
    const row = size.width * 4;
    for (let y = 0; y < size.height; y++) {
      rgba.set(content.data.subarray(y * row, (y + 1) * row), ((y + pad) * width + pad) * 4);
    }
  }
  return {
    width,
    height,
    pad,
    contentWidth: size.width,
    contentHeight: size.height,
    scale: size.width / src.width,
    rgba,
  };
}

/* ---------- 固定筆刷 ---------- */

/** 原圖座標 → 作業圖座標 */
export const toWork = (g: WorkGeometry, x: number, y: number): [number, number] => [
  g.pad + x * g.scale,
  g.pad + y * g.scale,
];

/** 作業圖座標 → 原圖座標（取到 0.1） */
export const toSource = (g: WorkGeometry, x: number, y: number): [number, number] => [
  Math.round(((x - g.pad) / g.scale) * 10) / 10,
  Math.round(((y - g.pad) / g.scale) * 10) / 10,
];

/** 開始畫一筆（直接改 mask；回傳的 painter 每加一點回傳改到的範圍） */
export function startStroke(
  mask: Uint8Array,
  g: WorkGeometry,
  stroke: Pick<FixStroke, 'erase' | 'size' | 'soft'>,
): StrokePainter {
  return new StrokePainter(
    mask,
    g.width,
    g.height,
    stroke.erase ? 'erase' : 'restore',
    Math.max(1, stroke.size * g.scale),
    100 - stroke.soft,
  );
}

/**
 * 畫到一半的一筆：點先換成要存的原圖座標（取到 0.1）、直徑換成原圖 px（取到 0.1、夾在範圍內），
 * 畫的時候再用存下來的值換回作業圖——和重建遮罩（strokesToMask）走同一條路，畫的當下、重新整理、開專案檔、
 * 復原再重做之後的遮罩逐位元組相同。
 */
export class LiveStroke {
  readonly data: FixStroke;
  private readonly painter: StrokePainter;

  constructor(
    /** 這一筆畫在上面的遮罩（直接改） */
    readonly mask: Uint8Array,
    private readonly g: WorkGeometry,
    { erase, size, soft }: { erase: boolean; size: number; soft: number },
  ) {
    this.data = { erase, size: clampStrokeSize(size / g.scale), soft, points: [] };
    this.painter = startStroke(mask, g, this.data);
  }

  /** 加一點（作業圖座標）；回傳改到的範圍 */
  add(x: number, y: number): BrushRect | null {
    const [sx, sy] = toSource(this.g, x, y);
    this.data.points.push(sx, sy);
    const [wx, wy] = toWork(this.g, sx, sy);
    return this.painter.add(wx, wy);
  }
}

/** 所有筆畫成遮罩（0＝照常抖、255＝固定）；沒有筆畫時 null */
export function strokesToMask(strokes: readonly FixStroke[], g: WorkGeometry): Uint8Array | null {
  if (!strokes.length) return null;
  const mask = new Uint8Array(g.width * g.height);
  for (const s of strokes) {
    const painter = startStroke(mask, g, s);
    for (let i = 0; i + 1 < s.points.length; i += 2) {
      const [x, y] = toWork(g, s.points[i], s.points[i + 1]);
      painter.add(x, y);
    }
  }
  return mask;
}
