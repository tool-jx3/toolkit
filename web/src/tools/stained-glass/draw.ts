/** 彩繪玻璃：顏色、質感、鉛條、光，和掛在房間裡的樣子 */
import { PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import { emblemShapes } from '@/core/vector/emblems';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  type Pt,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  smooth,
  text,
} from '@/core/vector/kit';
import type { PictureClip } from '@/ui/PictureMotion';
import { boxOf, build, centerOf, type Glass, MARGIN, type Tile } from './geometry';
import type { GlassDoc } from './model';

/** 圖片縮小後的顏色：給位置（0～1）回傳顏色 */
export type Sampler = (x: number, y: number) => string;

const pickFrom = (list: readonly string[], t: number): string => {
  /* 沿著顏色清單走，兩色之間偶爾混一點 */
  const n = list.length;
  const i = Math.max(0, Math.min(n - 1, Math.floor(t * n)));
  return list[i]!;
};
export function tileColors(d: GlassDoc, g: Glass, sample: Sampler | null): string[] {
  const r = createRandom(`tint-${d.seed}-${d.mixSeed}`);
  const { colors } = d;
  const n = colors.length;
  return g.tiles.map((t, i): string => {
    const [a, b, c] = [r.next(), r.next(), r.next()];
    const own = d.paint[String(i)];
    if (own) return own;
    const base = ((): string => {
      if (t.zone === 'border') return d.bandColors[0];
      if (t.zone === 'corner') return d.bandColors[1];
      if (d.layout === 'picture' && sample) {
        const [x, y] = centerOf(t.pts);
        return sample(x / d.width, y / d.height);
      }
      const free = d.flow === 'random';
      switch (t.zone) {
        case 'gem':
          return colors[(n - 1 + (free ? Math.floor(a * n) : 0)) % n]!;
        case 'petal':
          return free
            ? colors[Math.floor(a * n)]!
            : colors[(Math.round(t.tone * 7) + 2 + (d.mixSeed % n)) % n]!;
        case 'sun':
          return mix(colors.at(-1)!, '#ffffff', 0.25);
        case 'sky':
          return pickFrom(
            [...colors].reverse(),
            free ? a : Math.min(0.999, t.tone * 0.9 + 0.1 + (a - 0.5) * 0.12),
          );
        case 'hill':
        case 'water': {
          const k = free ? a : t.tone + (a - 0.5) * 0.3;
          const lo = colors[0]!;
          const hi = colors[Math.min(n - 1, t.zone === 'water' ? 3 : 1)]!;
          return mix(
            mix(hi, lo, Math.max(0, Math.min(1, k))),
            '#05060c',
            t.zone === 'hill' ? 0.35 * t.tone + 0.1 : 0,
          );
        }
        default:
          return free
            ? colors[Math.floor(a * n)]!
            : pickFrom(
                colors,
                Math.min(0.999, Math.max(0, t.tone * 0.86 + (a - 0.5) * 0.36 + 0.02)),
              );
      }
    })();
    const v = (d.vary / 100) * (b - 0.5);
    return mix(base, v > 0 ? '#ffffff' : '#000010', Math.abs(v) * (c * 0.5 + 0.5) * 0.9);
  });
}
/** 手工的鉛條：邊有一點抖 */
function wobbly(pts: readonly Pt[], amount: number, seed: string): string {
  const r = createRandom(seed);
  const out: Pt[] = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    out.push(p);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.floor(len / 26);
    for (let k = 1; k <= n; k++) {
      const u = k / (n + 1);
      out.push([
        p[0] + (q[0] - p[0]) * u + r.range(-amount, amount),
        p[1] + (q[1] - p[1]) * u + r.range(-amount, amount),
      ]);
    }
  });
  return smooth(out, true);
}
interface Cache {
  g: Glass;
  paths: string[];
  colors: string[];
}
/** 破掉的樣子：剩下角落的碎片 */
function shards(t: Tile, seed: string): string[] {
  const r = createRandom(seed);
  const c = centerOf(t.pts);
  const n = t.pts.length;
  return Array.from({ length: Math.min(4, n) }, () => {
    const i = r.int(0, n - 1);
    const [a, b] = [t.pts[i]!, t.pts[(i + 1) % n]!];
    const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const k = r.range(0.25, 0.6);
    return polygon([a, b, [m[0] + (c[0] - m[0]) * k, m[1] + (c[1] - m[1]) * k]]);
  });
}
function prepare(d: GlassDoc, sample: Sampler | null): Cache {
  const g = build(d);
  const paths = g.tiles.map((t, i) =>
    d.lead === 'wavy' ? wobbly(t.pts, g.unit * 0.0035, `lead-${d.seed}-${i}`) : polygon(t.pts),
  );
  return { g, paths, colors: tileColors(d, g, sample) };
}

/** 窗戶本身（座標是整張圖） */
function windowShapes(d: GlassDoc, c: Cache, time: number | null): Shape[] {
  const { g, paths, colors } = c;
  const u = g.unit;
  const lead = u * 0.0065 * (d.leadWidth / 100) * (d.lead === 'thick' ? 1.7 : 1);
  const r = createRandom(`body-${d.seed}`);
  const glass: Shape[] = [];
  g.tiles.forEach((t, i) => {
    const [p1, p2, p3] = [r.next(), r.next(), r.next()];
    const c0 = colors[i]!;
    const b = boxOf(t.pts);
    const gone = d.broken > 0 && t.zone !== 'border' && t.zone !== 'corner' && p1 * 100 < d.broken;
    const edge = (w: number, color: string): Shape =>
      path(paths[i]!, { stroke: color, width: w, join: 'round' });
    if (gone) {
      glass.push(path(paths[i]!, { fill: '#07080d' }));
      for (const s of shards(t, `shard-${d.seed}-${i}`))
        glass.push(
          path(s, {
            fill: mix(c0, '#0a0a12', 0.25),
            stroke: alpha('#ffffff', 0.35),
            width: u * 0.001,
          }),
        );
      glass.push(edge(lead, d.leadColor));
      return;
    }
    const a = p2 * Math.PI * 2;
    const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
    const [dx, dy] = [(Math.cos(a) * b.w) / 2, (Math.sin(a) * b.h) / 2];
    glass.push(
      path(paths[i]!, {
        fill: linear(
          cx - dx,
          cy - dy,
          cx + dx,
          cy + dy,
          [0, mix(c0, '#ffffff', 0.2)],
          [0.55, c0],
          [1, mix(c0, '#000010', 0.26)],
        ),
      }),
    );
    /* 光從後面透過來時，每一片輪流亮一下 */
    if (time !== null) {
      const twinkle =
        Math.max(0, Math.sin(time * Math.PI * 2 * (1 + Math.floor(p3 * 3)) + p1 * 6.28)) ** 3;
      if (twinkle > 0.02) glass.push(path(paths[i]!, { fill: alpha('#ffffff', twinkle * 0.3) }));
    }
    if (d.cracks > 0 && p3 * 130 < d.cracks) {
      /* 從一個點裂開 */
      const q = createRandom(`crack-${d.seed}-${i}`);
      const [ox, oy] = [cx + q.range(-0.2, 0.2) * b.w, cy + q.range(-0.2, 0.2) * b.h];
      let s = '';
      for (let k = q.int(3, 5); k > 0; k--) {
        let ang = q.range(0, 6.28);
        let [x, y] = [ox, oy];
        s += `M${x.toFixed(1)} ${y.toFixed(1)}`;
        for (let m = 0; m < 4; m++) {
          ang += q.range(-0.5, 0.5);
          x += Math.cos(ang) * b.w * 0.18;
          y += Math.sin(ang) * b.h * 0.18;
          s += `L${x.toFixed(1)} ${y.toFixed(1)}`;
        }
      }
      glass.push({
        type: 'group',
        clip: paths[i]!,
        items: [
          path(s, { stroke: alpha('#ffffff', 0.7), width: u * 0.0018 }),
          path(s, { stroke: alpha('#000000', 0.4), width: u * 0.0009 }),
        ],
      });
    }
    glass.push(edge(lead, d.leadColor));
  });
  /* 質感：整面一起畫，不逐片裁切 */
  const w = d.width;
  const h = d.height;
  const q = createRandom(`tex-${d.seed}`);
  const texture: Shape[] = [];
  if (d.texture === 'streak' || d.texture === 'old')
    for (let i = 0; i < 46; i++) {
      const [x, y] = [q.range(-0.1, 1) * w, q.range(0, 1) * h];
      const len = q.range(0.1, 0.4) * w;
      const pts = Array.from(
        { length: 5 },
        (_, k): Pt => [x + (k / 4) * len, y + q.range(-1, 1) * u * 0.02 + k * u * 0.006],
      );
      texture.push(
        path(smooth(pts), {
          stroke: alpha(q.next() < 0.6 ? '#ffffff' : '#000020', q.range(0.05, 0.13)),
          width: u * q.range(0.003, 0.018),
          cap: 'round',
        }),
      );
    }
  if (d.texture === 'hammered')
    for (let i = 0; i < 900; i++) {
      const [x, y, rr] = [q.range(0, w), q.range(0, h), u * q.range(0.004, 0.013)];
      texture.push(
        circle(x, y, rr, {
          fill: radial(
            x - rr * 0.3,
            y - rr * 0.3,
            rr,
            [0, '#ffffff2e'],
            [0.6, '#ffffff08'],
            [1, '#00000024'],
          ),
        }),
      );
    }
  if (d.texture === 'bubble')
    for (let i = 0; i < 320; i++) {
      const [x, y, rr] = [q.range(0, w), q.range(0, h), u * q.range(0.0015, 0.007)];
      texture.push(circle(x, y, rr, { fill: '#ffffff1a', stroke: '#ffffff55', width: u * 0.0007 }));
    }
  if (d.texture === 'old')
    for (let i = 0; i < 40; i++) {
      const [x, y, rr] = [q.range(0, w), q.range(0, h), u * q.range(0.03, 0.14)];
      texture.push(
        circle(x, y, rr, { fill: radial(x, y, rr, [0, '#3a2c1833'], [1, '#3a2c1800']) }),
      );
    }
  /* 後面的光 */
  const turn = (time ?? 0) * Math.PI * 2;
  const lx = ((d.lightX + (time === null ? 0 : Math.sin(turn) * 22)) / 100) * w;
  const ly = ((d.lightY + (time === null ? 0 : (Math.cos(turn) - 1) * 6)) / 100) * h;
  const reach = Math.hypot(w, h) * 0.75;
  const k = d.light / 100;
  const light: Shape[] = [
    rect(0, 0, w, h, {
      fill: radial(
        lx,
        ly,
        reach,
        [0, alpha('#000012', 0)],
        [0.35, alpha('#000012', 0.08)],
        [1, alpha('#000012', 0.62)],
      ),
    }),
    rect(0, 0, w, h, {
      fill: radial(
        lx,
        ly,
        reach * 0.62,
        [0, alpha('#fff6dc', 0.62 * k)],
        [0.3, alpha('#fff2cc', 0.26 * k)],
        [1, alpha('#fff2cc', 0)],
      ),
    }),
  ];
  const deco = [...medal(d, g, lead), ...plaque(d, g, lead)];
  const out: Shape[] = g.windows.map((win, i): Shape => {
    const clip = polygon(win.outline);
    return {
      type: 'group',
      clip,
      items: [
        rect(0, 0, w, h, { fill: d.leadColor }),
        ...glass,
        ...texture,
        ...(i === mainWindow(g) ? deco : []),
        ...light,
      ],
    };
  });
  const rim = u * 0.016 * (0.6 + d.leadWidth / 250);
  for (const win of g.windows) {
    if (d.band)
      out.push(path(polygon(win.inner), { stroke: d.leadColor, width: lead * 1.7, join: 'round' }));
    out.push(path(polygon(win.outline), { stroke: d.leadColor, width: rim, join: 'round' }));
    /* 鉛框的反光 */
    out.push(
      path(polygon(win.outline), {
        stroke: alpha('#ffffff', d.lead === 'gold' ? 0.5 : 0.2),
        width: rim * 0.16,
        join: 'round',
      }),
    );
  }
  return out;
}
const mainWindow = (g: Glass): number =>
  Math.max(
    0,
    g.windows.findIndex((w) => {
      const b = boxOf(w.outline);
      return (
        g.focus[0] > b.x && g.focus[0] < b.x + b.w && g.focus[1] > b.y && g.focus[1] < b.y + b.h
      );
    }),
  );

function medal(d: GlassDoc, g: Glass, lead: number): Shape[] {
  if (!d.emblem) return [];
  const s = d.emblemSize / 100;
  const [x, y0] = g.focus;
  const y = y0 + (d.emblemY / 100) * g.radius;
  const r = g.radius * 0.42 * s;
  const out: Shape[] = [];
  const cap = { stroke: d.leadColor, width: lead * 1.3, join: 'round' as const };
  if (d.medal === 'rays') {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
      const m = (a + b) / 2;
      const far = r * (i % 2 ? 1.34 : 1.62);
      const at = (rr: number, t: number): Pt => [x + Math.cos(t) * rr, y + Math.sin(t) * rr];
      out.push(
        path(polygon([at(r, a), at(far, m), at(r, b)]), {
          fill: mix(d.emblemColor, i % 2 ? d.medalColor : '#ffffff', i % 2 ? 0.45 : 0.15),
          ...cap,
        }),
      );
    }
  }
  if (d.medal === 'round' || d.medal === 'rays') {
    out.push(
      circle(x, y, r, {
        fill: radial(
          x,
          y - r * 0.2,
          r * 1.1,
          [0, mix(d.medalColor, '#ffffff', 0.32)],
          [1, mix(d.medalColor, '#000010', 0.2)],
        ),
        stroke: d.leadColor,
        width: lead * 1.6,
      }),
      circle(x, y, r * 0.9, { stroke: d.leadColor, width: lead * 0.7 }),
    );
    /* 圓片也是拼起來的 */
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      out.push(
        line(
          x + Math.cos(a) * r * 0.4,
          y + Math.sin(a) * r * 0.4,
          x + Math.cos(a) * r * 0.9,
          y + Math.sin(a) * r * 0.9,
          {
            stroke: d.leadColor,
            width: lead * 0.8,
          },
        ),
      );
    }
  }
  const k = (r * (d.medal === 'none' || d.medal === 'plain' ? 2.1 : 1.42)) / 100;
  if (d.medal === 'plain')
    out.push({
      type: 'group',
      x,
      y,
      scale: k,
      items: emblemShapes(d.emblem, {
        fill: d.medalColor,
        outline: d.medalColor,
        outlineWidth: 16,
      }),
    });
  out.push({
    type: 'group',
    x,
    y,
    scale: k,
    items: emblemShapes(d.emblem, {
      fill: d.emblemColor,
      outline: d.leadColor,
      outlineWidth: (lead * 2.4) / k,
      line: d.leadColor,
      lineWidth: (lead * 0.75) / k,
    }),
  });
  return out;
}
/** 下面題字的那一片 */
function plaque(d: GlassDoc, g: Glass, lead: number): Shape[] {
  const t = d.text.trim();
  if (!t) return [];
  const b = boxOf(g.windows[mainWindow(g)]!.inner);
  const round =
    d.window === 'round' || d.window === 'oval' || d.window === 'diamond' || d.window === 'double';
  const w = b.w * (round ? 0.62 : 0.9);
  const h = Math.min(b.h * 0.12, w * 0.17);
  const x = b.x + (b.w - w) / 2;
  const y = b.y + b.h * (round ? 0.76 : 0.97) - h;
  const size = fitSize(t, h * 0.6, w * 0.88);
  const gold = mix(d.bandColors[1], '#fff6dc', 0.6);
  return [
    rect(x, y, w, h, {
      fill: linear(
        0,
        y,
        0,
        y + h,
        [0, mix(gold, '#ffffff', 0.35)],
        [1, mix(gold, '#7a5a20', 0.18)],
      ),
      stroke: d.leadColor,
      width: lead * 1.6,
    }),
    text(t, x + w / 2, y + h / 2 + size * 0.36, size, {
      family: PICTURE_SERIF,
      weight: 700,
      anchor: 'middle',
      fill: d.textColor,
    }),
  ];
}
const flatCache = new WeakMap<GlassDoc, { sample: Sampler | null; c: Cache }>();
export function cacheOf(d: GlassDoc, sample: Sampler | null): Cache {
  let hit = flatCache.get(d);
  if (!hit || hit.sample !== sample) {
    hit = { sample, c: prepare(d, sample) };
    flatCache.set(d, hit);
  }
  return hit.c;
}
export function glassPicture(
  d: GlassDoc,
  sample: Sampler | null,
  time: number | null = null,
): Picture {
  const c = cacheOf(d, sample);
  return {
    width: d.width,
    height: d.height,
    items: [
      ...(d.clear ? [] : wall(d, d.width, d.height, 0)),
      ...(d.clear ? [] : stoneFrame(d, c.g)),
      ...windowShapes(d, c, time),
    ],
  };
}
const WALL: Record<GlassDoc['room'], [string, string, string]> = {
  stone: ['#3d3a3f', '#29272c', '#77717a'],
  dark: ['#141319', '#0a090d', '#3b3745'],
  wood: ['#3b2618', '#23150c', '#7a4d2c'],
  marble: ['#8d8892', '#6a6570', '#d9d4dc'],
};
function wall(d: GlassDoc, w: number, h: number, floor: number): Shape[] {
  const [a, b] = WALL[d.room];
  const r = createRandom(`wall-${d.room}-${w}`);
  const items: Shape[] = [rect(0, 0, w, h, { fill: a })];
  const top = h - floor;
  if (d.room === 'wood') {
    const n = 14;
    for (let i = 0; i < n; i++)
      items.push(
        rect((i * w) / n, 0, w / n, top, {
          fill: mix(a, i % 2 ? '#000000' : '#8a5a34', r.range(0.03, 0.16)),
        }),
        rect((i * w) / n - 1.5, 0, 3, top, { fill: '#00000066' }),
      );
  } else if (d.room !== 'dark') {
    const bh = Math.max(w, h) / 17;
    for (let y = 0, row = 0; y < top; y += bh, row++) {
      let x = row % 2 ? -bh * 0.9 : 0;
      while (x < w) {
        const bw = bh * r.range(1.5, 2.3);
        items.push(
          rect(x + 1.5, y + 1.5, bw - 3, Math.min(bh, top - y) - 3, {
            fill: mix(a, r.next() < 0.5 ? '#000000' : '#ffffff', r.range(0, 0.09)),
            radius: 4,
          }),
        );
        x += bw;
      }
    }
  }
  items.push(
    ...paperGrain(w, h, d.room, { amount: 0.9 }),
    rect(0, 0, w, h, {
      fill: radial(
        w / 2,
        h * 0.42,
        Math.hypot(w, h) * 0.6,
        [0, alpha(b, 0.1)],
        [1, alpha(b, 0.95)],
      ),
    }),
  );
  return items;
}
/** 窗戶外面一圈石框 */
function stoneFrame(d: GlassDoc, g: Glass): Shape[] {
  const [, b, c] = WALL[d.room];
  const w = g.unit * MARGIN;
  return g.windows.flatMap((win) => {
    const p = polygon(win.outline);
    return [
      path(p, { stroke: alpha('#000000', 0.5), width: w * 1.9, join: 'miter' }),
      path(p, { stroke: mix(c, b, 0.35), width: w * 1.55, join: 'miter' }),
      path(p, { stroke: mix(c, '#ffffff', 0.12), width: w * 1.1, join: 'miter' }),
      path(p, { stroke: mix(c, b, 0.55), width: w * 0.7, join: 'miter' }),
    ];
  });
}
/** 在房間裡：牆上的窗、斜斜的光、地上的影子 */
export function roomPicture(
  d: GlassDoc,
  sample: Sampler | null,
  time: number | null = null,
): Picture {
  const c = cacheOf(d, sample);
  const [W, H] = [1600, 1000];
  const floor = 270;
  const s = Math.min((H - floor - 56) / d.height, 860 / d.width);
  const [ww, wh] = [d.width * s, d.height * s];
  const [x, y] = [W / 2 - ww / 2 - 120, 36];
  const [wa, wb, wc] = WALL[d.room];
  const fy = H - floor;
  const win = windowShapes(d, c, time);
  const tint = c.colors.filter((_, i) => i % 5 === 0);
  const [r, g, b] = [1, 3, 5].map(
    (o) => tint.reduce((a, t) => a + Number.parseInt(t.slice(o, o + 2), 16), 0) / tint.length,
  ) as [number, number, number];
  const avg = mix(
    `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`,
    '#fff0c8',
    0.45,
  );
  const k = 0.35 + (d.light / 100) * 0.65;
  const drift = time === null ? 0 : Math.sin(time * Math.PI * 2) * 26;
  /* 玻璃的顏色投到地上：上下壓扁、往右下斜，疊幾層就糊了 */
  const flat: Shape[] = c.g.tiles.map(
    (_, i): Shape =>
      path(c.paths[i]!, {
        fill: mix(c.colors[i]!, '#ffffff', 0.12),
        stroke: '#00000055',
        width: d.leadWidth * 0.03,
      }),
  );
  const cast = (dx: number, dy: number, o: number): Shape => ({
    type: 'group',
    x: x + ww * 0.4 + dx + drift,
    y: fy + 34 + dy,
    scale: s * 1.12,
    stretch: 0.34,
    opacity: o,
    items: c.g.windows.map(
      (v): Shape => ({ type: 'group', clip: polygon(v.outline), items: flat }),
    ),
  });
  const spread = 9;
  const pool: Shape[] = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return cast(Math.cos(a) * spread, Math.sin(a) * spread * 0.4, 0.2 * k);
  });
  const beam = polygon([
    [x + ww * 0.12, y + wh * 0.12],
    [x + ww * 0.88, y + wh * 0.12],
    [x + ww * 1.52 + drift, H],
    [x + ww * 0.42 + drift, H],
  ]);
  const q = createRandom(`dust-${d.seed}`);
  const dust = Array.from({ length: 60 }, (): Shape => {
    const u = q.next();
    const v = q.next();
    const phase = q.next();
    const px = x + ww * (0.16 + u * 0.7 + v * 0.45);
    const py = y + wh * 0.2 + v * (H - y - wh * 0.3);
    const t = (time ?? 0) * Math.PI * 2;
    return circle(
      px + Math.sin(t + phase * 6.28) * 12,
      py + Math.cos(t + phase * 9) * 8,
      q.range(0.8, 2.6),
      {
        fill: alpha('#fff4d8', (0.25 + 0.45 * Math.abs(Math.sin(t / 2 + phase * 6.28))) * k),
      },
    );
  });
  const planks: Shape[] = Array.from({ length: 15 }, (_, i) => {
    const u = i / 14;
    return line(W * (0.5 + (u - 0.5) * 0.95), fy, W * (0.5 + (u - 0.5) * 2.4), H, {
      stroke: '#00000040',
      width: 2.5,
    });
  });
  const rows: Shape[] = [0.12, 0.3, 0.56, 0.92].map((v) =>
    line(0, fy + floor * v, W, fy + floor * v, { stroke: '#00000038', width: 2 + v * 2 }),
  );
  return {
    width: W,
    height: H,
    items: [
      ...wall(d, W, H, floor),
      rect(0, 0, W, fy, {
        fill: radial(x + ww / 2, y + wh / 2, 700, [0, alpha(avg, 0.2 * k)], [1, alpha(avg, 0)]),
      }),
      { type: 'group', x, y, scale: s, items: [...stoneFrame(d, c.g), ...win] },
      rect(0, fy, W, floor, {
        fill: linear(0, fy, 0, H, [0, mix(wa, wb, 0.7)], [1, mix(wa, '#ffffff', 0.05)]),
      }),
      ...planks,
      ...rows,
      { type: 'group', clip: `M0 ${fy}H${W}V${H}H0Z`, items: pool },
      rect(0, fy - 10, W, 14, { fill: mix(wc, wb, 0.6) }),
      rect(0, fy + 4, W, 10, {
        fill: linear(0, fy + 4, 0, fy + 14, [0, '#00000088'], [1, '#00000000']),
      }),
      path(beam, {
        fill: linear(
          x + ww / 2,
          y,
          x + ww,
          H,
          [0, alpha(avg, 0.02)],
          [0.3, alpha(avg, 0.17 * k)],
          [1, alpha(avg, 0.03)],
        ),
      }),
      ...dust,
      rect(0, 0, W, H, {
        fill: radial(
          W * 0.45,
          H * 0.5,
          W * 0.68,
          [0, '#00000000'],
          [0.6, '#00000010'],
          [1, '#000000b0'],
        ),
      }),
    ],
  };
}
export const LOOP = 6;
export const glassClip = (d: GlassDoc, sample: Sampler | null, room: boolean): PictureClip => ({
  width: room ? 1600 : d.width,
  height: room ? 1000 : d.height,
  duration: LOOP,
  loop: true,
  frame: (t) => (room ? roomPicture : glassPicture)(d, sample, (t / LOOP) % 1),
});
/** 圖片 → 顏色（瀏覽器裡先縮小） */
export const samplerOf =
  (data: Uint8ClampedArray, w: number, h: number): Sampler =>
  (x, y) => {
    const px = Math.max(0, Math.min(w - 1, Math.floor(x * w)));
    const py = Math.max(0, Math.min(h - 1, Math.floor(y * h)));
    const i = (py * w + px) * 4;
    return `#${[0, 1, 2].map((o) => data[i + o]!.toString(16).padStart(2, '0')).join('')}`;
  };
