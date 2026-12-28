/** 每一層膜貼在哪裡：算成一張和卡片一樣大的灰階圖（255＝整個貼上） */
import { makeCanvas } from '@/core/image';
import { blurCanvas } from '@/core/scene';
import { drawPicture, PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import { type Bitmap, text } from '@/core/vector/kit';
import { CARD_H, CARD_W, figurePicture, imageBox, windowPicture } from './art';
import type { CardDoc, FoilLayer, Stroke } from './model';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Sheet = HTMLCanvasElement | OffscreenCanvas;
export const PIXELS = CARD_W * CARD_H;
export const ctxOf = (c: Sheet, read = false): Ctx =>
  c.getContext('2d', read ? { willReadFrequently: true } : undefined) as Ctx;

/** 正面的點陣圖（k：放大幾倍） */
export function raster(pic: Picture, k = 1, read = false): Sheet {
  const c = makeCanvas(Math.round(pic.width * k), Math.round(pic.height * k));
  const g = ctxOf(c, read);
  if (g) drawPicture(g, pic, k);
  return c;
}
const pixels = (c: Sheet): Uint8ClampedArray =>
  ctxOf(c, true).getImageData(0, 0, CARD_W, CARD_H).data;
function alphaOf(c: Sheet): Uint8ClampedArray {
  const data = pixels(c);
  const out = new Uint8ClampedArray(PIXELS);
  for (let i = 0; i < PIXELS; i++) out[i] = data[i * 4 + 3]!;
  return out;
}

/** 挑範圍要看的東西；同一張卡面只算一次，用到才算 */
export interface Ground {
  /** 看得到的圖（沒被框和字蓋住） */
  art: () => Uint8ClampedArray;
  person: () => Uint8ClampedArray;
  /** 人物佔了看得到的圖多少（0～1）；接近 1 是圖沒有去背 */
  share: () => number;
  color: () => Uint8ClampedArray;
}
const once = <T>(make: () => T): (() => T) => {
  let made: { v: T } | null = null;
  return () => {
    made ??= { v: make() };
    return made.v;
  };
};
export function groundOf(d: CardDoc, front: Picture, person: Bitmap | null): Ground {
  const art = once(() => {
    const [white, black] = ['#ffffff', '#000000'].map((c) =>
      pixels(raster(windowPicture(d, c), 1, true)),
    );
    const out = new Uint8ClampedArray(PIXELS);
    for (let i = 0; i < PIXELS; i++) out[i] = white![i * 4 + 1]! - black![i * 4 + 1]!;
    return out;
  });
  const figure = once(() => {
    const out = alphaOf(raster(figurePicture(d, person), 1, true));
    const seen = art();
    for (let i = 0; i < PIXELS; i++) out[i] = (out[i]! * seen[i]!) / 255;
    return out;
  });
  return {
    art,
    person: figure,
    share: once(() => {
      const [a, p] = [art(), figure()];
      let [all, mine] = [0, 0];
      for (let i = 0; i < PIXELS; i++) {
        all += a[i]!;
        mine += p[i]!;
      }
      return all ? mine / all : 0;
    }),
    color: once(() => pixels(raster(front, 1, true))),
  };
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
/** Oklab，色度除以亮度的一半：同一個顏色的亮處和暗處算比較近 */
export function toneOf(r: number, g: number, b: number): [number, number, number] {
  const [x, y, z] = [LINEAR[r]!, LINEAR[g]!, LINEAR[b]!];
  const l = Math.cbrt(0.4122 * x + 0.5363 * y + 0.0515 * z);
  const m = Math.cbrt(0.2119 * x + 0.6807 * y + 0.1074 * z);
  const s = Math.cbrt(0.0883 * x + 0.2817 * y + 0.63 * z);
  const L = 0.2105 * l + 0.7936 * m - 0.0041 * s;
  const k = 1 / (0.25 + 0.75 * L);
  return [L, (1.978 * l - 2.4286 * m + 0.4506 * s) * k, (0.0259 * l + 0.7828 * m - 0.8087 * s) * k];
}
export const hexRgb = (c: string): [number, number, number] => [
  Number.parseInt(c.slice(1, 3), 16),
  Number.parseInt(c.slice(3, 5), 16),
  Number.parseInt(c.slice(5, 7), 16),
];
/** 這個像素要不要（0～1） */
export function pickOf(
  l: Pick<FoilLayer, 'scope' | 'level'>,
  tones: readonly (readonly [number, number, number])[],
  r: number,
  g: number,
  b: number,
): number {
  if (l.scope !== 'color') {
    const v = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    /* 挑多少：越大，越多地方算亮（暗） */
    const cut = l.scope === 'light' ? 1 - l.level / 100 : l.level / 100;
    return l.scope === 'light'
      ? smooth(cut - 0.08, cut + 0.08, v)
      : 1 - smooth(cut - 0.08, cut + 0.08, v);
  }
  const [L, A, B] = toneOf(r, g, b);
  let near = 9;
  for (const [l2, a2, b2] of tones)
    near = Math.min(near, Math.hypot((L - l2) * 0.35, A - a2, B - b2));
  const reach = 0.012 + (l.level / 100) ** 1.8 * 0.4;
  return 1 - smooth(reach * 0.75, reach * 1.25, near);
}

const WHITE = '#ffffff';
/** 圖案、文字：放在哪裡 */
export const markShapes = (l: FoilLayer): Shape[] =>
  l.scope === 'mark'
    ? [
        {
          type: 'group',
          x: l.x,
          y: l.y,
          rotate: l.rotate,
          items: [emblem(l.mark, 0, 0, l.span, { fill: WHITE })],
        },
      ]
    : l.scope === 'word' && l.word.trim()
      ? [
          {
            type: 'group',
            x: l.x,
            y: l.y,
            rotate: l.rotate,
            items: [
              text(l.word.trim(), 0, 0, wordSize(l), {
                anchor: 'middle',
                weight: 900,
                fill: WHITE,
                family: PICTURE_SERIF,
              }),
            ],
          },
        ]
      : [];
/** 字大概排成 span 這麼寬 */
export const wordSize = (l: Pick<FoilLayer, 'word' | 'span'>): number => {
  const wide = [...l.word.trim()].reduce(
    (s, c) => s + ((c.codePointAt(0) ?? 0) > 0x2e7f ? 1 : 0.68),
    0,
  );
  return Math.min(400, l.span / Math.max(1, wide));
};
function mapAlpha(d: CardDoc, map: Bitmap | null): Uint8ClampedArray {
  const out = new Uint8ClampedArray(PIXELS);
  if (!map) return out;
  const c = makeCanvas(CARD_W, CARD_H);
  const g = ctxOf(c, true);
  /* 和卡片的圖一樣比例：跟著圖放；不然鋪滿整張卡 */
  const like = d.image && Math.abs(d.image.width / d.image.height / (map.width / map.height) - 1);
  const k = Math.max(CARD_W / map.width, CARD_H / map.height);
  const box =
    like !== null && like < 0.02
      ? imageBox(d, map)
      : {
          x: (CARD_W - map.width * k) / 2,
          y: (CARD_H - map.height * k) / 2,
          w: map.width * k,
          h: map.height * k,
        };
  g.drawImage(map.source, box.x, box.y, box.w, box.h);
  const data = pixels(c);
  for (let i = 0; i < PIXELS; i++) {
    const o = i * 4;
    out[i] =
      ((0.299 * data[o]! + 0.587 * data[o + 1]! + 0.114 * data[o + 2]!) * data[o + 3]!) / 255;
  }
  return out;
}
function paintStroke(g: Ctx, s: Stroke): void {
  g.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
  g.lineWidth = s.size;
  g.beginPath();
  const p = s.points;
  g.moveTo(p[0]!, p[1]!);
  if (p.length === 2) g.lineTo(p[0]! + 0.01, p[1]!);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
  g.stroke();
}
/** 說明文字的地方淡一點，字才看得清楚 */
const QUIET: readonly FoilLayer['scope'][] = ['all', 'frame'];

/** 這一層的範圍（灰階放在 alpha，顏色是白的） */
export function regionOf(d: CardDoc, l: FoilLayer, at: Ground, map: Bitmap | null): Sheet {
  const c = makeCanvas(CARD_W, CARD_H);
  const g = ctxOf(c, true);
  if (!g) return c;
  const fill = (value: (i: number) => number) => {
    const img = g.createImageData(CARD_W, CARD_H);
    const px = new Uint32Array(img.data.buffer);
    for (let i = 0; i < PIXELS; i++) {
      const v = Math.round(Math.min(255, Math.max(0, value(i))));
      px[i] = (((l.invert ? 255 - v : v) << 24) | 0xffffff) >>> 0;
    }
    g.putImageData(img, 0, 0);
  };
  switch (l.scope) {
    case 'all':
      fill(() => 255);
      break;
    case 'art':
    case 'person': {
      const a = at[l.scope]();
      fill((i) => a[i]!);
      break;
    }
    case 'frame': {
      const a = at.art();
      fill((i) => 255 - a[i]!);
      break;
    }
    case 'backdrop': {
      const [a, p] = [at.art(), at.person()];
      fill((i) => a[i]! - p[i]!);
      break;
    }
    case 'light':
    case 'dark':
    case 'color': {
      const data = at.color();
      const inside = l.within === 'all' ? null : at[l.within]();
      const tones = l.picks.map((p) => toneOf(...hexRgb(p)));
      fill((i) => {
        const o = i * 4;
        const room = inside ? inside[i]! : 255;
        return room && room * pickOf(l, tones, data[o]!, data[o + 1]!, data[o + 2]!);
      });
      break;
    }
    case 'mark':
    case 'word':
      if (l.invert) fill(() => 0);
      g.globalCompositeOperation = l.invert ? 'destination-out' : 'source-over';
      drawPicture(g, { width: CARD_W, height: CARD_H, items: markShapes(l) });
      g.globalCompositeOperation = 'source-over';
      break;
    case 'map': {
      const a = mapAlpha(d, map);
      if (map) fill((i) => a[i]!);
      break;
    }
    case 'paint':
      if (l.invert) fill(() => 0);
      break;
  }
  if (d.text && QUIET.includes(l.scope)) {
    g.globalCompositeOperation = 'destination-out';
    const fade = g.createLinearGradient(0, 640, 0, 730);
    fade.addColorStop(0, '#00000000');
    fade.addColorStop(1, '#00000099');
    g.fillStyle = fade;
    g.fillRect(46, 640, CARD_W - 92, CARD_H - 690);
    g.globalCompositeOperation = 'source-over';
  }
  g.save();
  g.strokeStyle = WHITE;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const s of l.strokes) paintStroke(g, s);
  g.restore();
  if (l.soft) blurCanvas(c, (l.soft / 100) * 30);
  return c;
}
