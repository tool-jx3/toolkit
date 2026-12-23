import { asHex, asInt, asOneOf, asRecord, createDocTool } from '@/core/storage';
import { KIND_COLOR } from './strings';

export const TOOL_ID = 'weather-overlay';
export const KINDS = [
  'rain',
  'storm',
  'snow',
  'petals',
  'leaves',
  'embers',
  'fireflies',
  'fog',
  'dust',
  'bubbles',
  'confetti',
  'meteors',
] as const;
export type Kind = (typeof KINDS)[number];
export interface WeatherDoc {
  kind: Kind;
  /** % */
  amount: number;
  size: number;
  speed: number;
  /** 風：−60（往左）～60（往右） */
  wind: number;
  color: string;
  /** 整體的濃淡，% */
  alpha: number;
  /** 一輪幾秒 */
  seconds: number;
  width: number;
  height: number;
  seed: number;
}
export const SIZES = ['1280x720', '960x540', '1920x1080', '800x800', '720x1280'] as const;
export const initialDoc = (): WeatherDoc => ({
  kind: 'petals',
  amount: 100,
  size: 100,
  speed: 100,
  wind: 18,
  color: KIND_COLOR.petals,
  alpha: 100,
  seconds: 6,
  width: 1280,
  height: 720,
  seed: 1,
});
export function normalize(raw: unknown): WeatherDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const kind = asOneOf(d.kind, KINDS, f.kind);
  return {
    kind,
    amount: asInt(d.amount, 100, 10, 250),
    size: asInt(d.size, 100, 40, 250),
    speed: asInt(d.speed, 100, 20, 250),
    wind: asInt(d.wind, f.wind, -60, 60),
    color: asHex(d.color, KIND_COLOR[kind]),
    alpha: asInt(d.alpha, 100, 10, 100),
    seconds: asInt(d.seconds, f.seconds, 2, 12),
    width: asInt(d.width, f.width, 200, 1920),
    height: asInt(d.height, f.height, 200, 1920),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<WeatherDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
