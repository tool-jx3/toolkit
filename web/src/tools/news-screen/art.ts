import {
  estimateTextWidth,
  type Paint,
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
} from '@/core/vector';
import {
  circle,
  createRandom,
  fitSize,
  lightness,
  linear,
  mix,
  path,
  rect,
  text,
} from '@/core/vector/kit';
import type { NewsDoc } from './model';
import { H, sceneShapes, W } from './scenes';

export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
const on = (c: string) => (lightness(c) > 0.6 ? '#16181d' : '#ffffff');

/** 每種樣式的跑馬燈在哪裡 */
const BAR = {
  modern: { y: 668, h: 52, x: 0, size: 27, sep: '　■　' },
  nineties: { y: 664, h: 56, x: 0, size: 29, sep: '　◆　' },
  mono: { y: 656, h: 64, x: 0, size: 30, sep: '　．　' },
} as const;
export const tickerText = (d: NewsDoc): string => {
  const rows = d.ticker
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean);
  return rows.length ? rows.map((r) => r + BAR[d.style].sep).join('') : '';
};
export const clipLength = (d: NewsDoc): number => (tickerText(d) ? d.loop : 4);

function still(d: NewsDoc, images: Images): Shape[] {
  const img = d.image ? images.get(d.image.id) : undefined;
  if (!img) return sceneShapes(d.scene, 1);
  const k = Math.max(W / img.width, H / img.height);
  const [cw, ch] = [W / k, H / k];
  return [
    {
      type: 'image',
      source: img,
      x: 0,
      y: 0,
      w: W,
      h: H,
      crop: { x: (img.width - cw) / 2, y: (img.height - ch) / 2, w: cw, h: ch },
    },
  ];
}
const label = (
  t: string,
  x: number,
  y: number,
  size: number,
  max: number,
  p: Partial<Paint> & {
    weight?: number;
    anchor?: 'start' | 'middle' | 'end';
    family?: string;
  } = {},
): Shape =>
  text(t, x, y, fitSize(t, size, max), { fill: '#ffffff', weight: 700, ...(p as object) });

/** 不會動的部分：背景、字卡、台標（跑馬燈的底也在這裡） */
export function newsBase(d: NewsDoc, images: Images): Picture {
  const items: Shape[] = [...still(d, images)];
  const a = d.accent;
  const [head, sub, tag, place, time, channel] = [
    d.headline,
    d.sub,
    d.tag,
    d.place,
    d.time,
    d.channel,
  ].map((v) => v.trim()) as [string, string, string, string, string, string];
  const bar = BAR[d.style];
  const run = !!tickerText(d);
  /* 沒有跑馬燈時字卡往下移 */
  const dy = run ? 0 : bar.h - 8;
  if (d.style === 'modern') {
    items.push(
      rect(0, 380, W, 340, {
        fill: linear(0, 380, 0, 720, [0, 'rgba(6,10,20,0)'], [1, 'rgba(6,10,20,0.75)']),
      }),
    );
    const y = 500 + dy;
    if (tag) {
      const w = estimateTextWidth(tag, 32) + 50;
      items.push(
        path(`M60 ${y - 48}H${60 + w}L${60 + w - 14} ${y}H60Z`, { fill: a }),
        label(tag, 60 + (w - 12) / 2, y - 23, 32, w, {
          anchor: 'middle',
          fill: on(a),
          weight: 900,
        }),
      );
    }
    items.push(
      rect(60, y, 1160, 92, { fill: linear(60, 0, 1220, 0, [0, '#ffffff'], [1, '#e6eaf0']) }),
      rect(60, y, 12, 92, { fill: a }),
      label(head, 96, y + 48, 54, 1100, { fill: '#12161f', weight: 900 }),
    );
    if (sub)
      items.push(
        rect(60, y + 92, 1160, 54, { fill: '#142340' }),
        label(sub, 96, y + 120, 29, 1100, {}),
      );
    if (channel) {
      const w = Math.min(330, estimateTextWidth(channel, 32) + 48);
      items.push(
        rect(W - 60 - w, 40, w, 54, { fill: a, radius: 4 }),
        label(channel, W - 60 - w / 2, 68, 32, w - 32, {
          anchor: 'middle',
          fill: on(a),
          weight: 900,
        }),
      );
    }
    if (place || time) {
      const t = [place, time].filter(Boolean).join('　');
      const x = d.live ? 208 : 60;
      const w = Math.min(560, estimateTextWidth(t, 27) + 40);
      items.push(
        rect(x, 40, w, 48, { fill: 'rgba(10,16,30,0.82)' }),
        label(t, x + 20, 65, 27, w - 36),
      );
    }
    if (d.live)
      items.push(
        rect(60, 40, 148, 48, { fill: a }),
        label('直播', 150, 65, 28, 80, { anchor: 'middle', fill: on(a), weight: 900 }),
      );
    if (run)
      items.push(rect(0, bar.y, W, bar.h, { fill: '#0b1222' }), rect(0, bar.y, W, 3, { fill: a }));
  } else if (d.style === 'nineties') {
    const y = 508 + dy;
    const blue = (x0: number, x1: number) =>
      linear(x0, 0, x1, 0, [0, mix(a, '#000000', 0.35)], [0.5, a], [1, mix(a, '#000000', 0.45)]);
    const bevel = (x: number, yy: number, w: number, h: number, fill: Paint['fill']): Shape[] => [
      rect(x + 7, yy + 8, w, h, { fill: 'rgba(0,0,0,0.5)' }),
      rect(x, yy, w, h, { fill }),
      path(`M${x} ${yy + h}V${yy}H${x + w}l-5 5H${x + 5}V${yy + h - 5}Z`, {
        fill: 'rgba(255,255,255,0.55)',
      }),
      path(`M${x + w} ${yy}V${yy + h}H${x}l5 -5H${x + w - 5}V${yy + 5}Z`, {
        fill: 'rgba(0,0,0,0.45)',
      }),
    ];
    const shade = (
      t: string,
      x: number,
      yy: number,
      size: number,
      max: number,
      fill: string,
      anchor: 'start' | 'middle' = 'start',
    ): Shape[] => [
      label(t, x + 3, yy + 3, size, max, { fill: '#000000', weight: 900, anchor }),
      label(t, x, yy, size, max, { fill, weight: 900, anchor }),
    ];
    items.push(
      ...bevel(46, y, 1188, 88, blue(46, 1234)),
      ...shade(head, 76, y + 46, 52, 1130, '#ffffff'),
    );
    if (sub)
      items.push(
        ...bevel(46, y + 92, 1188, 50, linear(46, 0, 1234, 0, [0, '#e9e2c8'], [1, '#b9b08c'])),
        label(sub, 76, y + 119, 29, 1130, { fill: '#1b1a24' }),
      );
    if (tag) {
      const w = estimateTextWidth(tag, 36) + 56;
      items.push(
        ...bevel(46, y - 62, w, 58, linear(0, y - 62, 0, y, [0, '#ffe06a'], [1, '#d89a10'])),
        label(tag, 46 + w / 2, y - 32, 36, w - 20, {
          anchor: 'middle',
          fill: '#7a0d0d',
          weight: 900,
        }),
      );
    }
    if (channel)
      items.push(
        ...shade(channel, W - 160, 72, 42, 230, '#fff2b8', 'middle'),
        rect(W - 270, 102, 220, 5, { fill: '#ffd84a' }),
      );
    if (d.live) items.push(...shade('LIVE', 116, 68, 40, 110, '#ff4a3d', 'middle'));
    if (place) items.push(...shade(place, d.live ? 196 : 60, 68, 36, 460, '#ffffff'));
    if (time) items.push(...shade(time, d.live ? 196 : 60, 116, 36, 300, '#ffe06a'));
    if (run)
      items.push(
        rect(0, bar.y, W, bar.h, {
          fill: linear(0, bar.y, 0, H, [0, '#2a2f7a'], [0.5, '#141a56'], [1, '#080b2e']),
        }),
        rect(0, bar.y, W, 3, { fill: '#ffd84a' }),
      );
  } else {
    const y = 520 + dy;
    items.push(
      rect(0, y - 26, W, H - y + 26, {
        fill: linear(0, y - 26, 0, y + 40, [0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.82)']),
      }),
    );
    const big = [tag && `【${tag}】`, head].filter(Boolean).join('');
    items.push(
      label(big, W / 2, y + 36, 56, 1160, {
        anchor: 'middle',
        fill: '#f2f2f2',
        weight: 900,
        family: PICTURE_SERIF,
      }),
      ...(sub
        ? [
            label(sub, W / 2, y + 96, 32, 1140, {
              anchor: 'middle',
              fill: '#d8d8d8',
              family: PICTURE_SERIF,
            }),
          ]
        : []),
    );
    if (channel)
      items.push(
        label(channel, 90, 84, 38, 300, { fill: '#efefef', weight: 900, family: PICTURE_SERIF }),
      );
    const t = [d.live ? '現場轉播' : '', place, time].filter(Boolean).join('　');
    if (t)
      items.push(
        label(t, W - 90, 84, 30, 700, { anchor: 'end', fill: '#efefef', family: PICTURE_SERIF }),
      );
  }
  return { width: W, height: H, background: '#000000', items };
}

/** 某個時間的畫面。base 是先畫好的不動的部分 */
export function newsFrame(
  d: NewsDoc,
  images: Images,
  t: number,
  base: CanvasImageSource | null,
): Picture {
  const items: Shape[] = base
    ? [{ type: 'image', source: base, x: 0, y: 0, w: W, h: H }]
    : [...newsBase(d, images).items];
  const bar = BAR[d.style];
  const all = tickerText(d);
  const len = clipLength(d);
  if (all) {
    const w = Math.max(200, estimateTextWidth(all, bar.size) * 1.02);
    const off = ((t % len) / len) * w;
    const run: Shape[] = [];
    for (let x = -off; x < W; x += w)
      run.push(
        text(all, x, bar.y + bar.h / 2 + 2, bar.size, {
          fill: d.style === 'mono' ? '#f2f2f2' : '#ffffff',
          weight: 700,
          family: d.style === 'mono' ? PICTURE_SERIF : PICTURE_FONT,
        }),
      );
    items.push({ type: 'group', clip: `M0 ${bar.y}H${W}V${H}H0Z`, items: run });
  }
  const blink = Math.floor(t * 2) % 2 === 0;
  if (d.live && d.style === 'modern')
    items.push(circle(92, 64, 9, { fill: on(d.accent), opacity: blink ? 1 : 0.25 }));
  if (d.live && d.style === 'nineties')
    items.push(circle(48, 68, 11, { fill: '#ff3b30', opacity: blink ? 1 : 0.2 }));
  return { width: W, height: H, background: '#000000', items };
}

/** 年代的質感：黑白、掃描線、雜訊（每一格不同，首尾一樣接得起來） */
export function newsFinish(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  d: NewsDoc,
  t: number,
  k: number,
): void {
  ctx.save();
  if (d.style === 'mono') {
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  if (d.style !== 'modern') {
    ctx.fillStyle = d.style === 'mono' ? 'rgba(0,0,0,0.24)' : 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    for (let y = 0; y < H; y += 4) ctx.rect(0, y, W, 1.6);
    ctx.fill();
  }
  const noise = d.noise / 100 + (d.style === 'mono' ? 0.12 : 0);
  if (noise > 0) {
    const r = createRandom(`static-${d.seed}-${Math.floor(t * 12)}`);
    for (const c of ['rgba(255,255,255,0.4)', 'rgba(0,0,0,0.4)']) {
      ctx.fillStyle = c;
      ctx.beginPath();
      for (let i = 0; i < 900 * noise; i++)
        ctx.rect(r.range(0, W), r.range(0, H), r.range(2, 16), 2);
      ctx.fill();
    }
    /* 畫面撕裂：幾條橫帶往旁邊歪 */
    const n = d.noise > 25 ? Math.round((d.noise / 100) * 7) : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < n; i++) {
      const y = Math.floor(r.range(0, H - 60) * k);
      const h = Math.floor(r.range(4, 44) * k);
      const dx = Math.round(r.signed() * 90 * (d.noise / 100) * k);
      ctx.drawImage(ctx.canvas, 0, y, Math.floor(W * k), h, dx, y, Math.floor(W * k), h);
    }
  }
  ctx.restore();
}
