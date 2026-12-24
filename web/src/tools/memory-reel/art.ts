/** 某一秒的畫面。純資料：同一秒永遠一樣 */
import {
  estimateTextWidth,
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  alpha,
  type Bitmap,
  circle,
  coverImage,
  createRandom,
  fitSize,
  line,
  linear,
  path,
  radial,
  rect,
  shadow,
  smooth,
  text,
  vertical,
} from '@/core/vector/kit';
import { RATIOS, type ReelDoc, type Tone } from './model';
import { type Comment, commentsOf, FLY, LANES, type Plan, planOf, type Shot } from './plan';

export interface Stock {
  /** 每一張投影片的圖（調好顏色） */
  photos: readonly Bitmap[];
  /** 沒有顏色的版本（「慢慢忘記」用） */
  gray: readonly Bitmap[] | null;
  /** 顆粒的底片，輪流用 */
  grain: readonly CanvasImageSource[];
}
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
};
const out = (t: number) => 1 - (1 - clamp(t)) ** 3;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** 照片填滿一塊範圍，再放大 k 倍、對準 (fx, fy)、往旁邊移 */
function photo(
  b: Bitmap,
  x: number,
  y: number,
  w: number,
  h: number,
  k = 1,
  fx = 0.5,
  fy = 0.5,
): Shape {
  const base = Math.max(w / b.width, h / b.height) * Math.max(1, k);
  const [cw, ch] = [w / base, h / base];
  return {
    type: 'image',
    source: b.source,
    x,
    y,
    w,
    h,
    crop: { x: (b.width - cw) * clamp(fx), y: (b.height - ch) * clamp(fy), w: cw, h: ch },
  };
}
const forgetAt = (d: ReelDoc, p: Plan, t: number): number =>
  d.forget ? ease((t - p.photos[0]) / Math.max(1, (p.photos[1] - p.photos[0]) * 0.85)) : 0;

/** 一張照片（含慢慢沒有顏色） */
function pic(stock: Stock, i: number, lost: number, draw: (b: Bitmap) => Shape): Shape[] {
  const [a, g] = [stock.photos[i], stock.gray?.[i]];
  if (!a) return [];
  if (!g || lost <= 0) return [draw(a)];
  return [draw(a), { type: 'group', opacity: lost, items: [draw(g)] }];
}

/* ---------- 放映方式 ---------- */
interface Scene {
  d: ReelDoc;
  p: Plan;
  stock: Stock;
  w: number;
  h: number;
  t: number;
  lost: number;
}
/** 這一張的進度：0 剛出來、1 完全不見 */
const progress = (s: Shot, t: number) => (t - s.from) / (s.to - s.from);
function dissolve({ d, p, stock, w, h, t, lost }: Scene): Shape[] {
  return p.shots.flatMap((s, n): Shape[] => {
    if (t < s.from || t >= s.to) return [];
    const u = progress(s, t);
    const o = n === 0 ? 1 : ease((t - s.from) / Math.max(0.01, p.fade));
    const slide = d.slides[s.i]!;
    const z = d.zoom / 100;
    const [fx, fy] = [slide.fx / 100, slide.fy / 100];
    const pan = z ? 0.5 : 0;
    const k =
      s.move === 'in'
        ? 1 + z * u
        : s.move === 'out'
          ? 1 + z * (1 - u)
          : s.move === 'still'
            ? 1
            : 1 + z;
    const go = lerp(-pan, pan, u);
    const gx = s.move === 'left' ? -go : s.move === 'right' ? go : 0;
    const gy = s.move === 'up' ? -go : s.move === 'down' ? go : 0;
    return [
      {
        type: 'group',
        opacity: o,
        items: pic(stock, s.i, lost, (b) => photo(b, 0, 0, w, h, k, fx + gx, fy + gy)),
      },
    ];
  });
}
/** 走到第幾張（小數）：停一下、再移過去 */
function reach(p: Plan, t: number): number {
  const n = p.shots.length;
  for (let i = 0; i < n; i++) {
    const s = p.shots[i]!;
    const end = s.to - p.fade;
    if (t > end && i < n - 1) continue;
    const u = clamp((t - s.from) / Math.max(0.01, end - s.from));
    const move = Math.min(0.5, 0.9 / Math.max(0.9, end - s.from));
    const slow = 0.06;
    /* 前半慢慢漂，最後加速滑到下一張 */
    if (i === n - 1) return i - slow + slow * 2 * u;
    return u < 1 - move
      ? i - slow + (slow * 2 * u) / (1 - move)
      : lerp(i + slow, i + 1 - slow, ease((u - (1 - move)) / move));
  }
  return 0;
}
function strip({ p, stock, w, h, t, lost }: Scene): Shape[] {
  const tall = h > w * 1.2;
  const fh = tall ? h * 0.44 : h * 0.66;
  const fw = Math.min(w * 0.84, fh * 1.42);
  const pitch = fw * 1.07;
  const at = reach(p, t);
  const top = (h - fh) / 2;
  const band = fh * 0.17;
  const items: Shape[] = [
    rect(-w, top - band, w * 3, fh + band * 2, { fill: '#17120f' }),
    rect(-w, top - band, w * 3, fh + band * 2, {
      fill: linear(
        0,
        top - band,
        0,
        top + fh + band,
        [0, 'rgba(255,190,120,0.16)'],
        [0.5, 'rgba(255,190,120,0.02)'],
        [1, 'rgba(255,190,120,0.16)'],
      ),
    }),
  ];
  const hole = band * 0.42;
  const step = pitch / 8;
  const shift = (((-at * pitch) % step) + step) % step;
  let holes = '';
  for (let x = shift - step * 3; x < w + step * 3; x += step)
    for (const y of [top - band * 0.72, top + fh + band * 0.3])
      holes += `M${x} ${y}h${hole * 1.3}v${hole}h${-hole * 1.3}z`;
  items.push(
    path(holes, { fill: '#efe3cf', opacity: 0.86, stroke: '#efe3cf', width: 3, join: 'round' }),
  );
  for (let i = Math.floor(at) - 2; i <= Math.ceil(at) + 2; i++) {
    if (i < 0 || i >= p.shots.length) continue;
    const x = w / 2 - fw / 2 + (i - at) * pitch;
    const near = clamp(1 - Math.abs(i - at));
    items.push(
      ...pic(stock, p.shots[i]!.i, lost, (b) => photo(b, x, top, fw, fh, 1.04 + near * 0.05)),
      rect(x, top, fw, fh, { fill: '#140c06', opacity: 0.55 * (1 - near) }),
      text(`${i + 1}${i % 2 ? 'A' : ''}`, x + 6, top + fh + band * 0.86, band * 0.22, {
        fill: '#e8a24a',
        weight: 700,
        opacity: 0.85,
      }),
    );
  }
  return [
    rect(0, 0, w, h, { fill: '#0a0705' }),
    {
      type: 'group',
      x: w / 2,
      y: h / 2,
      rotate: tall ? 0 : -3.2,
      items: [{ type: 'group', x: -w / 2, y: -h / 2, items }],
    },
  ];
}
function pile({ p, stock, w, h, t, lost }: Scene): Shape[] {
  const size = Math.min(w, h) * 0.66;
  const spots = p.shots.map((s) => {
    const r = createRandom(`pile-${s.i}`);
    return {
      x: r.signed() * w * 0.26,
      y: r.signed() * h * 0.09,
      a: r.signed() * 11,
    };
  });
  /* 鏡頭跟著最新的一張慢慢移 */
  let [cx, cy] = [0, 0];
  p.shots.forEach((s, i) => {
    const k = ease((t - s.from) / 1.6);
    if (t < s.from) return;
    cx = lerp(cx, spots[i]!.x * 0.55, k);
    cy = lerp(cy, spots[i]!.y * 0.7, k);
  });
  const now = p.shots.filter((s) => t >= s.from).slice(-9);
  const last = now.at(-1);
  const push = last ? 1 + 0.05 * clamp(progress(last, t)) : 1;
  const wood: Shape[] = [rect(-w, -h, w * 3, h * 3, { fill: '#3a271b' })];
  for (let i = -3; i < 9; i++) {
    const y = (i * h) / 5;
    wood.push(
      rect(-w, y, w * 3, h / 5 - 3, { fill: i % 2 ? '#43301f' : '#3f2b1d' }),
      line(-w, y + h * 0.07, w * 2, y + h * 0.075, { stroke: '#2f1e13', width: 1.4, opacity: 0.5 }),
      line(-w, y + h * 0.13, w * 2, y + h * 0.122, { stroke: '#57402a', width: 1.2, opacity: 0.4 }),
    );
  }
  const cards = now.map((s): Shape => {
    const n = p.shots.indexOf(s);
    const spot = spots[n]!;
    const k = out((t - s.from) / 0.75);
    const [pw, ph] = [size, size * 1.12];
    const side = size * 0.055;
    return {
      type: 'group',
      x: w / 2 + spot.x + (1 - k) * w * 0.12,
      y: h / 2 + spot.y - (1 - k) * h * 0.3,
      rotate: spot.a + (1 - k) * 14,
      scale: 1 + (1 - k) * 0.7,
      opacity: clamp((t - s.from) / 0.3),
      items: [
        ...shadow(-pw / 2, -ph / 2, pw, ph, {
          size: 26 + (1 - k) * 60,
          opacity: 0.5,
          dy: 8 + (1 - k) * 40,
        }),
        rect(-pw / 2, -ph / 2, pw, ph, { fill: '#f4efe4', radius: 3 }),
        ...pic(stock, s.i, lost, (b) =>
          photo(b, -pw / 2 + side, -ph / 2 + side, pw - side * 2, pw - side * 2, 1.02),
        ),
        rect(-pw / 2 + side, -ph / 2 + side, pw - side * 2, pw - side * 2, {
          stroke: 'rgba(0,0,0,0.18)',
          width: 1.5,
        }),
      ],
    };
  });
  return [
    {
      type: 'group',
      x: w / 2,
      y: h / 2,
      scale: push,
      items: [
        {
          type: 'group',
          x: -w / 2 - cx,
          y: -h / 2 - cy,
          items: [...wood, ...cards],
        },
      ],
    },
    rect(0, 0, w, h, {
      fill: radial(
        w / 2,
        h * 0.45,
        Math.hypot(w, h) * 0.6,
        [0, 'rgba(255,214,150,0.12)'],
        [0.5, 'rgba(0,0,0,0)'],
        [1, 'rgba(0,0,0,0.62)'],
      ),
    }),
  ];
}
/** 紙燈籠：照片貼在圓筒上慢慢轉 */
function lantern({ p, stock, w, h, t, lost }: Scene): Shape[] {
  const at = reach(p, t);
  const R = Math.min(w * 0.42, h * 0.62);
  const ph = Math.min(h * 0.58, R * 1.15);
  const gap = 58;
  const pw = 2 * R * Math.sin(((gap - 7) * Math.PI) / 360);
  const [cx, cy] = [w / 2, h / 2];
  const flame = 0.92 + 0.05 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 12.7);
  const tilt = R * 0.1;
  const items: Shape[] = [
    rect(0, 0, w, h, { fill: '#150c08' }),
    rect(0, 0, w, h, {
      fill: radial(
        cx,
        cy,
        Math.max(w, h) * 0.62,
        [0, `rgba(255,170,80,${0.62 * flame})`],
        [0.5, `rgba(190,80,30,${0.26 * flame})`],
        [1, 'rgba(20,8,4,0)'],
      ),
    }),
  ];
  /* 映在牆上的影子跟著轉 */
  for (let i = 0; i < 7; i++) {
    const x = (((((i / 7) * w * 1.6 - at * w * 0.38) % (w * 1.6)) + w * 1.6) % (w * 1.6)) - w * 0.3;
    items.push(rect(x, 0, w * 0.1, h, { fill: '#ffb060', opacity: 0.05 }));
  }
  const oval = (y: number, s = 1) =>
    `M${cx - R * 1.04 * s} ${y}a${R * 1.04 * s} ${tilt * s} 0 1 0 ${R * 2.08 * s} 0a${R * 1.04 * s} ${tilt * s} 0 1 0 ${-R * 2.08 * s} 0z`;
  const [ty, by] = [cy - ph * 0.58, cy + ph * 0.58];
  items.push(
    path(oval(by), { fill: '#2b140c' }),
    rect(cx - R, ty, R * 2, by - ty, {
      fill: linear(
        cx - R,
        0,
        cx + R,
        0,
        [0, '#8a3d1c'],
        [0.5, `rgba(255,206,120,${flame})`],
        [1, '#8a3d1c'],
      ),
    }),
  );
  /* 從最後面畫到最前面；背面透過紙看得到一點 */
  const sides = 6;
  const list = Array.from({ length: sides }, (_, k) => {
    const i =
      Math.round(at) - Math.floor(sides / 2) + k + (sides % 2 ? 0 : at > Math.round(at) ? 1 : 0);
    return { i, a: ((i - at) * gap * Math.PI) / 180 };
  }).sort((a, b) => Math.cos(a.a) - Math.cos(b.a));
  for (const { i, a } of list) {
    const c = Math.cos(a);
    const n = ((i % p.shots.length) + p.shots.length) % p.shots.length;
    const x = cx + Math.sin(a) * R;
    const half = Math.max(0.5, (pw / 2) * Math.abs(c));
    const scale = 1 + c * 0.07;
    const hh = ph * scale;
    const y = cy + c * tilt * 0.35;
    const seen = c > 0 ? 1 : 0.16;
    if (half < 1) continue;
    items.push({
      type: 'group',
      opacity: seen,
      items: [
        rect(x - half - 5, y - hh / 2 - 7, half * 2 + 10, hh + 14, { fill: '#3a190d' }),
        ...pic(stock, p.shots[n]!.i, lost, (b) => {
          /* 斜著看時整張壓扁，不是裁掉 */
          const full = photo(b, 0, 0, pw, ph, 1.01);
          return { ...full, x: x - half, y: y - hh / 2, w: half * 2, h: hh } as Shape;
        }),
        rect(x - half, y - hh / 2, half * 2, hh, {
          fill: linear(
            x - half,
            0,
            x + half,
            0,
            [0, `rgba(60,20,6,${0.75 - 0.6 * clamp(c)})`],
            [0.5, `rgba(255,190,100,${0.06 + 0.1 * flame})`],
            [1, `rgba(60,20,6,${0.75 - 0.6 * clamp(c)})`],
          ),
        }),
      ],
    });
  }
  const rim = (y: number, up: boolean): Shape[] => [
    path(
      `M${cx - R * 1.1} ${y - ph * 0.035}a${R * 1.1} ${tilt} 0 0 0 ${R * 2.2} 0v${ph * 0.07}a${R * 1.1} ${tilt} 0 0 1 ${-R * 2.2} 0z`,
      { fill: linear(cx - R, 0, cx + R, 0, [0, '#5a1a12'], [0.45, '#c4462c'], [1, '#4a140e']) },
    ),
    path(`M${cx - R * 1.1} ${y}a${R * 1.1} ${tilt} 0 0 0 ${R * 2.2} 0`, {
      stroke: '#e8b45a',
      width: 3,
      opacity: 0.8,
    }),
    ...(up
      ? []
      : [-0.86, 0, 0.86].flatMap((k): Shape[] => {
          const x = cx + k * R;
          const yy = y + tilt * Math.sqrt(1 - k * k) + ph * 0.03;
          const sway = Math.sin(t * 1.7 + k * 3) * 5;
          return [
            path(`M${x} ${yy}q${sway} ${ph * 0.1} ${sway} ${ph * 0.17}`, {
              stroke: '#e8b45a',
              width: 3,
            }),
            circle(x + sway, yy + ph * 0.18, 7, { fill: '#c4462c' }),
          ];
        })),
  ];
  items.push(...rim(ty, true), ...rim(by, false));
  return items;
}
/** 記憶碎片：從遠處漂過來，近了就散掉 */
function drift({ p, stock, w, h, t, lost }: Scene): Shape[] {
  const items: Shape[] = [
    rect(0, 0, w, h, { fill: '#0b0e18' }),
    rect(0, 0, w, h, {
      fill: radial(
        w / 2,
        h * 0.46,
        Math.max(w, h) * 0.6,
        [0, '#33405e'],
        [0.6, '#151c2e'],
        [1, '#090b13'],
      ),
    }),
  ];
  const [from, to] = p.photos;
  /* 後面的小碎片 */
  const r = createRandom('drift');
  const small: { z: number; shape: Shape }[] = [];
  for (let k = 0; k < 22; k++) {
    const [x, y, a, s, at] = [r.signed(), r.signed(), r.signed() * 26, r.range(0.5, 1), r.next()];
    const n = r.int(0, p.shots.length - 1);
    const z = ((((t - from) / 16 + at) % 1) + 1) % 1;
    const size = Math.min(w, h) * 0.13 * s * (0.35 + z * 1.6);
    const spread = 0.42 + z * 0.75;
    const o = Math.min(1, z * 5) * Math.min(1, (1 - z) * 4) * 0.5;
    small.push({
      z,
      shape: {
        type: 'group',
        x: w / 2 + x * w * 0.62 * spread + Math.sign(x) * w * 0.1,
        y: h / 2 + y * h * 0.62 * spread,
        rotate: a + z * 22 * Math.sign(a),
        opacity: o,
        items: pic(stock, p.shots[n]!.i, lost, (b) =>
          photo(b, -size / 2, -size * 0.37, size, size * 0.74),
        ),
      },
    });
  }
  small.sort((a, b) => a.z - b.z);
  items.push(...small.map((s) => s.shape));
  void to;
  for (const s of p.shots) {
    if (t < s.from - 0.3 || t > s.to) continue;
    const u = clamp((t - s.from + 0.3) / (s.to - s.from + 0.3));
    const b = stock.photos[s.i];
    if (!b) continue;
    const g = createRandom(`big-${s.i}`);
    const room = Math.min((w * 0.72) / b.width, (h * 0.72) / b.height);
    const [bw, bh] = [b.width * room, b.height * room];
    const come = out(u / 0.3);
    const leave = ease((u - 0.78) / 0.22);
    const scale = lerp(0.45, 1, come) + u * 0.08 + leave * 0.9;
    const turn = g.signed() * 5;
    items.push({
      type: 'group',
      x: w / 2 + (1 - come) * g.signed() * w * 0.35,
      y: h * 0.47 + (1 - come) * g.signed() * h * 0.3,
      rotate: turn * (1 - come) * 3 + turn * 0.5 + u * 2,
      scale,
      opacity: Math.min(clamp(u / 0.16), 1 - leave),
      items: [
        ...shadow(-bw / 2, -bh / 2, bw, bh, { size: 60, opacity: 0.5, dy: 14 }),
        ...pic(stock, s.i, lost, (x) => coverImage(x, -bw / 2, -bh / 2, bw, bh)),
        rect(-bw / 2, -bh / 2, bw, bh, { stroke: 'rgba(255,255,255,0.75)', width: 5 }),
      ],
    });
  }
  return items;
}
const SCENE = { dissolve, strip, pile, lantern, drift } as const;

/* ---------- 文字 ---------- */
const familyOf = (d: ReelDoc) => (d.serif ? PICTURE_SERIF : PICTURE_FONT);
/** 半透明的描邊：先畫粗的邊、再畫字 */
const inked = (s: Shape, color: string, width: number, o = 0.75): Shape[] => [
  { ...s, fill: color, stroke: color, width, opacity: o } as Shape,
  s,
];
function captionOf(d: ReelDoc, p: Plan, w: number, h: number, t: number): Shape[] {
  if (d.caption === 'none') return [];
  const unit = Math.min(w, h);
  return p.shots.flatMap((s): Shape[] => {
    const words = d.slides[s.i]!.text.trim();
    const [a, b] = [s.from + Math.min(0.5, p.fade * 0.6), s.to - p.fade * 0.9];
    if (!words || t < a || t > b) return [];
    const o = Math.min(ease((t - a) / 0.5), ease((b - t) / 0.4));
    const base: Shape[] = [];
    const paint = { fill: d.captionColor, family: familyOf(d), weight: d.serif ? 600 : 700 };
    if (d.caption === 'side') {
      const size = Math.min(unit * 0.05 * (d.captionSize / 100), (h * 0.76) / 6);
      const per = Math.max(4, Math.floor((h * 0.74) / (size * 1.16)));
      const chars = [...words.replace(/\s*\n\s*/g, '\n')];
      const cols: string[] = [''];
      for (const c of chars) {
        if (c === '\n') cols.push('');
        else if ([...cols.at(-1)!].length >= per && !'，。、！？」』⋯…'.includes(c)) cols.push(c);
        else cols[cols.length - 1] += c;
      }
      cols.slice(0, 6).forEach((c, n) => {
        for (const g of vertical(c, w - size * 1.7 - n * size * 1.7, h * 0.13, size, {
          pitch: size * 1.16,
          ...paint,
        }))
          base.push(...inked(g, '#000000', size * 0.2));
      });
      return [{ type: 'group', opacity: o, y: (1 - ease((t - a) / 0.8)) * 14, items: base }];
    }
    const big = d.caption === 'center';
    const size = unit * (big ? 0.075 : d.caption === 'type' ? 0.044 : 0.05) * (d.captionSize / 100);
    const rows = wrapEstimated(words, size, w * (big ? 0.8 : 0.84)).slice(0, big ? 6 : 5);
    const pitch = size * 1.5;
    const y0 = big ? h / 2 - ((rows.length - 1) * pitch) / 2 : h * 0.9 - (rows.length - 1) * pitch;
    if (d.caption === 'type') {
      let left = Math.floor((t - a) * 13);
      const x = w * 0.08;
      rows.forEach((r, n) => {
        const shown = [...r].slice(0, Math.max(0, left)).join('');
        left -= [...r].length;
        if (shown)
          base.push(...inked(text(shown, x, y0 + n * pitch, size, paint), '#000000', size * 0.2));
      });
      return [{ type: 'group', opacity: ease((b - t) / 0.4), items: base }];
    }
    rows.forEach((r, n) => {
      base.push(
        ...inked(
          text(r, w / 2, y0 + n * pitch, size, { anchor: 'middle', ...paint }),
          '#000000',
          size * 0.2,
        ),
      );
    });
    return [{ type: 'group', opacity: o, items: base }];
  });
}
/** 開頭與結尾的字 */
function card(
  d: ReelDoc,
  words: string,
  w: number,
  h: number,
  u: number,
  left: number,
  roll: boolean,
): Shape[] {
  const unit = Math.min(w, h);
  const size = unit * (roll ? 0.05 : 0.066);
  const rows = words
    .split('\n')
    .flatMap((r) => (r.trim() ? wrapEstimated(r, size, w * 0.8) : ['']));
  const pitch = size * 1.75;
  const paint = { anchor: 'middle' as const, fill: '#f4ecdc', family: familyOf(d), weight: 600 };
  if (roll) {
    const tall = rows.length * pitch;
    const y = lerp(h + pitch, -tall, u);
    return rows.flatMap((r, i) => {
      const yy = y + i * pitch;
      return r && yy > -pitch && yy < h + pitch ? [text(r, w / 2, yy, size, paint)] : [];
    });
  }
  const shown = rows.slice(0, 9);
  const y0 = h / 2 - ((shown.length - 1) * pitch) / 2;
  return shown.map((r, i) => {
    const s = fitSize(r, size, w * 0.86);
    return text(r, w / 2, y0 + i * pitch, s * (1 + u * 0.03), {
      ...paint,
      opacity: Math.min(ease(u * 6 - i * 0.5), ease(left / 0.7)),
    });
  });
}
/** 放映前的倒數 */
function leaderOf(w: number, h: number, t: number): Shape[] {
  const n = 3 - Math.floor(t);
  const u = t % 1;
  const [cx, cy] = [w / 2, h / 2];
  const r = Math.min(w, h) * 0.36;
  const a = u * Math.PI * 2 - Math.PI / 2;
  const far = Math.hypot(w, h);
  const pie =
    u < 0.001
      ? ''
      : `M${cx} ${cy}L${cx} ${cy - far}A${far} ${far} 0 ${u > 0.5 ? 1 : 0} 1 ${cx + Math.cos(a) * far} ${cy + Math.sin(a) * far}z`;
  const ink = '#26211c';
  return [
    rect(0, 0, w, h, { fill: '#cfc6b4' }),
    ...(pie ? [path(pie, { fill: '#a89e8c' })] : []),
    line(0, cy, w, cy, { stroke: ink, width: 3 }),
    line(cx, 0, cx, h, { stroke: ink, width: 3 }),
    circle(cx, cy, r, { stroke: '#f6f0e2', width: 8 }),
    circle(cx, cy, r * 0.86, { stroke: '#f6f0e2', width: 5 }),
    text(String(n), cx, cy + r * 0.04, r * 1.3, {
      anchor: 'middle',
      fill: ink,
      weight: 800,
      family: PICTURE_SERIF,
    }),
  ];
}
/* ---------- 彈幕 ---------- */
const TINTS = ['#ffffff', '#ff8fa3', '#8fe3ff', '#ffe066', '#a8f0a0'];
function chatOf(d: ReelDoc, list: readonly Comment[], w: number, h: number, t: number): Shape[] {
  const size = Math.min(w, h) * 0.05 * (d.chat.size / 100);
  const lane = (h * 0.86) / LANES;
  return list.flatMap((c): Shape[] => {
    if (t < c.from || t > c.from + FLY) return [];
    const s = size * c.size;
    const long = estimateTextWidth(c.text, s);
    const u = (t - c.from) / FLY;
    const fly = c.kind === 'fly';
    const x = fly ? lerp(w, -long, u) : w / 2;
    const y = fly ? h * 0.06 + c.lane * lane : c.kind === 'top' ? h * 0.08 : h * 0.93;
    return inked(
      text(c.text, x, y, s, {
        anchor: fly ? 'start' : 'middle',
        fill: TINTS[c.tint]!,
        weight: 700,
      }),
      '#101010',
      s * 0.16,
      0.6,
    );
  });
}
/* ---------- 底片 ---------- */
function filmOf(d: ReelDoc, stock: Stock, w: number, h: number, t: number): Shape[] {
  const f = d.film;
  /* 底片一秒換 12 次，刮痕才會跳 */
  const n = Math.floor(t * 12);
  const r = createRandom(`film-${n}`);
  const list: Shape[] = [];
  const v = (k: keyof typeof f) => f[k] / 100;
  if (f.leak) {
    const k = v('leak');
    const slow = (a: number) => 0.5 + 0.5 * Math.sin(t * 0.5 * a + a * 2);
    const spot = (x: number, y: number, size: number, color: string, o: number): Shape =>
      rect(0, 0, w, h, {
        fill: radial(
          x,
          y,
          size,
          [0, alpha(color, o)],
          [0.45, alpha(color, o * 0.45)],
          [1, alpha(color, 0)],
        ),
      });
    const big = Math.max(w, h);
    list.push(
      spot(
        w * (0.02 + slow(1.3) * 0.16),
        h * slow(0.7),
        big * 0.5,
        '#ff7a30',
        0.62 * k * slow(2.1),
      ),
      spot(w * (1.02 - slow(0.9) * 0.2), h * slow(1.9), big * 0.42, '#ffb648', 0.5 * k * slow(1.1)),
      spot(w * slow(0.5), h * 1.05, big * 0.4, '#ff4a5e', 0.34 * k * slow(1.6)),
    );
  }
  if (f.specks) {
    const s = createRandom('specks');
    const total = Math.round(8 + v('specks') * 34);
    for (let i = 0; i < total; i++) {
      const [x, y, size, speed, at] = [
        s.next(),
        s.next(),
        s.range(0.004, 0.016),
        s.range(0.02, 0.06),
        s.next(),
      ];
      const yy = ((((y - t * speed) % 1.1) + 1.1) % 1.1) * h;
      const xx = (x + Math.sin(t * 0.4 + at * 9) * 0.02) * w;
      const rad = size * Math.min(w, h) * 2;
      list.push(
        circle(xx, yy, rad, {
          fill: radial(
            xx,
            yy,
            rad,
            [0, 'rgba(255,244,214,0.9)'],
            [0.4, 'rgba(255,232,180,0.35)'],
            [1, 'rgba(255,232,180,0)'],
          ),
          opacity: 0.35 + 0.5 * Math.abs(Math.sin(t * 0.9 + at * 11)),
        }),
      );
    }
  }
  const tile = stock.grain[n % Math.max(1, stock.grain.length)];
  if (f.grain && tile) {
    const s = Math.max(w, h) * 0.52;
    const [ox, oy] = [-r.next() * s * 0.4, -r.next() * s * 0.4];
    for (let x = ox; x < w; x += s)
      for (let y = oy; y < h; y += s)
        list.push({
          type: 'image',
          source: tile,
          x,
          y,
          w: s,
          h: s,
          opacity: 0.15 + v('grain') * 0.65,
        });
  }
  if (f.scratch) {
    const k = v('scratch');
    /* 同一條直線會留好幾格 */
    const hold = createRandom(`line-${Math.floor(n / 9)}`);
    for (let i = 0; i < 2 + k * 3; i++)
      if (hold.next() < 0.35 + k * 0.3) {
        const x = hold.next() * w + r.signed() * 2;
        list.push(
          line(x, 0, x + hold.signed() * 6, h, {
            stroke: hold.next() < 0.7 ? '#fff8e8' : '#000000',
            width: hold.range(0.8, 2.2),
            opacity: 0.2 + 0.3 * k,
          }),
        );
      }
    let dust = '';
    let hair = '';
    for (let i = 0; i < 4 + k * 22; i++) {
      const [x, y, s] = [r.next() * w, r.next() * h, r.range(1, 5)];
      if (r.next() < 0.12)
        hair += `M${x} ${y}q${r.signed() * 40} ${r.signed() * 40} ${r.signed() * 50} ${r.signed() * 50}`;
      else dust += `M${x} ${y}l${s} ${r.signed() * s}l${-s * 0.4} ${s}z`;
    }
    list.push(path(dust, { fill: r.next() < 0.5 ? '#fffaf0' : '#0c0806', opacity: 0.75 }));
    if (hair) list.push(path(hair, { stroke: '#0c0806', width: 1.8, opacity: 0.6 }));
  }
  if (f.vignette)
    list.push(
      rect(0, 0, w, h, {
        fill: radial(
          w / 2,
          h / 2,
          Math.hypot(w, h) * 0.56,
          [0, 'rgba(0,0,0,0)'],
          [0.55, `rgba(0,0,0,${0.12 * v('vignette')})`],
          [1, `rgba(0,0,0,${0.92 * v('vignette')})`],
        ),
      }),
    );
  if (f.flicker)
    list.push(rect(0, 0, w, h, { fill: '#000000', opacity: r.next() * 0.26 * v('flicker') }));
  if (f.gate) {
    const m = Math.min(w, h) * (0.015 + v('gate') * 0.05);
    const q = m * 2.2;
    const jig = r.signed() * v('flicker') * 1.6;
    list.push(
      path(
        `M-9 -9v${h + 18}h${w + 18}v${-h - 18}z M${m + q} ${m + jig}h${w - 2 * m - 2 * q}q${q} 0 ${q} ${q}v${h - 2 * m - 2 * q}q0 ${q} ${-q} ${q}h${-(w - 2 * m - 2 * q)}q${-q} 0 ${-q} ${-q}v${-(h - 2 * m - 2 * q)}q0 ${-q} ${q} ${-q}z`,
        { fill: '#050403' },
      ),
    );
  }
  return list;
}
/** 收尾：k 從 0 到 1 */
function closeOf(d: ReelDoc, w: number, h: number, k: number): Shape[] {
  if (k <= 0) return [];
  if (d.last === 'cut')
    return k > 0.55
      ? [rect(0, 0, w, h, { fill: '#000000' })]
      : k > 0.4
        ? [rect(0, 0, w, h, { fill: '#ffffff' })]
        : [];
  if (d.last !== 'burn')
    return [
      rect(0, 0, w, h, { fill: d.last === 'white' ? '#ffffff' : '#000000', opacity: ease(k) }),
    ];
  const [cx, cy] = [w * 0.56, h * 0.46];
  const far = Math.hypot(w, h) * 0.78;
  const blob = (extra: number): string => {
    const g = createRandom('burn');
    const waves = Array.from(
      { length: 5 },
      () => [g.int(2, 9), g.range(0, 7), g.range(0.03, 0.13)] as const,
    );
    const size = Math.max(0, far * k ** 1.5 + extra);
    return smooth(
      Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2;
        const s =
          size *
          (1 + waves.reduce((sum, [n, at, amp]) => sum + Math.sin(a * n + at + k * 2) * amp, 0));
        return [cx + Math.cos(a) * s, cy + Math.sin(a) * s * 0.86] as const;
      }),
      true,
    );
  };
  const u = Math.min(w, h);
  return [
    path(blob(u * 0.07 * Math.min(1, k * 6)), { fill: '#3a1606', opacity: 0.55 }),
    path(blob(u * 0.045 * Math.min(1, k * 6)), { fill: '#1c0a04', opacity: 0.85 }),
    path(blob(u * 0.02 * Math.min(1, k * 6)), { fill: '#ff7a1e' }),
    path(blob(0), { fill: '#fff6da' }),
    rect(0, 0, w, h, { fill: '#000000', opacity: ease((k - 0.82) / 0.18) }),
  ];
}

/* ---------- 合起來 ---------- */
export function reelFrames(
  d: ReelDoc,
  stock: Stock,
): { plan: Plan; width: number; height: number; frame: (t: number) => Picture } {
  const [w, h] = RATIOS[d.ratio];
  const plan = planOf(d);
  const chat = commentsOf(d, plan);
  const shake = d.film.flicker / 100;
  const frame = (t: number): Picture => {
    const items: Shape[] = [];
    const n = Math.floor(t * 12);
    if (t < plan.leader) items.push(...leaderOf(w, h, t));
    else if (plan.opening && t < plan.opening[1]) {
      const [a, b] = plan.opening;
      items.push(...card(d, d.opening, w, h, (t - a) / (b - a), b - t, false));
    } else if (t < plan.photos[1]) {
      const body = SCENE[d.mode]({ d, p: plan, stock, w, h, t, lost: forgetAt(d, plan, t) });
      const j = createRandom(`shake-${n}`);
      const jump = shake * (j.next() < 0.05 ? 9 : 1.4);
      items.push(
        shake
          ? {
              type: 'group',
              x: w / 2 + j.signed() * jump * 0.4,
              y: h / 2 + j.signed() * jump,
              scale: 1.012,
              items: [{ type: 'group', x: -w / 2, y: -h / 2, items: body }],
            }
          : { type: 'group', items: body },
        ...captionOf(d, plan, w, h, t),
        ...closeOf(d, w, h, (t - plan.close) / (plan.photos[1] - plan.close)),
        /* 從黑的慢慢亮起來 */
        rect(0, 0, w, h, { fill: '#000000', opacity: 1 - ease((t - plan.photos[0]) / 0.8) }),
      );
    } else if (plan.ending) {
      const [a, b] = plan.ending;
      if (d.last === 'white')
        items.push(rect(0, 0, w, h, { fill: '#ffffff', opacity: 1 - ease((t - a) / 1) }));
      items.push(...card(d, d.ending, w, h, (t - a) / (b - a), b - t, d.roll));
    }
    items.push(...filmOf(d, stock, w, h, t), ...chatOf(d, chat, w, h, t));
    return { width: w, height: h, background: '#000000', items };
  };
  return { plan, width: w, height: h, frame };
}

/** 照片的顏色（改 RGBA 的陣列） */
export function applyTone(px: Uint8ClampedArray, tone: Tone): void {
  if (tone === 'color') return;
  for (let i = 0; i < px.length; i += 4) {
    const [r, g, b] = [px[i]!, px[i + 1]!, px[i + 2]!];
    const y = r * 0.299 + g * 0.587 + b * 0.114;
    if (tone === 'mono') {
      const v = (y - 128) * 1.12 + 128;
      px[i] = px[i + 1] = px[i + 2] = v;
    } else if (tone === 'sepia') {
      px[i] = 40 + y * 0.86;
      px[i + 1] = 26 + y * 0.78;
      px[i + 2] = 14 + y * 0.6;
    } else if (tone === 'faded') {
      /* 黑的變淺、偏暖、顏色淡一點 */
      px[i] = 26 + (r * 0.72 + y * 0.28) * 0.9;
      px[i + 1] = 20 + (g * 0.72 + y * 0.28) * 0.87;
      px[i + 2] = 30 + (b * 0.66 + y * 0.34) * 0.76;
    } else if (tone === 'cold') {
      px[i] = (r * 0.5 + y * 0.5) * 0.8;
      px[i + 1] = 8 + (g * 0.6 + y * 0.4) * 0.92;
      px[i + 2] = 26 + (b * 0.7 + y * 0.3) * 0.95;
    } else {
      px[i] = 24 + y * 0.95;
      px[i + 1] = y * 0.3 + (y > 190 ? (y - 190) * 1.2 : 0);
      px[i + 2] = y * 0.27 + (y > 190 ? (y - 190) * 1.1 : 0);
    }
  }
}
