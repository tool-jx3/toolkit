import type { Theme } from './model';
import type { Jugs, Kind, LevelId, Pour } from './rules';

export const THEME_LABEL: Record<Theme, string> = { spring: '陶壺', alchemy: '藥瓶', fuel: '油桶' };
export const KIND_LABEL: Record<Kind, string> = { closed: '只能互相倒', tap: '可以裝滿和倒掉' };
export const LEVEL_LABEL: Record<LevelId, string> = { easy: '簡單', normal: '普通', hard: '困難' };
export const jugName = (i: number): string => ['甲', '乙', '丙', '丁'][i] ?? String(i + 1);
export const pourText = (p: Pour): string =>
  p.a < 0
    ? `把${jugName(p.b)}裝滿`
    : p.b < 0
      ? `把${jugName(p.a)}倒掉`
      : `${jugName(p.a)}倒進${jugName(p.b)}`;
export const goalText = (j: Pick<Jugs, 'target'>, unit: string): string =>
  `讓其中一個剛好有 ${j.target} ${unit}。`.replace('  ', ' ');
export const ruleText = (kind: Kind): string =>
  kind === 'closed'
    ? '只能互相倒，倒到一邊空了或另一邊滿了為止。'
    : '可以裝滿、可以倒光，也可以互相倒；倒到一邊空了或另一邊滿了為止。';
export const S = {
  name: '倒水謎題',
  usage: [
    '幾個沒有刻度的容器，要量出剛剛好的份量。工具照難度自動出題，也可以自己寫容器的大小和要量的份量。',
    '「只能互相倒」是最大的那個一開始裝滿；「可以裝滿和倒掉」是旁邊有水源，全部從空的開始。',
    '「解答」是步數最少的倒法。',
    '匯出玩家的 HTML：點一個容器、再點另一個就會倒過去。可以限制步數。',
  ],
  impossible: '這幾個容器量不出這個份量。',
  few: '至少要兩個容器，每個 1 到 24。',
  player: {
    start: '捲起袖子',
    pick: '點要倒出來的，再點要倒進去的。',
    from: '從{name}倒到哪裡？',
    jug: '{name}，裝得下 {size}，現在 {now}',
    fill: '裝滿',
    dump: '倒掉',
    source: '水源',
    drain: '排水溝',
    moves: '倒了 {n} 次',
    left: '還能倒 {n} 次',
    undo: '退一步',
    reset: '重來',
    again: '再試一次',
  },
} as const;
