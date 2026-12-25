import { type AssetImageRef, createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import { type Polished, withPolish } from '@/core/polish';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'verdict-cutin';

/** 主題形狀：判定字後面的那個東西 */
export const BODIES = [
  'planet',
  'moon',
  'eclipse',
  'sun',
  'eye',
  'clock',
  'gear',
  'record',
  'window',
  'flower',
  'water',
  'gem',
  'vortex',
  'circle',
  'snow',
  'wax',
  'web',
  'dice',
  'image',
] as const;
export type BodyId = (typeof BODIES)[number];
/** 表面的花紋 */
export const SURFACES = [
  'bands',
  'marble',
  'smoke',
  'aurora',
  'ripple',
  'rays',
  'dots',
  'lines',
  'stars',
  'plain',
] as const;
export type SurfaceId = (typeof SURFACES)[number];
/** 前段怎麼亮起來 */
export const OPENINGS = ['crescent', 'ring', 'slit', 'rise', 'iris', 'blinds'] as const;
export type OpeningId = (typeof OPENINGS)[number];
/** 劇本名的排法 */
export const TITLE_LAYOUTS = ['scatter', 'lines', 'vertical', 'arc'] as const;
export type TitleLayout = (typeof TITLE_LAYOUTS)[number];
/** 判定的字怎麼進來 */
export const ARRIVALS = ['drift', 'drop', 'zoom', 'spread', 'flip', 'stamp', 'write'] as const;
export type ArrivalId = (typeof ARRIVALS)[number];
export const EXITS = ['fade', 'close', 'shrink', 'burst', 'stay'] as const;
export type ExitId = (typeof EXITS)[number];
export const PARTICLES = [
  'spark',
  'star',
  'petal',
  'feather',
  'shard',
  'bubble',
  'flake',
  'note',
] as const;
export type ParticleId = (typeof PARTICLES)[number];
/** 每種結果的顏色從哪裡來 */
export const TONES = ['main', 'blend', 'sub', 'fail', 'dark'] as const;
export type ToneId = (typeof TONES)[number];
export const EFFECTS = [
  'glint',
  'burst',
  'shock',
  'beams',
  'orbit',
  'shake',
  'crack',
  'glitch',
  'drip',
  'flicker',
] as const;
export type EffectId = (typeof EFFECTS)[number];

export const SIZES = {
  square: [480, 480],
  large: [720, 720],
  wide: [800, 450],
  banner: [960, 480],
} as const;
export type SizeId = keyof typeof SIZES;
export const SIZE_IDS = Object.keys(SIZES) as SizeId[];

/** CCFOLIA 切入的名稱：接在骰子結果後面自動播，或自己打 @ 叫出來 */
export const TRIGGERS = ['dice', 'at'] as const;
export type TriggerId = (typeof TRIGGERS)[number];
export const cueOf = (v: Verdict, trigger: TriggerId): string => {
  const word = v.cue.trim() || v.title.trim() || '判定';
  return trigger === 'dice' ? `＞ ${word}` : `@${word}`;
};

export interface Verdict {
  id: string;
  /** 大字、下面的小字、圓裡的弧形字 */
  title: string;
  sub: string;
  arc: string;
  /** 骰子結果顯示的字；空的＝和大字一樣（CCFOLIA 切入的名稱用） */
  cue: string;
  tone: ToneId;
  effects: EffectId[];
}
export const MAX_VERDICTS = 12;

export interface Colors {
  main: string;
  sub: string;
  fail: string;
  dark: string;
  ink: string;
}
export interface CutinDoc extends Polished {
  /** 範本的 id（只用來打勾） */
  preset: string;
  title: string;
  /** 圍著形狀轉的一句話；*星號*裡的字用主色、第二段用配色 */
  motto: string;
  verdicts: Verdict[];
  /** 正在看第幾個；六種一起看 */
  current: number;
  sheet: boolean;

  body: BodyId;
  image: AssetImageRef | null;
  surface: SurfaceId;
  /** 花紋的大小、深淺的階數（0＝平滑）、中間多不透明 */
  grain: number;
  steps: number;
  fill: number;
  flow: number;
  tilt: number;
  colors: Colors;

  titleFont: FontValue;
  font: FontValue;
  subFont: FontValue;
  titleLayout: TitleLayout;
  titleSize: number;
  /** 判定的字的大小、上下錯落 */
  size: number;
  stagger: number;
  shade: boolean;

  opening: OpeningId;
  arrival: ArrivalId;
  exit: ExitId;
  particle: ParticleId;
  orbit: boolean;
  spin: number;
  seconds: number;
  canvas: SizeId;
  seed: number;
  trigger: TriggerId;
}

const google = (family: string, weight: number): FontValue => ({
  source: 'google',
  family,
  weight,
});
let next = 0;
export const newId = () => `v${Date.now().toString(36)}${(next++).toString(36)}`;
export const verdict = (
  title: string,
  sub: string,
  arc: string,
  tone: ToneId,
  effects: EffectId[] = [],
  cue = '',
): Verdict => ({
  id: newId(),
  title,
  sub,
  arc,
  cue,
  tone,
  /* 和讀回來時一樣的順序，載入後才不會被當成改過 */
  effects: EFFECTS.filter((e) => effects.includes(e)),
});

/** 一整套判定的字；cue 照 CCFOLIA 用的骰子（BCDice）繁中版顯示的結果，2026-12-24 查 */
export const SETS = {
  coc7: () => [
    verdict('成功', '一般成功', 'Success', 'main', [], '一般成功'),
    verdict('困難成功', '二分之一', 'Hard Success', 'main', ['glint']),
    verdict('極限成功', '五分之一', 'Extreme Success', 'blend', ['glint', 'burst']),
    verdict('大成功', '骰出 01', 'Critical', 'sub', ['glint', 'burst', 'shock', 'beams']),
    verdict('失敗', '沒有成功', 'Failure', 'fail'),
    verdict('大失敗', '骰出 100', 'Fumble', 'dark', ['glitch', 'crack', 'shake']),
  ],
  coc6: () => [
    verdict('成功', '技能值以下', 'Success', 'main'),
    verdict('特殊成功', '五分之一', 'Special', 'blend', ['glint', 'burst'], '特殊'),
    verdict(
      '決定性成功',
      '骰出 05 以下',
      'Critical',
      'sub',
      ['glint', 'burst', 'shock'],
      '決定性的成功',
    ),
    verdict('失敗', '沒有成功', 'Failure', 'fail'),
    verdict(
      '致命失敗',
      '骰出 96 以上',
      'Fumble',
      'dark',
      ['glitch', 'crack', 'shake'],
      '致命性失敗',
    ),
  ],
  sanity: () => [
    verdict('理智守住', '理智檢定成功', 'Sanity Holds', 'main', ['glint']),
    verdict('理智動搖', '理智檢定失敗', 'Sanity Slips', 'fail', ['flicker']),
    verdict('臨時瘋狂', '一次失去 5 點以上', 'Temporary Insanity', 'dark', ['glitch', 'shake']),
    verdict('不定性瘋狂', '一天失去五分之一', 'Indefinite Insanity', 'dark', ['crack', 'drip']),
  ],
  d20: () => [
    verdict('自然 20', '大成功', 'Natural Twenty', 'sub', ['glint', 'burst', 'shock', 'beams']),
    verdict('成功', '達到難度', 'Success', 'main', ['glint']),
    verdict('失敗', '沒有達到難度', 'Failure', 'fail'),
    verdict('自然 1', '大失敗', 'Natural One', 'dark', ['crack', 'shake', 'drip']),
  ],
  shinobi: () => [
    verdict('大成功', '兩顆六', 'Special', 'sub', ['glint', 'burst', 'shock']),
    verdict('成功', '達到目標值', 'Success', 'main'),
    verdict('失敗', '沒有達到目標值', 'Failure', 'fail'),
    verdict('大失敗', '兩顆一', 'Fumble', 'dark', ['glitch', 'shake']),
  ],
} satisfies Record<string, () => Verdict[]>;
export type SetId = keyof typeof SETS;

export const base = (): CutinDoc => ({
  preset: 'planet',
  title: '最後一班\n前往木星的\n夜行列車',
  motto: '請在*天亮*以前回到*座位*上',
  verdicts: SETS.coc7(),
  current: 3,
  sheet: false,
  body: 'planet',
  image: null,
  surface: 'bands',
  grain: 100,
  steps: 9,
  fill: 72,
  flow: 100,
  tilt: -14,
  colors: { main: '#f08a24', sub: '#3f38d8', fail: '#8b8f98', dark: '#22242b', ink: '#ffffff' },
  titleFont: google('Shippori Mincho B1', 600),
  font: google('Noto Serif TC', 400),
  subFont: google('Noto Sans TC', 500),
  titleLayout: 'scatter',
  titleSize: 100,
  size: 100,
  stagger: 55,
  shade: true,
  opening: 'crescent',
  arrival: 'drift',
  exit: 'fade',
  particle: 'spark',
  orbit: true,
  spin: 100,
  seconds: 36,
  canvas: 'square',
  seed: 1,
  trigger: 'dice',
});

const asFont = (v: unknown, f: FontValue): FontValue => {
  const r = asRecord(v);
  const family = asText(r.family, '', 200).trim();
  if (!family) return f;
  return {
    source: asOneOf(r.source, ['google', 'local', 'upload'] as const, f.source),
    family,
    weight: asInt(r.weight, f.weight, 100, 900),
  };
};
export function asVerdict(raw: unknown): Verdict {
  const r = asRecord(raw);
  return {
    id: asText(r.id, '', 40) || newId(),
    title: asText(r.title, '成功', 10),
    sub: asText(r.sub, '', 24),
    arc: asText(r.arc, '', 28),
    cue: asText(r.cue, '', 20),
    tone: asOneOf(r.tone, TONES, 'main'),
    effects: EFFECTS.filter((e) => asArray(r.effects).includes(e)),
  };
}
export function normalize(raw: unknown): CutinDoc {
  const d = asRecord(raw);
  const f = base();
  const c = asRecord(d.colors);
  const list = asArray(d.verdicts).slice(0, MAX_VERDICTS).map(asVerdict);
  const seen = new Set<string>();
  for (const v of list) {
    if (seen.has(v.id)) v.id = newId();
    seen.add(v.id);
  }
  const verdicts = list.length ? list : f.verdicts;
  return {
    preset: asText(d.preset, '', 40),
    title: asText(d.title, f.title, 60),
    motto: asText(d.motto, f.motto, 80),
    verdicts,
    current: asInt(d.current, 0, 0, verdicts.length - 1),
    sheet: asBool(d.sheet, f.sheet),
    body: asOneOf(d.body, BODIES, f.body),
    image: asImageRef(d.image),
    surface: asOneOf(d.surface, SURFACES, f.surface),
    grain: asInt(d.grain, f.grain, 40, 250),
    steps: asInt(d.steps, f.steps, 0, 16),
    fill: asInt(d.fill, f.fill, 20, 100),
    flow: asInt(d.flow, f.flow, 0, 300),
    tilt: asInt(d.tilt, f.tilt, -90, 90),
    colors: {
      main: asHex(c.main, f.colors.main),
      sub: asHex(c.sub, f.colors.sub),
      fail: asHex(c.fail, f.colors.fail),
      dark: asHex(c.dark, f.colors.dark),
      ink: asHex(c.ink, f.colors.ink),
    },
    titleFont: asFont(d.titleFont, f.titleFont),
    font: asFont(d.font, f.font),
    subFont: asFont(d.subFont, f.subFont),
    titleLayout: asOneOf(d.titleLayout, TITLE_LAYOUTS, f.titleLayout),
    titleSize: asInt(d.titleSize, f.titleSize, 50, 150),
    size: asInt(d.size, f.size, 50, 150),
    stagger: asInt(d.stagger, f.stagger, 0, 100),
    shade: asBool(d.shade, f.shade),
    opening: asOneOf(d.opening, OPENINGS, f.opening),
    arrival: asOneOf(d.arrival, ARRIVALS, f.arrival),
    exit: asOneOf(d.exit, EXITS, f.exit),
    particle: asOneOf(d.particle, PARTICLES, f.particle),
    orbit: asBool(d.orbit, f.orbit),
    spin: asInt(d.spin, f.spin, 0, 300),
    seconds: asInt(d.seconds, f.seconds, 15, 80),
    canvas: asOneOf(d.canvas, SIZE_IDS, f.canvas),
    seed: asInt(d.seed, 1, 1, 99999),
    trigger: asOneOf(d.trigger, TRIGGERS, f.trigger),
  };
}
export const tool = createDocTool<CutinDoc>(withPolish({ id: TOOL_ID, initial: base, normalize }));
export const assets = createAssetStore(TOOL_ID, { moving: true });
export const imageIds = (d: CutinDoc) => [d.image?.id];
