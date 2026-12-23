/** 出場、退場、一直動、範例的示範小圖 */
import { type Layer, type MotionDoc, newLayer } from './model';
import { type OutlineId, outlineOf } from './outlines';
import { type Preset, presetDoc } from './presets';
import { type EntryId, type MoveId, newMove } from './rules';
import { type Art, buildScene, type MotionScene, NO_ART } from './scene';

type Ctx = CanvasRenderingContext2D;
const SECONDS = 1.8;
const demo = (o: Partial<Layer>, dash = false): MotionDoc => ({
  width: 96,
  height: 96,
  duration: SECONDS,
  loop: true,
  backOn: false,
  back: '#000000',
  seed: 3,
  layers: [
    newLayer('shape', 'l1', SECONDS, {
      shape: 'star5',
      size: 26,
      copies: 3,
      arrange: 'row',
      gap: 112,
      color: '#ffcf5c',
      color2: '#ff7aa8',
      gradient: true,
      lineWidth: 8,
      inKind: 'none',
      outKind: 'none',
      ...(dash ? { copies: 1, size: 66, paint: 'line', lineWidth: 6, shape: 'circle' } : {}),
      ...o,
    }),
  ],
});
function painter<V>(make: (v: V) => MotionDoc, art: () => Art = () => NO_ART) {
  const made = new Map<V, { d: MotionDoc; s: MotionScene }>();
  return (ctx: Ctx, v: V, t: number): void => {
    let m = made.get(v);
    if (!m) {
      const d = make(v);
      m = { d, s: buildScene(d, art()) };
      made.set(v, m);
    }
    const { width, height } = ctx.canvas;
    const k = Math.min(width / m.d.width, height / m.d.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (m.d.backOn) {
      ctx.fillStyle = m.d.back;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.setTransform(k, 0, 0, k, (width - m.d.width * k) / 2, (height - m.d.height * k) / 2);
    m.s.clip.render?.(ctx, Math.min(0.9999, t) * m.d.duration);
  };
}
export const inThumb = painter((v: EntryId) =>
  demo({ inKind: v, inSeconds: 0.9, inEase: 'out', cascade: 0.18 }),
);
export const outThumb = painter((v: EntryId) =>
  demo({ outKind: v, outSeconds: 0.9, outEase: 'in', cascade: 0.18, end: SECONDS - 0.1 }),
);
export const moveThumb = painter((v: MoveId) => {
  const line = v === 'march' || v === 'trace';
  const m = newMove(v);
  return demo(
    {
      moves: [
        {
          ...m,
          amount: Math.min(100, m.amount * (v === 'trace' || v === 'blink' ? 1 : 1.6)),
          times: line ? 1 : Math.min(8, m.times),
        },
      ],
      spread: 60,
      ...(v === 'march' ? { dash: 11 } : {}),
    },
    line,
  );
});
/** 範例多半是亮色、透明底：小圖墊深色才看得清楚 */
export const presetThumb = painter((v: Preset) => {
  const d = presetDoc(v);
  return d.backOn ? d : { ...d, backOn: true, back: '#17161f' };
});

/** 圖形的小圖：線條類只畫線 */
export function shapeThumb(ctx: Ctx, id: OutlineId): void {
  const { width: w, height: h } = ctx.canvas;
  const o = outlineOf(id);
  const k = Math.min(w, h) * 0.74;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.setTransform(1, 0, 0, 1, w / 2, h / 2);
  const color = getComputedStyle(ctx.canvas).color || '#cccccc';
  const path = new Path2D();
  for (const r of o.rings) {
    path.moveTo(r[0]! * k, r[1]! * k);
    for (let i = 2; i < r.length; i += 2) path.lineTo(r[i]! * k, r[i + 1]! * k);
    if (o.closed) path.closePath();
  }
  if (o.closed) {
    ctx.fillStyle = color;
    ctx.fill(path, 'evenodd');
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, k * 0.05);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(path);
  }
}
