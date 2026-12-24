/** 提示動畫：卡片進場、停著、離場，旁邊撒小圖案 */
import { createRandom } from '@/core/timeline/random';
import type { Picture, Shape } from '@/core/vector';
import { charm } from '@/core/vector/charms';
import { circle, rect } from '@/core/vector/kit';
import type { PictureClip } from '@/ui/PictureMotion';
import { type Images, on, stand, themeFor } from './art';
import { box, mark, outline, say } from './frame';
import type { GoodsDoc, Move } from './model';
import type { Theme } from './themes';

export const ALERT_W = 800;
export const ALERT_H = 600;
const IN = 0.7;
const OUT = 0.5;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const back = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const soft = (t: number) => 1 - (1 - t) ** 3;
const bounce = (t: number): number => {
  const n = 7.5625;
  if (t < 1 / 2.75) return n * t * t;
  if (t < 2 / 2.75) return n * (t - 1.5 / 2.75) ** 2 + 0.75;
  if (t < 2.5 / 2.75) return n * (t - 2.25 / 2.75) ** 2 + 0.9375;
  return n * (t - 2.625 / 2.75) ** 2 + 0.984375;
};
const CARD = { x: 90, y: 330, w: 620, h: 190 };

function card(t: Theme, d: GoodsDoc): Shape[] {
  const { x, y, w, h } = CARD;
  const { head, line } = d.alert.words[d.alert.kind];
  const mid = x + w / 2;
  const chip = 62;
  const items = [
    ...box(t, x, y, w, h, { width: 6 }),
    say(t, head, mid, y + (line ? 76 : h / 2 + 8), 62, {
      role: 'head',
      anchor: 'middle',
      fill: t.main === t.card ? t.text : t.main,
      max: w - 90,
    }),
  ];
  if (line) items.push(say(t, line, mid, y + 142, 36, { anchor: 'middle', max: w - 110 }));
  items.push(
    circle(mid, y, chip / 2 + 5, { fill: t.card }),
    circle(mid, y, chip / 2, { fill: t.main }),
    mark(t, mid, y, 34, on(t.main)),
  );
  return items;
}
/** 0＝還沒出現，1＝到定位 */
function placed(move: Move, items: Shape[], k: number, leaving: boolean): Shape[] {
  const [cx, cy] = [CARD.x + CARD.w / 2, CARD.y + CARD.h / 2];
  const about = (scale: number, more: object = {}): Shape[] =>
    scale <= 0.002
      ? []
      : [
          {
            type: 'group',
            x: cx,
            y: cy,
            scale,
            ...more,
            items: [{ type: 'group', x: -cx, y: -cy, items }],
          },
        ];
  if (k <= 0) return [];
  if (k >= 1) return items;
  switch (move) {
    case 'pop':
      return about(leaving ? soft(k) : back(k));
    case 'slide':
      return [{ type: 'group', x: (leaving ? 1 : -1) * ALERT_W * (1 - soft(k)), items }];
    case 'unroll': {
      const w = (CARD.w + 80) * soft(k);
      return [{ type: 'group', clip: outline('square', cx - w / 2, 0, w, ALERT_H), items }];
    }
    case 'drop':
      return [
        {
          type: 'group',
          y: leaving ? 320 * (1 - soft(k)) : -(CARD.y + CARD.h + 40) * (1 - bounce(k)),
          items,
        },
      ];
    case 'flip':
      return about(1, { stretch: Math.max(0.01, leaving ? soft(k) : back(k)) });
  }
}
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  turn: number;
  tone: number;
  wait: number;
}
function bits(seed: string): Bit[] {
  const { next: r } = createRandom(seed);
  return Array.from({ length: 34 }, () => {
    const a = -Math.PI * (0.08 + r() * 0.84);
    const v = 260 + r() * 330;
    return {
      x: ALERT_W / 2 + (r() - 0.5) * 420,
      y: CARD.y + 30,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      size: 14 + r() * 26,
      turn: (r() - 0.5) * 500,
      tone: Math.floor(r() * 3),
      wait: r() * 0.25,
    };
  });
}
function scatter(t: Theme, list: readonly Bit[], time: number): Shape[] {
  const colors = [t.main, t.sub, '#ffffff'];
  return list.flatMap((b) => {
    const s = time - b.wait;
    if (s <= 0 || s > 2.2) return [];
    const x = b.x + b.vx * s * 0.8;
    const y = b.y + b.vy * s + 260 * s * s;
    if (y > ALERT_H + 40) return [];
    return [
      {
        type: 'group' as const,
        opacity: clamp((2.2 - s) / 0.6),
        items: [charm(t.charm, x, y, b.size, { fill: colors[b.tone] }, b.turn * s)],
      },
    ];
  });
}

export function alertClip(d: GoodsDoc, images: Images): PictureClip {
  const t = themeFor(d);
  const { seconds, move, burst, image } = d.alert;
  const items = card(t, d);
  const list = bits(`${d.alert.kind}-${d.theme}`);
  const img = image ? images.get(image.id) : undefined;
  return {
    width: ALERT_W,
    height: ALERT_H,
    duration: seconds,
    loop: false,
    frame: (time): Picture => {
      const leaving = time > seconds - OUT;
      const k = leaving ? clamp((seconds - time) / OUT) : clamp(time / IN);
      const out: Shape[] = [];
      if (burst) out.push(...scatter(t, list, time - IN * 0.55));
      if (img) {
        /* 角色從卡片後面冒出來，停著的時候輕輕晃 */
        const p = leaving ? soft(k) : back(clamp((time - 0.25) / 0.6));
        const sway = Math.sin(time * 4) * 4 * clamp(time - 1);
        out.push({
          type: 'group',
          clip: outline('square', 0, 0, ALERT_W, CARD.y + 14),
          items: [
            {
              type: 'group',
              y: (1 - p) * 340 + sway,
              items: [stand(img, { x: 220, y: 20, w: 360, h: CARD.y }, 1)],
            },
          ],
        });
      }
      out.push(...placed(move, items, k, leaving));
      /* 透明的底也要有一塊，存成動圖時大小才固定 */
      out.unshift(rect(0, 0, ALERT_W, ALERT_H, { fill: '#000000', opacity: 0 }));
      return { width: ALERT_W, height: ALERT_H, items: out };
    },
  };
}
