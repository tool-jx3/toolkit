/** 試放：蓄力 → 放出去 → 命中／格擋／打在地上。這裡只算時間、力道、鏡頭與瞄準，不畫東西。 */
import { type Camera, pick, project, schedule, type Vec3, type View, viewOf } from '@/core/spellfx';
import type { FxSpell } from './catalog';
import { ACT_IDS, type Act, type Marks, type Outcome, type Span } from './rules';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const soft = (v: number) => {
  const t = clamp(v, 0, 1);
  return t * t * (3 - 2 * t);
};
export const spanOf = (marks: Marks, act: Act): Span => marks[ACT_IDS.indexOf(act)]!;
const lengthOf = (marks: Marks, act: Act) => {
  const [a, b] = spanOf(marks, act);
  return b - a;
};

/** 射程與每一段需要多大的畫面 */
export interface Range {
  reach: number;
  lift: number;
  /** 蓄滿要幾秒 */
  full: number;
  frames: Record<Act, { rise: number; tall: number; wide: number }>;
}
export function rangeOf(spell: FxSpell, marks: Marks): Range | null {
  const route = spell.layers.find((l) => l.role === 'flight')?.travel;
  if (!route) return null;
  const layers = schedule(spell.layers);
  const frames = {} as Range['frames'];
  for (const act of ACT_IDS) {
    const [from, to] = spanOf(marks, act);
    let [rise, tall, wide] = [0, 305, 342];
    for (const l of layers) {
      if (!l.on || l.delay >= to - 1e-6 || l.delay + l.life <= from + 1e-6) continue;
      if (l.motion === 'gather') tall = Math.max(tall, 2.6 * Math.abs(l.height));
      if (l.motion === 'blade') wide = Math.max(wide, 3 * Math.hypot(l.radius, l.height));
      if (l.motion === 'bolt' || l.motion === 'ice') rise = Math.max(rise, l.offset + l.height);
      if (l.motion === 'beam' && l.travel) {
        const { x, y, z, toX, toY, toZ } = l.travel;
        rise = Math.max(rise, l.offset + toZ);
        wide = Math.max(wide, 2.56 * Math.hypot(x, y, z), 2.56 * Math.hypot(toX, toY, toZ));
      }
    }
    frames[act] = { rise, tall, wide };
  }
  return {
    reach: clamp(Math.hypot(route.toX - route.x, route.toY - route.y) || 220, 110, 490),
    lift: route.lift,
    full: lengthOf(marks, 'charge'),
    frames,
  };
}
export const MAX_HOLD = 4;
export const AIM_SIDE = 120;
/** 還沒瞄準時打在哪裡（出手的地方是原點） */
export const aimFor = (range: Range, outcome: Outcome): Vec3 => [
  range.reach,
  0,
  outcome === 'ground' ? -72 : 0,
];
const aimLimits = (range: Range) => [range.reach * 0.2, range.reach + 64] as const;
export const clampAim = (range: Range, [x, y, z]: Vec3, outcome: Outcome): Vec3 => {
  const [near, far] = aimLimits(range);
  return [
    clamp(x, near, far),
    clamp(y, -AIM_SIDE, AIM_SIDE),
    outcome === 'ground' ? -72 : clamp(z, -91, 114),
  ];
};

/** 蓄力越久越強：亮度、大小、音量 */
export function powerOf(range: Range, hold: number) {
  const power = clamp(hold / range.full, 0, 1);
  return {
    power,
    glow: 0.52 + 0.48 * power,
    size: 0.72 + 0.28 * power,
    volume: 0.48 + 0.52 * power,
  };
}
/** 一次試放：蓄力幾秒、結果；cancel＝蓄力到一半收起來 */
export interface Shot {
  hold: number;
  outcome: Outcome;
  cancel: boolean;
}
export const shotActs = (s: Shot): readonly Act[] =>
  s.cancel ? ['charge', 'cancel'] : ['charge', 'release', s.outcome];
export const shotLength = (marks: Marks, s: Shot): number =>
  shotActs(s).reduce((sum, act) => sum + (act === 'charge' ? s.hold : lengthOf(marks, act)), 0);

export interface Beat {
  act: Act;
  /** 在特效自己的時間軸上的時間 */
  time: number;
  glow: number;
  size: number;
  /** 鏡頭靠近目標多少（0＝看著全程） */
  near: number;
}
/** 蓄力到一半（hold 還在增加時，t＝已經按多久） */
export function chargeBeat(range: Range, marks: Marks, t: number): Beat {
  const [from, to] = spanOf(marks, 'charge');
  const { glow, size } = powerOf(range, t);
  return { act: 'charge', time: from + (t % (to - from)), glow, size, near: 0 };
}
export function beatAt(range: Range, marks: Marks, shot: Shot, t: number): Beat {
  if (t < shot.hold) return chargeBeat(range, marks, t);
  const { glow, size } = powerOf(range, shot.hold);
  let left = t - shot.hold;
  const acts = shotActs(shot).slice(1);
  let act = acts[0]!;
  for (const [i, a] of acts.entries()) {
    act = a;
    if (left < lengthOf(marks, a) || i === acts.length - 1) break;
    left -= lengthOf(marks, a);
  }
  const [from, to] = spanOf(marks, act);
  const long = to - from;
  const at = Math.min(left, long);
  const near =
    act === 'cancel'
      ? 0
      : act === 'release'
        ? 0.54 * soft((at / long - 0.33) / 0.67)
        : (0.54 + 0.46 * soft(at / 0.22)) * soft((long - at) / Math.min(0.32, long / 2));
  /* 每一段的最後一刻屬於下一段 */
  return { act, time: Math.min(from + at, to - 1e-4), glow, size, near };
}

export interface CastView {
  view: View;
  /** 出手的地方（給引擎：以目標為原點、大小還沒放大） */
  from: Vec3;
  /** 真正空間裡的鏡頭（畫瞄準線用） */
  world: View;
}
export function castView(
  spell: FxSpell,
  range: Range,
  cam: Camera,
  aim: Vec3,
  beat: Beat,
  outcome: Outcome,
  width: number,
  height: number,
): CastView {
  const aspect = width / height;
  const { near, size } = beat;
  const { rise, tall, wide } = range.frames[beat.act === 'release' ? outcome : beat.act];
  const start: Vec3 = [range.reach * 0.46, 0, 3];
  const at = start.map((v, i) => v + (aim[i]! - v) * near * 0.94) as unknown as [
    number,
    number,
    number,
  ];
  at[2] += rise * 0.27 * size * near;
  const whole = Math.max(326, Math.abs(range.lift) * 2 + 172, (range.reach + 248) / aspect);
  const close = Math.max(tall * size, 2.09 * rise * size, 290, (wide * size) / aspect);
  const span = (whole + (close - whole) * near) / cam.zoom;
  const world: View = {
    ...viewOf(cam, spell, width, height),
    span,
    at,
    perspective: cam.flat ? 0 : 0.35 / cam.zoom,
  };
  const scaled = (v: Vec3): Vec3 => [v[0] / size, v[1] / size, v[2] / size];
  return {
    world,
    from: scaled([-aim[0], -aim[1], -aim[2]]),
    view: {
      ...world,
      span: span / size,
      at: scaled([at[0] - aim[0], at[1] - aim[1], at[2] - aim[2]]),
    },
  };
}
/** 指到畫面上的一點（−1～1，y 朝上）＝打在哪裡：地上，或正對鏡頭的那個平面 */
export function aimAt(world: View, range: Range, outcome: Outcome, x: number, y: number): Vec3 {
  const home = aimFor(range, outcome);
  if (outcome === 'ground') {
    const p = pick(world, x, y, home[2]);
    return clampAim(range, p ?? [aimLimits(range)[1], home[1], home[2]], outcome);
  }
  const q = project(world, home);
  if (!q) return home;
  const depth =
    1 -
    ((home[0] - world.at[0]) * world.eye[0] +
      (home[1] - world.at[1]) * world.eye[1] +
      (home[2] - world.at[2]) * world.eye[2]) *
      (world.perspective / world.span);
  const k = (world.span * depth) / 2;
  const dx = (x - q[0]) * world.aspect * k;
  const dy = (y - q[1]) * k;
  return clampAim(
    range,
    home.map((v, i) => v + dx * world.right[i]! + dy * world.up[i]!) as unknown as Vec3,
    outcome,
  );
}
