/**
 * 畫好的人最後過一遍（規格 3.1）：外框線換成那塊顏色自己的深色，每一塊加一層賽璐璐影。
 * 光從左上方來，影子落在右邊與下緣。衣服、頭髮、配件照平常用 `cloth` 畫就好，不用自己加影子。純資料。
 */
import type { Gradient, Shape } from '@/core/vector';
import { shapeBounds } from '@/core/vector/bounds';
import { lightness, mix, num } from '@/core/vector/kit';
import { trace } from '@/core/vector/trace';
import { INK } from './body';

/** 皮膚的影子偏暖 */
export const skinShade = (skin: string): string =>
  mix(skin, lightness(skin) < 0.4 ? '#4a1c22' : '#b0584e', 0.24);
/** 布與頭髮的影子偏藍紫 */
export const shadeOf = (c: string): string =>
  lightness(c) < 0.16
    ? mix(c, '#07050d', 0.42)
    : mix(c, '#35264f', lightness(c) > 0.8 ? 0.17 : 0.22);
/** 外框線：那塊顏色自己的深色 */
export const inkOf = (c: string): string =>
  lightness(c) < 0.2 ? mix(c, '#0b0810', 0.62) : mix(c, '#2a1a2e', 0.76);

const tone = (f: string | Gradient, by: (c: string) => string): string | Gradient =>
  typeof f === 'string' ? by(f) : { ...f, stops: f.stops.map(([t, c]) => [t, by(c)] as const) };
const plain = (f: string | Gradient): string =>
  typeof f === 'string' ? f : (f.stops[0]?.[1] ?? INK);

type Filled = Extract<Shape, { type: 'path' }>;
/** 影子有多寬：小東西窄、大東西寬，太小的不畫 */
function depth(s: Filled): number {
  const b = shapeBounds([s]);
  if (!b) return 0;
  const small = Math.min(b.w, b.h);
  return small < 15 ? 0 : Math.min(7.5, 1.4 + small * 0.075);
}

/** `flip` 是現在畫在左右相反的群組裡，影子要轉回來 */
export function cel(items: readonly Shape[], skin: string, flip = 1): Shape[] {
  const by = (c: string) => (c === skin ? skinShade(skin) : shadeOf(c));
  return items.flatMap((s, i): Shape[] => {
    if (s.type === 'group') return [{ ...s, items: cel(s.items, skin, s.mirror ? -flip : flip) }];
    if (s.type !== 'path' || s.stroke !== INK) return [s];
    if (!s.fill) {
      /* 有花紋的布：填色、花紋、描邊是分開的三個 */
      const before = items[i - 1];
      const base = items[i - 2];
      if (before?.type !== 'group' || before.clip !== s.d || base?.type !== 'path' || !base.fill)
        return [s];
      const d = depth(s);
      return [
        ...(d
          ? [
              {
                type: 'group' as const,
                clip: s.d,
                items: [rim(s, d, flip, tone(base.fill, by))],
              },
            ]
          : []),
        { ...s, stroke: inkOf(plain(base.fill)) },
      ];
    }
    /* 轉到側面的衣服：面和線是分開的，面的線寬是 0（或 -1：右邊是接縫，只有下緣有影子），只加影子 */
    const bare = s.width !== undefined && s.width <= 0;
    const line = bare ? null : { ...s, stroke: inkOf(plain(s.fill)) };
    const d = depth(s);
    if (!d || s.opacity !== undefined) return [line ?? { ...s, stroke: undefined }];
    return [
      { ...s, stroke: undefined, fill: tone(s.fill, by) },
      {
        type: 'group',
        clip: s.d,
        items: [
          {
            type: 'group',
            x: s.width === -1 ? 0 : -d * flip,
            y: -d * 0.8,
            items: [{ ...s, stroke: undefined, width: undefined }],
          },
        ],
      },
      ...(line ? [{ ...line, fill: undefined }] : []),
    ];
  });
}
/** 花紋上面的影子：貼著右邊與下緣的一條 */
const rim = (s: Filled, d: number, flip: number, fill: string | Gradient): Shape => ({
  type: 'group',
  x: (d / 2) * flip,
  y: d * 0.4,
  opacity: 0.55,
  items: [{ type: 'path', d: s.d, stroke: plain(fill), width: d, join: 'round' }],
});

/* ---------- 落在下面那一層的影子 ---------- */

/** 有外框的面合成一個路徑。每一圈轉成同一個方向，疊在一起才不會挖空 */
function silhouette(items: readonly Shape[], flip = 1): string {
  let d = '';
  for (const s of items) {
    if (s.type === 'group') {
      /* 有位移、旋轉的小東西（扣子、別針）影子看不出來 */
      if (!s.clip && s.x === undefined && s.rotate === undefined && s.scale === undefined)
        d += silhouette(s.items, s.mirror ? -flip : flip);
      continue;
    }
    if (s.type !== 'path' || !s.fill || s.stroke !== INK) continue;
    for (const { pts } of trace(s.d)) {
      let area = 0;
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i]!;
        const [x1, y1] = pts[(i + 1) % pts.length]!;
        area += x0 * y1 - x1 * y0;
      }
      const ring = area * flip < 0 ? [...pts].reverse() : pts;
      if (ring.length > 2)
        d += `M${ring.map(([x, y]) => `${num(Math.round(x * flip * 10) / 10)} ${num(Math.round(y * 10) / 10)}`).join('L')}Z`;
    }
  }
  return d;
}
/** 上面那一層（下襬、袖口、帽簷）在下面那一層落的影子；畫在兩層中間 */
export function castOn(under: readonly Shape[], over: readonly Shape[], drop = 9): Shape[] {
  const clip = silhouette(under);
  const d = silhouette(over);
  return clip && d
    ? [
        {
          type: 'group',
          clip,
          items: [
            {
              type: 'group',
              x: 2,
              y: drop,
              items: [{ type: 'path', d, fill: '#2a1840', opacity: 0.2 }],
            },
          ],
        },
      ]
    : [];
}
