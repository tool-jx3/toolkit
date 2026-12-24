/**
 * 魔法少女的小人（變身演出、魔法少女設定、動畫標題卡沒放立繪時用）：本站自己畫的動畫風格，
 * 髮型、髮色、服裝與兩個顏色、象徵、武器都能換；姿勢與表情跟著武器。
 * 站在 (0, 0) 上面：腳底 y＝300、下巴約 y＝-165、頭頂約 -377（全身約 3.2 個頭高）。純資料。
 * 零件在 heroine/：頭（head）、身體與姿勢（body）、服裝（dress）、武器（weapon）、共用的畫法（kit）。
 */
import type { CharmId } from './charms';
import { HAND, POSES, type Pose, type PoseId, palm, SOLE } from './heroine/body';
import { DRESSES, type DressId, dressShapes, fabric, NECKLINE } from './heroine/dress';
import {
  HAIRS,
  type HairId,
  type HeadShapes,
  headShapes,
  type Mood,
  rearHair,
} from './heroine/head';
import { group } from './heroine/kit';
import { WEAPONS, type WeaponId, weaponShapes } from './heroine/weapon';
import type { Shape } from './index';

export { SKIN } from './heroine/kit';
export {
  DRESSES,
  type DressId,
  HAIRS,
  type HairId,
  type HeadShapes,
  headShapes,
  type Mood,
  rearHair,
  WEAPONS,
  type WeaponId,
};

export const HAIR_LABEL: Record<HairId, string> = {
  twin: '雙馬尾',
  long: '長直髮',
  bob: '短髮',
  pony: '馬尾',
  curl: '捲捲雙馬尾',
};
export const WEAPON_LABEL: Record<WeaponId, string> = {
  staff: '魔杖',
  sword: '劍',
  spear: '長槍',
  scythe: '鐮刀',
  hammer: '大槌',
  bow: '弓',
  parasol: '陽傘',
  book: '魔法書',
  none: '空手',
};
export const DRESS_LABEL: Record<DressId, string> = {
  frill: '甜美蓬裙',
  knight: '騎士長外裙',
  sailor: '水手百褶裙',
  gothic: '束腰洋裝',
  mage: '披肩長裙',
};
/** 工具裡的選單：照髮型配，或自己挑一套 */
export const DRESS_PICKS = ['auto', ...DRESSES] as const;
export type DressPick = (typeof DRESS_PICKS)[number];
export const DRESS_OPTIONS = DRESS_PICKS.map((value) => ({
  value,
  label: value === 'auto' ? '照髮型搭配' : DRESS_LABEL[value],
}));

export interface HeroineLook {
  hair: HairId;
  hairColor: string;
  main: string;
  sub: string;
  charm: CharmId;
  weapon: WeaponId;
  /** 不給＝照髮型配一套 */
  dress?: DressPick;
}
/** 沒有指定服裝時，每種髮型配的那一套 */
export const DRESS_OF: Record<HairId, DressId> = {
  twin: 'frill',
  long: 'knight',
  bob: 'sailor',
  pony: 'mage',
  curl: 'gothic',
};
const ACT: Record<WeaponId, readonly [PoseId, Mood]> = {
  staff: ['cheer', 'cheer'],
  sword: ['stand', 'brave'],
  spear: ['stand', 'brave'],
  scythe: ['stand', 'cool'],
  hammer: ['cheer', 'cheer'],
  bow: ['stand', 'wink'],
  parasol: ['float', 'calm'],
  book: ['float', 'smile'],
  none: ['cheer', 'smile'],
};

/** 頭（和頭髮）比 headShapes 畫的大幾倍 */
const HEAD_SCALE = 1.48;
/**
 * 身體的比例（使用者 2026-12-25 從三種裡選的：全身約 3.2 個頭高）。`body.ts`、`dress.ts`
 * 照原本的尺寸畫，這裡再分上下半身放大；頭不受影響。
 */
const BUILD = {
  /** 上身與手臂的倍率（從下巴往下長） */
  upper: 1.42,
  /** 裙子與腿的倍率（從腰往下長） */
  lower: 1.3,
  /** 腿長、裙長、裙寬再乘的倍率 */
  leg: 1.06,
  skirt: 0.9,
  wide: 0.95,
  /** 全身的倍率（腳底 y＝300 不變） */
  scale: 0.95,
} as const;
const NECK = -146;
const WAIST = -64;
const ANKLE = 162;

export function heroine(l: HeroineLook): Shape[] {
  const b = BUILD;
  const [poseId, mood] = ACT[l.weapon];
  const base = POSES[poseId];
  /* 只改大腿與小腿的長度，腳掌的大小不變 */
  const stretch = <T extends { pts: readonly (readonly [number, number])[] }>(k: T): T => ({
    ...k,
    pts: k.pts.map(([x, y]) => [x, WAIST + (y - WAIST) * b.leg]),
  });
  const pose = { ...base, legs: [stretch(base.legs[0]), stretch(base.legs[1])] } as Pose;
  const waistY = NECK + (WAIST - NECK) * b.upper;
  const sole = waistY + ((ANKLE - WAIST) * b.leg + SOLE - ANKLE) * b.lower;
  /* 上身（和頭）從腰往一邊斜，骨盆往另一邊斜一點，站起來才有重心 */
  const lean = (items: readonly Shape[], turn: number): Shape =>
    group([group(items, { y: -waistY })], { x: pose.hip * b.lower, y: waistY, rotate: turn });
  const up = (items: readonly Shape[]): Shape =>
    lean([group(items, { y: NECK * (1 - b.upper), scale: b.upper })], pose.lean);
  const low = (items: readonly Shape[]): Shape =>
    group(items, { y: waistY - WAIST * b.lower, scale: b.lower });
  const f = fabric(l.main, l.sub, l.charm);
  const head = headShapes(l, mood);
  const dress = dressShapes(!l.dress || l.dress === 'auto' ? DRESS_OF[l.hair] : l.dress, f, pose, {
    waist: (25.5 * b.upper) / b.lower,
    long: b.skirt,
    wide: b.wide,
  });
  /* 頭從下巴放大，繞著脖子歪 */
  const tilted = (items: readonly Shape[]): Shape =>
    lean(
      [
        group([group(items, { y: 146 + 157 * (HEAD_SCALE - 1) + 11, scale: HEAD_SCALE })], {
          y: -146,
          rotate: pose.tilt - pose.lean,
        }),
      ],
      pose.lean,
    );
  const [far, near] = pose.legs;
  const [hx, hy] = pose.hold.pts[2];
  const free = dress.arm(pose.free, 1, pose.free.hand);
  const held = l.weapon !== 'book' && l.weapon !== 'none';
  const body: Shape[] = [
    low(dress.back),
    tilted([...head.tails, ...head.nape]),
    low([...dress.leg(far, far.side), ...dress.leg(near, near.side)]),
    lean([low(dress.skirt)], -pose.lean / 2),
    up([
      ...NECKLINE,
      ...dress.torso,
      ...dress.arm(pose.hold, -1, held ? 'grip' : 'open'),
      ...free,
      ...dress.collar,
      /* 手放在胸前：胸口的蝴蝶結不可以蓋住手 */
      ...(pose.chest ? [group(free, { clip: dress.over })] : []),
    ]),
    tilted([...head.face, ...head.bangs, ...head.ties, ...head.pin]),
    up([
      group(weaponShapes(l), {
        x: hx - 3,
        y: hy - (held ? 9 : 14),
        rotate: held && l.weapon !== 'bow' ? -9 : 0,
        scale: 1.08 / b.upper,
      }),
      ...(held
        ? [
            group(palm('grip', dress.hand), {
              x: hx,
              y: hy,
              rotate: pose.hold.turn,
              scale: HAND,
              mirror: true,
            }),
          ]
        : []),
    ]),
  ];
  return [group(body, { scale: b.scale, y: 300 - sole * b.scale })];
}
/** 小人的範圍（含武器；給排版用） */
export const HEROINE_BOX = { left: -298, right: 228, top: -433, bottom: 304 } as const;
