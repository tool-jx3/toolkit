/** 從文件算出某一刻的樣子：滾進來 → 浮起來擺正 → 慢慢轉（頭尾接得起來）。 */
import { cutOf, solidFor } from './cuts';
import { aspectOf, type GemDoc, type RollDoc } from './doc';
import { aim, type GemShot, hexLin, type Shot } from './engine';
import { lightOf } from './lights';
import { entryOf, poseIn, type Roller, type Rolling, simulate, sole } from './roll';
import { matOf, mixV, mulQ, type Pose, type Quat, slerp, turnBy, turnV, type V3 } from './vec';

/** 停好之後，花多久浮起來擺正 */
export const RISE = 1;
export const loopStart = (d: Pick<RollDoc, 'enter'>): number => d.enter + RISE;
export const totalOf = (d: Pick<RollDoc, 'enter' | 'after'>): number => d.enter + RISE + d.after;

const rad = (v: number) => (v * Math.PI) / 180;
const ease = (k: number) => k * k * (3 - 2 * k);
/** 寶石 100% 時的半長；畫面短邊的一半是 HALF */
const HALF = 2.2;

export const halfOf = (d: Pick<RollDoc, 'aspect' | 'zoom'>): [number, number] => {
  const a = aspectOf(d.aspect);
  const k = (HALF * 100) / d.zoom;
  return a >= 1 ? [k * a, k] : [k, k / a];
};
/** 畫面上的位置（%）→ 紙上的位置 */
const spotOf = (d: RollDoc, g: Pick<GemDoc, 'x' | 'y'>, z: number): [number, number] => {
  const [w, h] = halfOf(d);
  const t = rad(d.tilt);
  return [(g.x / 50) * w, ((g.y / 50) * h - z * Math.sin(t)) / Math.cos(t)];
};

/** 擺好之後，轉到 a（0～2π）時的方向 */
function showing(d: RollDoc, g: GemDoc, a: number): Quat {
  /* 桌面朝向鏡頭，長的一邊在畫面上轉 turn 度 */
  const face = mulQ(turnBy([1, 0, 0], rad(d.tilt)), turnBy([0, 0, 1], rad(g.turn)));
  switch (d.spin) {
    case 'flat':
      return mulQ(face, mulQ(turnBy([1, 0, 0], 0.34), turnBy([0, 0, 1], a)));
    case 'skew':
      return mulQ(face, turnBy([0.75, 0.35, 0.56], a));
    case 'sway':
      return mulQ(
        face,
        mulQ(turnBy([0, 1, 0], 0.42 * Math.sin(a)), turnBy([1, 0, 0], 0.3 * Math.sin(a * 2))),
      );
    case 'still':
      return mulQ(face, turnBy([1, 0, 0], 0.16));
    default:
      return mulQ(face, turnBy([1, 0, 0], a));
  }
}
const sizeOf = (g: GemDoc) => g.size / 100;
/** 轉一圈都不會碰到紙的高度 */
const highs = new Map<string, number>();
function clearance(d: RollDoc, g: GemDoc): number {
  const key = [d.spin, d.tilt, g.turn, g.cut].join();
  let v = highs.get(key);
  if (v === undefined) {
    const solid = solidFor(g.cut);
    v = 0;
    for (let i = 0; i < 24; i++)
      v = Math.max(v, sole(solid, 1, showing(d, g, (i / 24) * Math.PI * 2)));
    if (highs.size > 400) highs.clear();
    highs.set(key, v);
  }
  return (v + 0.03 + d.lift / 90) * sizeOf(g);
}

/* ---------- 滾進來的那一段只算一次 ---------- */
function rollers(d: RollDoc): Roller[] {
  const [w, h] = halfOf(d);
  const t = rad(d.tilt);
  return d.gems.map((g): Roller => {
    const solid = solidFor(g.cut);
    const size = sizeOf(g);
    const [x, y] = spotOf(d, g, clearance(d, g));
    const from = rad(g.from);
    const [c, s] = [Math.cos(from), Math.sin(from)];
    /* 從終點往外走多遠才整顆離開畫面（連影子一起） */
    const pad = size * 1.45;
    const edge = (o: number, v: number, half: number) =>
      Math.abs(v) < 1e-3 ? 1e9 : ((v > 0 ? half : -half) - o) / v;
    const away = Math.min(edge(x, c, w + pad), edge(y, s, h / Math.cos(t) + pad));
    return {
      solid,
      size,
      x,
      y,
      entry: entryOf(g.entry),
      from,
      away: Math.max(2, away),
      delay: Math.min(g.delay, d.enter * 0.6),
      seed: g.seed,
    };
  });
}
const rolled = new Map<string, Rolling>();
export function rollOf(d: RollDoc): Rolling {
  const key = JSON.stringify([
    d.enter,
    d.aspect,
    d.zoom,
    d.tilt,
    d.spin,
    d.lift,
    d.gems.map((g) => [g.cut, g.size, g.x, g.y, g.turn, g.entry, g.from, g.delay, g.seed]),
  ]);
  let r = rolled.get(key);
  if (!r) {
    r = simulate(rollers(d), d.enter);
    if (rolled.size > 6) rolled.clear();
    rolled.set(key, r);
  }
  return r;
}

export function posesAt(d: RollDoc, t: number): Pose[] {
  const roll = rollOf(d);
  const w = (Math.PI * 2) / d.after;
  return d.gems.map((g, i) => {
    const frames = roll.frames[i] as Float32Array;
    if (t <= d.enter) return poseIn(frames, roll.count, t);
    const high = clearance(d, g);
    const [x, y] = spotOf(d, g, high);
    const end: V3 = [x, y, high];
    const s = t - d.enter;
    if (s >= RISE) return { p: end, q: showing(d, g, ((s - RISE) * w) % (Math.PI * 2)) };
    /* 浮起來的時候慢慢開始轉，接到等速 */
    const k = ease(s / RISE);
    const from = poseIn(frames, roll.count, d.enter);
    const a = w * ((s * s) / (2 * RISE) - RISE / 2);
    const q = slerp(from.q, showing(d, g, a), k);
    const p = mixV(from.p, end, k);
    p[2] = Math.max(
      p[2] + 0.18 * sizeOf(g) * Math.sin(k * Math.PI),
      sole(solidFor(g.cut), sizeOf(g), q),
    );
    return { p, q };
  });
}
export function shotAt(d: RollDoc, t: number): Shot {
  const def = lightOf(d.light.kind);
  const poses = posesAt(d, t);
  return {
    gems: d.gems.map(
      (g, i): GemShot => ({
        ...(poses[i] as Pose),
        solid: solidFor(cutOf(g.cut).id),
        size: sizeOf(g),
        look: g.look,
      }),
    ),
    half: halfOf(d),
    tilt: rad(d.tilt),
    sun: {
      dir: aim(d.light.from, d.light.alt),
      color: hexLin(d.light.color),
      soft: d.light.size / 100,
      power: d.light.power / 100,
    },
    light: def,
    caustic: d.light.caustic / 100,
    shadow: d.light.shadow / 100,
    grain: d.paper.grain / 100,
    look: d.look,
    ink: ease(Math.min(1, Math.max(0, (t - d.enter * 0.92) / 1.1))),
  };
}
/** 點到畫面上（0～1，左上是原點）的哪一顆 */
export function gemAt(d: RollDoc, t: number, fx: number, fy: number): number {
  const [w, h] = halfOf(d);
  const tilt = rad(d.tilt);
  let best = -1;
  let near = 1.25;
  posesAt(d, t).forEach(({ p, q }, i) => {
    const g = d.gems[i] as GemDoc;
    const x = (fx * 2 - 1) * w - p[0];
    const y = (1 - fy * 2) * h - (p[1] * Math.cos(tilt) + p[2] * Math.sin(tilt));
    /* 在畫面上的方向，寶石的橢球伸出多遠 */
    const len = Math.hypot(x, y) || 1e-6;
    const dir: V3 = [x / len, (y / len) * Math.cos(tilt), (y / len) * Math.sin(tilt)];
    const m = matOf(q);
    const half = solidFor(g.cut).half;
    let r = 0;
    for (const k of [0, 1, 2] as const) {
      const axis = turnV(m, [k === 0 ? half[0] : 0, k === 1 ? half[1] : 0, k === 2 ? half[2] : 0]);
      r += (axis[0] * dir[0] + axis[1] * dir[1] + axis[2] * dir[2]) ** 2;
    }
    /* 正中央沒有方向可言 */
    const v = len < 1e-3 ? 0 : len / (Math.sqrt(r) * sizeOf(g));
    if (v < near) {
      near = v;
      best = i;
    }
  });
  return best;
}
