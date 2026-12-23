/** 文件 → 網頁的設定；圖縮成選的大小、放進 HTML；範例圖與零件一覽 */
import { readableTextColor } from '@/core/color';
import { readAsDataUrl } from '@/core/files';
import { canvasToBlob, imageOpaqueBounds, loadImage, makeCanvas } from '@/core/image';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { drawPicture, type Picture, type Shape } from '@/core/vector';
import { fitSize, rect, text } from '@/core/vector/kit';
import { type PlayPart, pickerRules, tintPixels } from './core';
import { LOOK_PAGE, pickerCss } from './css';
import { mountPicker, type PickerConfig, type PickerMemo } from './engine';
import { assets, menuOrder, type PickerDoc, type Piece, TERM_KEYS, uid } from './model';
import { SAMPLE, sampleShapes } from './sample';
import { S, TERM_TEXT } from './strings';

type Canvas = HTMLCanvasElement | OffscreenCanvas;
export interface Loaded {
  source: ImageBitmap | Canvas;
  /** 畫布的 px */
  x: number;
  y: number;
  w: number;
  h: number;
}
/* ---------- 範例的圖（要用時才畫，記著） ---------- */
const samples = new Map<string, Loaded>();
export function samplePiece(key: string): Loaded {
  let got = samples.get(key);
  if (!got) {
    const c = document.createElement('canvas');
    c.width = SAMPLE.width;
    c.height = SAMPLE.height;
    drawPicture(c.getContext('2d')!, { ...SAMPLE, items: sampleShapes(key) });
    const b = imageOpaqueBounds(c) ?? { x: 0, y: 0, width: 1, height: 1 };
    const cut = makeCanvas(b.width, b.height);
    (cut.getContext('2d') as CanvasRenderingContext2D).drawImage(c, -b.x, -b.y);
    got = { source: cut, x: b.x, y: b.y, w: b.width, h: b.height };
    samples.set(key, got);
  }
  return got;
}
export const pieceKey = (p: Piece): string => p.sample || p.image?.id || '';
/** 一張圖和它的位置；還沒讀好的回傳 null */
export const locate = (p: Piece, images: ReadonlyMap<string, ImageBitmap>): Loaded | null => {
  if (p.sample) return samplePiece(p.sample);
  const source = p.image ? images.get(p.image.id) : undefined;
  return source ? { source, x: p.x, y: p.y, w: p.w, h: p.h } : null;
};

/* ---------- 網頁的設定 ---------- */
export type Placed = Pick<Loaded, 'x' | 'y' | 'w' | 'h'> & { src: string };
export function playParts(d: PickerDoc, place: (p: Piece) => Placed | null): PlayPart[] {
  const at = new Map(d.parts.map((p, i) => [p.id, i]));
  const index = (id: string) => at.get(id) ?? -1;
  return d.parts.map((p) => ({
    name: p.name,
    items: p.items.map((i) => ({
      name: i.name,
      pieces: i.pieces.flatMap((x) => {
        const g = place(x);
        return g ? [{ ...g, tint: x.tint, blend: x.blend }] : [];
      }),
      hides: i.hides.map(index).filter((n) => n >= 0),
    })),
    need: p.need,
    multi: p.multi,
    shown: p.shown && !p.follow,
    follow: index(p.follow),
    from: index(p.colorFrom),
    start: p.start.map((id) => p.items.findIndex((i) => i.id === id)).filter((n) => n >= 0),
    colors: [...new Set(p.colors.map((c) => c.toLowerCase()))],
    free: p.free,
    color: p.color.toLowerCase(),
  }));
}
export const avatarBox = (d: PickerDoc, scale = 1) => {
  const size = Math.max(16, (d.width * d.avatarSize) / 100);
  return {
    x: ((d.width * d.avatarX) / 100 - size / 2) * scale,
    y: ((d.height * d.avatarY) / 100 - size / 2) * scale,
    size: size * scale,
  };
};
export function playConfig(
  d: PickerDoc,
  parts: PlayPart[],
  { scale = 1, save = '' }: { scale?: number; save?: string } = {},
): PickerConfig {
  const at = new Map(d.parts.map((p, i) => [p.id, i]));
  return {
    title: d.title.trim(),
    author: d.author.trim(),
    note: d.note.trim(),
    terms: TERM_KEYS.map((k) => ({ ok: d.terms[k], text: TERM_TEXT[k][d.terms[k] ? 0 : 1] })),
    termsNote: d.termsNote.trim(),
    width: Math.round(d.width * scale),
    height: Math.round(d.height * scale),
    parts,
    menu: menuOrder(d).map((id) => at.get(id)!),
    look: d.look,
    accent: d.accent,
    ink: readableTextColor(d.accent),
    avatar: d.avatar ? avatarBox(d, scale) : null,
    code: d.code,
    save,
  };
}
/** 試玩：把規則與換色接給互動程式（放在模組最外層） */
const memo: PickerMemo = { config: null, start: '', code: '', tab: -1 };
export const mountPlay = (root: HTMLElement, config: PickerConfig) =>
  mountPicker(root, config, { rules: pickerRules, tint: tintPixels, memo });

export const exportScale = (d: Pick<PickerDoc, 'size' | 'width' | 'height'>): number =>
  d.size === 'full' ? 1 : Math.min(1, Number(d.size) / Math.max(d.width, d.height));
/** WebP 比較小；瀏覽器不會存 WebP 時（Safari）是 PNG */
async function shrink(g: Loaded, scale: number): Promise<string> {
  const w = Math.max(1, Math.round(g.w * scale));
  const h = Math.max(1, Math.round(g.h * scale));
  const c = makeCanvas(w, h);
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  x.imageSmoothingQuality = 'high';
  x.drawImage(g.source, 0, 0, w, h);
  return readAsDataUrl(await canvasToBlob(c, 'image/webp', 0.92));
}
export async function buildHtml(d: PickerDoc): Promise<InteractiveHtml> {
  const scale = exportScale(d);
  const placed = new Map<string, Placed>();
  for (const p of d.parts.flatMap((x) => x.items.flatMap((i) => i.pieces))) {
    const key = pieceKey(p);
    if (!key || placed.has(p.id)) continue;
    let g: Loaded | null = null;
    let own: ImageBitmap | null = null;
    if (p.sample) g = samplePiece(p.sample);
    else {
      const blob = await assets.get(key);
      if (!blob) throw new Error(`「${p.image?.name ?? ''}」的圖不見了，請重新放圖。`);
      own = await loadImage(blob);
      g = { source: own, x: p.x, y: p.y, w: p.w, h: p.h };
    }
    placed.set(p.id, {
      src: await shrink(g, scale),
      x: g.x * scale,
      y: g.y * scale,
      w: g.w * scale,
      h: g.h * scale,
    });
    own?.close();
  }
  return mountedHtml({
    name: S.name,
    prefix: 'pm',
    title: d.title,
    page: `html,body{margin:0}body{box-sizing:border-box;min-height:100vh;background:${LOOK_PAGE[d.look]}}`,
    css: pickerCss,
    mount: mountPicker,
    config: playConfig(
      d,
      playParts(d, (p) => placed.get(p.id) ?? null),
      {
        scale,
        save: `picker-maker:${uid()}`,
      },
    ),
    libs: { rules: pickerRules, tint: tintPixels },
  });
}
export const htmlFileName = (d: PickerDoc): string => interactiveFileName(S.name, d.title);

/* ---------- 圖 ---------- */
const colored = new Map<string, Canvas>();
/** 換好顏色的圖（記著最近的 120 張） */
function paintOf(p: Piece, g: Loaded, color: string): CanvasImageSource {
  if (!color || !p.tint) return g.source;
  const key = `${color}|${pieceKey(p)}`;
  let c = colored.get(key);
  if (!c) {
    c = makeCanvas(g.w, g.h);
    const x = c.getContext('2d') as CanvasRenderingContext2D;
    x.drawImage(g.source, 0, 0, g.w, g.h);
    const data = x.getImageData(0, 0, c.width, c.height);
    tintPixels(data.data, color);
    x.putImageData(data, 0, 0);
    if (colored.size > 120) colored.delete(colored.keys().next().value!);
    colored.set(key, c);
  }
  return c;
}
/** 用 canvas 疊好的一張（有色彩增值這類疊法，不能一張一張放進向量圖） */
function figure(d: PickerDoc, images: ReadonlyMap<string, ImageBitmap>): Canvas {
  const c = makeCanvas(d.width, d.height);
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  const rules = pickerRules(playParts(d, () => null));
  for (const w of rules.drawn(rules.start()))
    for (const p of d.parts[w.part]!.items[w.item]!.pieces) {
      const g = locate(p, images);
      if (!g) continue;
      x.globalCompositeOperation = p.blend;
      x.drawImage(paintOf(p, g, w.color), g.x, g.y, g.w, g.h);
    }
  return c;
}
export const startPicture = (d: PickerDoc, images: ReadonlyMap<string, ImageBitmap>): Picture => ({
  width: d.width,
  height: d.height,
  items: [{ type: 'image', source: figure(d, images), x: 0, y: 0, w: d.width, h: d.height }],
});
export function avatarPicture(d: PickerDoc, images: ReadonlyMap<string, ImageBitmap>): Picture {
  const b = avatarBox(d);
  const k = 512 / b.size;
  return {
    width: 512,
    height: 512,
    items: [
      {
        type: 'image',
        source: figure(d, images),
        x: -b.x * k,
        y: -b.y * k,
        w: d.width * k,
        h: d.height * k,
      },
    ],
  };
}
/** 每個部位的零件排成一張，給人看有哪些可以選 */
export function sheetPicture(d: PickerDoc, images: ReadonlyMap<string, ImageBitmap>): Picture {
  const COLS = 10;
  const CELL = 150;
  const PAD = 40;
  const W = COLS * CELL + PAD * 2;
  const items: Shape[] = [];
  let y = 130;
  const by = new Map(d.parts.map((p) => [p.id, p]));
  for (const id of menuOrder(d)) {
    const p = by.get(id);
    if (!p?.shown || p.follow || !p.items.length) continue;
    items.push(
      rect(PAD, y, W - PAD * 2, 44, { fill: d.accent, radius: 10 }),
      text(p.name, PAD + 18, y + 22, 24, { fill: readableTextColor(d.accent), weight: 700 }),
      text(`${p.items.length} 個`, W - PAD - 18, y + 22, 20, {
        fill: readableTextColor(d.accent),
        anchor: 'end',
      }),
    );
    y += 58;
    p.items.forEach((it, n) => {
      const cx = PAD + (n % COLS) * CELL;
      const cy = y + Math.floor(n / COLS) * (CELL + 26);
      const got = it.pieces.flatMap((x) => {
        const g = locate(x, images);
        return g ? [{ x, g }] : [];
      });
      items.push(rect(cx + 6, cy, CELL - 12, CELL, { fill: '#f2f0ec', radius: 12 }));
      if (got.length) {
        const l = Math.min(...got.map((v) => v.g.x));
        const t = Math.min(...got.map((v) => v.g.y));
        const w = Math.max(...got.map((v) => v.g.x + v.g.w)) - l;
        const h = Math.max(...got.map((v) => v.g.y + v.g.h)) - t;
        const k = (CELL - 32) / Math.max(w, h, 1);
        for (const v of got)
          items.push({
            type: 'image',
            source: paintOf(v.x, v.g, p.color),
            x: cx + CELL / 2 - (w * k) / 2 + (v.g.x - l) * k,
            y: cy + CELL / 2 - (h * k) / 2 + (v.g.y - t) * k,
            w: v.g.w * k,
            h: v.g.h * k,
          });
      }
      items.push(
        text(it.name, cx + CELL / 2, cy + CELL + 13, fitSize(it.name, 17, CELL - 16), {
          fill: '#4a4640',
          anchor: 'middle',
        }),
      );
    });
    y += Math.ceil(p.items.length / COLS) * (CELL + 26) + 22;
  }
  const title = d.title.trim() || S.name;
  return {
    width: W,
    height: y + 20,
    background: '#ffffff',
    items: [
      text(title, PAD, 70, fitSize(title, 48, W - PAD * 2), { fill: '#2c2925', weight: 900 }),
      ...items,
    ],
  };
}

/** 現在的內容存成 PSD：部位是群組、零件是圖層（範例拿來照著畫） */
export async function toPsd(d: PickerDoc): Promise<Blob> {
  const { loadAgPsd } = await import('@/core/decode');
  const { writePsdUint8Array } = await loadAgPsd();
  const PSD: Partial<Record<Piece['blend'], string>> = { lighter: 'linear dodge' };
  const children = [];
  for (const p of d.parts) {
    const items = [];
    for (const i of p.items) {
      const layers = [];
      for (const x of i.pieces) {
        const blob = x.sample || !x.image ? null : await assets.get(x.image.id);
        const g = x.sample
          ? samplePiece(x.sample)
          : blob && { source: await loadImage(blob), x: x.x, y: x.y, w: x.w, h: x.h };
        if (!g) continue;
        const c = makeCanvas(g.w, g.h);
        const ctx = c.getContext('2d') as CanvasRenderingContext2D;
        ctx.drawImage(g.source, 0, 0);
        layers.push({
          name: i.pieces.length > 1 && x.tint ? `${i.name} 換色` : i.name,
          left: g.x,
          top: g.y,
          blendMode:
            PSD[x.blend] ?? (x.blend === 'source-over' ? 'normal' : x.blend.replace(/-/g, ' ')),
          imageData: ctx.getImageData(0, 0, c.width, c.height),
          hidden: false,
        });
      }
      const hidden = !p.start.includes(i.id);
      if (layers.length === 1) items.push({ ...layers[0]!, hidden });
      else if (layers.length) items.push({ name: i.name, hidden, children: layers });
    }
    if (items.length) children.push({ name: p.name, children: items });
  }
  const bytes = writePsdUint8Array(
    { width: d.width, height: d.height, children } as Parameters<typeof writePsdUint8Array>[0],
    { generateThumbnail: false },
  );
  return new Blob([bytes as BlobPart], { type: 'image/vnd.adobe.photoshop' });
}
