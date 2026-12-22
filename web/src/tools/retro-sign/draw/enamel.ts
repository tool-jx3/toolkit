/** 琺瑯招牌：鐵板上燒一層玻璃質的釉，邊緣微微捲起來，有掛孔或鉚釘；反光是一條天光和一塊窗戶的倒影。 */
import type { Doc } from '../model';
import { drawText } from '../text';
import { drawIcon, layFace } from './face';
import type { Job, Piece } from './job';
import {
  type Box,
  clamp01,
  edgeDistance,
  fillBox,
  inset,
  ramp,
  type Sheet,
  shade,
  sheet,
  strokeBox,
  type Work,
} from './kit';
import { drawBolt, type Spot, weatherMetal } from './metal';
import { grain } from './noise';

export interface PlateLook {
  vertical: boolean;
  mount: 'hole' | 'rivet';
  edge: 'double' | 'single' | 'none';
  colors: Doc['looks']['enamel']['colors'];
}

export function plateLayout(job: Job, look: PlateLook) {
  const pad = look.edge === 'none' ? 48 : 66;
  const face = layFace(job.text, job.name, job.small, {
    vertical: look.vertical,
    pad,
    noteAir: 13,
    noteH: 38,
    gap: 22,
  });
  return { face, box: { x: 0, y: 0, w: face.w, h: face.h } as Box };
}

/** 鐵板的正面（琺瑯招牌、側掛的鐵板共用） */
export function* drawPlate(job: Job, look: PlateLook, at: { x: number; y: number }): Work<Sheet> {
  const { k, seed } = job;
  const { face, box: size } = plateLayout(job, look);
  const b: Box = { ...size, x: at.x, y: at.y };
  const { ground, ink, trim } = look.colors;
  const s = sheet(b, k);
  const { ctx } = s;
  const radius = 11;
  fillBox(ctx, b, radius, ground);
  /* 邊線 */
  if (look.edge !== 'none') {
    strokeBox(ctx, inset(b, 17), 9, look.edge === 'double' ? 10 : 7, ink);
    if (look.edge === 'double') strokeBox(ctx, inset(b, 31), 5, 2.6, ink);
  }
  ctx.save();
  ctx.translate(b.x, b.y);
  if (face.icon && job.text.icon !== 'none') drawIcon(ctx, job.text.icon, face.icon, ink, k);
  if (face.subBox && face.sub) {
    fillBox(ctx, face.subBox, look.vertical ? 4 : Math.min(30, face.subBox.h / 2), trim);
    ctx.fillStyle = ground;
    drawText(ctx, face.sub);
  }
  ctx.fillStyle = ink;
  drawText(ctx, face.name);
  if (face.noteBox) {
    fillBox(ctx, face.noteBox, 3, ink);
    ctx.fillStyle = ground;
    for (const n of face.notes) drawText(ctx, n);
  }
  ctx.restore();

  const holeAt = look.edge === 'none' ? 19 : 17;
  const holes: Spot[] = [
    [holeAt, holeAt],
    [b.w - holeAt, holeAt],
    [b.w - holeAt, b.h - holeAt],
    [holeAt, b.h - holeAt],
    ...(b.w > 1100
      ? [
          [b.w / 2, holeAt],
          [b.w / 2, b.h - holeAt],
        ]
      : []),
    ...(b.h > 1100
      ? [
          [holeAt, b.h / 2],
          [b.w - holeAt, b.h / 2],
        ]
      : []),
  ].map(([x, y]) => ({ x: b.x + x, y: b.y + y, r: look.mount === 'hole' ? 6.4 : 8 }));

  yield* glaze(s, b, radius, seed);
  const chip = job.wear('chip');
  yield* weatherMetal(s, {
    box: b,
    radius,
    holes,
    seed,
    chip,
    rust: job.wear('rust'),
    fade: job.wear('fade') * 0.7,
    stain: job.wear('stain'),
    coat: 'enamel',
  });
  yield* shine(s, b, radius, seed, 1 - 0.75 * job.wear('fade'));
  for (const h of holes) drawBolt(s, h, look.mount, job.wear('rust'), seed);
  return s;
}

/** 釉面：燒出來的不均勻、捲邊的亮暗 */
function* glaze(s: Sheet, b: Box, radius: number, seed: number): Work<void> {
  const uneven = grain(seed, 61, { size: 190 });
  const n = new Float32Array(s.w);
  yield* shade(s, (r) => {
    uneven(n, r.n, r.x, r.y, r.step);
    for (let i = 0, p = r.at; i < r.n; i++, p += 4) {
      if (r.data[p + 3] === 0) continue;
      const x = r.x + i * r.step;
      const d = edgeDistance(b, radius, x, r.y);
      let f = 0.95 + 0.09 * n[i];
      if (d < 7) {
        /* 捲邊：左上受光、右下背光 */
        const side = Math.min(x - b.x, r.y - b.y) < Math.min(b.x + b.w - x, b.y + b.h - r.y);
        const t = 1 - d / 7;
        f *= side ? 1 + 0.34 * Math.sin(t * Math.PI) : 1 - 0.4 * Math.sin(t * Math.PI);
        if (d < 1.4) f *= 0.62;
      }
      r.data[p] *= f;
      r.data[p + 1] *= f;
      r.data[p + 2] *= f;
    }
  });
}

/** 反光：上面一條天光、左上一塊窗戶的倒影；釉面不完全平，倒影會歪。生鏽的地方不反光。 */
function* shine(s: Sheet, b: Box, radius: number, seed: number, amount: number): Work<void> {
  const wave = grain(seed, 62, { size: 900 });
  const n = new Float32Array(s.w);
  const span = Math.min(b.w, b.h);
  yield* shade(s, (r) => {
    wave(n, r.n, r.x, r.y, r.step);
    for (let i = 0, p = r.at; i < r.n; i++, p += 4) {
      if (r.data[p + 3] === 0) continue;
      const x = r.x + i * r.step;
      if (edgeDistance(b, radius, x, r.y) < 7) continue;
      const bend = (n[i] - 0.5) * 60;
      const v = r.y - b.y + bend * 0.5;
      const u = x - b.x + bend;
      let a = 0.2 * (1 - ramp(v, span * 0.05, span * 0.34));
      /* 斜的窗影，中間一條窗框 */
      const slant = u - (v - span * 0.1) * 0.35;
      const win =
        ramp(slant, span * 0.1, span * 0.125) *
        (1 - ramp(slant, span * 0.52, span * 0.56)) *
        ramp(v, span * 0.08, span * 0.1) *
        (1 - ramp(v, span * 0.44, span * 0.5));
      const bar = Math.abs(slant - span * 0.32) < span * 0.011 ? 0.25 : 1;
      a += 0.13 * win * bar;
      /* 鏽和掉瓷的地方暗而且偏褐：不反光 */
      const R = r.data[p];
      const B = r.data[p + 2];
      const dull = clamp01((R - B - 40) / 90) * clamp01((150 - R) / 60);
      a *= amount * (1 - dull);
      r.data[p] += (255 - r.data[p]) * a;
      r.data[p + 1] += (252 - r.data[p + 1]) * a;
      r.data[p + 2] += (244 - r.data[p + 2]) * a;
    }
  });
}

export function enamel(job: Job): Piece {
  const look = job.doc.looks.enamel;
  const { box } = plateLayout(job, look);
  return {
    bounds: box,
    reach: 0,
    stand: 7,
    *make() {
      return { parts: [{ art: yield* drawPlate(job, look, box), lift: 7, thick: 3 }] };
    },
  };
}
