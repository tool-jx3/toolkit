/** 場景轉換與輕量小圖共通的：顏色、蓋上或揭開、方向、時長、要不要一直重播（`linkParts`） */
import { linkParts } from '@/core/parts';
import type { WipeSettings } from './apng-wipe/wipe';
import type { Direction8, Settings } from './settings';

interface Wipe {
  color: string;
  way: 'cover' | 'reveal';
  /** 擦除的角度（度） */
  angle: number;
  duration: number;
  loop: boolean;
  /** 整片淡變，或從一側推到另一側（只從場景轉換帶到輕量小圖：那邊的效果有很多種） */
  mode: WipeSettings['mode'];
}
/** 每 45° 一個，從往右開始順時針 */
const TURN: readonly Direction8[] = [
  'right',
  'down-right',
  'down',
  'down-left',
  'left',
  'up-left',
  'up',
  'up-right',
];

export const LINKS = linkParts<Wipe>({
  'scene-transition': async () => {
    const { useSt, patch } = await import('./store');
    const { modeOf, modesOf } = await import('./model');
    const { effectById } = await import('./effects');
    const { RANGES, snap } = await import('./settings');
    return {
      read: () => {
        const d = useSt.getState().data;
        const { shape } = effectById(d.effect);
        const way = modeOf(d);
        const swipe = shape === 'linear' || shape === 'diagonal';
        return {
          color: d.color,
          duration: d.duration,
          loop: d.loop,
          angle: TURN.indexOf(d.direction) * 45,
          /* 掃過、蓋上再揭開：小圖沒有，維持那邊原本的 */
          ...(way === 'cover' || way === 'reveal' ? { way } : {}),
          ...(swipe ? { mode: 'wipe' } : shape === 'flat' ? { mode: 'normal' } : {}),
        };
      },
      write: (c) => {
        const next: Partial<Settings> = {};
        if (c.color !== undefined) next.color = c.color;
        if (c.way !== undefined && modesOf(useSt.getState().data.effect).includes(c.way))
          next.mode = c.way;
        if (c.angle !== undefined) next.direction = TURN[c.angle / 45] ?? 'right';
        if (c.duration !== undefined) next.duration = snap(c.duration, RANGES.duration);
        if (c.loop !== undefined) next.loop = c.loop;
        patch(next);
      },
    };
  },
  'apng-wipe': async () => {
    const { useWipe } = await import('./apng-wipe/store');
    const { DURATIONS } = await import('./apng-wipe/wipe');
    return {
      read: () => {
        const { color, direction, angle, duration, plays } = useWipe.getState();
        return { color, way: direction, angle, duration, loop: plays === 'loop' };
      },
      write: (c) => {
        const next: Partial<WipeSettings> = {};
        if (c.color !== undefined) next.color = c.color;
        if (c.way !== undefined) next.direction = c.way;
        if (c.angle !== undefined) next.angle = c.angle;
        if (c.mode !== undefined) next.mode = c.mode;
        if (c.loop !== undefined) next.plays = c.loop ? 'loop' : 'once';
        /* 小圖只有固定的 11 段：取最近的 */
        const want = c.duration;
        if (want !== undefined)
          next.duration = DURATIONS.reduce((a, b) =>
            Math.abs(b - want) < Math.abs(a - want) ? b : a,
          );
        useWipe.setState(next);
      },
    };
  },
});
