/** 健身與運動動作的資料。規格 docs/refactor/specs/gym-motion.md */
import { ASPECTS, type Aspect, type DollDoc, initialDoc as dollInitial } from '@/core/doll/doc';
import {
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { type Clip, clipOf, FAST, FIRST, type Mistake } from './catalog';
import { type Kit, SEXES, type Sex, withLegs } from './library';
import { GEARS, type Shot } from './stage';

export { ASPECTS, aspectOf, frameSize } from '@/core/doll/doc';
export const TOOL_ID = 'gym-motion';
export const SHADES = ['clay', 'flat', 'paper'] as const;
/** 腿的粗細最細、最粗（百分比） */
export const LEGS = [35, 140] as const;
/** 身體上的顏色：這個動作用到的肌肉、只看一塊、不上色 */
export const PAINTS = ['all', 'one', 'none'] as const;

export interface GymDoc {
  title: string;
  clip: string;
  /** 停在第幾秒 */
  at: number;
  sex: Sex;
  /** 腿的粗細（百分比） */
  legs: number;
  /** 左右相反 */
  mirror: boolean;
  /** 正在看哪一種錯誤；'' ＝沒有 */
  mistake: string;
  /** 看錯的還是對的 */
  wrong: boolean;
  /** 把那個部位標成紅或綠 */
  mark: boolean;
  paint: (typeof PAINTS)[number];
  /** 只看哪一塊（肌肉的編號） */
  muscle: number;
  gear: Shot['gear'];
  colors: { body: string; muscle: string };
  shade: (typeof SHADES)[number];
  lines: boolean;
  lineWidth: number;
  folds: number;
  ink: string;
  sun: number;
  sunHeight: number;
  sunPower: number;
  shadow: boolean;
  backdrop: boolean;
  background: string;
  lineart: 'white' | 'black';
  depthFar: number;
  boneWidth: number;
  aspect: Aspect;
  long: number;
  /** 播放速度（百分比） */
  speed: number;
}
export const initialDoc = (): GymDoc => ({
  title: '',
  clip: FIRST,
  at: clipOf(FIRST)!.peak,
  sex: 'male',
  legs: 100,
  mirror: false,
  mistake: '',
  wrong: true,
  mark: true,
  paint: 'all',
  muscle: 0,
  gear: 'all',
  colors: { body: '#cad5e1', muscle: '#ff5a4e' },
  shade: 'clay',
  lines: true,
  lineWidth: 90,
  folds: 60,
  ink: '#2b2622',
  sun: -35,
  sunHeight: 50,
  sunPower: 100,
  shadow: true,
  backdrop: false,
  background: '#ffffff',
  lineart: 'black',
  depthFar: 25,
  boneWidth: 100,
  aspect: '1:1',
  long: 1024,
  speed: 100,
});

export function normalize(raw: unknown): GymDoc {
  const r = asRecord(raw);
  const d = initialDoc();
  const colors = asRecord(r.colors);
  const clip = clipOf(asText(r.clip, '', 80)) ?? clipOf(FIRST)!;
  return {
    title: asText(r.title, '', 40),
    clip: clip.id,
    at: asNumber(r.at, clip.peak, 0, clip.seconds),
    sex: asOneOf(r.sex, SEXES, d.sex),
    legs: asInt(r.legs, d.legs, LEGS[0], LEGS[1]),
    mirror: asBool(r.mirror, d.mirror),
    mistake: clip.mistakes.find((m) => m.id === r.mistake)?.id ?? '',
    wrong: asBool(r.wrong, d.wrong),
    mark: asBool(r.mark, d.mark),
    paint: asOneOf(r.paint, PAINTS, d.paint),
    muscle: Math.round(asNumber(r.muscle, d.muscle, 0, 21)),
    gear: asOneOf(r.gear, GEARS, d.gear),
    colors: {
      body: asHex(colors.body, d.colors.body),
      muscle: asHex(colors.muscle, d.colors.muscle),
    },
    shade: asOneOf(r.shade, SHADES, d.shade),
    lines: asBool(r.lines, d.lines),
    lineWidth: asNumber(r.lineWidth, d.lineWidth, 40, 300),
    folds: asNumber(r.folds, d.folds, 0, 100),
    ink: asHex(r.ink, d.ink),
    sun: asNumber(r.sun, d.sun, -180, 180),
    sunHeight: asNumber(r.sunHeight, d.sunHeight, -30, 90),
    sunPower: asNumber(r.sunPower, d.sunPower, 20, 200),
    shadow: asBool(r.shadow, d.shadow),
    backdrop: asBool(r.backdrop, d.backdrop),
    background: asHex(r.background, d.background),
    lineart: asOneOf(r.lineart, ['white', 'black'] as const, d.lineart),
    depthFar: asNumber(r.depthFar, d.depthFar, 0, 80),
    boneWidth: asNumber(r.boneWidth, d.boneWidth, 40, 250),
    aspect: asOneOf(r.aspect, ASPECTS, d.aspect),
    long: asNumber(r.long, d.long, 256, 4096),
    speed: asNumber(r.speed, d.speed, 20, 200),
  };
}
export const tool = createDocTool<GymDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const clipNow = (d: Pick<GymDoc, 'clip'>): Clip => clipOf(d.clip) ?? clipOf(FIRST)!;
export const mistakeNow = (d: Pick<GymDoc, 'clip' | 'mistake'>): Mistake | undefined =>
  clipNow(d).mistakes.find((m) => m.id === d.mistake);

/* ---------- 給畫面的 ---------- */

/** 畫法沿用人偶的那一套；沒有人偶、沒有家具 */
export const dollOf = (d: GymDoc): DollDoc => ({
  ...dollInitial(),
  figures: [],
  things: [],
  shade: d.shade,
  lines: d.lines,
  lineWidth: d.lineWidth,
  detail: 'all',
  ink: d.ink,
  sun: d.sun,
  sunHeight: d.sunHeight,
  sunPower: d.sunPower,
  shadow: d.shadow,
  grid: false,
  backdrop: d.backdrop,
  background: d.background,
  depthFar: d.depthFar,
  boneWidth: d.boneWidth,
  lineart: d.lineart,
  props: true,
  aspect: d.aspect,
  long: d.long,
});
/** 要塗哪幾塊肌肉。看錯誤的時候不塗，紅色只留給做錯的地方 */
export function musclesOf(d: GymDoc): Shot['muscles'] {
  if (d.paint === 'none' || (d.mark && mistakeNow(d))) return [];
  return d.paint === 'one' ? [[d.muscle, 1]] : clipNow(d).muscles;
}
/** 一輪的第幾成；「太快」是同一段動作播兩倍快 */
export const phaseAt = (d: GymDoc, seconds: number): number => {
  const { seconds: long } = clipNow(d);
  const fast = d.mistake === FAST && d.wrong ? 2 : 1;
  return (seconds / long) * fast;
};
/** 第幾秒的樣子；wrong＝換到錯誤的那一邊走了幾成（預覽換的時候用） */
export function shotAt(
  d: GymDoc,
  kit: Kit,
  seconds: number,
  wrong: number = d.wrong ? 1 : 0,
): Shot {
  const m = mistakeNow(d);
  return {
    kit: withLegs(kit, d.legs),
    phase: phaseAt(d, seconds),
    form: m?.id ?? null,
    wrong: m ? wrong : 0,
    mirror: d.mirror,
    muscles: musclesOf(d),
    mark: m && d.mark ? { region: m.region, good: wrong < 0.5, power: 1 } : null,
    gear: d.gear,
    folds: d.folds,
    colors: d.colors,
  };
}
