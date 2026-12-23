/** 配色與「隨機做一顆」。 */
import {
  ARRANGES,
  type Arrange,
  type GemLook,
  HABITS,
  type Habit,
  INSIDES,
  PLAIN_LOOK,
  ROCKS,
  ZONES,
} from './look';

export interface Palette {
  id: string;
  name: string;
  low: string;
  mid: string;
  high: string;
}
export const PALETTES: readonly Palette[] = [
  { id: 'clear', name: '清透', low: '#f2f8ff', mid: '#e3f1ff', high: '#ffffff' },
  { id: 'violet', name: '紫霧', low: '#f4efff', mid: '#b88df2', high: '#6b2fd2' },
  { id: 'rose', name: '玫瑰', low: '#ffe9ef', mid: '#ff9fbd', high: '#e8447c' },
  { id: 'blood', name: '血色', low: '#ff5a5a', mid: '#c8102e', high: '#5c0614' },
  { id: 'flame', name: '火焰', low: '#ffe36a', mid: '#ff8a2a', high: '#d9261c' },
  { id: 'honey', name: '蜂蜜', low: '#fff2c4', mid: '#ffc84a', high: '#e08a14' },
  { id: 'leaf', name: '新葉', low: '#eaffc9', mid: '#8fd64a', high: '#2f8f3a' },
  { id: 'jade', name: '翡翠', low: '#c9f7dc', mid: '#2fbf7a', high: '#0b6b45' },
  { id: 'lagoon', name: '潟湖', low: '#d9fff6', mid: '#3fd0cf', high: '#1673a8' },
  { id: 'deep', name: '深海', low: '#8fe3f2', mid: '#1f6fd8', high: '#0a1f6e' },
  { id: 'dawn', name: '破曉', low: '#ffd7a0', mid: '#ff8fa8', high: '#7a5cff' },
  { id: 'melon', name: '西瓜', low: '#ff3f7f', mid: '#ffe1e8', high: '#2fae57' },
  { id: 'aurora', name: '極光', low: '#5affc4', mid: '#4f8cff', high: '#c04dff' },
  { id: 'night', name: '暗夜', low: '#3a3566', mid: '#1c1838', high: '#08060f' },
  { id: 'bone', name: '骨白', low: '#f6efe0', mid: '#dcd0b8', high: '#a89878' },
  { id: 'steel', name: '鋼鐵', low: '#dfe4ec', mid: '#9aa3b2', high: '#555d6b' },
];

const OFTEN: readonly Habit[] = HABITS.filter((h) => h !== 'brilliant' && h !== 'stepcut');
/** 隨機做一顆；rand 給 Math.random 或測試用的 */
export function randomLook(rand: () => number): GemLook {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rand() * list.length)] as T;
  const range = (a: number, b: number) => Math.round(a + rand() * (b - a));
  const maybe = (p: number) => rand() < p;
  const habit = pick(OFTEN);
  const flat = habit === 'plate' || habit === 'tablet' || habit === 'blade';
  const arrange: Arrange =
    habit === 'spike'
      ? pick(['single', 'float'] as const)
      : habit === 'needle'
        ? pick(['spray', 'cluster'] as const)
        : flat && maybe(0.5)
          ? 'rosette'
          : maybe(0.55)
            ? 'cluster'
            : pick(ARRANGES);
  const colors = pick(PALETTES);
  const metal = maybe(0.12);
  const glow = maybe(0.35) ? range(12, 45) : 0;
  const many: Record<Arrange, [number, number]> = {
    single: [1, 1],
    twin: [2, 2],
    cluster: [5, 14],
    crowd: [16, 28],
    spray: [18, 40],
    rosette: [14, 26],
    row: [5, 11],
    ring: [7, 12],
    geode: [24, 38],
    float: [5, 14],
  };
  /* 一塊要畫十幾個立體的晶形，少一點才不會慢 */
  const heavy = habit === 'spike' || habit === 'hopper';
  const count = Math.min(range(...many[arrange]), heavy ? 8 : 40);
  return {
    ...PLAIN_LOOK,
    habit,
    arrange,
    count,
    vary: range(30, 75),
    slender: range(70, 130),
    lean: range(25, 80),
    rough: range(10, 65),
    seed: range(1, 9999),
    zone: pick(ZONES),
    low: colors.low,
    mid: colors.mid,
    high: colors.high,
    bands: range(2, 7),
    clear: metal ? 0 : maybe(0.2) ? range(5, 45) : range(70, 98),
    depth: range(70, 125),
    luster: metal ? 'metal' : pick(['glass', 'glass', 'glass', 'diamond', 'silk', 'wax'] as const),
    film: maybe(0.25) ? range(20, 85) : 0,
    lines: range(0, 70),
    edge: range(30, 80),
    inside: metal ? 'none' : pick(INSIDES),
    much: range(30, 85),
    insideColor: pick([
      '#ffffff',
      '#e2a93b',
      '#ffb52e',
      '#c8ff7a',
      '#a9c4ff',
      '#b0101c',
      colors.high,
    ]),
    glow,
    glowColor: colors.mid,
    pulse: maybe(0.4),
    uv: maybe(0.5) ? range(40, 100) : 0,
    uvColor: pick(['#4dff3a', '#5a6bff', '#ff3a5a', '#ff9a4a', '#5fe8ff']),
    rock: arrange === 'float' ? 'none' : pick(ROCKS.filter((r) => r !== 'none')),
    rockSize: range(45, 95),
    druse: maybe(0.6) ? range(10, 45) : 0,
    sparkle: range(20, 90),
  };
}
