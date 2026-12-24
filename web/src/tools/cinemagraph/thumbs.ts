/** 「加一個會動的地方」的小圖：從範例圖裁一塊，用同一個引擎畫 */
import { ctxOf, sheet } from './area';
import { Engine, type Media } from './engine';
import type { Kind } from './kinds';
import { type CineDoc, newSpot, type SpotPatch } from './model';
import { sampleArt } from './sampleArt';
import { SAMPLE_H, SAMPLE_W, SAMPLES, type SampleId } from './samplePlans';

export const THUMB_W = 128;
export const THUMB_H = 128;
/** 範例、裁哪裡（左上角與寬）、用範例裡的哪一個；more 改掉幾項 */
type Shot = [SampleId, number, number, number, string | null, SpotPatch?];
const SHOTS: Record<Kind, Shot> = {
  rain: ['room', 650, 180, 330, 'rain', { n: { amount: 80, size: 70 } }],
  fall: [
    'lake',
    420,
    120,
    560,
    null,
    { style: 'petal', points: box(), n: { amount: 60, size: 85, speed: 60 } },
  ],
  steam: ['room', 460, 480, 250, 'steam', { n: { amount: 85, size: 60 } }],
  screen: ['room', 80, 240, 390, 'tv'],
  blink: ['room', 826, 356, 100, 'eye1', { n: { every: 1, length: 0.5 } }],
  water: ['lake', 700, 420, 370, 'water', { strokes: [] }],
  flow: ['lake', 560, 100, 560, 'cloud', { n: { amount: 60, speed: 50 } }],
  sway: ['lake', 0, 430, 330, 'reed', { n: { amount: 60, speed: 60 } }],
  breathe: [
    'room',
    812,
    340,
    190,
    null,
    {
      points: [
        [0.713, 0.55],
        [0.76, 0.5],
        [0.81, 0.58],
        [0.805, 0.655],
        [0.71, 0.655],
      ],
      n: { amount: 100, every: 2 },
    },
  ],
  fire: ['tavern', 460, 350, 280, 'fire', { n: { spill: 20 } }],
  light: ['street', 900, 215, 230, 'sign2', { n: { speed: 80, amount: 80 } }],
  twinkle: ['street', 450, 230, 280, 'windows', { n: { size: 70, flick: 100 } }],
};
function box(): [number, number][] {
  return [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
}
const NONE: Media = { pictures: new Map(), films: new Map() };
const SECONDS = 2;
const made = new Map<Kind, { engine: Engine; doc: CineDoc }>();
function shotOf(kind: Kind) {
  let v = made.get(kind);
  if (!v) {
    const [sample, x, y, w, id, more = {}] = SHOTS[kind];
    const h = (w * THUMB_H) / THUMB_W;
    const c = sheet(THUMB_W, THUMB_H);
    const g = ctxOf(c, true);
    g.imageSmoothingQuality = 'high';
    g.drawImage(sampleArt(sample), x, y, w, h, 0, 0, THUMB_W, THUMB_H);
    const plan = SAMPLES[sample].spots.find((s) => s.id === id);
    const base = newSpot(kind, { ...plan, ...more, n: { ...plan?.n, ...more.n } });
    const spot = {
      ...base,
      strokes: [],
      points: base.points.map(([a, b]): [number, number] =>
        /* 自己寫的整塊範圍不用換算 */
        !plan && kind === 'fall' ? [a, b] : [(a * SAMPLE_W - x) / w, (b * SAMPLE_H - y) / h],
      ),
    };
    v = { engine: new Engine(c), doc: { image: null, sample, seconds: SECONDS, spots: [spot] } };
    made.set(kind, v);
  }
  return v;
}
/** p：循環的進度 0～1 */
export function kindThumb(ctx: CanvasRenderingContext2D, kind: Kind, p: number): void {
  const { engine, doc } = shotOf(kind);
  engine.draw(ctx, doc, NONE, p * SECONDS, ctx.canvas.width, ctx.canvas.height);
}
