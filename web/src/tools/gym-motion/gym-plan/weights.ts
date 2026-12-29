/**
 * 該拿多重（規格 3.3、3.4）：從體重估啞鈴的重量，以及從做過的一組估最多能舉多重。純計算。
 * 比例是本站自己抓的概數（剛開始的人偏輕），只當第一次拿的起點。長度公分、重量公斤。
 */
import type { Clip } from '../catalog';
import { type Slot, slotOf } from './program';

export const UNITS = ['kg', 'lb'] as const;
export type Unit = (typeof UNITS)[number];
const LB = 2.2046226;
export const toUnit = (kg: number, unit: Unit): number =>
  Math.round((unit === 'lb' ? kg * LB : kg) * 10) / 10;
export const toKg = (v: number, unit: Unit): number =>
  Math.round((unit === 'lb' ? v / LB : v) * 1000) / 1000;
export const weightText = (kg: number, unit: Unit): string => `${toUnit(kg, unit)} ${unit}`;

export const LEVELS = ['new', 'months', 'year'] as const;
export type Level = (typeof LEVELS)[number];
export interface Me {
  sex: 'male' | 'female';
  level: Level;
  /** 公斤 */
  weight: number;
  /** 公分 */
  height: number;
}

/** 哪一類動作 */
export const LIFTS = ['raise', 'arm', 'press', 'chest', 'leg'] as const;
export type Lift = (typeof LIFTS)[number];
export const LIFT_LABEL: Record<Lift, string> = {
  raise: '側平舉、後三角飛鳥',
  arm: '彎舉、三頭肌、胸部飛鳥',
  press: '往上推（肩推）',
  chest: '臥推、划船',
  leg: '深蹲、弓步、硬舉、臀推',
};
/** 一手拿的重量佔體重幾成（做得起 12 下）：剛開始、練了幾個月、一年以上 */
const RATIO: Record<Me['sex'], Record<Lift, readonly [number, number, number]>> = {
  male: {
    raise: [0.04, 0.07, 0.1],
    arm: [0.07, 0.11, 0.16],
    press: [0.1, 0.16, 0.24],
    chest: [0.14, 0.23, 0.34],
    leg: [0.14, 0.24, 0.38],
  },
  female: {
    raise: [0.025, 0.04, 0.06],
    arm: [0.045, 0.07, 0.1],
    press: [0.07, 0.11, 0.16],
    chest: [0.09, 0.15, 0.22],
    leg: [0.11, 0.2, 0.3],
  },
};
/** 店裡常見的啞鈴 */
const SIZES: Record<Unit, readonly number[]> = {
  kg: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 40],
  lb: [2, 3, 5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90],
};
/** 拿來算的體重：超過 BMI 25 的部分不全是肌肉，只算四成 */
export function usefulWeight({ weight, height }: Pick<Me, 'weight' | 'height'>): number {
  const top = 25 * (height / 100) ** 2;
  return weight <= top ? weight : top + (weight - top) * 0.4;
}
/** 往下取最近的一種 */
export const sizeBelow = (v: number, unit: Unit): number =>
  SIZES[unit].filter((s) => s <= v).at(-1) ?? SIZES[unit][0]!;
/** 一手拿多重（照單位） */
export function startWith(me: Me, lift: Lift, unit: Unit): number {
  const kg = usefulWeight(me) * RATIO[me.sex][lift][LEVELS.indexOf(me.level)]!;
  return sizeBelow(unit === 'lb' ? kg * LB : kg, unit);
}
/** 先買哪幾對：輕、中、重；一樣重的合在一起 */
export function pairsFor(me: Me, unit: Unit): { size: number; lifts: Lift[] }[] {
  const out: { size: number; lifts: Lift[] }[] = [];
  for (const lift of LIFTS) {
    const size = startWith(me, lift, unit);
    const same = out.find((p) => p.size === size);
    if (same) same.lifts.push(lift);
    else out.push({ size, lifts: [lift] });
  }
  return out;
}
const LIFT_OF: Partial<Record<Slot, Lift>> = {
  side: 'raise',
  rear: 'raise',
  biceps: 'arm',
  triceps: 'arm',
  chest2: 'arm',
  press: 'press',
  chest: 'chest',
  row: 'chest',
  pull: 'chest',
  squat: 'leg',
  lunge: 'leg',
  hinge: 'leg',
  glute: 'leg',
  quad: 'leg',
  calf: 'leg',
};
/** 這個啞鈴動作從多重開始；不是啞鈴的是 null */
export function startFor(c: Clip, me: Me, unit: Unit): number | null {
  const lift = LIFT_OF[slotOf(c)];
  return lift && /dumbbell|啞鈴/.test(`${c.id} ${c.name}`) ? startWith(me, lift, unit) : null;
}

/* ---------- 最多能舉多重 ---------- */

/** 只做一下時大約舉得起多重（Epley 公式：重量 ×（1＋下數 ÷ 30））；超過 12 下就不準 */
export const oneRep = (kg: number, reps: number): number => (reps <= 1 ? kg : kg * (1 + reps / 30));
/** 做得起這麼多下的重量 */
export const forReps = (best: number, reps: number): number =>
  reps <= 1 ? best : best / (1 + reps / 30);
