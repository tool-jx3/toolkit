/** 一層的預設值，以及把不可信的資料（存檔、別人的檔案）整理成合法的一層 */
import { asArray, asBool, asHex, asInt, asNumber, asOneOf, asRecord, asText } from '@/core/storage';
import {
  CHANNELS,
  canForce,
  canTravel,
  EVENTS,
  FORCE_LIMITS,
  type Forces,
  hasPattern,
  isBody,
  isParticles,
  isSingle,
  isSteady,
  isSurface,
  type Key,
  type Layer,
  LIMITS,
  LOOK_LIMITS,
  type Look,
  MAX_KEYS,
  MOTIONS,
  type Motion,
  NO_FORCES,
  NO_POSE,
  NO_TRAVEL,
  PIC_LIMITS,
  type Pic,
  PLAIN_LOOK,
  PLAIN_RIG,
  POSE_LIMITS,
  type Pose,
  RIG_LIMITS,
  SHAPES,
  SURFACES,
  TRAVEL_LIMIT,
  type Travel,
} from './types';

const BASE = {
  on: true,
  shape: 'spark',
  surface: 'shell',
  color: '#ffffff',
  endColor: '#ffffff',
  count: 100,
  size: 3,
  glow: 1,
  life: 3,
  delay: 0,
  radius: 80,
  height: 150,
  offset: 0,
  turns: 0,
  spread: 0.5,
  trail: 0,
  gravity: 0,
  depth: 0.86,
  linger: 0,
  pattern: '',
  code: '',
  after: 0,
  event: 'start',
  cueAt: 0,
  pose: null,
  travel: null,
  forces: null,
  pic: null,
  role: null,
} as const satisfies Omit<Layer, 'id' | 'name' | 'motion' | 'keys'>;
const EXTRA: Partial<Record<Motion, Partial<Layer>>> = {
  beam: { count: 1, size: 4, radius: 200, height: 0, turns: 2, spread: 0.45, trail: 0.08 },
  blade: {
    count: 1,
    size: 3.8,
    radius: 94,
    height: 64,
    turns: 0.61,
    spread: 0.82,
    trail: 0.43,
    life: 1.08,
  },
  shader: { count: 1 },
  wave: { count: 1, depth: 0.48 },
};
export const defaultLayer = (motion: Motion, id = 1): Layer => ({
  ...BASE,
  id,
  name: '',
  motion,
  keys: [],
  ...EXTRA[motion],
});

/** limits 有的欄位都讀成數字；fallback 可以是有別的欄位的物件 */
function numbers<K extends string>(
  raw: unknown,
  fallback: Readonly<Record<NoInfer<K>, number>>,
  limits: Record<K, readonly [number, number, number]>,
): Record<K, number> {
  const d = asRecord(raw);
  const out = {} as Record<K, number>;
  for (const k of Object.keys(limits) as K[])
    out[k] = asNumber(d[k], fallback[k], limits[k][0], limits[k][1]);
  return out;
}
const readPose = (raw: unknown): Pose => numbers(raw, NO_POSE, POSE_LIMITS);
export function readTravel(raw: unknown): Travel {
  const d = asRecord(raw);
  const out = { ...NO_TRAVEL };
  for (const k of Object.keys(NO_TRAVEL) as (keyof Travel)[])
    out[k] = asNumber(d[k], 0, -TRAVEL_LIMIT, TRAVEL_LIMIT);
  return out;
}
const readForces = (raw: unknown): Forces => ({
  ...numbers(raw, NO_FORCES, FORCE_LIMITS),
  ground: asBool(asRecord(raw).ground, false),
});
const readPic = (raw: unknown): Pic => ({
  ...numbers(raw, { tiles: 1, u: 0, v: 0, ripple: 0 }, PIC_LIMITS),
  mirror: asBool(asRecord(raw).mirror, false),
});
/** 關鍵點：時間照順序；快慢的曲線從 0 走到 1、不能倒退 */
export function tidyKeys(keys: readonly Key[]): Key[] {
  const out: Key[] = [];
  for (const channel of CHANNELS) {
    const own = keys.filter((k) => k.channel === channel).sort((a, b) => a.at - b.at);
    const seen = own.filter((k, i) => i === 0 || k.at - own[i - 1]!.at > 1e-4);
    if (channel === 'progress' && seen.length) {
      let last = 0;
      for (const k of seen) {
        k.value = Math.max(last, Math.min(1, k.value));
        last = k.value;
      }
      if (seen[0]!.at > 0) seen.unshift({ channel, at: 0, value: 0, ease: 'linear' });
      else seen[0]!.value = 0;
      if (seen.at(-1)!.at < 1) seen.push({ channel, at: 1, value: 1, ease: 'linear' });
      else seen.at(-1)!.value = 1;
    }
    out.push(...seen);
  }
  return out.slice(0, MAX_KEYS);
}
export const keyMax = (channel: Key['channel']) =>
  channel === 'progress' || channel === 'color' ? 1 : 4;
function readKey(raw: unknown): Key {
  const d = asRecord(raw);
  const channel = asOneOf(d.channel, CHANNELS, 'glow');
  const handles = asArray(d.handles);
  const curved = d.ease === 'bezier' && handles.length === 4;
  return {
    channel,
    at: asNumber(d.at, 0, 0, 1),
    value: asNumber(d.value, 1, 0, keyMax(channel)),
    ease: curved ? 'bezier' : asOneOf(d.ease, ['linear', 'smooth'] as const, 'smooth'),
    ...(curved
      ? { handles: handles.map((h) => asInt(h, 50, 0, 100)) as [number, number, number, number] }
      : {}),
  };
}
/** 每種動作最多幾粒 */
export const maxCount = (m: Motion) =>
  isSingle(m) ? 1 : m === 'debris' ? 192 : m === 'volume' ? 2048 : LIMITS.count[1];

export function normalizeLayer(raw: unknown, id: number): Layer {
  const d = asRecord(raw);
  const motion = asOneOf(d.motion, MOTIONS, 'drift');
  const f = defaultLayer(motion, id);
  const shape = asOneOf(d.shape, SHAPES, f.shape);
  const usable =
    shape === 'dust' ? motion === 'volume' : shape === 'petal' ? isSteady(motion) : true;
  const n = numbers(d, f, LIMITS);
  return {
    ...f,
    ...n,
    name: asText(d.name, '', 48),
    on: asBool(d.on, true),
    shape: usable ? shape : 'spark',
    surface: asOneOf(d.surface, SURFACES, f.surface),
    color: asHex(d.color, f.color),
    endColor: asHex(d.endColor, f.endColor),
    count: Math.round(Math.min(maxCount(motion), n.count)),
    trail: isBody(motion) || shape === 'petal' || isSurface(motion) ? 0 : n.trail,
    linger: motion === 'volume' ? n.linger : 0,
    pattern: hasPattern(motion) ? asText(d.pattern, '', 40) : '',
    code: hasPattern(motion) ? asText(d.code, '', 3072) : '',
    after: asInt(d.after, 0, 0, 1e6),
    event: asOneOf(d.event, EVENTS, 'start'),
    cueAt: asNumber(d.cueAt, 0, 0, 1),
    keys: tidyKeys(asArray(d.keys).slice(0, MAX_KEYS).map(readKey)),
    pose: d.pose && motion !== 'horizon' ? readPose(d.pose) : null,
    travel: d.travel && canTravel(motion) ? readTravel(d.travel) : null,
    forces: d.forces && canForce(motion) ? readForces(d.forces) : null,
    pic: d.pic && motion === 'shader' ? readPic(d.pic) : null,
    role:
      isParticles(motion) || motion === 'shader'
        ? asOneOf(d.role, ['origin', 'flight', 'trail'] as const, null as never)
        : null,
  };
}
export function normalizeLook(raw: unknown): Look {
  const d = asRecord(raw);
  return {
    ...numbers(d, PLAIN_LOOK, LOOK_LIMITS),
    rig: numbers(d.rig, PLAIN_RIG, RIG_LIMITS),
  };
}
