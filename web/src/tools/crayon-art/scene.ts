/** 把整張圖畫出來：背景框、散落的塗鴉、貼紙白邊、每個東西。每個東西畫一次就留著，搬動時只是重新疊 */
import { faceFont } from '@/core/fonts/faces';
import { createRandom } from '@/core/timeline/random';
import { drawDoodle } from './doodles';
import { curve, type Mark, mix, type Pt, poly, starPts } from './marks';
import {
  type ArtDoc,
  FONTS,
  LINE_HEIGHT,
  localBox,
  marksOf,
  type Obj,
  placementOf,
  type Stroke,
  sizeOf,
  textLines,
} from './model';
import {
  type Canvas,
  type Ctx,
  ctxOf,
  type Ink,
  type Mat,
  newCanvas,
  paintMarks,
  paintStroke,
  paperTexture,
  placed,
  roughText,
  type Sprite,
  times,
} from './paint';

/* ---------- 東西 → 圖 ---------- */

interface Drawn {
  body: Sprite;
  edge: Sprite | null;
}
const cache = new Map<string, Drawn>();
const MAX_CACHE = 700;
let pixels = 0;
const MAX_PIXELS = 90_000_000;
const area = (d: Drawn) =>
  d.body.canvas.width * d.body.canvas.height +
  (d.edge ? d.edge.canvas.width * d.edge.canvas.height : 0);
function remember(key: string, make: () => Drawn): Drawn {
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const d = make();
  cache.set(key, d);
  pixels += area(d);
  for (const [k, v] of cache) {
    if (cache.size <= MAX_CACHE && pixels <= MAX_PIXELS) break;
    if (k === key) break;
    cache.delete(k);
    pixels -= area(v);
  }
  return d;
}
const ids = new WeakMap<object, number>();
let nextId = 1;
/** 內容很長的（零件、筆畫）用編號代替整串 */
const idOf = (o: object): number => {
  const hit = ids.get(o);
  if (hit) return hit;
  ids.set(o, nextId);
  return nextId++;
};
const seedFrom = (text: string): number => {
  let h = 7;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
  return (Math.abs(h) % 9973) + 1;
};

const usesEdge = (o: Obj): boolean => o.kind !== 'doodle' && (o.kind !== 'text' || o.edge);

function inkOf(d: ArtDoc, o: { id: string; scale: number }, k: number, frame: number): Ink {
  /* 東西縮小時筆只跟著細一點，像同一枝筆畫的 */
  const s = Math.min(1.7, Math.max(0.42, Math.sqrt(o.scale / 100)));
  return {
    line: d.line,
    pen: d.pen * s * k,
    rough: d.rough / 100,
    wash: d.wash / 100,
    grain: k,
    seed: seedFrom(o.id) + frame * 131,
  };
}

function paintText(o: Extract<Obj, { kind: 'text' }>, k: number, ink: Ink): Sprite {
  const m = placed(0, 0, o.turn, (o.scale / 100) * k, o.flip);
  const b = localBox(o);
  const r = Math.hypot(b.w, b.h) * 0.5 * (o.scale / 100) * k + 12 * k;
  const c = newCanvas(r * 2, r * 2);
  const g = ctxOf(c);
  g.setTransform(m[0], m[1], m[2], m[3], r, r);
  g.font = faceFont(`400 ${o.size}px "${FONTS[o.font][1]}", "Noto Sans TC", sans-serif`);
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillStyle = o.color;
  g.strokeStyle = o.color;
  g.lineJoin = 'round';
  g.lineWidth = o.font === 'pixel' ? 0.01 : o.size * 0.035;
  const rnd = createRandom(ink.seed);
  const lines = textLines(o.text);
  lines.forEach((line, i) => {
    const y = (i - (lines.length - 1) / 2) * o.size * LINE_HEIGHT;
    const chars = [...line];
    const widths = chars.map((ch) => g.measureText(ch).width);
    let x = -widths.reduce((a, v) => a + v, 0) / 2;
    chars.forEach((ch, j) => {
      g.save();
      g.translate(x + widths[j]! / 2, y);
      if (o.wobble) {
        g.translate(0, rnd.signed() * o.size * 0.05);
        g.rotate(rnd.signed() * 0.11);
      }
      g.strokeText(ch, -widths[j]! / 2, 0);
      g.fillText(ch, -widths[j]! / 2, 0);
      g.restore();
      x += widths[j]!;
    });
  });
  roughText(c, ink);
  return { canvas: c, x: -r, y: -r };
}

function paintDraw(o: Extract<Obj, { kind: 'draw' }>, k: number, ink: Ink): Sprite {
  const s = (o.scale / 100) * k;
  const m = placed(0, 0, o.turn, s, o.flip);
  const b = localBox(o);
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of [
    [b.x, b.y],
    [b.x + b.w, b.y],
    [b.x, b.y + b.h],
    [b.x + b.w, b.y + b.h],
  ] as const) {
    const [u, v] = [m[0] * x + m[2] * y, m[1] * x + m[3] * y];
    x0 = Math.min(x0, u);
    x1 = Math.max(x1, u);
    y0 = Math.min(y0, v);
    y1 = Math.max(y1, v);
  }
  const pad = 14 * k + ink.pen;
  const [x, y] = [Math.floor(x0 - pad), Math.floor(y0 - pad)];
  const [w, h] = [Math.ceil(x1 - x0 + pad * 2), Math.ceil(y1 - y0 + pad * 2)];
  /* 顏色永遠在線的下面 */
  const [color, top, layer] = [newCanvas(w, h), newCanvas(w, h), newCanvas(w, h)];
  const at = times([1, 0, 0, 1, -x, -y], m);
  o.strokes.forEach((v, i) => {
    paintStroke({ color: ctxOf(color), line: ctxOf(top), layer: ctxOf(layer), w, h }, v, at, s, {
      ...ink,
      seed: ink.seed + i * 13,
    });
  });
  ctxOf(color).drawImage(top, 0, 0);
  return { canvas: color, x, y };
}

/** 往外長一圈的白邊；fill 時圍起來的洞也補白 */
function edgeOf(body: Sprite, size: number, color: string, fill: boolean): Sprite | null {
  if (size < 0.5 && !fill) return null;
  const pad = Math.ceil(size) + 2;
  const [w, h] = [body.canvas.width + pad * 2, body.canvas.height + pad * 2];
  const c = newCanvas(w, h);
  const g = ctxOf(c);
  const n = Math.max(12, Math.min(48, Math.ceil(size * 2.4)));
  for (let ring = size; ring > 0.5; ring -= Math.max(4, size * 0.45))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.drawImage(body.canvas, pad + Math.cos(a) * ring, pad + Math.sin(a) * ring);
    }
  g.drawImage(body.canvas, pad, pad);
  if (fill) fillHoles(c, g);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  /* 疊兩次讓半透明的邊變實 */
  g.globalCompositeOperation = 'source-over';
  g.drawImage(c, 0, 0);
  return { canvas: c, x: body.x - pad, y: body.y - pad };
}
function fillHoles(c: Canvas, g: Ctx) {
  const q = Math.max(1, Math.max(c.width, c.height) / 360);
  const [w, h] = [Math.ceil(c.width / q) + 2, Math.ceil(c.height / q) + 2];
  const small = newCanvas(w, h);
  const s = ctxOf(small);
  s.drawImage(c, 1, 1, w - 2, h - 2);
  const img = s.getImageData(0, 0, w, h);
  const out = new Uint8Array(w * h);
  const stack = [0];
  out[0] = 1;
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= w * h || out[j] || img.data[j * 4 + 3]! > 100) continue;
      out[j] = 1;
      stack.push(j);
    }
  }
  for (let i = 0; i < w * h; i++) img.data[i * 4 + 3] = out[i] ? 0 : 255;
  s.putImageData(img, 0, 0);
  g.globalCompositeOperation = 'destination-over';
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, 1, 1, w - 2, h - 2, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-over';
}

function drawn(d: ArtDoc, o: Obj, k: number, frame: number, fonts: number): Drawn {
  const ink = inkOf(d, o, k, frame);
  const what =
    o.kind === 'animal'
      ? idOf(o.look)
      : o.kind === 'draw'
        ? `${idOf(o.strokes)}${o.solid}`
        : o.kind === 'item'
          ? `${o.item}${o.a}${o.b}`
          : o.kind === 'doodle'
            ? `${o.shape}${o.color}`
            : JSON.stringify([o.text, o.font, o.size, o.color, o.wobble, fonts]);
  const edge = usesEdge(o) ? d.edge * k : 0;
  const key = [
    o.kind,
    what,
    o.scale,
    o.turn,
    o.flip,
    k,
    edge,
    d.edgeColor,
    ...Object.values(ink),
  ].join('|');
  return remember(key, () => {
    const m: Mat = placed(0, 0, o.turn, (o.scale / 100) * k, o.flip);
    const body =
      o.kind === 'text'
        ? paintText(o, k, ink)
        : o.kind === 'draw'
          ? paintDraw(o, k, ink)
          : paintMarks(marksOf(o) ?? [], m, ink);
    const solid = o.kind === 'draw' && o.solid;
    return { body, edge: edge || solid ? edgeOf(body, edge, d.edgeColor, solid) : null };
  });
}

/* ---------- 散落的塗鴉 ---------- */

export interface Spot {
  x: number;
  y: number;
  scale: number;
  turn: number;
  mark: number;
}
/** 決定位置：不碰到東西、彼此不疊在一起，也不超出框 */
export function scatterSpots(d: ArtDoc): Spot[] {
  if (!d.scatter || !d.scatterKinds.length) return [];
  const [w, h] = sizeOf(d);
  const rnd = createRandom(`crayon-${d.seed}`);
  const short = Math.min(w, h);
  const inset = (d.backdrop === 'none' || d.backdrop === 'full' ? 0 : d.margin) + short * 0.05;
  const boxes = d.objs.filter((o) => !o.hidden).map(placementOf);
  let [x0, y0, x1, y1] = [w * 0.3, h * 0.3, w * 0.7, h * 0.7];
  if (boxes.length) {
    [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of boxes) {
      const a = (p.rotation * Math.PI) / 180;
      const [c, s] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
      const [rx, ry] = [(p.width * c + p.height * s) / 2, (p.width * s + p.height * c) / 2];
      x0 = Math.min(x0, p.cx - rx);
      x1 = Math.max(x1, p.cx + rx);
      y0 = Math.min(y0, p.cy - ry);
      y1 = Math.max(y1, p.cy + ry);
    }
  }
  const far = short * (0.09 + (d.scatterSpread / 100) * 0.9);
  const lo: Pt = [Math.max(inset, x0 - far), Math.max(inset, y0 - far)];
  const hi: Pt = [Math.min(w - inset, x1 + far), Math.min(h - inset, y1 + far)];
  if (hi[0] <= lo[0] || hi[1] <= lo[1]) return [];
  const out: Spot[] = [];
  for (let tries = 0; out.length < d.scatterAmount && tries < d.scatterAmount * 60; tries++) {
    const x = rnd.range(lo[0], hi[0]);
    const y = rnd.range(lo[1], hi[1]);
    const scale =
      (rnd.next() < 0.35 ? rnd.range(0.55, 0.75) : rnd.range(0.26, 0.5)) *
      (d.scatterSize / 100) *
      (short / 1000);
    const turn = rnd.signed() * 22;
    const mark = rnd.int(0, d.scatterKinds.length - 1);
    const r = 50 * scale;
    const hit = boxes.some((p) => {
      const a = (-p.rotation * Math.PI) / 180;
      const [dx, dy] = [x - p.cx, y - p.cy];
      const u = Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) / (p.width / 2 + r + d.edge + 6);
      const v = Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) / (p.height / 2 + r + d.edge + 6);
      return u ** 3 + v ** 3 < 1;
    });
    if (hit) continue;
    if (d.backdrop === 'circle' && Math.hypot(x - w / 2, y - h / 2) > short / 2 - inset - r)
      continue;
    if (out.some((q) => Math.hypot(q.x - x, q.y - y) < (q.scale + scale) * 50 + short * 0.03))
      continue;
    out.push({ x: Math.round(x), y: Math.round(y), scale, turn: Math.round(turn), mark });
  }
  return out;
}

/* ---------- 背景 ---------- */

function framePts(d: ArtDoc, w: number, h: number): Pt[] {
  const m = d.margin;
  const [cx, cy] = [w / 2, h / 2];
  const [rx, ry] = [cx - m, cy - m];
  const short = Math.min(rx, ry);
  if (d.backdrop === 'circle')
    return Array.from({ length: 90 }, (_, i) => {
      const a = (i / 90) * Math.PI * 2;
      return [cx + Math.cos(a) * short, cy + Math.sin(a) * short] as const;
    });
  if (d.backdrop === 'cloud') {
    const n = Math.max(3, Math.round(rx / 90)) * 2;
    const nv = Math.max(3, Math.round(ry / 90)) * 2;
    const total = (n + nv) * 2;
    const bump = 30;
    return Array.from({ length: total * 8 }, (_, i) => {
      const a = (i / (total * 8)) * Math.PI * 2;
      const p = 5;
      const k = (Math.abs(Math.cos(a)) ** p + Math.abs(Math.sin(a)) ** p) ** (-1 / p);
      const b = Math.abs(Math.sin((i / 8) * Math.PI)) ** 0.6 * bump - bump;
      return [cx + Math.cos(a) * (rx * k + b), cy + Math.sin(a) * (ry * k + b)] as const;
    });
  }
  const r = Math.min(short, Math.min(w, h) * 0.085);
  const out: Pt[] = [];
  for (const [sx, sy, from] of [
    [1, -1, -90],
    [1, 1, 0],
    [-1, 1, 90],
    [-1, -1, 180],
  ] as const)
    for (let i = 0; i <= 10; i++) {
      const a = ((from + i * 9) * Math.PI) / 180;
      out.push([cx + sx * (rx - r) + Math.cos(a) * r, cy + sy * (ry - r) + Math.sin(a) * r]);
    }
  return out;
}
/** 毛邊：沿著框往外刷短短的一筆一筆 */
function fuzzy(g: Ctx, pts: readonly Pt[], color: string, fuzz: number, seed: number) {
  const rnd = createRandom(seed);
  const path = new Path2D(poly(pts));
  g.fillStyle = color;
  g.fill(path);
  if (!fuzz) return;
  g.strokeStyle = color;
  g.lineCap = 'round';
  const step = 2.2;
  const n = pts.length;
  let swell = 0;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i]!;
    const [bx, by] = pts[(i + 1) % n]!;
    const len = Math.hypot(bx - ax, by - ay);
    const [tx, ty] = len ? [(bx - ax) / len, (by - ay) / len] : [1, 0];
    for (let s = rnd.next() * step; s < len; s += step) {
      swell = swell * 0.9 + rnd.signed() * 0.35;
      const reach = fuzz * 13 * (0.45 + Math.max(0, 0.45 + swell) * rnd.next());
      const lean = rnd.signed() * 7;
      const [x, y] = [ax + tx * s, ay + ty * s];
      g.globalAlpha = rnd.range(0.3, 0.8);
      g.lineWidth = rnd.range(2.4, 5.4);
      g.beginPath();
      g.moveTo(x - ty * 7, y + tx * 7);
      g.lineTo(x + ty * reach + tx * lean, y - tx * reach + ty * lean);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}
function backgroundPattern(g: Ctx, d: ArtDoc, w: number, h: number) {
  const white = '#ffffff';
  g.fillStyle = white;
  g.strokeStyle = white;
  const rnd = createRandom(d.seed * 7 + 3);
  if (d.pattern === 'dots' || d.pattern === 'stars') {
    const s = 74;
    g.globalAlpha = 0.5;
    for (let j = 0, y = s / 2; y < h; y += s * 0.86, j++)
      for (let x = j % 2 ? s : s / 2; x < w; x += s) {
        const [u, v] = [x + rnd.signed() * 2, y + rnd.signed() * 2];
        if (d.pattern === 'dots') {
          g.beginPath();
          g.ellipse(u, v, 8 + rnd.next() * 2, 8 + rnd.next() * 2, 0, 0, 7);
          g.fill();
        } else g.fill(new Path2D(poly(starPts(12, 5, 0.52, u, v, -90 + rnd.signed() * 20))));
      }
  } else if (d.pattern === 'check') {
    g.globalAlpha = 0.28;
    for (let x = 0; x < w; x += 100) g.fillRect(x + rnd.signed() * 2, 0, 50, h);
    for (let y = 0; y < h; y += 100) g.fillRect(0, y + rnd.signed() * 2, w, 50);
  } else if (d.pattern === 'stripes') {
    g.globalAlpha = 0.34;
    for (let x = 20; x < w; x += 84) g.fillRect(x + rnd.signed() * 2, 0, 38, h);
  } else if (d.pattern === 'snow') {
    for (let i = 0; i < (w * h) / 9000; i++) {
      g.globalAlpha = rnd.range(0.35, 0.9);
      const r = rnd.range(2.5, 9);
      g.beginPath();
      g.ellipse(rnd.range(0, w), rnd.range(0, h), r, r * rnd.range(0.85, 1.1), 0, 0, 7);
      g.fill();
    }
  }
  g.globalAlpha = 1;
}
function groundMarks(d: ArtDoc, w: number, h: number): Mark[] {
  const c = d.groundColor;
  const down = `L${w + 60} ${h + 60}L-60 ${h + 60}Z`;
  const top = (pts: readonly Pt[]) => `${curve(pts)}${down}`;
  const a = (d2: string, fill: string): Mark => ({ t: 'patch', d: d2, fill });
  switch (d.ground) {
    case 'hill':
      return [
        a(
          top([
            [-60, h * 0.8],
            [w * 0.3, h * 0.68],
            [w * 0.7, h * 0.69],
            [w + 60, h * 0.8],
          ]),
          c,
        ),
      ];
    case 'hills':
      return [
        a(
          top([
            [-60, h * 0.62],
            [w * 0.22, h * 0.54],
            [w * 0.55, h * 0.66],
            [w * 0.8, h * 0.57],
            [w + 60, h * 0.6],
          ]),
          mix(c, d.color, 0.5),
        ),
        a(
          top([
            [-60, h * 0.72],
            [w * 0.3, h * 0.74],
            [w * 0.72, h * 0.66],
            [w + 60, h * 0.74],
          ]),
          c,
        ),
      ];
    case 'floor':
      return [
        a(
          top([
            [-60, h * 0.71],
            [w * 0.3, h * 0.705],
            [w * 0.7, h * 0.715],
            [w + 60, h * 0.71],
          ]),
          c,
        ),
      ];
    case 'wave': {
      const pts = (y: number, s: number): Pt[] =>
        Array.from({ length: 13 }, (_, i) => [
          -60 + ((w + 120) * i) / 12,
          y + (i % 2 ? 12 : -12) * s,
        ]);
      return [a(top(pts(h * 0.68, 1)), mix(c, d.color, 0.45)), a(top(pts(h * 0.76, -1)), c)];
    }
    default:
      return [];
  }
}
let backCache: { key: string; canvas: Canvas } | null = null;
function background(d: ArtDoc, w: number, h: number, k: number): Canvas | null {
  if (d.backdrop === 'none') return null;
  const key = JSON.stringify([
    d.size,
    d.backdrop,
    d.color,
    d.outside,
    d.margin,
    d.fuzz,
    d.fleck,
    d.pattern,
    d.ground,
    d.groundColor,
    d.rough,
    d.seed,
    k,
  ]);
  if (backCache?.key === key) return backCache.canvas;
  const c = newCanvas(w * k, h * k);
  const g = ctxOf(c);
  g.scale(k, k);
  if (d.backdrop === 'full') {
    g.fillStyle = d.color;
    g.fillRect(0, 0, w, h);
  } else fuzzy(g, framePts(d, w, h), d.color, d.fuzz / 100, 5);
  /* 之後的都只畫在框裡 */
  g.globalCompositeOperation = 'source-atop';
  backgroundPattern(g, d, w, h);
  const ground = groundMarks(d, w, h);
  if (ground.length) {
    const s = paintMarks(ground, placed(0, 0, 0, k), {
      line: d.line,
      pen: 1,
      rough: Math.max(0.2, d.rough / 100),
      wash: 0.8,
      grain: k,
      seed: 5,
    });
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(s.canvas, s.x, s.y);
    g.setTransform(k, 0, 0, k, 0, 0);
  }
  const rnd = createRandom(d.seed * 3 + 1);
  /* 紙上的白色小刮痕 */
  g.strokeStyle = '#ffffff';
  g.lineCap = 'round';
  const n = Math.round(((w * h) / 9000) * (d.fleck / 50));
  for (let i = 0; i < n; i++) {
    const [x, y] = [rnd.range(0, w), rnd.range(0, h)];
    g.globalAlpha = rnd.range(0.12, 0.5);
    g.lineWidth = rnd.range(1, 2.6);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + rnd.signed() * 7, y + rnd.range(1, 7));
    g.stroke();
  }
  g.globalAlpha = 1;
  g.setTransform(1, 0, 0, 1, 0, 0);
  paperTexture(g, k, c.width, c.height, d.fleck / 100);
  if (d.outside === 'paper' && d.backdrop !== 'full') {
    g.globalCompositeOperation = 'destination-over';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
  }
  backCache = { key, canvas: c };
  return c;
}

/* ---------- 整張 ---------- */

export interface SceneOptions {
  /** 線抖動的第幾格（0 是原本的樣子） */
  frame?: number;
  /** 每個東西另外上下移動幾 px（會動的版本） */
  lift?: (o: Obj, i: number) => number;
  /** 字型載好幾次了：變了就重畫文字 */
  fonts?: number;
}
export function paintScene(
  ctx: Ctx,
  d: ArtDoc,
  k: number,
  { frame = 0, lift, fonts = 0 }: SceneOptions = {},
): void {
  const [w, h] = sizeOf(d);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const back = background(d, w, h, k);
  if (back) ctx.drawImage(back, 0, 0);
  for (const q of scatterSpots(d)) {
    const id = d.scatterKinds[q.mark]!;
    const ink = inkOf(d, { id: `${id}${q.x % 7}`, scale: 34 }, k, frame);
    const key = ['spot', id, d.scatterColor, q.scale, q.turn, k, ...Object.values(ink)].join('|');
    const { body } = remember(key, () => ({
      body: paintMarks(drawDoodle(id, d.scatterColor), placed(0, 0, q.turn, q.scale * k), ink),
      edge: null,
    }));
    ctx.drawImage(body.canvas, Math.round(q.x * k + body.x), Math.round(q.y * k + body.y));
  }
  const list = d.objs
    .filter((o) => !o.hidden)
    .map((o, i) => ({ o, s: drawn(d, o, k, frame, fonts), dy: (lift?.(o, i) ?? 0) * k }));
  /* 白邊全部在最下面，靠在一起的東西會連成一張貼紙 */
  for (const { o, s, dy } of list)
    if (s.edge)
      ctx.drawImage(
        s.edge.canvas,
        Math.round(o.x * k + s.edge.x),
        Math.round(o.y * k + s.edge.y + dy),
      );
  for (const { o, s, dy } of list)
    ctx.drawImage(
      s.body.canvas,
      Math.round(o.x * k + s.body.x),
      Math.round(o.y * k + s.body.y + dy),
    );
  ctx.restore();
}
/** 一個東西自己的透明圖（含白邊）：大小與畫法 */
export function soloPicture(d: ArtDoc, o: Obj, fonts = 0) {
  const p = placementOf(o);
  const a = (p.rotation * Math.PI) / 180;
  const [c, s] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
  const pad = d.edge + d.pen * 2 + 8;
  const w = Math.ceil(p.width * c + p.height * s + pad * 2);
  const h = Math.ceil(p.width * s + p.height * c + pad * 2);
  const [x, y] = [o.x - (p.cx - w / 2), o.y - (p.cy - h / 2)];
  return {
    picture: { width: w, height: h, items: [] },
    finish: (ctx: Ctx, k: number) => {
      const r = drawn(d, o, k, 0, fonts);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (const t of [r.edge, r.body])
        if (t) ctx.drawImage(t.canvas, Math.round(x * k + t.x), Math.round(y * k + t.y));
      ctx.restore();
    },
  };
}
/** 正在畫的一筆（畫在操作層的畫布上） */
export function paintLive(ctx: Ctx, d: ArtDoc, o: Obj | null, stroke: Stroke, k: number): void {
  const c = ctx.canvas;
  const s = ((o?.scale ?? 100) / 100) * k;
  const m = placed((o?.x ?? 0) * k, (o?.y ?? 0) * k, o?.turn ?? 0, s, o?.flip ?? false);
  const layer = newCanvas(c.width, c.height);
  const ink = inkOf(d, { id: o?.id ?? 'new', scale: o?.scale ?? 100 }, k, 0);
  paintStroke(
    { color: ctx, line: ctx, layer: ctxOf(layer), w: c.width, h: c.height },
    stroke.b === 'erase' ? { ...stroke, b: 'wash', c: '#f3b6c0' } : stroke,
    m,
    s,
    { ...ink, seed: ink.seed + (o?.kind === 'draw' ? o.strokes.length : 0) * 13 },
  );
}
