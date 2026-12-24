/** 一件衣服怎麼組成。純資料。 */
export const KINDS = ['top', 'skirt', 'pants', 'cape'] as const;
export type Kind = (typeof KINDS)[number];
export const NECKS = ['round', 'v', 'square'] as const;
export type Neck = (typeof NECKS)[number];
export const COLLARS = [
  'none',
  'stand',
  'shirt',
  'peter',
  'sailor',
  'ruffle',
  'bow',
  'hood',
] as const;
export type Collar = (typeof COLLARS)[number];
export const OPENS = ['front', 'zip', 'back', 'slit', 'pull'] as const;
export type Open = (typeof OPENS)[number];
export const CHESTS = ['plain', 'gather', 'yoke'] as const;
export type Chest = (typeof CHESTS)[number];
export const FITS = ['slim', 'regular', 'loose'] as const;
export type Fit = (typeof FITS)[number];
export const SKIRTS = ['none', 'flare', 'gather', 'tier', 'pleat', 'aline'] as const;
export type Skirt = (typeof SKIRTS)[number];
export const SLEEVES = ['none', 'plain', 'puff', 'bishop', 'lantern', 'bell'] as const;
export type Sleeve = (typeof SLEEVES)[number];
export const CUFFS = ['hem', 'band', 'elastic', 'ruffle'] as const;
export type Cuff = (typeof CUFFS)[number];
export const WAISTS = ['band', 'elastic'] as const;
export type Waist = (typeof WAISTS)[number];
export const LEGS = ['slim', 'straight', 'wide', 'bloomer'] as const;
export type Legs = (typeof LEGS)[number];
export const CAPE_NECKS = ['none', 'stand', 'hood'] as const;

export interface Design {
  kind: Kind;
  neck: Neck;
  /** 領口往外、往下開大多少（0～100） */
  neckWide: number;
  neckDeep: number;
  collar: Collar;
  /** 領子的大小（％） */
  collarSize: number;
  open: Open;
  chest: Chest;
  /** 抽皺：布是縮好的幾倍（％） */
  chestFull: number;
  fit: Fit;
  /** 胸圍多留多少（胸圍的％） */
  ease: number;
  /** 衣長：腰到地板的％（可以是負的：短到腰上面） */
  long: number;
  /** 下襬往外張開（％） */
  flare: number;
  /** 上衣下面接的裙子；只做裙子時是裙子的樣子 */
  skirt: Skirt;
  /** 裙長：腰到地板的％ */
  skirtLong: number;
  /** 裙子多蓬（％）：圓裙是圓的幾分之幾，抽皺是幾倍 */
  skirtFull: number;
  sleeve: Sleeve;
  /** 袖長：手臂的％ */
  sleeveLong: number;
  capFull: number;
  cuffFull: number;
  cuff: Cuff;
  waist: Waist;
  legs: Legs;
  /** 褲長：腰到地板的％ */
  legLong: number;
  legWide: number;
  /** 披風：圓的％ */
  capeFull: number;
  /** 脖子到地板的％ */
  capeLong: number;
  capeNeck: (typeof CAPE_NECKS)[number];
}
/** 每個數字的範圍與間隔 */
export const RANGES = {
  neckWide: [0, 100, 5],
  neckDeep: [0, 100, 5],
  collarSize: [50, 200, 10],
  chestFull: [120, 250, 10],
  ease: [4, 60, 1],
  long: [-15, 100, 1],
  flare: [0, 100, 5],
  skirtLong: [10, 100, 1],
  skirtFull: [25, 300, 5],
  sleeveLong: [15, 110, 1],
  capFull: [120, 300, 10],
  cuffFull: [120, 300, 10],
  legLong: [32, 104, 1],
  legWide: [70, 160, 5],
  capeFull: [40, 100, 5],
  capeLong: [15, 100, 1],
} as const satisfies Partial<Record<keyof Design, readonly [number, number, number]>>;
export type NumberKey = keyof typeof RANGES;
export const NUMBER_KEYS = Object.keys(RANGES) as NumberKey[];

/** 每一種裙子的「多蓬」是什麼意思：範圍與預設 */
export const FULLNESS: Record<Exclude<Skirt, 'none'>, readonly [number, number, number]> = {
  flare: [25, 100, 100],
  gather: [130, 300, 200],
  tier: [130, 180, 150],
  pleat: [100, 160, 110],
  aline: [100, 160, 120],
};
export const EASE: Record<Fit, number> = { slim: 9, regular: 15, loose: 26 };

export const BASE: Design = {
  kind: 'top',
  neck: 'round',
  neckWide: 0,
  neckDeep: 0,
  collar: 'shirt',
  collarSize: 100,
  open: 'front',
  chest: 'plain',
  chestFull: 180,
  fit: 'regular',
  ease: EASE.regular,
  long: 24,
  flare: 0,
  skirt: 'none',
  skirtLong: 50,
  skirtFull: 100,
  sleeve: 'plain',
  sleeveLong: 100,
  capFull: 180,
  cuffFull: 180,
  cuff: 'band',
  waist: 'band',
  legs: 'straight',
  legLong: 97,
  legWide: 100,
  capeFull: 75,
  capeLong: 60,
  capeNeck: 'none',
};

/** 這種領子要配哪些領口 */
export const NECK_FOR: Record<Collar, readonly Neck[]> = {
  none: NECKS,
  stand: ['round'],
  shirt: ['round'],
  peter: ['round'],
  sailor: ['v'],
  ruffle: ['round', 'square'],
  bow: ['round', 'v'],
  hood: ['round', 'v'],
};
/** 這種領子要配哪些開法 */
export const OPEN_FOR: Record<Collar, readonly Open[]> = {
  none: OPENS,
  stand: ['front', 'zip', 'back', 'slit'],
  shirt: ['front'],
  peter: ['front', 'zip', 'back'],
  sailor: ['front', 'zip', 'pull'],
  ruffle: ['front', 'zip', 'back', 'slit'],
  bow: ['front', 'zip', 'back'],
  hood: ['front', 'zip', 'slit', 'pull'],
};
/** 換了一樣以後，跟不上的一起換掉（畫面上會說換了什麼） */
export function settle(d: Design): Design {
  const out = { ...d };
  if (out.kind === 'top') {
    if (!NECK_FOR[out.collar].includes(out.neck)) out.neck = NECK_FOR[out.collar][0]!;
    if (!OPEN_FOR[out.collar].includes(out.open)) out.open = OPEN_FOR[out.collar][0]!;
    if (out.collar === 'shirt' || out.collar === 'stand') out.neckWide = out.neckDeep = 0;
    /* 接裙子的衣服在腰上切開 */
    if (out.skirt !== 'none') out.long = 0;
    if (out.chest !== 'plain' && out.fit === 'slim') out.fit = 'regular';
  }
  if (out.kind === 'skirt' && out.skirt === 'none') out.skirt = 'flare';
  if (out.skirt !== 'none') {
    const [lo, hi, usual] = FULLNESS[out.skirt];
    if (out.skirtFull < lo || out.skirtFull > hi) out.skirtFull = usual;
  }
  if (out.sleeve === 'bell') out.cuff = 'hem';
  if ((out.sleeve === 'bishop' || out.sleeve === 'lantern') && out.cuff === 'hem')
    out.cuff = 'band';
  return out;
}

/** 選了一樣：先照選的走，配不上的那一邊讓開（例：水手領時改選圓領，就拿掉水手領） */
export function choose<K extends keyof Design>(d: Design, k: K, v: Design[K]): Design {
  const next = { ...d, [k]: v };
  if (k === 'neck' && !NECK_FOR[next.collar].includes(next.neck)) next.collar = 'none';
  if (k === 'open' && !OPEN_FOR[next.collar].includes(next.open)) next.collar = 'none';
  if (k === 'fit') {
    next.ease = EASE[next.fit];
    if (next.fit === 'slim') next.chest = 'plain';
  }
  if (k === 'cuff' && next.sleeve === 'bell' && next.cuff !== 'hem') next.sleeve = 'plain';
  if (
    k === 'cuff' &&
    next.cuff === 'hem' &&
    (next.sleeve === 'bishop' || next.sleeve === 'lantern')
  )
    next.sleeve = 'plain';
  if (k === 'skirt' && next.kind === 'top' && d.skirt !== 'none' && next.skirt === 'none')
    next.long = BASE.long;
  if (k === 'kind')
    next.skirt =
      next.kind === 'skirt' && d.skirt === 'none'
        ? 'flare'
        : next.kind === 'top'
          ? 'none'
          : next.skirt;
  if (k === 'kind' && next.kind === 'top') next.long = BASE.long;
  if (k === 'skirt' && next.skirt !== 'none' && next.skirt !== d.skirt)
    next.skirtFull = FULLNESS[next.skirt][2];
  return settle(next);
}
/** 有選項的欄位（換掉時要跟使用者說） */
export const CHOICE_KEYS = [
  'neck',
  'collar',
  'open',
  'chest',
  'fit',
  'skirt',
  'sleeve',
  'cuff',
] as const satisfies readonly (keyof Design)[];
