/**
 * 「藏起來的東西」（2026-12-23，立體視謎圖、疊圖密碼共用）：一段字、一個紋樣或一張圖，變成一格一格的明暗，
 * 再由工具藏進雜點裡。欄位用 `@/ui/SecretFields`。
 */
import { asOneOf, asRecord, asText } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId, emblem } from './emblems';
import { drawPicture, estimateTextWidth, type Picture, type Shape } from './index';
import { text } from './kit';

export const SECRET_KINDS = ['text', 'emblem', 'image'] as const;
export interface Secret {
  kind: (typeof SECRET_KINDS)[number];
  /** 最多三行 */
  text: string;
  emblem: EmblemId;
}
export const normalizeSecret = (raw: unknown, f: Secret): Secret => {
  const s = asRecord(raw);
  return {
    kind: asOneOf(s.kind, SECRET_KINDS, f.kind),
    text: asText(s.text, f.text, 40),
    emblem: asOneOf(s.emblem, EMBLEM_IDS, f.emblem),
  };
};
export const secretLines = (s: Secret): string[] =>
  s.text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 3);

/** 白底黑圖；四周留 margin（佔短邊的比例） */
export function secretPicture(
  s: Secret,
  width: number,
  height: number,
  image?: CanvasImageSource & { width: number; height: number },
  margin = 0.12,
): Picture {
  const m = Math.min(width, height) * margin;
  const [w, h] = [width - m * 2, height - m * 2];
  const items: Shape[] = [];
  if (s.kind === 'image' && image) {
    const k = Math.min(w / image.width, h / image.height);
    const [iw, ih] = [image.width * k, image.height * k];
    items.push({
      type: 'image',
      source: image,
      x: (width - iw) / 2,
      y: (height - ih) / 2,
      w: iw,
      h: ih,
    });
  } else if (s.kind === 'emblem') {
    items.push(
      emblem(s.emblem, width / 2, height / 2, Math.min(w, h), {
        fill: '#000000',
        line: '#ffffff',
        lineWidth: 3,
      }),
    );
  } else if (s.kind === 'text') {
    const lines = secretLines(s);
    const widest = Math.max(1, ...lines.map((l) => estimateTextWidth(l, 1)));
    const size = Math.min(w / widest, h / Math.max(1, lines.length) / 1.12);
    lines.forEach((l, i) => {
      items.push(
        text(l, width / 2, height / 2 + (i - (lines.length - 1) / 2) * size * 1.12, size, {
          anchor: 'middle',
          weight: 900,
          fill: '#000000',
        }),
      );
    });
  }
  return { width, height, background: '#ffffff', items };
}

/** 畫成 width × height 格的深淺：0＝白、1＝黑（只在瀏覽器） */
export function pictureDark(pic: Picture): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = pic.width;
  canvas.height = pic.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const out = new Float32Array(pic.width * pic.height);
  if (!ctx) return out;
  drawPicture(ctx, pic);
  const px = ctx.getImageData(0, 0, pic.width, pic.height).data;
  for (let i = 0; i < out.length; i++)
    out[i] =
      1 -
      ((px[i * 4] ?? 0) * 0.299 + (px[i * 4 + 1] ?? 0) * 0.587 + (px[i * 4 + 2] ?? 0) * 0.114) /
        255;
  return out;
}

/** RGBA 的像素 → 可以放進向量圖的畫布（只在瀏覽器） */
export function pixelsCanvas(
  data: Uint8ClampedArray<ArrayBuffer>,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')?.putImageData(new ImageData(data, width, height), 0, 0);
  return canvas;
}
