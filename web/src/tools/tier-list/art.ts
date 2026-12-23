import { type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { fitSize, lightness, rect, text } from '@/core/vector/kit';
import { type Item, inTier, type TierDoc } from './model';

export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
export const on = (c: string): string => (lightness(c) > 0.55 ? '#1f2024' : '#ffffff');

/** 一格：圖片裁成正方形，或是一塊底色加字 */
export function tile(
  item: Item,
  x: number,
  y: number,
  s: number,
  captions: boolean,
  images: Images,
): Shape[] {
  const bitmap = item.image ? images.get(item.image.id) : undefined;
  const name = item.text.trim();
  if (bitmap) {
    const k = Math.min(bitmap.width, bitmap.height);
    const bar = captions && name ? Math.round(s * 0.24) : 0;
    return [
      {
        type: 'image',
        source: bitmap,
        x,
        y,
        w: s,
        h: s,
        crop: { x: (bitmap.width - k) / 2, y: (bitmap.height - k) * 0.2, w: k, h: k },
      },
      ...(bar
        ? [
            rect(x, y + s - bar, s, bar, { fill: '#000000', opacity: 0.66 }),
            text(name, x + s / 2, y + s - bar / 2, fitSize(name, bar * 0.66, s - 8), {
              anchor: 'middle' as const,
              fill: '#ffffff',
              weight: 600,
            }),
          ]
        : []),
    ];
  }
  /* 字：放得下的最大的大小，最多四行 */
  let size = Math.round(s * 0.3);
  let lines = wrapEstimated(name || '？', size, s - 12);
  while (size > 9 && (lines.length > 4 || lines.length * size * 1.22 > s - 10)) {
    size--;
    lines = wrapEstimated(name || '？', size, s - 12);
  }
  const top = y + s / 2 - ((lines.length - 1) * size * 1.22) / 2;
  return [
    rect(x, y, s, s, { fill: item.color }),
    ...lines.map((t, i) =>
      text(t, x + s / 2, top + i * size * 1.22, size, {
        anchor: 'middle',
        weight: 700,
        fill: on(item.color),
      }),
    ),
  ];
}
export function tierPicture(d: TierDoc, images: Images = new Map()): Picture {
  const s = d.size;
  const label = Math.round(Math.max(110, s * 1.15));
  const most = Math.max(4, ...d.tiers.map((t) => inTier(d, t.id).length));
  const cols = Math.min(10, most);
  const pad = 16;
  const W = pad * 2 + label + cols * s + 8;
  const bg = d.dark ? '#17181b' : '#f4f2ec';
  const cell = d.dark ? '#25272c' : '#ffffff';
  const ink = d.dark ? '#f1efe8' : '#22242a';
  const items: Shape[] = [];
  let y = pad;
  const title = d.title.trim();
  if (title) {
    items.push(
      text(title, W / 2, y + 24, fitSize(title, 34, W - 40), {
        anchor: 'middle',
        weight: 900,
        fill: ink,
      }),
    );
    y += 62;
  }
  for (const t of d.tiers) {
    const list = inTier(d, t.id);
    const rows = Math.max(1, Math.ceil(list.length / cols));
    const h = rows * s + 8;
    items.push(
      rect(pad, y, W - pad * 2, h, { fill: cell }),
      rect(pad, y, label, h, { fill: t.color }),
    );
    const name = t.name.trim();
    const lines = [...name].length > 6 ? wrapEstimated(name, 22, label - 14).slice(0, 4) : [name];
    const size = lines.length > 1 ? 22 : fitSize(name, Math.min(52, s * 0.5), label - 18);
    lines.forEach((n, i) => {
      items.push(
        text(n, pad + label / 2, y + h / 2 + (i - (lines.length - 1) / 2) * size * 1.25, size, {
          anchor: 'middle',
          weight: 900,
          fill: on(t.color),
        }),
      );
    });
    list.forEach((it, i) => {
      items.push(
        ...tile(
          it,
          pad + label + 4 + (i % cols) * s + 1,
          y + 4 + Math.floor(i / cols) * s + 1,
          s - 2,
          d.captions,
          images,
        ),
      );
    });
    y += h + 6;
  }
  const footer = d.footer.trim();
  if (footer) {
    items.push(
      text(footer, W - pad, y + 16, fitSize(footer, 17, W - pad * 2), {
        anchor: 'end',
        fill: ink,
        opacity: 0.7,
      }),
    );
    y += 32;
  }
  return { width: W, height: y + pad - 6, background: bg, items };
}
