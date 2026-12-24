/** 星系圖卡：從恆星往外一字排開，寫名字與重點。圖由引擎一顆一顆拍，其餘是向量。 */
import { estimateTextWidth, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import {
  alpha,
  createRandom,
  fitSize,
  line,
  mix,
  path,
  polygon,
  rect,
  text,
} from '@/core/vector/kit';
import { type About, aboutAll } from './about';
import type { SkyEngine } from './engine';
import type { SystemDoc } from './model';
import type { SkyBody, SkySystem } from './sky';
import { S } from './strings';

export type Portraits = Map<string, { image: HTMLCanvasElement; reach: number }>;
export const CARD_W = 1920;
export const CARD_H = 1080;

export const reachOf = (b: SkyBody): number =>
  b.type === 'star'
    ? b.star?.kind === 'hole'
      ? 6.4
      : b.star?.kind === 'pulsar'
        ? 9
        : 1.7
    : b.ring
      ? Math.max(1.12, b.ring.outer * 1.03)
      : 1.1;

/** 行星在圖卡上的半徑（還沒塞進自己的格子）：地球 1 → 40，照平方根縮小差距 */
const cardRadius = (b: SkyBody) => Math.min(128, 40 * Math.max(0.3, b.re) ** 0.42);
/** 每一顆拍一張透明的圖；look 沒變就用上次的 */
const shots = new Map<string, { key: string; image: HTMLCanvasElement; reach: number }>();
export function portraits(e: SkyEngine, sys: SkySystem): Portraits {
  const out: Portraits = new Map();
  const sun = sys.bodies.find((b) => b.type === 'star')?.star;
  for (const b of sys.bodies) {
    if (b.type === 'belt' || b.type === 'comet') continue;
    const key = JSON.stringify([b.re, b.look, b.ring, b.star, b.tilt, b.type === 'star' ? 0 : sun]);
    let had = shots.get(b.id);
    if (had?.key !== key) {
      /* 只拍圖卡放大兩倍時需要的大小：小衛星拍大張，沒有顯示卡的電腦要等很久 */
      const moon = sys.bodies.some((x) => x.id === b.parent && x.type === 'world');
      const reach = reachOf(b);
      const size = b.type === 'star' ? 700 : Math.round(4.4 * reach * (moon ? 20 : cardRadius(b)));
      const image = document.createElement('canvas');
      image.width = size;
      image.height = size;
      const ctx = image.getContext('2d');
      if (!ctx) continue;
      e.portrait(ctx, size, b.id, { sun: -40, pitch: 10, turn: 40, reach, clock: 2 });
      had = { key, image, reach };
      shots.set(b.id, had);
    }
    out.set(b.id, had);
  }
  for (const id of shots.keys()) if (!out.has(id)) shots.delete(id);
  return out;
}

export interface CardInput {
  doc: SystemDoc;
  shots: Portraits;
  forPlayers: boolean;
  family: string;
}
export function cardPicture({ doc, shots: pics, forPlayers, family }: CardInput): Picture {
  const { sys, list } = aboutAll(doc, forPlayers);
  const W = CARD_W;
  const H = CARD_H;
  const accent = doc.play.accent;
  const deep = '#070912';
  const soft = '#9fb0d2';
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: deep }),
    rect(0, 0, W, H, {
      fill: {
        kind: 'radial',
        x: 0,
        y: H * 0.52,
        r: W * 0.8,
        stops: [
          [0, alpha(mix(accent, '#ffffff', 0.1), 0.42)],
          [0.5, alpha(accent, 0.13)],
          [1, alpha(accent, 0)],
        ],
      },
    }),
  ];
  const r = createRandom(doc.backdrop.seed);
  for (let i = 0; i < doc.backdrop.stars * 4; i++) {
    const k = r.next() ** 4;
    const x = r.next() * W;
    const y = r.next() * H;
    /* 寫字的地方不放星星，才不會看成標點 */
    if ((y > 560 && y < 800) || (y < 190 && x < 1300)) continue;
    items.push({
      type: 'circle',
      x,
      y,
      r: 0.6 + k * 1.7,
      fill: alpha('#dfe8ff', 0.25 + k * 0.6),
    });
  }
  const say = (t: string, x: number, y: number, size: number, v: object): Shape =>
    text(t, x, y, size, { family, ...v } as Parameters<typeof text>[4]);
  const image = (id: string, x: number, y: number, radius: number): Shape[] => {
    const p = pics.get(id);
    if (!p) return [];
    const s = radius * p.reach;
    return [{ type: 'image', source: p.image, x: x - s, y: y - s, w: s * 2, h: s * 2 }];
  };

  const title = doc.title.trim() || S.name;
  const midY = 445;
  const stars = list.filter((a) => a.type === 'star');
  const tops = list.filter((a) => a.type !== 'star' && !a.host);
  const left = 250 + (stars.length - 1) * 95;
  const right = W - 60;
  const step = (right - left) / Math.max(1, tops.length);
  const sizeOf = (b: SkyBody) => Math.min(step * 0.44, cardRadius(b));

  /* 軌道的弧線：圓心在最左邊的恆星 */
  for (const [i, a] of tops.entries()) {
    const x = left + step * (i + 0.5);
    const high = 245;
    const low = 112;
    const bend = (y: number) => (y * y) / (1.6 * (x + 260));
    items.push(
      path(
        polygon(
          Array.from({ length: 25 }, (_, k) => {
            const y = -high + ((high + low) * k) / 24;
            return [x - bend(y), midY + y];
          }),
          false,
        ),
        {
          stroke:
            a.type === 'belt'
              ? alpha('#c8b69a', 0.07)
              : alpha(a.mild ? '#8fe0b0' : '#9db4ea', a.mild ? 0.6 : 0.26),
          width: a.type === 'belt' ? 30 : 1.8,
          dash: a.type === 'comet' ? [8, 8] : undefined,
        },
      ),
    );
    if (a.type === 'belt') {
      const q = createRandom(i * 7 + 3);
      for (let k = 0; k < 170; k++) {
        const y = -high + q.next() * (high + low);
        items.push({
          type: 'circle',
          x: x - bend(y) + (q.next() + q.next() - 1) * 26,
          y: midY + y,
          r: 0.8 + q.next() ** 3 * 4,
          fill: mix('#6f665c', '#d6c8b2', q.next()),
        });
      }
    }
  }

  /* 恆星：一半在畫面外；有伴星時往右疊 */
  for (const [i, a] of stars.entries()) {
    const b = sys.bodies.find((x) => x.id === a.id) as SkyBody;
    const hole = b.star?.kind === 'hole';
    const big = i === 0 ? (hole ? 46 : b.star?.kind === 'pulsar' ? 30 : 205) : hole ? 26 : 62;
    const x = i === 0 ? (hole ? 118 : b.star?.kind === 'pulsar' ? 130 : -20) : 215 + (i - 1) * 110;
    const y = i === 0 ? midY : midY + (i % 2 ? -150 : 150);
    items.push(...image(a.id, x, y, big));
    const nx = i === 0 ? 40 : x;
    items.push(
      say(a.name, nx, i === 0 ? midY + 262 : y + 92, i === 0 ? 36 : 26, {
        fill: '#ffe9c2',
        weight: 700,
        anchor: i === 0 ? 'start' : 'middle',
      }),
    );
    if (i === 0) items.push(say(a.sub, 40, midY + 304, 23, { fill: soft }));
  }

  /* 行星 */
  const small = step < 128;
  for (const [i, a] of tops.entries()) {
    const b = sys.bodies.find((x) => x.id === a.id) as SkyBody;
    const x = left + step * (i + 0.5);
    const y = midY;
    const rad = a.type === 'world' ? sizeOf(b) : 12;
    if (a.type === 'comet') {
      items.push(
        path(`M${x - 6} ${y + 5}L${x + 62} ${y - 52}L${x + 7} ${y - 3}Z`, {
          fill: alpha('#9fd8ff', 0.45),
        }),
        { type: 'circle', x, y, r: 7, fill: '#eaf6ff' },
      );
    } else if (a.type === 'world') items.push(...image(a.id, x, y, rad));
    const wide = step - 12;
    const nameSize = fitSize(a.name, small ? 28 : 34, wide, 13);
    const ty = midY + 150;
    items.push(
      say(a.name, x, ty, nameSize, {
        fill: a.mild ? '#b9f5cf' : '#ffffff',
        weight: 700,
        anchor: 'middle',
      }),
    );
    const pick = (k: string) => a.facts.find((f) => f.k === k)?.v ?? '';
    const short = [
      a.sub.replace(/^行星，/, ''),
      pick('離恆星').replace('天文單位', 'AU'),
      pick('一年').split(/[（，]/)[0] ||
        pick('多久回來').split('（')[0] ||
        pick('一圈').split('（')[0],
      a.heat === null ? '' : `${Math.round(a.heat)} °C`,
    ];
    const label = ['', '', a.type === 'world' ? '一年 ' : '一圈 ', ''];
    for (const [k, v] of short.entries())
      if (v) {
        const t = `${label[k]}${v}`;
        items.push(
          say(t, x, ty + 40 + k * 31, fitSize(t, small ? 19 : 23, wide, 9), {
            fill: soft,
            anchor: 'middle',
          }),
        );
      }
    /* 衛星 */
    const moons = list.filter((m) => m.host === a.id);
    const my = ty + 206;
    const show = moons.slice(0, 8);
    const per = step > 230 ? 2 : 1;
    if (show.length)
      items.push(line(x, ty + 158, x, my - 30, { stroke: alpha(soft, 0.35), width: 1.4 }));
    for (const [k, m] of show.entries()) {
      const col = per === 1 ? 0 : (k % 2) - 0.5;
      const last = per === 2 && show.length % 2 && k === show.length - 1;
      const mx = x + (last ? 0 : col) * (wide * 0.5);
      const row = Math.floor(k / per);
      const gap = Math.min(72, (H - 40 - my) / Math.ceil(show.length / per));
      const yy = my + row * gap;
      const mb = sys.bodies.find((q) => q.id === m.id) as SkyBody;
      const mr = Math.min(gap * 0.36, 11 + 18 * Math.min(1, mb.re) ** 0.5);
      const slot = wide / per;
      const t = m.name;
      const fs = fitSize(t, 21, slot - mr * 2 - 12, 8);
      const full = mr * 2 + 8 + estimateTextWidth(t, fs);
      items.push(...image(m.id, mx - full / 2 + mr, yy, mr));
      items.push(say(t, mx - full / 2 + mr * 2 + 8, yy, fs, { fill: '#cfd9ee' }));
    }
  }

  /* 標題放最後，不會被弧線蓋住 */
  items.push(
    say(title, 60, 84, fitSize(title, 62, 1200), { fill: '#ffffff', weight: 700 }),
    ...wrapEstimated(doc.intro.trim(), 25, 1250)
      .slice(0, 2)
      .map((l, i) => say(l, 62, 146 + i * 38, 25, { fill: '#cfd9ee' })),
  );
  if (tops.some((a) => a.mild)) {
    items.push(
      line(right - 330, 84, right - 290, 84, { stroke: '#8fe0b0', width: 3 }),
      say('適合生命的距離', right - 278, 84, 22, { fill: soft }),
    );
  }
  return { width: W, height: H, items };
}
export type { About };
