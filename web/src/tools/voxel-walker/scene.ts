/** 整個場面：誰站在哪裡、朝哪裡、做到第幾格，畫成一張小小的像素圖。 */
import { type Body, buildBody, type Look, SIZE } from './look';
import type { WalkerDoc } from './model';
import { advance, drawBody, RATE, standAt } from './rig';
import { type Buffer, clearBuffer, createBuffer, drawShadow, outline, type View } from './vox';

const bodies = new Map<string, Body>();
export function bodyOf(look: Look): Body {
  const key = JSON.stringify(look);
  let b = bodies.get(key);
  if (!b) {
    if (bodies.size > 40) bodies.delete(bodies.keys().next().value as string);
    b = buildBody(look);
    bodies.set(key, b);
  }
  return b;
}

/** 兩拍是幾秒：走兩個循環 */
export const beatOf = (d: Pick<WalkerDoc, 'speed'>): number => 2 / (d.speed / 100);
const long = (d: WalkerDoc) => d.turn === 'spin' || d.form === 'ring';
/** 一輪完整的動畫幾秒 */
export const lengthOf = (d: WalkerDoc): number =>
  Math.round(beatOf(d) * (long(d) ? d.loops : d.turn === 'sway' ? 2 : 1) * 1000) / 1000;

export interface Spot {
  x: number;
  y: number;
  /** 弧度 */
  heading: number;
  phase: number;
}
/** 第 t（0～1）格，每個人在哪裡、朝哪裡 */
export function spotsOf(d: WalkerDoc, t: number): Spot[] {
  const n = d.chars.length;
  const rounds = lengthOf(d) / beatOf(d);
  const turn =
    (d.heading * Math.PI) / 180 +
    (d.turn === 'spin' ? t * Math.PI * 2 : d.turn === 'sway' ? Math.sin(t * Math.PI * 2) * 0.7 : 0);
  const legs = Math.max(...d.chars.map((c) => SIZE[c.look.build].thigh + SIZE[c.look.build].shin));
  /* 繞一圈剛好走幾步，腳才不會滑 */
  const step = Math.max(...d.chars.map((c) => advance(c.action) * RATE[c.action]));
  const r = Math.max(
    n > 1 ? (d.gap * n) / (Math.PI * 2) : 0,
    (step * legs * rounds) / (Math.PI * 2),
    d.gap * 0.4,
  );
  return d.chars.map((c, i) => {
    const phase = (t * rounds * RATE[c.action] + (d.form === 'ring' ? i * 0.29 : i * 0.13)) % 1;
    if (d.form === 'ring') {
      const a = (t + i / n) * Math.PI * 2 + (d.heading * Math.PI) / 180;
      /* 逆時針走：位置在圓上，面向切線 */
      return {
        x: Math.cos(a) * r,
        y: -Math.sin(a) * r,
        heading: Math.atan2(-Math.sin(a), -Math.cos(a)),
        phase,
      };
    }
    const k = i - (n - 1) / 2;
    const deep = d.form === 'vee' ? Math.abs(k) * d.gap * 0.55 : 0;
    /* 站的位置不動，每個人在原地轉 */
    return { x: k * d.gap, y: -deep, heading: turn, phase };
  });
}

export interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
let drawing = createBuffer(1, 1);
/** 畫一格到緩衝區；座標以地上的原點為準 */
function paint(
  b: Buffer,
  view: View,
  d: WalkerDoc,
  t: number,
  only?: number,
  heading?: number,
  dots = false,
  phase?: number,
): void {
  clearBuffer(b);
  const spots = spotsOf(d, t);
  d.chars.forEach((c, i) => {
    if (only !== undefined && i !== only) return;
    const s = spots[i];
    const alone = only !== undefined;
    const [x, y, h] = alone ? [0, 0, heading ?? s.heading] : [s.x, s.y, s.heading];
    drawBody(b, view, bodyOf(c.look), c.look, standAt(x, y, h), c.action, phase ?? s.phase);
  });
  if (d.inner || d.edge) outline(b, d.edge ? d.edgeColor : null, d.inner, 3.2);
  if (d.shadow > 0)
    d.chars.forEach((c, i) => {
      if (only !== undefined && i !== only) return;
      const s = spots[i];
      const size = SIZE[c.look.build];
      const lie = c.action === 'sleep' || c.action === 'fall';
      drawShadow(
        b,
        view,
        only === undefined ? s.x : 0,
        only === undefined ? s.y : 0,
        (lie ? 1.5 : 1.15) * size.wide + 1.4,
        d.shadow / 100,
        dots,
      );
    });
}

/** 整段動畫裡用到的範圍（單位：方塊） */
export function boundsOf(d: WalkerDoc, only?: number, headings?: readonly number[]): Bounds {
  const key = JSON.stringify([
    d.chars.map((c) => [c.look, c.action]),
    d.form,
    d.gap,
    d.heading,
    d.turn,
    d.loops,
    d.tilt,
    d.shadow > 0,
    only,
    headings?.length,
  ]);
  const had = kept.get(key);
  if (had) return had;
  const wide =
    only === undefined ? d.chars.length * d.gap + 90 + (d.form === 'ring' ? 140 : 0) : 100;
  const tall = 130 + (d.form === 'ring' ? 90 : 0) + (d.form === 'vee' ? 70 : 0);
  const b = createBuffer(wide, tall);
  const view: View = { scale: 1, pitch: (d.tilt * Math.PI) / 180, x: wide / 2, y: tall * 0.62 };
  const out: Bounds = { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 };
  const plan: [number, number | undefined][] = headings
    ? headings.flatMap((h): [number, number][] => [0, 0.2, 0.4, 0.6, 0.8].map((p) => [p, h]))
    : Array.from({ length: long(d) ? 24 : 16 }, (_, i) => [i / (long(d) ? 24 : 16), undefined]);
  for (const [t, h] of plan) {
    paint(b, view, { ...d, edge: false, inner: false }, t, only, h);
    for (let y = 0; y < tall; y++)
      for (let x = 0; x < wide; x++)
        if (b.pixels[(y * wide + x) * 4 + 3]) {
          out.left = Math.min(out.left, x - view.x);
          out.right = Math.max(out.right, x + 1 - view.x);
          out.top = Math.min(out.top, y - view.y);
          out.bottom = Math.max(out.bottom, y + 1 - view.y);
        }
  }
  const r = { left: out.left - 2, right: out.right + 2, top: out.top - 2, bottom: out.bottom + 2 };
  if (kept.size > 30) kept.clear();
  kept.set(key, r);
  return r;
}
const kept = new Map<string, Bounds>();

export interface Shot {
  width: number;
  height: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
}
export const shotSize = (d: WalkerDoc, r: Bounds): { width: number; height: number } => ({
  width: Math.ceil((r.right - r.left) * d.grain),
  height: Math.ceil((r.bottom - r.top) * d.grain),
});
/** 第 t（0～1）格的像素圖（還沒放大；dots＝影子畫成網點，給不能半透明的 GIF；phase＝指定做到哪裡）；下一次呼叫會蓋掉，要留著的先複製 */
export function shoot(
  d: WalkerDoc,
  t: number,
  r: Bounds,
  only?: number,
  heading?: number,
  dots = false,
  phase?: number,
): Shot {
  const { width, height } = shotSize(d, r);
  if (drawing.width !== width || drawing.height !== height) drawing = createBuffer(width, height);
  const view: View = {
    scale: d.grain,
    pitch: (d.tilt * Math.PI) / 180,
    x: -r.left * d.grain,
    y: -r.top * d.grain,
  };
  paint(drawing, view, d, t, only, heading, dots, phase);
  return { width, height, pixels: drawing.pixels };
}
