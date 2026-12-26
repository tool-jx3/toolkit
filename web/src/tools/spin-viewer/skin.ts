/** 展示用的貼圖（規格 3.7）：底座的上面與側面、名牌、背板、佈景。材質與圖案都用程式畫 */
import { type AssetImageRef, loadAssetBitmaps } from '@/core/assets';
import type { SpinSkin } from '@/core/spin/stage';
import { drawPicture, type Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  circle,
  createRandom,
  fitSize,
  lightness,
  line,
  linear,
  mix,
  path,
  polygon,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import { type SceneKind, type SceneTime, scenery } from '@/core/vector/scenery';
import type { Display, Layout } from './display';
import { assets } from './model';
import { type Canvas, canvasOf, penFor } from './pictures';

type Pen = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/** 圖元畫在現有的圖上面 */
export function over(g: Pen, items: readonly Shape[]): void {
  const { width, height } = g.canvas;
  const c = canvasOf(width, height);
  drawPicture(penFor(c), { width, height, items: [...items] });
  g.drawImage(c, 0, 0);
}

/* ---------- 材質 ---------- */
export function wood(g: Pen, w: number, h: number, color: string, wide: number): void {
  const r = createRandom(`wood-${color}`).next;
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  /* 一片一片的板子，每片深淺差一點 */
  for (let y = 0, i = 0; y < h; y += wide, i++) {
    g.fillStyle = mix(color, i % 2 ? '#000000' : '#ffffff', 0.03 + r() * 0.07);
    g.fillRect(0, y, w, wide);
    const lines = Math.max(5, Math.round(wide / 4));
    for (let k = 0; k < lines; k++) {
      const y0 = y + (wide * (k + r())) / lines;
      const bend = (r() - 0.5) * wide * 0.3;
      g.strokeStyle = mix(color, r() < 0.7 ? '#1a0d04' : '#ffe9c8', 0.18 + r() * 0.2);
      g.globalAlpha = 0.25 + r() * 0.35;
      g.lineWidth = 0.6 + r() * 1.6;
      g.beginPath();
      g.moveTo(0, y0);
      g.bezierCurveTo(w * 0.3, y0 + bend, w * 0.6, y0 - bend, w, y0 + bend * 0.4);
      g.stroke();
    }
    g.globalAlpha = 0.5;
    g.fillStyle = mix(color, '#000000', 0.55);
    if (i) g.fillRect(0, y - 0.8, w, 1.6);
    g.globalAlpha = 1;
  }
}
function marble(g: Pen, w: number, h: number, color: string): void {
  const r = createRandom('marble').next;
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  const vein = mix(color, '#5b6070', 0.75);
  const size = Math.max(w, h);
  for (let i = 0; i < 16; i++) {
    let x = r() * w;
    let y = r() * h;
    let a = 0.7 + (r() - 0.5) * 0.9;
    g.strokeStyle = vein;
    g.globalAlpha = 0.08 + r() * 0.2;
    g.lineWidth = i < 5 ? size * (0.008 + r() * 0.02) : 0.7 + r() * 1.6;
    g.filter = i < 5 ? `blur(${size * 0.012}px)` : 'none';
    g.beginPath();
    x -= Math.cos(a) * size * 0.5;
    y -= Math.sin(a) * size * 0.5;
    g.moveTo(x, y);
    for (let k = 0; k < 26; k++) {
      a += (r() - 0.5) * 0.55;
      x += Math.cos(a) * size * 0.045;
      y += Math.sin(a) * size * 0.045;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.filter = 'none';
  g.globalAlpha = 1;
}
/** 拉絲金屬的上面：一圈一圈反光 */
function brushed(g: Pen, size: number, color: string): void {
  const f = g.createConicGradient(0.6, size / 2, size / 2);
  const n = 12;
  for (let i = 0; i <= n; i++)
    f.addColorStop(i / n, mix(color, i % 2 ? '#ffffff' : '#141008', i % 2 ? 0.5 : 0.22));
  g.fillStyle = f;
  g.fillRect(0, 0, size, size);
  const r = createRandom('brushed').next;
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = r() < 0.5 ? '#ffffff' : '#000000';
    g.globalAlpha = 0.05 + r() * 0.08;
    g.lineWidth = 0.8;
    g.beginPath();
    g.arc(size / 2, size / 2, (r() * size) / 1.4, 0, TAU);
    g.stroke();
  }
  g.globalAlpha = 1;
}
const metal = (d: Display) => (d.base === 'gold' ? '#c9a14a' : '#b9c2cd');

/** 底座的上面；square 的時候圖案留在中間的圓裡 */
function topOf(d: Display, size: number): Canvas {
  const c = canvasOf(size, size);
  const g = penFor(c);
  const base = d.baseColor;
  if (d.base === 'wood') wood(g, size, size, base, size / 5);
  else if (d.base === 'marble') marble(g, size, size, base);
  else if (d.base === 'gold' || d.base === 'silver') brushed(g, size, metal(d));
  else if (d.base === 'clear') {
    g.fillStyle = base;
    g.globalAlpha = 0.34;
    g.fillRect(0, 0, size, size);
    g.globalAlpha = 1;
  } else {
    const f = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.7);
    f.addColorStop(0, mix(base, '#ffffff', d.base === 'gloss' ? 0.16 : 0.05));
    f.addColorStop(1, mix(base, '#000000', 0.08));
    g.fillStyle = f;
    g.fillRect(0, 0, size, size);
  }
  over(g, topMarks(d, size));
  return c;
}
export function topMarks(d: Display, size: number): Shape[] {
  const [o, t] = [size / 2, d.trim];
  const at = (r: number, a: number): [number, number] => [
    o + Math.sin(a * DEG) * r,
    o - Math.cos(a * DEG) * r,
  ];
  const ring = (r: number, width: number, opacity = 1) =>
    circle(o, o, r, { stroke: t, width, opacity });
  const R = size * 0.46;
  const thin = size * 0.004;
  if (d.top === 'plain') return [ring(R, thin * 1.6, 0.6)];
  if (d.top === 'dial')
    return [
      ring(R, thin * 1.6, 0.8),
      ring(R * 0.8, thin, 0.55),
      ...Array.from({ length: 72 }, (_, i) => {
        const long = i % 18 === 0 ? 0.16 : i % 6 === 0 ? 0.1 : 0.05;
        const [a, b] = [at(R * 0.96, i * 5), at(R * (0.96 - long), i * 5)];
        return line(a[0], a[1], b[0], b[1], {
          stroke: t,
          width: i % 18 === 0 ? thin * 2.6 : i % 6 === 0 ? thin * 1.6 : thin,
          opacity: i % 6 === 0 ? 0.9 : 0.55,
        });
      }),
    ];
  if (d.top === 'grid') {
    /* 戰棋的格子：正中間一格 */
    const n = 5;
    const s = size / n;
    return [
      ...Array.from({ length: n - 1 }, (_, i) => [
        line((i + 1) * s, 0, (i + 1) * s, size, { stroke: t, width: thin * 1.8, opacity: 0.75 }),
        line(0, (i + 1) * s, size, (i + 1) * s, { stroke: t, width: thin * 1.8, opacity: 0.75 }),
      ]).flat(),
      rect(2 * s, 2 * s, s, s, { stroke: t, width: thin * 4 }),
    ];
  }
  if (d.top === 'check') {
    const n = 8;
    const s = size / n;
    return Array.from({ length: n * n }, (_, i) => i)
      .filter((i) => ((i % n) + Math.floor(i / n)) % 2)
      .map((i) => rect((i % n) * s, Math.floor(i / n) * s, s, s, { fill: t, opacity: 0.75 }));
  }
  if (d.top === 'stars') {
    const r = createRandom('stars').next;
    return [
      ring(R, thin * 1.6, 0.8),
      ...Array.from({ length: 34 }, (_, i) => {
        const a = i * 137.5;
        const p = at(R * 0.92 * Math.sqrt((i + 1) / 34), a);
        const s = size * (0.012 + r() * 0.026);
        return path(polygon(star(p[0], p[1], s, i % 3 ? 4 : 5, i % 3 ? 0.28 : 0.45, a)), {
          fill: t,
          opacity: 0.55 + r() * 0.45,
        });
      }),
    ];
  }
  if (d.top === 'petals')
    return [
      ring(R, thin * 1.6, 0.8),
      ring(R * 0.94, thin, 0.5),
      ...Array.from({ length: 12 }, (_, i): Shape => {
        const [x, y] = at(R * 0.7, i * 30);
        const s = R * 0.23;
        return {
          type: 'group',
          x,
          y,
          rotate: i * 30,
          items: Array.from(
            { length: 5 },
            (_, k): Shape => ({
              type: 'group',
              rotate: k * 72,
              items: [
                path(
                  `M0 0C${-s * 0.55} ${-s * 0.4} ${-s * 0.4} ${-s} 0 ${-s * 0.82}C${s * 0.4} ${-s} ${s * 0.55} ${-s * 0.4} 0 0Z`,
                  { fill: t, opacity: i % 2 ? 0.9 : 0.6 },
                ),
              ],
            }),
          ),
        };
      }),
    ];
  if (d.top === 'emblem')
    return [
      ring(R, thin * 2.2),
      ring(R * 0.93, thin),
      emblem(d.emblem, o, o, R * 1.45, { fill: t, line: d.baseColor }),
    ];
  /* 魔法陣 */
  const tri = (r: number, turn: number, n: number, step: number, width: number, opacity: number) =>
    path(polygon(Array.from({ length: n }, (_, i) => at(r, turn + ((i * step) % n) * (360 / n)))), {
      stroke: t,
      width,
      opacity,
      join: 'round',
    });
  return [
    ring(R, thin * 2.6),
    ring(R * 0.95, thin),
    ring(R * 0.8, thin * 1.4),
    ring(R * 0.42, thin * 1.6),
    ring(R * 0.38, thin),
    tri(R * 0.8, 0, 3, 1, thin * 2, 1),
    tri(R * 0.8, 180, 3, 1, thin * 2, 1),
    tri(R * 0.42, 15, 12, 5, thin, 0.8),
    ...Array.from({ length: 36 }, (_, i): Shape => {
      /* 外圈一格一格的刻紋，不是哪一種真的文字 */
      const [x, y] = at(R * 0.875, i * 10);
      const s = R * 0.05;
      const k = i % 6;
      const d0 = [
        `M${-s} ${s}L0 ${-s}L${s} ${s}`,
        `M0 ${-s}V${s}M${-s} 0H${s}`,
        `M${-s} ${-s}H${s}L${-s} ${s}H${s}`,
        `M${-s} 0A${s} ${s} 0 1 1 ${s} 0M0 0V${s}`,
        `M${-s} ${-s}L${s} ${s}M${s} ${-s}L0 0`,
        `M0 ${-s}L${s} 0L0 ${s}L${-s} 0Z`,
      ][k]!;
      return {
        type: 'group',
        x,
        y,
        rotate: i * 10,
        items: [path(d0, { stroke: t, width: thin * 1.3, cap: 'round', join: 'round' })],
      };
    }),
    ...Array.from({ length: 6 }, (_, i) => {
      const [x, y] = at(R * 0.8, i * 60);
      return circle(x, y, R * 0.055, { fill: d.baseColor, stroke: t, width: thin * 1.8 });
    }),
  ];
}

/** 名牌上的字；沒有名字、沒有第二行就沒有名牌 */
export const plateText = (d: Display, title: string): string[] =>
  d.plate && d.base !== 'none' ? [title.trim(), d.sub.trim()].filter(Boolean) : [];
/** 側面攤平一圈：四面一樣寬，正面在最左邊那四分之一 */
function sideOf(d: Display, title: string, w: number, h: number): Canvas {
  const c = canvasOf(w, h);
  const g = penFor(c);
  const base = d.base === 'gold' || d.base === 'silver' ? metal(d) : d.baseColor;
  if (d.base === 'wood') wood(g, w, h, base, h * 1.01);
  else if (d.base === 'marble') marble(g, w, h, base);
  else {
    if (d.base === 'clear') g.globalAlpha = 0.42;
    const f = g.createLinearGradient(0, 0, 0, h);
    const shiny = d.base !== 'color' && d.base !== 'clear';
    f.addColorStop(0, mix(base, '#ffffff', shiny ? 0.42 : 0.14));
    f.addColorStop(0.16, mix(base, '#ffffff', shiny ? 0.12 : 0.04));
    f.addColorStop(0.62, base);
    f.addColorStop(1, mix(base, '#000000', 0.26));
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
  }
  const lines = plateText(d, title);
  const items: Shape[] = [
    rect(0, 0, w, h * 0.045, { fill: '#ffffff', opacity: 0.4 }),
    rect(0, h * 0.95, w, h * 0.05, { fill: '#000000', opacity: 0.28 }),
  ];
  if (lines.length) {
    const max = (w / 4) * 0.68;
    const sizes = lines.map((t, i) =>
      fitSize(t, h * (lines.length === 1 ? 0.5 : i ? 0.24 : 0.4), max - h * 0.5),
    );
    const wide = Math.min(
      max,
      Math.max(w / 14, ...lines.map((t, i) => arcWidth(t, sizes[i]!))) + h * 0.9,
    );
    const cx = w / 8;
    const back = lightness(d.trim) > 0.5 ? '#16171d' : '#f7f3ea';
    const [x, y, ph] = [cx - wide / 2, h * 0.13, h * 0.74];
    items.push(
      rect(x, y + h * 0.03, wide, ph, { fill: '#000000', opacity: 0.25, radius: h * 0.08 }),
      rect(x, y, wide, ph, {
        fill: linear(x, y, x + wide, y + ph, [0, mix(back, '#ffffff', 0.12)], [1, back]),
        stroke: d.trim,
        width: h * 0.025,
        radius: h * 0.08,
      }),
      ...lines.map((t, i) =>
        text(t, cx, lines.length === 1 ? h * 0.505 : i ? h * 0.7 : h * 0.39, sizes[i]!, {
          fill: d.trim,
          weight: i ? 500 : 700,
          anchor: 'middle',
        }),
      ),
    );
  }
  over(g, items);
  return c;
}
const arcWidth = (t: string, size: number): number =>
  [...t].reduce((n, ch) => n + (ch.charCodeAt(0) < 256 ? 0.58 : 1), 0) * size;

/* ---------- 背板與佈景 ---------- */
const landscape = (w: number, h: number, scene: SceneKind, time: SceneTime): Shape[] =>
  scenery(w, h, {
    scene,
    time,
    seed: 7,
    mist: 45,
    layers: 5,
    light: { x: 0.68, y: 0.24 },
    clouds: 45,
    front: false,
    details: true,
  });
const cover = (g: Pen, img: CanvasImageSource & { width: number; height: number }): void => {
  const { width: w, height: h } = g.canvas;
  const k = Math.max(w / img.width, h / img.height);
  g.drawImage(
    img,
    (w - img.width * k) / 2,
    (h - img.height * k) / 2,
    img.width * k,
    img.height * k,
  );
};
type Bitmaps = Map<string, ImageBitmap | null>;
const bitmapOf = (map: Bitmaps, ref: AssetImageRef | null) => (ref && map.get(ref.id)) || null;

function cardOf(d: Display, w: number, h: number, map: Bitmaps): Canvas | null {
  if (d.card === 'none') return null;
  const own = bitmapOf(map, d.cardImage);
  if (d.card === 'own' && !own) return null;
  const c = canvasOf(w, h);
  const g = penFor(c);
  const k = d.cardColor;
  if (d.card === 'own') {
    cover(g, own!);
    return c;
  }
  if (d.card === 'view') {
    over(g, landscape(w, h, d.cardView, d.cardTime));
    return c;
  }
  const dark = d.card === 'stars';
  const f = g.createLinearGradient(0, 0, 0, h);
  f.addColorStop(0, dark ? mix(k, '#05060f', 0.86) : k);
  f.addColorStop(
    1,
    dark ? mix(k, '#0b0d1c', 0.5) : mix(k, '#ffffff', d.card === 'sky' ? 0.78 : 0.35),
  );
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  const r = createRandom(`card-${d.card}`).next;
  const items: Shape[] = [];
  if (dark)
    for (let i = 0; i < 90; i++) {
      const [x, y] = [r() * w, r() * h];
      const s = w * (0.003 + r() ** 4 * 0.022);
      items.push(
        s > w * 0.01
          ? path(polygon(star(x, y, s * 1.8, 4, 0.18)), { fill: '#ffffff', opacity: 0.9 })
          : circle(x, y, s, { fill: '#ffffff', opacity: 0.4 + r() * 0.6 }),
      );
    }
  if (d.card === 'rays')
    for (let i = 0; i < 18; i++) {
      const [a, b] = [i * 20 * DEG, (i * 20 + 10) * DEG];
      const [x, y, l] = [w / 2, h * 0.42, w + h];
      items.push(
        path(
          polygon([
            [x, y],
            [x + Math.cos(a) * l, y + Math.sin(a) * l],
            [x + Math.cos(b) * l, y + Math.sin(b) * l],
          ]),
          { fill: '#ffffff', opacity: 0.38 },
        ),
      );
    }
  if (d.card === 'dots')
    for (let y = 0, j = 0; y <= h + 20; y += w / 9, j++)
      for (let x = j % 2 ? w / 18 : 0; x <= w; x += w / 9)
        items.push(circle(x, y, w * 0.022, { fill: '#ffffff', opacity: 0.7 }));
  if (d.card === 'check')
    for (let i = 0; i * (w / 8) < Math.max(w, h); i += 2)
      items.push(
        rect(0, (i * w) / 8, w, w / 8, { fill: '#ffffff', opacity: 0.34 }),
        rect((i * w) / 8, 0, w / 8, h, { fill: '#ffffff', opacity: 0.34 }),
      );
  if (d.card === 'sky')
    for (let i = 0; i < 7; i++) {
      const [x, y, s] = [
        r() * w,
        h * (0.1 + 0.62 * ((i + r() * 0.6) / 7)),
        w * (0.07 + r() * 0.07),
      ];
      for (const [dx, dy, q] of [
        [0, 0, 1],
        [-1, 0.25, 0.7],
        [1.05, 0.2, 0.75],
        [0.5, 0.3, 0.7],
        [-0.45, 0.3, 0.7],
      ] as const)
        items.push(circle(x + dx * s, y + dy * s, s * q, { fill: '#ffffff', opacity: 0.8 }));
    }
  over(g, items);
  return c;
}

/** 桌面：從 y 往下 */
function table(g: Pen, y: number, paint: (g: Pen, w: number, h: number) => void): void {
  const { width: w, height: h } = g.canvas;
  const deep = Math.max(2, h - y);
  const c = canvasOf(w, deep);
  paint(penFor(c), w, deep);
  g.drawImage(c, 0, y);
  const f = g.createLinearGradient(0, y, 0, h);
  f.addColorStop(0, 'rgba(0,0,0,.28)');
  f.addColorStop(0.2, 'rgba(0,0,0,.04)');
  f.addColorStop(1, 'rgba(0,0,0,.3)');
  g.fillStyle = f;
  g.fillRect(0, y, w, deep);
}
const radialFill = (
  g: Pen,
  x: number,
  y: number,
  r: number,
  stops: readonly (readonly [number, string])[],
): void => {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [t, c] of stops) f.addColorStop(t, c);
  g.fillStyle = f;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
};
/** 糊：縮小再放大也行，但有 filter 的瀏覽器用 filter；四邊先放大一點才不會變透明 */
function soften(c: Canvas, px: number): Canvas {
  if (px < 0.5) return c;
  const out = canvasOf(c.width, c.height);
  const g = penFor(out);
  g.filter = `blur(${px}px)`;
  const e = px * 3;
  g.drawImage(c, -e, -e, c.width + e * 2, c.height + e * 2);
  g.filter = 'none';
  return out;
}
/** 佈景：w × h 整個畫面；y 是底座後緣大約的高度（桌子的邊） */
function sceneOf(d: Display, w: number, h: number, y: number, map: Bitmaps): Canvas | null {
  if (d.scene === 'none') return null;
  const own = bitmapOf(map, d.sceneImage);
  if (d.scene === 'own' && !own) return null;
  let c = canvasOf(w, h);
  let g = penFor(c);
  const r = createRandom(`scene-${d.scene}`).next;
  if (d.scene === 'own' || d.scene === 'view') {
    if (own && d.scene === 'own') cover(g, own);
    else over(g, landscape(w, h, d.sceneView, d.sceneTime));
    return soften(c, (h * d.blur) / 5000);
  }
  if (d.scene === 'studio' || d.scene === 'pastel' || d.scene === 'black') {
    const [hi, lo, floor, edge] = {
      studio: ['#fdfbf6', '#e9e3d8', '#f6f2ea', '#d6cdbd'],
      pastel: ['#fff4fb', '#d3dcfb', '#ffe6f2', '#c9c9f2'],
      black: ['#4a4f60', '#14161d', '#262a35', '#08090d'],
    }[d.scene] as [string, string, string, string];
    radialFill(g, w * 0.5, h * 0.36, Math.hypot(w, h) * 0.62, [
      [0, hi],
      [0.45, mix(hi, lo, 0.45)],
      [1, lo],
    ]);
    /* 牆和地板慢慢接起來 */
    const f = g.createLinearGradient(0, y - h * 0.09, 0, h);
    f.addColorStop(0, `${mix(floor, edge, 0.25)}00`);
    f.addColorStop(0.3, floor);
    f.addColorStop(1, edge);
    g.fillStyle = f;
    g.fillRect(0, y - h * 0.09, w, h);
    return c;
  }
  if (d.scene === 'space') {
    const f = g.createLinearGradient(0, 0, w * 0.4, h);
    f.addColorStop(0, '#0a0b20');
    f.addColorStop(0.55, '#241a52');
    f.addColorStop(1, '#0c0a22');
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    for (const [x, y0, s, col] of [
      [0.24, 0.3, 0.55, 'rgba(122,70,214,.5)'],
      [0.8, 0.22, 0.5, 'rgba(50,110,214,.42)'],
      [0.62, 0.74, 0.5, 'rgba(210,80,170,.26)'],
    ] as const)
      radialFill(g, w * x, h * y0, Math.max(w, h) * s, [
        [0, col],
        [1, 'rgba(0,0,0,0)'],
      ]);
    g.globalCompositeOperation = 'source-over';
    over(
      g,
      Array.from({ length: 190 }, () => {
        const [x, y0] = [r() * w, r() * h];
        const s = h * (0.0009 + r() ** 5 * 0.009);
        return s > h * 0.0042
          ? path(polygon(star(x, y0, s * 2, 4, 0.16)), { fill: '#ffffff', opacity: 0.95 })
          : circle(x, y0, s, { fill: '#ffffff', opacity: 0.35 + r() * 0.65 });
      }),
    );
    return c;
  }
  if (d.scene === 'neon') {
    g.fillStyle = '#0a0b16';
    g.fillRect(0, 0, w, h);
    radialFill(g, w * 0.16, h * 0.34, h * 0.62, [
      [0, 'rgba(255,44,150,.5)'],
      [1, 'rgba(255,44,150,0)'],
    ]);
    radialFill(g, w * 0.86, h * 0.38, h * 0.62, [
      [0, 'rgba(24,190,255,.48)'],
      [1, 'rgba(24,190,255,0)'],
    ]);
    for (const [x, tilt, col] of [
      [0.13, 0.05, '#ff5fb4'],
      [0.2, 0.05, '#ff5fb4'],
      [0.82, -0.05, '#5cdcff'],
      [0.89, -0.05, '#5cdcff'],
    ] as const) {
      for (const [wide, a] of [
        [h * 0.05, 0.1],
        [h * 0.022, 0.25],
        [h * 0.008, 1],
      ] as const) {
        g.strokeStyle = a === 1 ? mix(col, '#ffffff', 0.7) : col;
        g.globalAlpha = a;
        g.lineCap = 'round';
        g.lineWidth = wide;
        g.beginPath();
        g.moveTo(w * x, h * 0.08);
        g.lineTo(w * (x + tilt), h * 0.68);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
    table(g, y, (p, tw, th) => {
      const f = p.createLinearGradient(0, 0, tw, 0);
      f.addColorStop(0, '#471a4a');
      f.addColorStop(0.5, '#14142a');
      f.addColorStop(1, '#123c58');
      p.fillStyle = f;
      p.fillRect(0, 0, tw, th);
    });
    return c;
  }
  if (d.scene === 'desk') {
    const f = g.createLinearGradient(0, 0, 0, y);
    f.addColorStop(0, '#e8d6b8');
    f.addColorStop(1, '#b98f64');
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    /* 窗子與桌上模糊的東西 */
    g.fillStyle = '#fff8e6';
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ])
      g.fillRect(w * (0.06 + a! * 0.17), h * (0.06 + b! * 0.27), w * 0.155, h * 0.25);
    const books = ['#7b3f35', '#3f5c56', '#a8803e', '#4a4668', '#8c5a3a', '#5d6e44'];
    let x = w * 0.7;
    for (let i = 0; x < w * 1.02; i++) {
      const wide = w * (0.028 + r() * 0.03);
      const tall = h * (0.2 + r() * 0.12);
      g.fillStyle = books[i % books.length]!;
      g.fillRect(x, y - tall, wide, tall);
      x += wide + 1;
    }
    c = soften(c, h * 0.014);
    g = penFor(c);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `rgba(255,232,180,${0.06 + r() * 0.14})`;
      g.beginPath();
      g.arc(r() * w, r() * y * 0.9, h * (0.012 + r() * 0.03), 0, TAU);
      g.fill();
    }
    table(g, y, (p, tw, th) => wood(p, tw, th, '#8f5d36', Math.max(10, th / 4)));
    return c;
  }
  /* 展示櫃：木頭的格子，上面有一盞燈 */
  wood(g, w, h, '#4a2c1a', h / 7);
  radialFill(g, w / 2, h * 0.05, h * 0.95, [
    [0, 'rgba(255,224,160,.72)'],
    [0.35, 'rgba(255,196,120,.3)'],
    [1, 'rgba(20,8,2,.62)'],
  ]);
  const edge = Math.min(w * 0.07, h * 0.055);
  table(g, y, (p, tw, th) => wood(p, tw, th, '#6e4427', Math.max(8, th / 3)));
  for (const [x, y0, rw, rh] of [
    [0, 0, edge, h],
    [w - edge, 0, edge, h],
    [0, 0, w, edge],
    [0, h - edge * 0.9, w, edge],
  ] as const) {
    const b = canvasOf(rw, rh);
    wood(penFor(b), b.width, b.height, '#5f3a20', edge);
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = edge * 0.7;
    g.drawImage(b, x, y0);
    g.shadowBlur = 0;
  }
  return c;
}

/* ---------- 一起準備 ---------- */
export type Skin = SpinSkin<Canvas>;
export const NO_SKIN: Skin = { top: null, side: null, card: null, scene: null };
/** 會影響貼圖的設定 */
export const skinKey = (d: Display, title: string, at: Layout | null): string =>
  at && d.cover !== 'off'
    ? JSON.stringify([
        [at.width, at.height, at.stage.foot, at.stage.r, at.stage.tall, at.stage.baseR],
        [d.cover, d.base, d.baseColor, d.top, d.emblem, d.trim],
        plateText(d, title),
        [d.card, d.cardColor, d.cardView, d.cardTime, d.cardImage?.id],
        [d.scene, d.sceneView, d.sceneTime, d.sceneImage?.id, d.blur],
      ])
    : '';
export async function makeSkin(d: Display, title: string, at: Layout): Promise<Skin> {
  if (d.cover === 'off') return NO_SKIN;
  const ids = [
    d.card === 'own' ? d.cardImage : null,
    d.scene === 'own' ? d.sceneImage : null,
  ].flatMap((x) => x?.id ?? []);
  const map: Bitmaps = ids.length ? await loadAssetBitmaps(assets, ids) : new Map();
  return paintSkin(d, title, at, map);
}
/** quick：縮圖用，貼圖小一點 */
export function paintSkin(
  d: Display,
  title: string,
  { width, height, stage: s }: Layout,
  map: Bitmaps = new Map(),
  quick = false,
): Skin {
  if (d.cover === 'off') return NO_SKIN;
  const H = quick ? height : Math.max(720, height);
  const wide = quick ? 512 : 2048;
  const around = s.square ? s.baseR * 8 : s.baseR * TAU;
  const half = s.cover === 'box' ? 0.9 : 0.74;
  const cardH = quick ? 160 : 900;
  const back = s.foot - s.baseR * Math.sin(s.pitch) * 0.5;
  return {
    top: s.base ? topOf(d, quick ? 128 : 720) : null,
    side: s.base ? sideOf(d, title, wide, Math.max(8, Math.round((wide * s.base) / around))) : null,
    card:
      s.cover === 'none'
        ? null
        : cardOf(
            d,
            Math.round(
              (cardH * s.r * 2 * half) / (s.tall * 0.945 - (s.cover === 'dome' ? s.r * 0.2 : 0)),
            ),
            cardH,
            map,
          ),
    scene: sceneOf(d, Math.round((width * H) / height), H, (back * H) / height, map),
  };
}
