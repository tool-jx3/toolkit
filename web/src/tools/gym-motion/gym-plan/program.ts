/**
 * 排一週的訓練表（規格 3.1、3.2）：每天練哪幾種動作、用現有的器材挑哪一個、做幾組幾下。
 * 分法、挑的動作與份量是本站自己排的；份量照一般的建議（練肌肉 6～12 下、練力量 6 下以內、練耐力 12 下以上）。純計算。
 */
import { type Clip, clipOf, MUSCLES, TOOLS, trains } from '../catalog';
import { isHold, isTimed, oneSide } from '../howto';

/** 徒手、有啞鈴、健身房 */
export const KITS = ['none', 'dumbbell', 'gym'] as const;
export type KitId = (typeof KITS)[number];
export const GOALS = ['muscle', 'strength', 'fit'] as const;
export type Goal = (typeof GOALS)[number];
export const MIN_DAYS = 2;
export const MAX_DAYS = 5;
export const MAX_ITEMS = 12;

/* ---------- 每一種動作可以挑哪些 ---------- */

/** 前面的先用；一週用到第二次就換下一個 */
export const POOLS = {
  squat: {
    none: ['bodyweight-squat', 'jump-squats', 'squat-to-calf-raise'],
    dumbbell: ['dumbbell-goblet-squat', 'dumbbell-front-squat', 'dumbbell-squat'],
    gym: ['barbell-squat', 'machine-leg-press', 'front-squat', 'machine-hack-squat'],
  },
  lunge: {
    none: ['bulgarian-split-squat', 'bodyweight-reverse-lunge', 'bodyweight-step-up'],
    dumbbell: [
      'dumbbell-bulgarian-split-squat',
      'dumbbell-reverse-lunge',
      'dumbbell-walking-lunges',
      'dumbbell-step-up-low',
    ],
    gym: ['dumbbell-walking-lunges', 'dumbbell-bulgarian-split-squat', 'barbell-reverse-lunge'],
  },
  quad: {
    none: ['wall-sit', 'split-squat-isometric-hold'],
    dumbbell: ['heel-elevated-dumbbell-front-squat', 'dumbbell-step-up-low'],
    gym: ['machine-leg-extension', 'machine-leg-press'],
  },
  hinge: {
    none: ['single-legged-romanian-deadlifts', 'towel-slide-leg-curl'],
    dumbbell: ['dumbbell-stiff-leg-deadlift', 'dumbbell-deadlift'],
    gym: ['barbell-romanian-deadlift', 'barbell-deadlift', 'trap-bar-deadlift'],
  },
  glute: {
    none: ['single-leg-glute-bridge', 'glute-bridge', 'single-leg-hip-thrust'],
    dumbbell: ['dumbbell-single-leg-hip-thrust', 'dumbbell-leg-curl', 'single-leg-glute-bridge'],
    gym: ['barbell-hip-thrust', 'lying-leg-curl', 'seated-leg-curl'],
  },
  chest: {
    none: ['push-up', 'wide-push-up', 'decline-push-up'],
    dumbbell: ['dumbbell-bench-press', 'dumbbell-incline-bench-press', 'floor-press'],
    gym: ['barbell-bench-press', 'dumbbell-incline-bench-press', 'machine-chest-press'],
  },
  chest2: {
    none: ['decline-push-up', 'incline-push-up'],
    dumbbell: ['dumbbell-chest-fly', 'dumbbell-incline-chest-fly'],
    gym: ['cable-pec-fly', 'machine-pec-fly'],
  },
  press: {
    none: ['pike-push-up'],
    dumbbell: ['dumbbell-seated-overhead-press', 'standing-dumbbell-overhead-press'],
    gym: [
      'barbell-overhead-press',
      'dumbbell-seated-overhead-press',
      'selectorized-overhead-press-machine',
    ],
  },
  row: {
    none: ['backpack-row', 'towel-doorframe-row', 'inverted-row'],
    dumbbell: ['dumbbell-single-arm-row', 'dumbbell-row-bilateral', 'chest-supported-dumbbell-row'],
    gym: ['machine-seated-cable-row', 'barbell-bent-over-row', 'dumbbell-single-arm-row'],
  },
  pull: {
    none: ['inverted-row', 'pull-ups', 'chin-ups'],
    dumbbell: ['dumbbell-pullover', 'dumbbell-incline-row-elbows-in'],
    gym: ['lat-pulldown', 'pull-ups', 'neutral-grip-lat-pulldown'],
  },
  side: {
    none: ['prone-y-t-raises', 'push-up-plus'],
    dumbbell: ['dumbbell-lateral-raise', 'dumbbell-seated-lateral-raises'],
    gym: ['dumbbell-lateral-raise', 'cable-low-single-arm-lateral-raise', 'machine-lateral-raise'],
  },
  rear: {
    none: ['supermans', 'prone-y-t-raises'],
    dumbbell: ['dumbbell-rear-delt-fly', 'dumbbell-seated-rear-delt-fly'],
    gym: ['cable-rope-face-pulls', 'reverse-pec-deck'],
  },
  biceps: {
    none: ['backpack-curls', 'towel-isometric-curls'],
    dumbbell: ['dumbbell-curl', 'dumbbell-hammer-curl', 'dumbbell-concentration-curl'],
    gym: ['barbell-curl', 'dumbbell-hammer-curl', 'ez-bar-preacher-curl', 'cable-bar-curl'],
  },
  triceps: {
    none: ['bench-dips', 'diamond-push-ups'],
    dumbbell: [
      'dumbbell-seated-overhead-tricep-extension',
      'dumbbell-skullcrusher',
      'dumbbell-tricep-kickback',
    ],
    gym: ['cable-rope-pushdown', 'ez-bar-skullcrusher', 'cable-rope-overhead-tricep-extension'],
  },
  calf: {
    none: ['single-leg-standing-calf-raise', 'eccentric-calf-lowers'],
    dumbbell: ['dumbbell-single-leg-calf-raise', 'seated-calf-raise'],
    gym: ['standing-calf-raise-machine', 'machine-seated-calf-raise'],
  },
  core: {
    none: ['front-plank-on-elbows', 'dead-bug', 'reverse-crunch', 'crunches'],
    dumbbell: ['front-plank-on-elbows', 'dead-bug-weighted', 'reverse-crunch', 'crunches'],
    gym: ['kneeling-cable-crunch', 'hanging-knee-raises', 'front-plank-on-elbows'],
  },
  waist: {
    none: ['elbow-side-plank', 'bicycle-crunches', 'bodyweight-russian-twist'],
    dumbbell: ['elbow-side-plank', 'dumbbell-russian-twist', 'dumbbell-side-bend'],
    gym: ['cable-pallof-press', 'elbow-side-plank', 'cable-wood-chopper'],
  },
  cardio: {
    none: ['jumping-jack', 'high-knees-running', 'mountain-climber', 'shadow-boxing'],
    dumbbell: ['jumping-jack', 'high-knees-running', 'mountain-climber', 'shadow-boxing'],
    gym: ['incline-treadmill-walk', 'steady-state-rowing-machine', 'steady-state-ride'],
  },
} as const satisfies Record<string, Record<KitId, readonly string[]>>;
export type Slot = keyof typeof POOLS;
export const SLOTS = Object.keys(POOLS) as Slot[];
export const SLOT_LABEL: Record<Slot, string> = {
  squat: '蹲',
  lunge: '單腳',
  quad: '大腿前側',
  hinge: '彎腰拉起',
  glute: '屁股與腿後',
  chest: '胸推',
  chest2: '胸',
  press: '往上推',
  row: '划船',
  pull: '往下拉',
  side: '肩膀側邊',
  rear: '肩膀後面',
  biceps: '二頭',
  triceps: '三頭',
  calf: '小腿',
  core: '肚子',
  waist: '側腹',
  cardio: '有氧',
};

/** 一週怎麼分：天數少就每天練全身，天數多才分開 */
export const SPLITS: Readonly<Record<number, readonly (readonly [string, readonly Slot[]])[]>> = {
  2: [
    ['全身 A', ['squat', 'chest', 'row', 'glute', 'side', 'core']],
    ['全身 B', ['hinge', 'press', 'pull', 'lunge', 'chest2', 'waist']],
  ],
  3: [
    ['全身 A', ['squat', 'chest', 'row', 'side', 'triceps', 'core']],
    ['全身 B', ['hinge', 'press', 'pull', 'quad', 'biceps', 'waist']],
    ['全身 C', ['lunge', 'chest', 'row', 'glute', 'calf', 'core']],
  ],
  4: [
    ['上半身 A', ['chest', 'row', 'press', 'pull', 'biceps', 'triceps']],
    ['下半身 A', ['squat', 'hinge', 'quad', 'calf', 'core']],
    ['上半身 B', ['pull', 'chest', 'row', 'side', 'rear', 'triceps']],
    ['下半身 B', ['lunge', 'glute', 'hinge', 'calf', 'waist']],
  ],
  5: [
    ['推', ['chest', 'press', 'chest2', 'side', 'triceps']],
    ['拉', ['pull', 'row', 'rear', 'biceps', 'waist']],
    ['腿', ['squat', 'hinge', 'quad', 'glute', 'calf']],
    ['上半身', ['chest', 'row', 'press', 'biceps', 'triceps']],
    ['下半身', ['lunge', 'glute', 'quad', 'calf', 'core']],
  ],
};

const poolOf = (slot: Slot, kit: KitId): readonly string[] => POOLS[slot][kit];
const slotOfPool = new Map<string, Slot>(
  /* 同一個動作在好幾種裡時，前面的算數 */
  [...SLOTS]
    .reverse()
    .flatMap((s) => KITS.flatMap((k) => poolOf(s, k).map((id) => [id, s] as [string, Slot]))),
);
/** 沒有列在上面的動作：看最用力的那塊肌肉 */
const BY_MUSCLE: readonly Slot[] = [
  'squat',
  'glute',
  'lunge',
  'hinge',
  'hinge',
  'core',
  'row',
  'biceps',
  'side',
  'press',
  'triceps',
  'side',
  'core',
  'biceps',
  'calf',
  'glute',
  'waist',
  'rear',
  'calf',
  'chest',
  'pull',
  'rear',
];
export function slotOf(c: Clip): Slot {
  const known = slotOfPool.get(c.id);
  if (known) return known;
  if (c.group === 'cardio') return 'cardio';
  if (c.group === 'lunge') return 'lunge';
  return BY_MUSCLE[c.muscles[0]?.[0] ?? 0] ?? 'core';
}

/* ---------- 排 ---------- */

export interface Item {
  id: string;
  clip: string;
  /** 自己加的：重排時留著 */
  pick: boolean;
  /** 自己改過的份量；空的＝照目標 */
  own: string;
}
export interface Day {
  id: string;
  name: string;
  items: Item[];
}
/**
 * 排一份。`turn` 換一個數字就換一批動作；自己加的動作一定會排進去：
 * 先頂替同一種的那一格，沒有同一種的就放到最少的那一天。
 */
export function makePlan(
  { days, kit, goal, turn }: { days: number; kit: KitId; goal: Goal; turn: number },
  picks: readonly Pick<Item, 'clip' | 'own'>[],
  newId: () => string,
): Day[] {
  const split = SPLITS[days] ?? SPLITS[3]!;
  const used = new Map<Slot, number>();
  const plan = split.map(([name, slots]) => {
    const today = new Set<string>();
    const list: Slot[] = goal === 'fit' ? [...slots, 'cardio'] : [...slots];
    const items = list.flatMap((slot): (Item & { slot: Slot })[] => {
      const pool = poolOf(slot, kit);
      const from = (used.get(slot) ?? 0) + turn;
      const clip = pool.map((_, i) => pool[(from + i) % pool.length]!).find((id) => !today.has(id));
      if (!clip) return [];
      used.set(slot, (used.get(slot) ?? 0) + 1);
      today.add(clip);
      return [{ id: newId(), clip, pick: false, own: '', slot }];
    });
    return { id: newId(), name, items };
  });
  for (const { clip, own } of picks) {
    const c = clipOf(clip);
    if (!c) continue;
    const slot = slotOf(c);
    const same = plan.flatMap((d) => d.items.filter((x) => x.clip === clip));
    if (same.length) {
      Object.assign(same[0]!, { pick: true, own });
      continue;
    }
    const put = { id: newId(), clip, pick: true, own, slot };
    const day = plan.find((d) => d.items.some((x) => !x.pick && x.slot === slot));
    if (day) {
      day.items[day.items.findIndex((x) => !x.pick && x.slot === slot)] = put;
      continue;
    }
    const least = [...plan].sort((a, b) => a.items.length - b.items.length)[0]!;
    if (least.items.length < MAX_ITEMS) least.items.push(put);
  }
  return plan.map((d) => ({
    ...d,
    items: d.items.map(({ slot: _, ...x }) => x),
  }));
}
/** 換一個同一種的動作（照現有的器材）；沒有別的可以換是 null */
export function swapFor(clip: string, kit: KitId, today: readonly string[]): string | null {
  const c = clipOf(clip);
  if (!c) return null;
  const slot = slotOf(c);
  const pool: readonly string[] = [
    ...poolOf(slot, kit),
    ...(slot === 'chest2' ? poolOf('chest', kit) : []),
    ...(slot === 'quad' ? poolOf('squat', kit) : []),
    ...(slot === 'press' ? [...poolOf('side', kit), ...poolOf('chest', kit)] : []),
  ];
  const at = pool.indexOf(clip);
  return (
    pool.map((_, i) => pool[(at + 1 + i) % pool.length]!).find((id) => !today.includes(id)) ?? null
  );
}

/* ---------- 份量 ---------- */

/** 用到好幾個關節的大動作：可以用重的，休息久一點 */
const BIG: readonly Slot[] = ['squat', 'hinge', 'chest', 'press', 'row', 'pull', 'lunge'];
/** 重量可以一點一點加的：槓鈴、啞鈴、壺鈴、滑輪、機器 */
const WEIGHTS = ['槓鈴', '啞鈴', '壺鈴', '滑輪', '機器'];
export const loaded = (c: Clip): boolean => c.tools.some((i) => WEIGHTS.includes(TOOLS[i]!));
export interface Dose {
  sets: number;
  /** 一組做多少（有單位） */
  each: string;
  /** 一組最多幾下；用時間算的是 0 */
  top: number;
}
export function doseOf(c: Clip, goal: Goal): Dose {
  const side = oneSide(c) ? '每邊 ' : '';
  if (c.group === 'cardio' && !/high-knees|shadow-boxing/.test(c.id))
    return { sets: 1, each: goal === 'fit' ? '15 分鐘' : '10 分鐘', top: 0 };
  if (isTimed(c)) return { sets: 3, each: '40 秒', top: 0 };
  if (isHold(c)) return { sets: 3, each: `${side}30～45 秒`, top: 0 };
  const slot = slotOf(c);
  const big = BIG.includes(slot);
  if (!loaded(c))
    return goal === 'fit'
      ? { sets: 3, each: `${side}12～15 下`, top: 15 }
      : { sets: big ? 4 : 3, each: `${side}做到快做不動`, top: 20 };
  if (goal === 'fit') return { sets: big ? 3 : 2, each: `${side}12～15 下`, top: 15 };
  if (goal === 'strength')
    return big
      ? { sets: 4, each: `${side}4～6 下`, top: 6 }
      : { sets: 3, each: `${side}8～10 下`, top: 10 };
  return big
    ? { sets: 3, each: `${side}8～12 下`, top: 12 }
    : { sets: 3, each: `${side}10～15 下`, top: 15 };
}
export const doseText = (c: Clip, goal: Goal): string => {
  const { sets, each } = doseOf(c, goal);
  return sets > 1 ? `${sets} 組 × ${each}` : each;
};
export const REST: Record<Goal, string> = {
  muscle: '大動作的組與組之間休息 1～2 分鐘，小動作 1 分鐘。',
  strength: '大動作的組與組之間休息 2～3 分鐘，小動作 1～2 分鐘。',
  fit: '組與組之間只休息 30～60 秒，讓心跳一直有點快。',
};

/* ---------- 一週練到幾次 ---------- */

/** 主要的大肌群：背用背闊肌或上背算一塊 */
const GROUPS: readonly (readonly [name: string, muscles: readonly string[]])[] = [
  ['大腿前側', ['股四頭肌']],
  ['大腿後側', ['大腿後側']],
  ['臀', ['臀肌']],
  ['胸', ['胸肌']],
  ['背', ['背闊肌', '上背']],
  ['肩膀', ['前三角肌', '中三角肌', '後三角肌']],
  ['手臂前側', ['肱二頭肌']],
  ['手臂後側', ['肱三頭肌']],
  ['肚子', ['腹肌', '側腹']],
];
export interface Often {
  name: string;
  /** 一週有幾天練到 */
  days: number;
}
export const oftenOf = (plan: readonly Day[]): Often[] =>
  GROUPS.map(([name, list]) => {
    const at = list.map((m) => MUSCLES.indexOf(m));
    return {
      name,
      days: plan.filter((d) =>
        d.items.some((x) => {
          const c = clipOf(x.clip);
          return !!c && at.some((m) => trains(c, m));
        }),
      ).length,
    };
  });
