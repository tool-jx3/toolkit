import type { AssetImageRef } from '@/core/assets';
import { asHex, asInt, asOneOf, asRecord, createDocTool } from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { KIND_COLOR, LIGHT_ANGLE, LIGHT_SECOND } from './strings';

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
export type Weather = (typeof KINDS)[number];
/** 彩光：自己會發光的粒子，邊緣有色散（2026-12-24） */
export const LIGHTS = ['prism', 'glass', 'frost', 'gold', 'bokeh', 'stars', 'lightpetals'] as const;
export type Light = (typeof LIGHTS)[number];
export type Kind = Weather | Light;
export const isLight = (k: Kind): k is Light => (LIGHTS as readonly string[]).includes(k);
/** 底：透明、黑（影片剪輯用濾色疊）、單色、自己的圖 */
export const BACKS = ['none', 'black', 'color', 'image'] as const;
export type Back = (typeof BACKS)[number];
export interface WeatherDoc {
  kind: Kind;
  /** % */
  amount: number;
  size: number;
  speed: number;
  /** 風：−60（往左）～60（往右） */
  wind: number;
  color: string;
  /** 彩光的第二個顏色 */
  second: string;
  /** 彩光往哪裡飄：0 往上、90 往右，順時針 */
  angle: number;
  /** 彩光的色散與景深，% */
  chroma: number;
  dof: number;
  /** 整體的濃淡，% */
  alpha: number;
  /** 一輪幾秒 */
  seconds: number;
  width: number;
  height: number;
  seed: number;
  back: Back;
  backColor: string;
  image: AssetImageRef | null;
}
export const SIZES = ['1280x720', '960x540', '1920x1080', '800x800', '720x1280'] as const;
export const initialDoc = (): WeatherDoc => ({
  kind: 'petals',
  amount: 100,
  size: 100,
  speed: 100,
  wind: 18,
  color: KIND_COLOR.petals,
  second: LIGHT_SECOND.prism,
  angle: LIGHT_ANGLE.prism,
  chroma: 100,
  dof: 60,
  alpha: 100,
  seconds: 6,
  width: 1280,
  height: 720,
  seed: 1,
  back: 'none',
  backColor: '#1f2a5c',
  image: null,
});
export function normalize(raw: unknown): WeatherDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const kind = asOneOf<Kind>(d.kind, [...KINDS, ...LIGHTS], f.kind);
  return {
    kind,
    amount: asInt(d.amount, 100, 10, 250),
    size: asInt(d.size, 100, 40, 250),
    speed: asInt(d.speed, 100, 20, 250),
    wind: asInt(d.wind, f.wind, -60, 60),
    color: asHex(d.color, KIND_COLOR[kind]),
    second: asHex(d.second, isLight(kind) ? LIGHT_SECOND[kind] : f.second),
    angle: asInt(d.angle, isLight(kind) ? LIGHT_ANGLE[kind] : f.angle, 0, 359),
    chroma: asInt(d.chroma, 100, 0, 200),
    dof: asInt(d.dof, 60, 0, 100),
    alpha: asInt(d.alpha, 100, 10, 100),
    seconds: asInt(d.seconds, f.seconds, 2, 12),
    width: asInt(d.width, f.width, 200, 1920),
    height: asInt(d.height, f.height, 200, 1920),
    seed: asInt(d.seed, 1, 1, 99999),
    back: asOneOf(d.back, BACKS, 'none'),
    backColor: asHex(d.backColor, f.backColor),
    image: asImageRef(d.image),
  };
}
export const tool = createDocTool<WeatherDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const imageIds = (d: WeatherDoc): string[] => (d.image ? [d.image.id] : []);
/** 換種類：顏色、方向沒改過才換成那一種的 */
export function setKind(d: WeatherDoc, kind: Kind): void {
  if (d.color === KIND_COLOR[d.kind]) d.color = KIND_COLOR[kind];
  if (isLight(kind)) {
    /* 中間可能換過天氣，所以和每一種彩光的預設比 */
    if (Object.values(LIGHT_SECOND).includes(d.second)) d.second = LIGHT_SECOND[kind];
    if (Object.values(LIGHT_ANGLE).includes(d.angle)) d.angle = LIGHT_ANGLE[kind];
  }
  d.kind = kind;
}
