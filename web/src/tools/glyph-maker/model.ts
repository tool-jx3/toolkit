import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'glyph-maker';
export const STYLES = [
  'rune',
  'arc',
  'wedge',
  'brush',
  'star',
  'witch',
  'witchModern',
  'witchMusical',
  'witchLatin',
] as const;
/** 《魔法少女小圓》的魔女文字：字形固定，只有英文字母（含德文的四個）與數字（2026-12-23） */
export const WITCH_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜẞ0123456789';
export type WitchKind = 'archaic' | 'modern' | 'musical' | 'latin';
const WITCH: Partial<Record<(typeof STYLES)[number], WitchKind>> = {
  witch: 'archaic',
  witchModern: 'modern',
  witchMusical: 'musical',
  witchLatin: 'latin',
};
/** 這個筆觸是哪一套魔女文字；不是就沒有 */
export const witchKind = (style: (typeof STYLES)[number]): WitchKind | undefined => WITCH[style];
export const isWitch = (style: (typeof STYLES)[number]): boolean => witchKind(style) !== undefined;
export const ALPHABETS = {
  latin: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  zhuyin: 'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ0123456789',
} as const;
export interface GlyphDoc {
  style: (typeof STYLES)[number];
  set: keyof typeof ALPHABETS;
  text: string;
  flow: 'ltr' | 'rtl' | 'ttb';
  paper: 'stone' | 'parchment' | 'night' | 'none';
  ink: string;
  /** 線的粗細（%） */
  weight: number;
  /** 一行幾個字 */
  wrap: number;
  frame: boolean;
  /** 殘缺的對照表給幾成 */
  known: number;
  seed: number;
}
/** 這套文字有哪些字 */
export const lettersOf = (d: Pick<GlyphDoc, 'style' | 'set'>): string =>
  isWitch(d.style) ? WITCH_LETTERS : ALPHABETS[d.set];
export const initialDoc = (): GlyphDoc => ({
  style: 'rune',
  set: 'latin',
  text: 'WHEN THE THIRD MOON SETS\nTHE GATE WILL OPEN',
  flow: 'ltr',
  paper: 'stone',
  ink: '#2a2622',
  weight: 100,
  wrap: 14,
  frame: true,
  known: 40,
  seed: 1,
});
export function normalize(raw: unknown): GlyphDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    style: asOneOf(d.style, STYLES, f.style),
    set: asOneOf(d.set, ['latin', 'zhuyin'] as const, f.set),
    text: asText(d.text, f.text, 300),
    flow: asOneOf(d.flow, ['ltr', 'rtl', 'ttb'] as const, f.flow),
    paper: asOneOf(d.paper, ['stone', 'parchment', 'night', 'none'] as const, f.paper),
    ink: asHex(d.ink, f.ink),
    weight: asInt(d.weight, f.weight, 50, 180),
    wrap: asInt(d.wrap, f.wrap, 4, 30),
    frame: asBool(d.frame, f.frame),
    known: asInt(d.known, f.known, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<GlyphDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const INKS: Record<GlyphDoc['paper'], string> = {
  stone: '#2a2622',
  parchment: '#4a2511',
  night: '#e8d9a8',
  none: '#1d1d22',
};
