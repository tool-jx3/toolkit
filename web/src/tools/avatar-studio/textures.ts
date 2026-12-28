/** 貼圖：虹膜、腮紅、頭髮的漸層、衣服的花紋。全部當場用畫布畫。 */

import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  type Texture,
} from 'three';
import { luma, mixHex, rgb, tint } from './color';
import { ROOT_PART } from './hair';
import type { Gleam } from './toon';

type Ctx = CanvasRenderingContext2D;
export function canvasOf(w: number, h: number, draw: (c: Ctx) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  if (c) draw(c);
  return canvas;
}
const cache = new Map<string, Texture>();
function keepTexture(
  key: string,
  make: () => HTMLCanvasElement,
  clear = false,
  repeat = false,
): Texture {
  const hit = cache.get(key);
  if (hit) return hit;
  const t = new CanvasTexture(make());
  t.colorSpace = NoColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.userData.clear = clear;
  t.userData.key = key;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  cache.set(key, t);
  if (cache.size > 120) {
    const [old, gone] = cache.entries().next().value as [string, Texture];
    cache.delete(old);
    gone.dispose();
  }
  return t;
}

export const IRISES = [
  'clear',
  'jewel',
  'deep',
  'ring',
  'star',
  'heart',
  'cat',
  'flower',
  'cross',
  'swirl',
  'dull',
  'glow',
  'layer',
] as const;
export type IrisKind = (typeof IRISES)[number];

const star = (
  c: Ctx,
  x: number,
  y: number,
  r: number,
  n: number,
  k: number,
  turn = -Math.PI / 2,
) => {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = turn + (i * Math.PI) / n;
    const d = i % 2 ? r * k : r;
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath();
};
/** 眼睛裡的亮點畫在圖上（存 3D 檔、縮圖用；畫面上是 toon.ts 畫的，位置一樣） */
function paintGleam(c: Ctx, R: number, kind: Gleam): void {
  const at = (x: number, y: number): [number, number] => [R * (1 + x), R * (1 - y)];
  const oval = (x: number, y: number, a: number, b: number, alpha = 1, turn = 0) => {
    c.globalAlpha = alpha;
    c.beginPath();
    c.ellipse(...at(x, y), R * a, R * b, turn, 0, Math.PI * 2);
    c.fill();
  };
  const spark = (x: number, y: number, r: number) => {
    const [px, py] = at(x, y);
    c.globalAlpha = 1;
    c.beginPath();
    c.moveTo(px, py - R * r);
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ] as const)
      c.quadraticCurveTo(px, py, px + dx * R * r, py + dy * R * r);
    c.closePath();
    c.fill();
  };
  c.fillStyle = '#ffffff';
  if (kind === 'dot') {
    oval(-0.38, 0.4, 0.23, 0.29, 1, 0.35);
    oval(0.38, -0.36, 0.1, 0.12, 1, 0.2);
    oval(0.3, 0.38, 0.06, 0.07, 0.6);
  } else if (kind === 'star') {
    spark(-0.36, 0.36, 0.52);
    oval(-0.36, 0.36, 0.15, 0.17);
    spark(0.42, -0.38, 0.3);
    oval(0.12, -0.62, 0.07, 0.06, 0.85);
  } else {
    oval(-0.36, 0.4, 0.3, 0.24);
    oval(-0.02, 0.62, 0.09, 0.07);
    oval(0.46, -0.3, 0.13, 0.15, 0.85);
    oval(0.2, -0.6, 0.09, 0.08, 0.9);
    oval(-0.16, -0.66, 0.06, 0.05, 0.7);
  }
  c.globalAlpha = 1;
}
export function paintIris(
  c: Ctx,
  S: number,
  kind: IrisKind,
  top: string,
  low: string,
  shine: Gleam | null,
  pupil: number,
): void {
  const R = S / 2;
  const dark = tint(top, 0.34, 1.25);
  c.clearRect(0, 0, S, S);
  c.save();
  c.beginPath();
  c.arc(R, R, R * 0.985, 0, Math.PI * 2);
  c.clip();
  const g = c.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, tint(top, 0.42, 1.2));
  g.addColorStop(0.34, tint(top, 0.8, 1.15));
  g.addColorStop(0.62, top);
  g.addColorStop(1, low);
  c.fillStyle = g;
  c.fillRect(0, 0, S, S);
  if (kind === 'layer') {
    /* 像賽璐珞上色：一層一層、交界清楚，越下面越亮 */
    const bow = (y: number, bend: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, S * (y - bend));
      c.quadraticCurveTo(R, S * (y + bend), S, S * (y - bend));
      c.lineTo(S, S);
      c.lineTo(0, S);
      c.closePath();
      c.fill();
    };
    c.fillStyle = tint(top, 0.5, 1.15);
    c.fillRect(0, 0, S, S);
    bow(0.3, 0.02, tint(top, 0.82, 1.12));
    bow(0.52, 0.05, mixHex(top, low, 0.6));
    bow(0.7, 0.07, mixHex(low, '#ffffff', 0.22));
    bow(0.86, 0.07, mixHex(low, '#ffffff', 0.55));
  }
  /* 下半部的光：像透過玻璃 */
  if (kind !== 'dull' && kind !== 'deep' && kind !== 'layer') {
    const b = c.createRadialGradient(R, S * 0.86, 0, R, S * 0.86, R * 0.95);
    b.addColorStop(0, mixHex(low, '#ffffff', 0.62));
    b.addColorStop(0.5, `${mixHex(low, '#ffffff', 0.3)}aa`);
    b.addColorStop(1, `${low}00`);
    c.fillStyle = b;
    c.fillRect(0, 0, S, S);
  }
  /* 放射狀的細線 */
  if (kind === 'jewel' || kind === 'clear' || kind === 'flower' || kind === 'glow') {
    const n = kind === 'jewel' ? 26 : 40;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.1;
      const l = 0.5 + 0.3 * Math.abs(Math.sin(i * 2.7));
      c.beginPath();
      c.moveTo(R + Math.cos(a) * R * 0.4, R + Math.sin(a) * R * 0.4);
      c.lineTo(R + Math.cos(a - 0.03) * R * l * 1.15, R + Math.sin(a - 0.03) * R * l * 1.15);
      c.lineTo(R + Math.cos(a + 0.03) * R * l * 1.15, R + Math.sin(a + 0.03) * R * l * 1.15);
      c.closePath();
      c.fillStyle = i % 2 ? `${dark}55` : `${mixHex(low, '#ffffff', 0.5)}66`;
      c.fill();
    }
  }
  if (kind === 'ring' || kind === 'swirl') {
    c.strokeStyle = mixHex(low, '#ffffff', 0.35);
    c.lineWidth = S * 0.028;
    c.beginPath();
    if (kind === 'ring') c.arc(R, R, R * 0.62, 0, Math.PI * 2);
    else
      for (let i = 0; i <= 90; i++) {
        const a = i * 0.16;
        const d = R * (0.06 + i * 0.0088);
        c.lineTo(R + Math.cos(a) * d, R + Math.sin(a) * d);
      }
    c.stroke();
  }
  if (kind === 'flower')
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      c.beginPath();
      c.ellipse(
        R + Math.cos(a) * R * 0.42,
        R + Math.sin(a) * R * 0.42,
        R * 0.26,
        R * 0.14,
        a,
        0,
        Math.PI * 2,
      );
      c.fillStyle = `${mixHex(low, '#ffffff', 0.55)}cc`;
      c.fill();
    }
  /* 瞳孔 */
  const p = R * 0.36 * pupil;
  c.fillStyle = kind === 'glow' ? '#ffffff' : dark;
  c.beginPath();
  if (kind === 'star') star(c, R, R, p * 1.5, 5, 0.45);
  else if (kind === 'heart') {
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * Math.PI * 2;
      c.lineTo(
        R + p * 0.082 * 16 * Math.sin(t) ** 3,
        R -
          p *
            0.082 *
            (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
      );
    }
  } else if (kind === 'cat') c.ellipse(R, R, p * 0.42, p * 1.75, 0, 0, Math.PI * 2);
  else if (kind === 'cross') star(c, R, R, p * 1.8, 4, 0.24);
  else c.ellipse(R, R * 0.98, p * 0.9, p * 1.12, 0, 0, Math.PI * 2);
  c.fill();
  /* 外圈 */
  c.lineWidth = S * (kind === 'dull' ? 0.05 : 0.07);
  c.strokeStyle = dark;
  c.beginPath();
  c.arc(R, R, R * 0.955, 0, Math.PI * 2);
  c.stroke();
  /* 上半部壓暗：眼瞼的影子 */
  const t = c.createLinearGradient(0, 0, 0, S * 0.5);
  t.addColorStop(0, `${tint(top, 0.16, 1.2)}d0`);
  t.addColorStop(1, `${tint(top, 0.3, 1.2)}00`);
  c.fillStyle = t;
  c.fillRect(0, 0, S, S * 0.5);
  if (shine) paintGleam(c, R, shine);
  c.restore();
}
export const irisTexture = (
  kind: IrisKind,
  top: string,
  low: string,
  shine: Gleam | null,
  pupil: number,
): Texture =>
  keepTexture(
    `iris,${kind},${top},${low},${shine},${pupil.toFixed(2)}`,
    () => canvasOf(512, 512, (c) => paintIris(c, 512, kind, top, low, shine, pupil)),
    true,
  );

/** 中間濃、往外淡掉的圓（腮紅） */
export const softDot = (): Texture =>
  keepTexture(
    'soft-dot',
    () =>
      canvasOf(128, 128, (c) => {
        const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, '#ffffffff');
        g.addColorStop(0.45, '#ffffffb0');
        g.addColorStop(1, '#ffffff00');
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      }),
    true,
  );
/** 上濃下淡（眼影：v＝0 靠睫毛；臉上的陰影：v＝1 在上面） */
export const fade = (from: number, to: number): Texture =>
  keepTexture(
    `fade,${from},${to}`,
    () =>
      canvasOf(4, 128, (c) => {
        const g = c.createLinearGradient(0, 128, 0, 0);
        const a = (v: number) => `rgba(255,255,255,${v})`;
        g.addColorStop(0, a(from));
        g.addColorStop(1, a(to));
        c.fillStyle = g;
        c.fillRect(0, 0, 4, 128);
      }),
    true,
  );

export interface HairColors {
  main: string;
  tip: string;
  /** 從哪裡開始變成髮尾的顏色（%） */
  from: number;
  /** 只染髮根的顏色；空的＝不染 */
  root?: string;
}
/** 頭髮：v 從髮根到髮尾，加上一點點一束一束的深淺 */
export const hairTexture = ({ main, tip, from, root }: HairColors): Texture | null =>
  main === tip && !root
    ? null
    : keepTexture(`hair,${main},${tip},${from},${root}`, () =>
        canvasOf(4, 256, (c) => {
          const g = c.createLinearGradient(0, 256, 0, 0);
          const a = Math.min(0.96, from / 100);
          const s = root ? ROOT_PART : 0;
          if (root) {
            g.addColorStop(0, root);
            g.addColorStop(s * 0.6, root);
          }
          g.addColorStop(s, main);
          g.addColorStop(Math.max(s, a), main);
          g.addColorStop(Math.min(1, Math.max(s, a) + (1 - Math.max(s, a)) * 0.75), tip);
          g.addColorStop(1, tip);
          c.fillStyle = g;
          c.fillRect(0, 0, 4, 256);
        }),
      );

export const PATTERNS = [
  'plain',
  'stripe',
  'stripeV',
  'plaid',
  'tartan',
  'check',
  'dots',
  'stars',
  'argyle',
  'flower',
  'wave',
  'camo',
  'lace',
  'scale',
  'hearts',
  'paw',
] as const;
export type PatternKind = (typeof PATTERNS)[number];
/** 一格花紋（左右上下可以接）；底色是白色，會乘上衣服的顏色，所以要傳真正的兩色 */
export function paintPattern(
  c: Ctx,
  S: number,
  kind: PatternKind,
  base: string,
  ink: string,
): void {
  c.fillStyle = base;
  c.fillRect(0, 0, S, S);
  c.fillStyle = ink;
  c.strokeStyle = ink;
  const wrap = (draw: () => void) => {
    for (const dx of [-S, 0, S])
      for (const dy of [-S, 0, S]) {
        c.save();
        c.translate(dx, dy);
        draw();
        c.restore();
      }
  };
  const dot = (x: number, y: number, r: number) => {
    c.beginPath();
    c.arc(x * S, y * S, r * S, 0, Math.PI * 2);
    c.fill();
  };
  switch (kind) {
    case 'stripe':
      c.fillRect(0, S * 0.25, S, S * 0.5);
      break;
    case 'stripeV':
      c.fillRect(S * 0.35, 0, S * 0.3, S);
      break;
    case 'plaid':
      c.globalAlpha = 0.5;
      c.fillRect(0, 0, S * 0.5, S);
      c.fillRect(0, 0, S, S * 0.5);
      break;
    case 'tartan': {
      c.globalAlpha = 0.45;
      c.fillRect(S * 0.1, 0, S * 0.36, S);
      c.fillRect(0, S * 0.1, S, S * 0.36);
      c.globalAlpha = 0.9;
      const light = luma(rgb(ink)) > 0.6 ? tint(base, 0.4) : mixHex(ink, '#ffffff', 0.75);
      c.fillStyle = light;
      c.fillRect(S * 0.72, 0, S * 0.04, S);
      c.fillRect(0, S * 0.72, S, S * 0.04);
      c.fillStyle = ink;
      c.fillRect(S * 0.26, 0, S * 0.04, S);
      c.fillRect(0, S * 0.26, S, S * 0.04);
      break;
    }
    case 'check':
      c.fillRect(0, 0, S / 2, S / 2);
      c.fillRect(S / 2, S / 2, S / 2, S / 2);
      break;
    case 'dots':
      dot(0.25, 0.25, 0.12);
      dot(0.75, 0.75, 0.12);
      break;
    case 'stars':
      for (const [x, y] of [
        [0.25, 0.27],
        [0.75, 0.77],
      ] as const) {
        star(c, x * S, y * S, S * 0.17, 5, 0.45);
        c.fill();
      }
      break;
    case 'argyle':
      c.beginPath();
      c.moveTo(S / 2, 0);
      c.lineTo(S, S / 2);
      c.lineTo(S / 2, S);
      c.lineTo(0, S / 2);
      c.fill();
      c.strokeStyle = mixHex(ink, '#ffffff', 0.55);
      c.lineWidth = S * 0.02;
      c.setLineDash([S * 0.05, S * 0.04]);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(S, S);
      c.moveTo(S, 0);
      c.lineTo(0, S);
      c.stroke();
      break;
    case 'flower':
      for (const [x, y, k] of [
        [0.26, 0.28, 1],
        [0.76, 0.74, 0.8],
      ] as const) {
        c.fillStyle = ink;
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
          dot(x + Math.cos(a) * 0.09 * k, y + Math.sin(a) * 0.09 * k, 0.065 * k);
        }
        c.fillStyle = base;
        dot(x, y, 0.045 * k);
      }
      break;
    case 'wave':
      c.lineWidth = S * 0.045;
      wrap(() => {
        for (const [x, y] of [
          [0.5, 1],
          [0, 0.5],
          [1, 0.5],
          [0.5, 0],
        ] as const)
          for (const r of [0.48, 0.32, 0.16]) {
            c.fillStyle = base;
            c.beginPath();
            c.arc(x * S, (y + 0.25) * S, r * S, Math.PI, 0);
            c.fill();
            c.stroke();
          }
      });
      break;
    case 'camo':
      wrap(() => {
        for (const [x, y, r, k] of [
          [0.2, 0.25, 0.2, 0],
          [0.62, 0.15, 0.15, 1],
          [0.8, 0.55, 0.2, 0],
          [0.4, 0.7, 0.18, 1],
          [0.1, 0.8, 0.12, 0],
        ] as const) {
          c.fillStyle = k ? ink : mixHex(base, ink, 0.45);
          c.beginPath();
          c.ellipse(x * S, y * S, r * S * 1.3, r * S * 0.75, x * 5, 0, Math.PI * 2);
          c.fill();
        }
      });
      break;
    case 'lace':
      c.lineWidth = S * 0.03;
      for (const [x, y] of [
        [0.25, 0.25],
        [0.75, 0.75],
        [0.75, 0.25],
        [0.25, 0.75],
      ] as const) {
        c.beginPath();
        c.arc(x * S, y * S, S * 0.2, 0, Math.PI * 2);
        c.stroke();
        dot(x, y, 0.06);
      }
      break;
    case 'scale':
      c.lineWidth = S * 0.035;
      wrap(() => {
        for (const [x, y] of [
          [0.5, 0],
          [0, 0.5],
          [1, 0.5],
          [0.5, 1],
        ] as const) {
          c.beginPath();
          c.arc(x * S, y * S, S * 0.5, 0, Math.PI);
          c.stroke();
        }
      });
      break;
    case 'hearts':
      for (const [x, y] of [
        [0.25, 0.27],
        [0.75, 0.77],
      ] as const) {
        c.beginPath();
        for (let i = 0; i <= 30; i++) {
          const t = (i / 30) * Math.PI * 2;
          c.lineTo(
            x * S + S * 0.0095 * 16 * Math.sin(t) ** 3,
            y * S -
              S *
                0.0095 *
                (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
          );
        }
        c.fill();
      }
      break;
    case 'paw':
      for (const [x, y] of [
        [0.27, 0.3],
        [0.77, 0.8],
      ] as const) {
        c.beginPath();
        c.ellipse(x * S, y * S, S * 0.1, S * 0.08, 0, 0, Math.PI * 2);
        c.fill();
        for (const [dx, dy] of [
          [-0.11, -0.08],
          [-0.04, -0.14],
          [0.04, -0.14],
          [0.11, -0.08],
        ] as const)
          dot(x + dx, y + dy, 0.035);
      }
      break;
    default:
  }
  c.globalAlpha = 1;
}
export const patternTexture = (kind: PatternKind, base: string, ink: string): Texture | null =>
  kind === 'plain'
    ? null
    : keepTexture(
        `pattern,${kind},${base},${ink}`,
        () => canvasOf(256, 256, (c) => paintPattern(c, 256, kind, base, ink)),
        false,
        true,
      );
