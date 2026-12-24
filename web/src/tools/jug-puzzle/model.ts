import { asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import { KINDS, type Kind, LEVEL_IDS, type LevelId, MAX_SIZE } from './rules';

export const TOOL_ID = 'jug-puzzle';
export const THEMES = ['spring', 'alchemy', 'fuel'] as const;
export type Theme = (typeof THEMES)[number];
export interface JugDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  win: string;
  lose: string;
  theme: Theme;
  /** auto：照題號出題；own：自己寫 */
  from: 'auto' | 'own';
  kind: Kind;
  count: number;
  level: LevelId;
  sizes: string;
  target: number;
  /** 能比最少的步數多幾步；0＝不限 */
  spare: number;
  unit: string;
  seed: number;
}
export const TEXT: Record<Theme, Pick<JugDoc, 'title' | 'intro' | 'win' | 'lose' | 'unit'>> = {
  spring: {
    title: '泉水旁的石像',
    intro: '石像伸出手掌，掌心刻著一個數字。旁邊的陶壺上沒有刻度。',
    win: '水剛剛好漫到刻痕，石像的手緩緩合上，身後的牆動了。',
    lose: '石像的眼睛亮起來。它等得不耐煩了。',
    unit: '升',
  },
  alchemy: {
    title: '分毫不差的藥引',
    intro: '「多一滴、少一滴，都會出人命。」筆記上這樣寫，量杯卻全都打破了。',
    win: '藥水變成透明的，瓶底浮現一行小字。',
    lose: '藥水濺在桌上，冒出一陣白煙。',
    unit: '兩',
  },
  fuel: {
    title: '最後的燃料',
    intro: '救生艇的推進器只吃剛剛好的份量。油桶上的標示早就磨掉了。',
    win: '推進器低低地響起來，指示燈轉成綠色。',
    lose: '燃料灑了一地。現在連火花都不能有。',
    unit: '公升',
  },
};
/** 每種樣子配的開場圖 */
export const OPENING: Record<Theme, OpeningPick> = {
  spring: 'fountain',
  alchemy: 'lab',
  fuel: 'ship',
};
export const initialDoc = (): JugDoc => ({
  ...TEXT.spring,
  theme: 'spring',
  opening: OPENING.spring,
  from: 'auto',
  kind: 'closed',
  count: 3,
  level: 'normal',
  sizes: '8, 5, 3',
  target: 4,
  spare: 0,
  seed: 1,
});
export function normalize(raw: unknown): JugDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, OPENING[asOneOf(d.theme, THEMES, f.theme)]),
    win: asText(d.win, f.win, 300),
    lose: asText(d.lose, f.lose, 300),
    theme: asOneOf(d.theme, THEMES, f.theme),
    from: asOneOf(d.from, ['auto', 'own'] as const, f.from),
    kind: asOneOf(d.kind, KINDS, f.kind),
    count: asInt(d.count, f.count, 2, 4),
    level: asOneOf(d.level, LEVEL_IDS, f.level),
    sizes: asText(d.sizes, f.sizes, 40),
    target: asInt(d.target, f.target, 1, MAX_SIZE),
    spare: asInt(d.spare, f.spare, 0, 99),
    unit: asText(d.unit, f.unit, 4),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<JugDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
