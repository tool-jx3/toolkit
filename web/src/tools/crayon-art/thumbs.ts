/** 選單上的縮圖：用一樣的筆畫小張的 */
import { drawAnimal, type Look } from './animal';
import { type DoodleId, drawDoodle } from './doodles';
import { drawItem, type ItemId, itemSpec } from './items';
import type { Mark } from './marks';
import { BASE_LOOK, sizeOf } from './model';
import { type Ink, markBox, paintMarks, placed } from './paint';
import { SCENE_IDS, type SceneId, sceneDoc } from './presets';
import { paintScene } from './scene';

export const THUMB = 132;
const INK: Ink = { line: '#6b3b30', pen: 3.4, rough: 0.6, wash: 0.8, grain: 0.5, seed: 3 };

/** 把一串 Mark 縮到放得進縮圖；window 是要看的範圍（不給＝整個） */
function shrink(
  ctx: CanvasRenderingContext2D,
  marks: readonly Mark[],
  window?: readonly [number, number, number],
) {
  const side = ctx.canvas.width;
  ctx.fillStyle = '#dbe6e8';
  ctx.fillRect(0, 0, side, side);
  let [cx, cy, size] = window ?? [0, 0, 0];
  if (!window) {
    const b = markBox(marks);
    [cx, cy, size] = [b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h, 60) * 1.14];
  }
  const k = side / size;
  const s = paintMarks(marks, placed(0, 0, 0, k), INK);
  ctx.drawImage(s.canvas, side / 2 - cx * k + s.x, side / 2 - cy * k + s.y);
}
/** 畫好的縮圖；滑過選單時同一格每一幀都會要求重畫，直接拿畫好的 */
const cache = new Map<string, HTMLCanvasElement>();
const MAX_CACHE = 700;
/** 一次畫一點，選單很多格時畫面才不會卡住；同一格又要畫別的時，舊的那次不畫了 */
const waiting = new Map<HTMLCanvasElement, () => void>();
let ticking = false;
function run() {
  const end = performance.now() + 14;
  for (const [canvas, job] of waiting) {
    waiting.delete(canvas);
    if (canvas.isConnected) job();
    if (performance.now() > end) break;
  }
  ticking = waiting.size > 0;
  if (ticking) requestAnimationFrame(run);
}
type Draw = (ctx: CanvasRenderingContext2D) => void;
/** 畫過就直接貼上，沒畫過就排隊；key 要包含會影響樣子的東西 */
function later(ctx: CanvasRenderingContext2D, key: string, draw: Draw) {
  const hit = cache.get(key);
  if (hit) {
    waiting.delete(ctx.canvas);
    ctx.drawImage(hit, 0, 0);
    return;
  }
  waiting.set(ctx.canvas, () => {
    const c = document.createElement('canvas');
    c.width = ctx.canvas.width;
    c.height = ctx.canvas.height;
    const g = c.getContext('2d');
    if (!g) return;
    draw(g);
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value ?? '');
    cache.set(key, c);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(c, 0, 0);
  });
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(run);
}
/** 每種零件看哪裡：中心與寬 */
const LOOK_AT: Partial<Record<keyof Look, readonly [number, number, number]>> = {
  ears: [0, -110, 330],
  hat: [0, -110, 380],
  hair: [0, -20, 440],
  eyes: [0, -42, 190],
  mouth: [0, -20, 130],
  nose: [0, -26, 190],
  blush: [0, -26, 250],
  tail: [110, 80, 330],
  neck: [0, 60, 300],
};
/** 縮圖除了三個主色，還跟著哪些零件變；其他的用最簡單的樣子，才看得清楚，換別的零件時也不用重畫 */
const NEEDS: Partial<Record<keyof Look, readonly (keyof Look)[]>> = {
  body: ['ears', 'pattern'],
  ears: ['pattern'],
  pattern: ['ears'],
  hair: ['hairColor', 'ears'],
  hat: ['hatColor', 'hair', 'hairColor', 'ears'],
  mouth: ['nose', 'pattern'],
  eyes: ['pattern'],
  nose: ['pattern'],
  blush: ['pattern'],
  neck: ['neckColor'],
  wear: ['wearColor', 'body'],
  hands: ['body'],
};
const PLAIN: Look = { ...BASE_LOOK, ears: 'none' };
export function drawLook<K extends keyof Look>(
  ctx: CanvasRenderingContext2D,
  look: Look,
  key: K,
  value: string,
) {
  const k: Look = { ...PLAIN, main: look.main, second: look.second, pink: look.pink };
  for (const v of NEEDS[key] ?? []) Object.assign(k, { [v]: look[v] });
  Object.assign(k, { [key]: value });
  if (key === 'hold' && value !== 'none') k.holdColor = itemSpec(value as ItemId).a;
  later(ctx, `${key}|${JSON.stringify(k)}`, (g) => shrink(g, drawAnimal(k), LOOK_AT[key]));
}
export const drawWhole = (ctx: CanvasRenderingContext2D, look: Look) =>
  later(ctx, `whole|${JSON.stringify(look)}`, (g) => shrink(g, drawAnimal(look)));
export const drawItemThumb = (ctx: CanvasRenderingContext2D, id: ItemId) => {
  const s = itemSpec(id);
  later(ctx, `item|${id}`, (g) => shrink(g, drawItem(id, s.a, s.b)));
};
export const drawDoodleThumb = (ctx: CanvasRenderingContext2D, id: DoodleId) =>
  later(ctx, `doodle|${ctx.canvas.width}|${id}`, (g) => doodle(g, id));
function doodle(ctx: CanvasRenderingContext2D, id: DoodleId) {
  const side = ctx.canvas.width;
  ctx.fillStyle = '#9db7c2';
  ctx.fillRect(0, 0, side, side);
  const k = side / 140;
  const s = paintMarks(drawDoodle(id, '#ffffff'), placed(0, 0, 0, k), { ...INK, pen: 5 });
  ctx.drawImage(s.canvas, side / 2 + s.x, side / 2 + s.y);
}
const WITH_TEXT = new Set(
  SCENE_IDS.filter((id) => sceneDoc(id, '', true).objs.some((o) => o.kind === 'text')),
);
export const drawScene = (ctx: CanvasRenderingContext2D, id: SceneId, fonts: number) =>
  /* 沒有字的範本不用跟著字型重畫 */
  later(ctx, `scene|${id}|${WITH_TEXT.has(id) ? fonts : 0}`, (g) => scene(g, id, fonts));
function scene(ctx: CanvasRenderingContext2D, id: SceneId, fonts: number) {
  const d = sceneDoc(id, '', true);
  const [w, h] = sizeOf(d);
  const side = ctx.canvas.width;
  const k = side / Math.max(w, h);
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = c.getContext('2d');
  if (!g) return;
  paintScene(g, d, k, { fonts });
  ctx.drawImage(c, (side - c.width) / 2, (side - c.height) / 2);
}
