/**
 * 一閃而過、不存檔的東西：滾骰子的動畫、切入、指一下的位置、鬧鐘、別人的游標。
 */
import { sh } from '@/core/share';
import type { Cutin, DiceFace } from './model';

export type Fx =
  | { t: 'dice'; faces: DiceFace[]; color: string; name: string }
  | { t: 'cutin'; cutin: Cutin }
  | { t: 'ping'; x: number; y: number; color: string; name: string }
  | { t: 'bell'; name: string; text: string }
  | { t: 'cursor'; id: string; x: number; y: number };

const spot = {
  x: sh.number({ min: -100, max: 160, default: 0 }),
  y: sh.number({ min: -100, max: 160, default: 0 }),
};
export const spotSchema = sh.object(spot);
/** 加入的人送上來的（切入由開房的瀏覽器自己放） */
export const askSchema = sh.object({
  t: sh.oneOf(['ping', 'cursor', 'bell', 'cutin']),
  ...spot,
  to: sh.string({ default: '', maxLength: 40 }),
  id: sh.string({ default: '', maxLength: 40 }),
  text: sh.string({ default: '', maxLength: 100 }),
  seconds: sh.number({ min: 0, max: 3600, default: 0, int: true }),
});
export type Ask = ReturnType<typeof askSchema.parse>;
