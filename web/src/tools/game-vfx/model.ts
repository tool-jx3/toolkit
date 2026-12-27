import type { AssetImageRef } from '@/core/assets';
import { createAssetStore } from '@/core/assets';
import { asBool, asInt, asNumber, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { effectOf, isEffect, longerOf, readOptions, stagingOf } from './catalog';
import type { Options } from './fx';
import type { EffectId } from './loaders';
import { lengthOf, type Plan } from './plan';
import { type Cut, canLoop, LIMITS, loopCut, MAX_SPIN, TAKES, TOOL_ID } from './rules';
import { PITCH } from './staging';
import type { Tone, View } from './view';

export interface VfxCamera extends View {
  /** 播完一次繞幾圈 */
  spin: number;
}
export interface VfxDoc {
  title: string;
  effect: EffectId;
  /** 只記改過的 */
  options: Options;
  plan: Plan;
  /** 首尾相接，一直循環 */
  loop: boolean;
  /** 只播中間一段（0～1；循環時不用） */
  from: number;
  to: number;
  speed: number;
  camera: VfxCamera;
  width: number;
  height: number;
  fade: number;
  back: 'none' | 'color' | 'picture';
  backColor: string;
  picture: AssetImageRef | null;
  tone: Tone;
}
export const CAMERA_LIMITS = {
  yaw: [-Math.PI, Math.PI],
  pitch: [-1.55, 1.55],
  zoom: [0.2, 6],
  x: [-1.5, 1.5],
  y: [-1.5, 1.5],
} as const;
export const PLAIN_TONE: Tone = { hue: 0, saturation: 1, bright: 1 };

/** 這種特效一開始的角度 */
export const cameraOf = (id: EffectId): VfxCamera => {
  const s = stagingOf(id);
  return { yaw: s.yaw ?? 0, pitch: s.pitch ?? PITCH, zoom: 1, x: 0, y: 0, spin: 0 };
};
const planOf = (id: EffectId): Plan => ({
  hold: 2,
  reach: stagingOf(id).reach ?? 4,
  follow: false,
  props: true,
  seed: 0,
});
/** 換一種特效：數值、演法、角度、播哪一段都重來；尺寸、背景、速度留著 */
export function wear(d: VfxDoc, id: EffectId): void {
  d.title = effectOf(id).name;
  d.effect = id;
  d.options = {};
  d.plan = planOf(id);
  d.loop = d.loop && canLoop(stagingOf(id));
  d.from = 0;
  d.to = 1;
  d.camera = cameraOf(id);
  d.tone = { ...PLAIN_TONE };
}
const FIRST: EffectId = 'dark-gravity-sphere';
export const initialDoc = (): VfxDoc => ({
  title: effectOf(FIRST).name,
  effect: FIRST,
  options: {},
  plan: planOf(FIRST),
  loop: false,
  from: 0,
  to: 1,
  speed: 1,
  camera: cameraOf(FIRST),
  width: 800,
  height: 800,
  fade: 0.04,
  back: 'none',
  backColor: '#0b0e1c',
  picture: null,
  tone: { ...PLAIN_TONE },
});

export function normalize(raw: unknown): VfxDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  if (!isEffect(d.effect)) return f;
  const effect = d.effect;
  const s = stagingOf(effect);
  const plain = planOf(effect);
  const angle = cameraOf(effect);
  const p = asRecord(d.plan);
  const c = asRecord(d.camera);
  const t = asRecord(d.tone);
  const cam = (k: keyof typeof CAMERA_LIMITS) =>
    asNumber(c[k], angle[k], CAMERA_LIMITS[k][0], CAMERA_LIMITS[k][1]);
  const from = asNumber(d.from, 0, 0, 0.95);
  return {
    title: asText(d.title, '', 60),
    effect,
    options: readOptions(effect, asRecord(d.options)),
    plan: {
      hold: asNumber(p.hold, plain.hold, ...LIMITS.hold),
      reach: asNumber(p.reach, plain.reach, ...LIMITS.reach),
      follow: asBool(p.follow, false),
      props: asBool(p.props, true),
      seed: asInt(p.seed, 0, 0, TAKES - 1),
    },
    loop: asBool(d.loop, false) && canLoop(s),
    from,
    to: asNumber(d.to, 1, from + 0.05, 1),
    speed: asNumber(d.speed, 1, ...LIMITS.speed),
    camera: {
      yaw: cam('yaw'),
      pitch: cam('pitch'),
      zoom: cam('zoom'),
      x: cam('x'),
      y: cam('y'),
      spin: asNumber(c.spin, 0, -MAX_SPIN, MAX_SPIN),
    },
    width: asInt(d.width, f.width, 64, 1920),
    height: asInt(d.height, f.height, 64, 1920),
    fade: asNumber(d.fade, f.fade, 0, 0.5),
    back: asOneOf(d.back, ['none', 'color', 'picture'] as const, 'none'),
    backColor:
      typeof d.backColor === 'string' && /^#[0-9a-f]{6}$/i.test(d.backColor)
        ? d.backColor
        : f.backColor,
    picture: asImageRef(d.picture),
    tone: {
      hue: asInt(t.hue, 0, -180, 180),
      saturation: asNumber(t.saturation, 1, ...LIMITS.saturation),
      bright: asNumber(t.bright, 1, ...LIMITS.bright),
    },
  };
}
export const tool = createDocTool<VfxDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: VfxDoc) => [d.picture?.id];

/** 從頭到尾一次有多長（特效自己的秒數） */
export const wholeOf = (d: VfxDoc): number =>
  lengthOf(stagingOf(d.effect), d.plan, longerOf(d.effect, d.options));
/** 播哪一段 */
export function cutOf(d: VfxDoc): Cut {
  const s = stagingOf(d.effect);
  if (d.loop) return loopCut(s, d.plan, longerOf(d.effect, d.options));
  const whole = wholeOf(d);
  return { plan: d.plan, from: whole * d.from, length: whole * (d.to - d.from), fade: 0 };
}
