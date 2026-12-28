/** 寫實人體可以調的項目，以及每一項對應資料檔裡的哪些變形。只有成人。 */
import { asNumber, asRecord } from '@/core/storage';

/** 標準、最小、最大 */
export const REAL_LIMITS = {
  /** 0＝女性、100＝男性 */
  gender: [0, 0, 100],
  age: [25, 18, 90],
  height: [165, 140, 210],
  weight: [45, 0, 100],
  muscle: [50, 0, 100],
  /** 50＝一般；100＝模特兒那種頭小腿長 */
  ideal: [70, 0, 100],
  bust: [50, 0, 100],
  firm: [60, 0, 100],
  /** 長相像哪裡的人：三項照比例混 */
  asian: [100, 0, 100],
  european: [0, 0, 100],
  african: [0, 0, 100],
} as const;
export type MainKey = keyof typeof REAL_LIMITS;
export const MAIN_KEYS = Object.keys(REAL_LIMITS) as MainKey[];

/** 局部的滑桿：往小、往大各用哪些變形（@ 換成左右各一次） */
type Pair = readonly [down: string, up: string];
export const DETAILS = {
  /* 身體 */
  neckWidth: ['neck/neck-scale-horiz-decr', 'neck/neck-scale-horiz-incr'],
  neckLength: ['neck/neck-scale-vert-decr', 'neck/neck-scale-vert-incr'],
  shoulder: ['torso/torso-scale-horiz-decr', 'torso/torso-scale-horiz-incr'],
  chestDepth: ['torso/torso-scale-depth-decr', 'torso/torso-scale-depth-incr'],
  vshape: ['torso/torso-vshape-decr', 'torso/torso-vshape-incr'],
  belly: ['stomach/stomach-tone-incr', 'stomach/stomach-tone-decr'],
  waistline: ['hip/hip-waist-down', 'hip/hip-waist-up'],
  hip: ['hip/hip-scale-horiz-decr', 'hip/hip-scale-horiz-incr'],
  buttocks: ['buttocks/buttocks-volume-decr', 'buttocks/buttocks-volume-incr'],
  upperArm: ['armslegs/@-upperarm-fat-decr', 'armslegs/@-upperarm-fat-incr'],
  lowerArm: ['armslegs/@-lowerarm-fat-decr', 'armslegs/@-lowerarm-fat-incr'],
  thigh: ['armslegs/@-upperleg-fat-decr', 'armslegs/@-upperleg-fat-incr'],
  calf: ['armslegs/@-lowerleg-fat-decr', 'armslegs/@-lowerleg-fat-incr'],
  thighLength: ['armslegs/upperlegs-height-decr', 'armslegs/upperlegs-height-incr'],
  calfLength: ['armslegs/lowerlegs-height-decr', 'armslegs/lowerlegs-height-incr'],
  hand: ['armslegs/@-hand-scale-decr', 'armslegs/@-hand-scale-incr'],
  foot: ['armslegs/@-foot-scale-decr', 'armslegs/@-foot-scale-incr'],
  /* 頭與臉型 */
  headWidth: ['head/head-scale-horiz-decr', 'head/head-scale-horiz-incr'],
  headHeight: ['head/head-scale-vert-decr', 'head/head-scale-vert-incr'],
  headDepth: ['head/head-scale-depth-decr', 'head/head-scale-depth-incr'],
  faceFat: ['head/head-fat-decr', 'head/head-fat-incr'],
  faceAge: ['head/head-age-decr', 'head/head-age-incr'],
  forehead: ['forehead/forehead-scale-vert-decr', 'forehead/forehead-scale-vert-incr'],
  temple: ['forehead/forehead-temple-decr', 'forehead/forehead-temple-incr'],
  cheekBone: ['cheek/@-cheek-bones-decr', 'cheek/@-cheek-bones-incr'],
  cheek: ['cheek/@-cheek-volume-decr', 'cheek/@-cheek-volume-incr'],
  jaw: ['chin/chin-bones-decr', 'chin/chin-bones-incr'],
  jawDrop: ['chin/chin-jaw-drop-decr', 'chin/chin-jaw-drop-incr'],
  chinWidth: ['chin/chin-width-decr', 'chin/chin-width-incr'],
  chinHeight: ['chin/chin-height-decr', 'chin/chin-height-incr'],
  chinForward: ['chin/chin-prominent-decr', 'chin/chin-prominent-incr'],
  chinCleft: ['chin/chin-cleft-decr', 'chin/chin-cleft-incr'],
  /* 眉眼 */
  browHeight: ['eyebrows/eyebrows-trans-down', 'eyebrows/eyebrows-trans-up'],
  browTilt: ['eyebrows/eyebrows-angle-down', 'eyebrows/eyebrows-angle-up'],
  browForward: ['eyebrows/eyebrows-trans-backward', 'eyebrows/eyebrows-trans-forward'],
  eyeSize: ['eyes/@-eye-scale-decr', 'eyes/@-eye-scale-incr'],
  eyeOpen: ['eyes/@-eye-height2-decr', 'eyes/@-eye-height2-incr'],
  eyeSpacing: ['eyes/@-eye-trans-in', 'eyes/@-eye-trans-out'],
  eyeHeight: ['eyes/@-eye-trans-down', 'eyes/@-eye-trans-up'],
  eyeInner: ['eyes/@-eye-corner1-down', 'eyes/@-eye-corner1-up'],
  eyeOuter: ['eyes/@-eye-corner2-down', 'eyes/@-eye-corner2-up'],
  eyeFold: ['eyes/@-eye-eyefold-concave', 'eyes/@-eye-eyefold-convex'],
  epicanthus: ['eyes/@-eye-epicanthus-out', 'eyes/@-eye-epicanthus-in'],
  eyeBag: ['eyes/@-eye-bag-decr', 'eyes/@-eye-bag-incr'],
  /* 鼻子 */
  noseLength: ['nose/nose-scale-vert-decr', 'nose/nose-scale-vert-incr'],
  noseWidth: ['nose/nose-scale-horiz-decr', 'nose/nose-scale-horiz-incr'],
  noseForward: ['nose/nose-scale-depth-decr', 'nose/nose-scale-depth-incr'],
  noseHeight: ['nose/nose-trans-down', 'nose/nose-trans-up'],
  noseBridge: ['nose/nose-greek-decr', 'nose/nose-greek-incr'],
  noseCurve: ['nose/nose-curve-concave', 'nose/nose-curve-convex'],
  noseHump: ['nose/nose-hump-decr', 'nose/nose-hump-incr'],
  noseTip: ['nose/nose-point-down', 'nose/nose-point-up'],
  noseTipWidth: ['nose/nose-point-width-decr', 'nose/nose-point-width-incr'],
  nostrils: ['nose/nose-nostrils-width-decr', 'nose/nose-nostrils-width-incr'],
  /* 嘴 */
  mouthWidth: ['mouth/mouth-scale-horiz-decr', 'mouth/mouth-scale-horiz-incr'],
  mouthHeight: ['mouth/mouth-trans-down', 'mouth/mouth-trans-up'],
  mouthForward: ['mouth/mouth-trans-backward', 'mouth/mouth-trans-forward'],
  upperLip: ['mouth/mouth-upperlip-height-decr', 'mouth/mouth-upperlip-height-incr'],
  lowerLip: ['mouth/mouth-lowerlip-height-decr', 'mouth/mouth-lowerlip-height-incr'],
  lipVolume: [
    'mouth/mouth-upperlip-volume-decr+mouth/mouth-lowerlip-volume-decr',
    'mouth/mouth-upperlip-volume-incr+mouth/mouth-lowerlip-volume-incr',
  ],
  cupidsBow: ['mouth/mouth-cupidsbow-decr', 'mouth/mouth-cupidsbow-incr'],
  mouthCorner: ['mouth/mouth-angles-down', 'mouth/mouth-angles-up'],
  /* 耳朵 */
  earSize: ['ears/@-ear-scale-decr', 'ears/@-ear-scale-incr'],
  earWing: ['ears/@-ear-wing-decr', 'ears/@-ear-wing-incr'],
  earLobe: ['ears/@-ear-lobe-decr', 'ears/@-ear-lobe-incr'],
  earHeight: ['ears/@-ear-trans-down', 'ears/@-ear-trans-up'],
  earPoint: ['ears/@-ear-shape-round', 'ears/@-ear-shape-pointed'],
} as const satisfies Record<string, Pair>;
export type DetailKey = keyof typeof DETAILS;
export const DETAIL_KEYS = Object.keys(DETAILS) as DetailKey[];

export const FACE_SHAPES = [
  'none',
  'oval',
  'round',
  'square',
  'rectangular',
  'triangular',
  'invertedtriangular',
  'diamond',
] as const;
export type FaceShape = (typeof FACE_SHAPES)[number];

export interface RealSizes extends Record<MainKey, number> {
  shape: FaceShape;
  /** −100～100；沒寫的是 0 */
  more: Partial<Record<DetailKey, number>>;
}
export const plainReal = (): RealSizes => ({
  ...(Object.fromEntries(MAIN_KEYS.map((k) => [k, REAL_LIMITS[k][0]])) as Record<MainKey, number>),
  shape: 'none',
  more: {},
});
export function realOf(raw: unknown): RealSizes {
  const r = asRecord(raw);
  const m = asRecord(r.more);
  const out = plainReal();
  for (const k of MAIN_KEYS) {
    const [std, min, max] = REAL_LIMITS[k];
    out[k] = asNumber(r[k], std, min, max);
  }
  if ((FACE_SHAPES as readonly unknown[]).includes(r.shape)) out.shape = r.shape as FaceShape;
  for (const k of DETAIL_KEYS) {
    const v = asNumber(m[k], 0, -100, 100);
    if (v) out.more[k] = v;
  }
  return out;
}

/* ---------- 滑桿 → 每種變形用多少 ---------- */
export type Amounts = Map<string, number>;
const RACES = [
  ['asian', 'asian'],
  ['european', 'caucasian'],
  ['african', 'african'],
] as const;
/** 三種長相各佔多少（加起來 1；都是 0 就平均） */
export function ancestry(s: RealSizes): Record<'asian' | 'caucasian' | 'african', number> {
  const sum = s.asian + s.european + s.african;
  return Object.fromEntries(RACES.map(([k, name]) => [name, sum ? s[k] / sum : 1 / 3])) as Record<
    'asian' | 'caucasian' | 'african',
    number
  >;
}
type Share = readonly [string, number][];
/** 0～1 → 最小、中間、最大三個樣子各多少 */
const three = (v: number): Share => [
  ['min', Math.max(0, 1 - v * 2)],
  ['average', 1 - Math.abs(v * 2 - 1)],
  ['max', Math.max(0, v * 2 - 1)],
];
/** 身高以外的每一種變形用多少；高矮由 grow.ts 照公分算 */
export function amountsOf(s: RealSizes): Amounts {
  const out: Amounts = new Map();
  const add = (name: string, v: number) => {
    if (Math.abs(v) > 1e-4) out.set(name, (out.get(name) ?? 0) + v);
  };
  const g: Share = [
    ['female', 1 - s.gender / 100],
    ['male', s.gender / 100],
  ];
  const old = Math.max(0, (s.age - 25) / 65);
  const a: Share = [
    ['young', 1 - old],
    ['old', old],
  ];
  const race = Object.entries(ancestry(s));
  for (const [sex, gv] of g)
    for (const [age, av] of a) {
      const k = gv * av;
      if (!k) continue;
      for (const [r, rv] of race) add(`macrodetails/${r}-${sex}-${age}`, k * rv);
      for (const [m, mv] of three(s.muscle / 100))
        for (const [w, wv] of three(s.weight / 100))
          add(`macrodetails/universal-${sex}-${age}-${m}muscle-${w}weight`, k * mv * wv);
      const p = s.ideal / 50 - 1;
      add(
        `macrodetails/proportions/${sex}-${age}-averagemuscle-averageweight-${p < 0 ? 'uncommon' : 'ideal'}proportions`,
        k * Math.abs(p),
      );
      if (sex === 'female')
        for (const [c, cv] of three(s.bust / 100))
          for (const [f, fv] of three(s.firm / 100))
            add(
              `breast/female-${age}-averagemuscle-averageweight-${c}cup-${f}firmness`,
              k * cv * fv,
            );
    }
  if (s.shape !== 'none') add(`head/head-${s.shape}`, 0.8);
  for (const key of DETAIL_KEYS) {
    const v = (s.more[key] ?? 0) / 100;
    if (!v) continue;
    for (const one of DETAILS[key][v < 0 ? 0 : 1].split('+'))
      for (const name of one.includes('@') ? [one.replace('@', 'l'), one.replace('@', 'r')] : [one])
        add(name, Math.abs(v));
  }
  return out;
}
/** 高、矮的變形：各用多少 */
export function heightAmounts(s: RealSizes, tall: boolean): [string, number][] {
  const old = Math.max(0, (s.age - 25) / 65);
  return (
    [
      ['female', 1 - s.gender / 100],
      ['male', s.gender / 100],
    ] as const
  ).flatMap(([sex, gv]) =>
    (
      [
        ['young', 1 - old],
        ['old', old],
      ] as const
    ).map(([age, av]): [string, number] => [
      `macrodetails/height/${sex}-${age}-averagemuscle-averageweight-${tall ? 'max' : 'min'}height`,
      gv * av,
    ]),
  );
}
