/** 把素材庫的一張圖上色、存成圖檔，交給放圖的欄位（和使用者自己上傳的一樣用） */
import { paintFit, pieceMarks, pieceName, type StyleId } from '@/core/handdrawn';
import { canvasToBlob, imageOpaqueBounds, imageSize, makeCanvas, padRect } from '@/core/image';
import { ICON_SIZE, iconCells, iconName } from '@/core/pixelicon/catalog';
import { PALETTES } from '@/core/pixelicon/colors';
import { iconRgba } from '@/core/pixelicon/raster';
import { drawPicture, type Shape } from '@/core/vector';
import { type MotifId, motifName, motifShapes } from '@/core/vector/motifs';
import { propName } from '@/core/vector/papercutCatalog';
import { type PropId, propShapes } from '@/core/vector/papercuts';
import { pieceName as y2kName } from '@/core/y2k';
import { pieceCanvas } from '@/core/y2k/canvas';
import { STYLES as Y2K_STYLES } from '@/core/y2k/styles';
import { artUrl } from './arts';
import { hasClear } from './gallery';
import { artLabel, loadArt, peekArt } from './sources';

export type LibraryPick =
  | { from: 'art'; art: string }
  | { from: 'cut'; id: PropId }
  | { from: 'motif'; id: MotifId }
  | { from: 'drawn'; id: string }
  | { from: 'pixel'; id: string }
  | { from: 'y2k'; id: string };
/** 用向量畫的兩類 */
export type ShapePick = Extract<LibraryPick, { from: 'cut' | 'motif' }>;

/** 館藏圖是黑白的：原本的、泛黃、換成兩個顏色、只留外形 */
export const TINTS = ['gray', 'sepia', 'duo', 'flat'] as const;
export type Tint = (typeof TINTS)[number];
export interface Coloring {
  tint: Tint;
  /** 暗的地方（只留外形時就是這個顏色）、亮的地方 */
  dark: string;
  bright: string;
  /** 透明的地方填上亮的顏色 */
  fill: boolean;
  /** 剪紙、小圖案、手繪的配色（INKS 的第幾組） */
  ink: number;
  /** 手繪的筆觸 */
  style: StyleId;
  /** 像素圖示：整組配色的第幾組 */
  pixel: number;
  /** 像素圖示、Y2K 圖案的外圍白邊 */
  sticker: boolean;
  /** Y2K 圖案：現成風格的第幾種 */
  y2k: number;
}
export const initialColoring = (): Coloring => ({
  tint: 'gray',
  dark: '#3a1030',
  bright: '#ffd9e6',
  fill: false,
  ink: 0,
  style: 'watercolor',
  pixel: 0,
  sticker: false,
  y2k: 0,
});
/** 剪紙、小圖案的配色：主色、配色、點綴、淺色、線條 */
export const INKS: readonly (readonly [
  label: string,
  a: string,
  b: string,
  c: string,
  p: string,
  k: string,
])[] = [
  ['粉紅', '#f0668f', '#7fd0c8', '#f7c948', '#fff6f8', '#5a2440'],
  ['暗紅', '#c2203f', '#5b3f8f', '#e8b64a', '#f6ead8', '#12060f'],
  ['庭園', '#d8446c', '#4e8f55', '#f0a93c', '#f8fbef', '#26331f'],
  ['黃銅', '#8a4b2a', '#3f6f7d', '#d9a13b', '#fbf4e4', '#2c1f18'],
  ['藍色', '#3a4f86', '#b5423a', '#c99a4a', '#fbf7ee', '#1f1d2b'],
  ['深海', '#2fa7a5', '#f0718a', '#f2cf73', '#eaf6f6', '#06182a'],
  ['紫色', '#8f5bd6', '#5b8def', '#ffd76b', '#f5f0ff', '#1b1033'],
  ['黑白', '#3a3a3e', '#8d8d94', '#c4c4ca', '#ffffff', '#101012'],
];

const rgb = (hex: string): [number, number, number] => {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
type Canvas = HTMLCanvasElement | OffscreenCanvas;
const context = (c: Canvas) => {
  const ctx = c.getContext('2d') as CanvasRenderingContext2D | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return ctx;
};
/** 照亮度換成 dark 到 bright 之間的顏色；flat＝全部變成 dark */
export function tintPixels(
  d: Uint8ClampedArray,
  dark: string,
  bright: string,
  flat: boolean,
): void {
  const a = rgb(dark);
  const b = rgb(bright);
  for (let i = 0; i < d.length; i += 4) {
    const v = flat ? 0 : (d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11) / 255;
    for (let c = 0; c < 3; c++) d[i + c] = a[c]! + (b[c]! - a[c]!) * v;
  }
}
const ends = (o: Coloring): readonly [string, string] =>
  o.tint === 'gray'
    ? ['#000000', '#ffffff']
    : o.tint === 'sepia'
      ? ['#2a180c', '#f5e7c8']
      : [o.dark, o.bright];

async function artCanvas(art: string, o: Coloring, side: number): Promise<Canvas> {
  await loadArt(art);
  const img = peekArt(art);
  if (!img) throw new Error('找不到這張圖。');
  const s = imageSize(img);
  const k = Math.min(1, side / Math.max(s.width, s.height));
  const canvas = makeCanvas(
    Math.max(1, Math.round(s.width * k)),
    Math.max(1, Math.round(s.height * k)),
  );
  const ctx = context(canvas);
  const { width: w, height: h } = canvas;
  ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
  const [dark, bright] = ends(o);
  if (o.tint !== 'gray') {
    const data = ctx.getImageData(0, 0, w, h);
    tintPixels(data.data, dark, bright, o.tint === 'flat');
    ctx.putImageData(data, 0, 0);
  }
  if (o.fill && hasClear(art)) {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = bright;
    ctx.fillRect(0, 0, w, h);
  }
  return canvas;
}
/** 剪紙或小圖案：畫在 100 × 100、中心 (0, 0) */
export function drawnShapes(pick: ShapePick, ink: number): Shape[] {
  const [, a, b, c, p, k] = INKS[ink] ?? INKS[0]!;
  return pick.from === 'cut'
    ? propShapes(pick.id, { a, b, c, p, k })
    : motifShapes(pick.id, { main: a, sub: p, accent: c, leaf: b });
}
function drawnCanvas(pick: ShapePick, o: Coloring, side: number): Canvas {
  const full = Math.round(side * 1.3);
  const canvas = makeCanvas(full, full);
  drawPicture(
    context(canvas),
    {
      width: full,
      height: full,
      items: [
        {
          type: 'group',
          x: full / 2,
          y: full / 2,
          scale: side / 100,
          items: drawnShapes(pick, o.ink),
        },
      ],
    },
    1,
  );
  /* 四周的空白裁掉，放進框裡大小才看得準 */
  const box = imageOpaqueBounds(canvas);
  if (!box) return canvas;
  const r = padRect(box, side * 0.02, { width: full, height: full });
  const out = makeCanvas(Math.round(r.width), Math.round(r.height));
  context(out).drawImage(canvas as CanvasImageSource, -Math.round(r.x), -Math.round(r.y));
  return out;
}

/** 手繪的圖案：長邊 side */
export function handCanvas(id: string, o: Pick<Coloring, 'ink' | 'style'>, side: number): Canvas {
  const [, a, b, c, p, k] = INKS[o.ink] ?? INKS[0]!;
  return paintFit(
    pieceMarks(id),
    {
      style: o.style,
      palette: { hues: [a], accent: c, leaf: b, ink: k, paper: p },
      seed: 1,
      backing: o.style === 'mono' ? null : 0,
    },
    side,
  ).canvas;
}

/** 像素圖示：一格放大成整數個像素，長邊不超過 side */
export function pixelCanvas(
  id: string,
  o: Pick<Coloring, 'pixel' | 'sticker'>,
  side: number,
): Canvas {
  const cells = iconCells(id);
  const px = iconRgba(cells, PALETTES[o.pixel]?.[1] ?? PALETTES[0]![1]);
  const n = ICON_SIZE + 2;
  const small = makeCanvas(n, n);
  const all = new Uint32Array(n * n);
  for (let y = 0; y < ICON_SIZE; y++)
    all.set(px.subarray(y * ICON_SIZE, (y + 1) * ICON_SIZE), (y + 1) * n + 1);
  if (o.sticker) {
    const at = (x: number, y: number) =>
      x > 0 && y > 0 && x <= ICON_SIZE && y <= ICON_SIZE && !!cells[(y - 1) * ICON_SIZE + x - 1];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        if (!all[y * n + x] && [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => at(x + a, y + b))))
          all[y * n + x] = 0xffffffff;
  }
  context(small).putImageData(
    new ImageData(new Uint8ClampedArray(all.buffer as ArrayBuffer), n, n),
    0,
    0,
  );
  const dot = Math.max(1, Math.floor(side / n));
  const out = makeCanvas(n * dot, n * dot);
  const ctx = context(out);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small as CanvasImageSource, 0, 0, n * dot, n * dot);
  return out;
}

/** Y2K 圖案：套好風格，長邊 side */
export const y2kCanvas = (id: string, o: Pick<Coloring, 'y2k' | 'sticker'>, side: number): Canvas =>
  pieceCanvas(
    id,
    { ...(Y2K_STYLES[o.y2k] ?? Y2K_STYLES[0]!)[1].look, border: o.sticker ? 7 : 0 },
    side,
  );

export const pickLabel = (p: LibraryPick): string =>
  p.from === 'y2k'
    ? y2kName(p.id)
    : p.from === 'pixel'
      ? iconName(p.id)
      : p.from === 'drawn'
        ? pieceName(p.id)
        : p.from === 'art'
          ? artLabel(p.art)
          : p.from === 'cut'
            ? propName(p.id)
            : motifName(p.id);
export const samePick = (a: LibraryPick | null, b: LibraryPick): boolean =>
  !!a && JSON.stringify(a) === JSON.stringify(b);

/** 畫好的圖；side＝長邊最多多少 px（館藏圖不放大） */
export const pickCanvas = async (p: LibraryPick, o: Coloring, side: number): Promise<Canvas> =>
  p.from === 'art'
    ? artCanvas(p.art, o, side)
    : p.from === 'y2k'
      ? y2kCanvas(p.id, o, side)
      : p.from === 'pixel'
        ? pixelCanvas(p.id, o, side)
        : p.from === 'drawn'
          ? handCanvas(p.id, o, side)
          : drawnCanvas(p, o, side);

const EXT: Record<string, string> = { 'image/webp': 'webp', 'image/png': 'png' };
/** 給放圖欄位的檔案；館藏圖沒上色時就是原本的檔（最小） */
export async function pickFile(p: LibraryPick, o: Coloring): Promise<File> {
  const url = p.from === 'art' && o.tint === 'gray' && !o.fill ? artUrl(p.art) : undefined;
  let blob: Blob;
  if (url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('素材下載失敗，請檢查網路。');
    blob = await r.blob();
  } else
  /* 不支援 WebP 的瀏覽器會給 PNG */
    blob = await canvasToBlob(
      await pickCanvas(p, o, p.from === 'art' ? 1600 : 800),
      p.from === 'pixel' ? 'image/png' : 'image/webp',
      0.92,
    );
  const type = blob.type in EXT ? blob.type : 'image/webp';
  return new File([blob], `${pickLabel(p)}.${EXT[type]}`, { type });
}
