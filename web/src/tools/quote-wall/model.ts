import { withPolish } from '@/core/polish';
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

export const TOOL_ID = 'quote-wall';
export const RATIOS = ['auto', '1:1', '4:5', '3:4', '9:16', '16:9'] as const;
export type Ratio = (typeof RATIOS)[number];
export const LOOKS = ['paper', 'night', 'blocks', 'tape', 'neon'] as const;
export type Look = (typeof LOOKS)[number];
export const FONTS = ['mix', 'sans', 'serif'] as const;
export type FontMode = (typeof FONTS)[number];
export const TINTS = ['mono', 'person', 'random'] as const;
export type Tint = (typeof TINTS)[number];
export const NAMES = ['off', 'hide', 'show'] as const;
export type NameMode = (typeof NAMES)[number];
export const MAX_QUOTES = 80;
export const MAX_QUOTE = 80;
export interface QuoteDoc {
  title: string;
  credit: string;
  /** 一行一句 */
  lines: string;
  names: NameMode;
  ratio: Ratio;
  look: Look;
  font: FontMode;
  tint: Tint;
  accent: string;
  /** 大小的差距 0～100 */
  contrast: number;
  /** 句子之間（寬度 1600 時的 px） */
  gap: number;
  shuffle: boolean;
  seed: number;
}
export const initialDoc = (): QuoteDoc => ({
  title: '第三次團・今日語錄',
  credit: '《末班車之後》',
  lines: [
    '★★★小滿：我只是摸了一下',
    '阿光：這扇門一定是推的',
    '老周：不是，是拉的',
    '主持人：請過一個理智檢定',
    '★★阿光：我可以用說服說服那扇門嗎',
    '小滿：醫生說我沒事',
    '老周：我們不是說好不分開行動的嗎',
    '★主持人：你確定？',
    '阿光：確定',
    '★★主持人：好',
    '小滿：為什麼他說好的時候在笑',
    '老周：我的手電筒呢',
    '阿光：我以為那是道具',
    '★★★老周：那是我的車票啊',
    '小滿：大成功！',
    '主持人：在錯的地方大成功',
    '阿光：我留在這裡，我覺得這裡很安全',
    '小滿：遺言記得寫短一點',
  ].join('\n'),
  names: 'hide',
  ratio: '3:4',
  look: 'paper',
  font: 'mix',
  tint: 'mono',
  accent: '#d8433b',
  contrast: 60,
  gap: 10,
  shuffle: false,
  seed: 7,
});
export function normalize(raw: unknown): QuoteDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    credit: asText(d.credit, f.credit, 40),
    lines: asText(d.lines, f.lines, 12000),
    names: asOneOf(d.names, NAMES, f.names),
    ratio: asOneOf(d.ratio, RATIOS, f.ratio),
    look: asOneOf(d.look, LOOKS, f.look),
    font: asOneOf(d.font, FONTS, f.font),
    tint: asOneOf(d.tint, TINTS, f.tint),
    accent: asHex(d.accent, f.accent),
    contrast: asNumber(d.contrast, f.contrast, 0, 100),
    gap: asNumber(d.gap, f.gap, 0, 40),
    shuffle: asBool(d.shuffle, f.shuffle),
    seed: asInt(d.seed, f.seed, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<QuoteDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);

export interface Quote {
  text: string;
  name: string;
  /** 0～3，越大字越大 */
  loud: number;
}
/** 一行一句；開頭的 ★ 是大聲的程度，「名字：」看設定要不要拆 */
export function parseQuotes(lines: string, names: NameMode): Quote[] {
  return lines
    .split(/\r?\n/)
    .map((raw): Quote => {
      const row = raw.trim();
      const stars = /^[★*＊]*/.exec(row)![0].length;
      const rest = row.slice(stars).trim();
      const m = names === 'off' ? null : /^([^：:「『]{1,12})[：:]\s*(.+)$/.exec(rest);
      return {
        text: [...(m ? m[2]! : rest)].slice(0, MAX_QUOTE).join('').trim(),
        name: m ? m[1]!.trim() : '',
        loud: Math.min(3, stars),
      };
    })
    .filter((q) => q.text)
    .slice(0, MAX_QUOTES);
}
