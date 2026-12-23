import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import type { EmblemId } from '@/core/vector/emblems';
import { EMBLEM_IDS } from '@/core/vector/emblems';

export const TOOL_ID = 'bottle-label';
export const STYLES = ['pharmacy', 'potion', 'wine', 'poison', 'tin'] as const;
export type Style = (typeof STYLES)[number];
export const BOTTLES = ['apothecary', 'flask', 'wine', 'vial', 'jar', 'can'] as const;
export type Bottle = (typeof BOTTLES)[number];
export interface LabelDoc {
  style: Style;
  bottle: Bottle;
  name: string;
  /** 名稱上面的小字（店名、產地） */
  maker: string;
  /** 名稱下面 */
  sub: string;
  /** 內文，一行一句 */
  body: string;
  number: string;
  footer: string;
  emblem: EmblemId | null;
  paper: string;
  ink: string;
  accent: string;
  /** 手寫上去的字 */
  note: string;
  noteColor: string;
  /** 舊的程度 */
  wear: number;
  torn: boolean;
  stain: boolean;
  liquid: string;
  /** 裝多滿（%） */
  level: number;
  glow: boolean;
  glass: string;
  seed: number;
}
type Text = Pick<
  LabelDoc,
  | 'name'
  | 'maker'
  | 'sub'
  | 'body'
  | 'number'
  | 'footer'
  | 'emblem'
  | 'paper'
  | 'ink'
  | 'accent'
  | 'bottle'
  | 'liquid'
  | 'glass'
>;
export const PRESET: Record<Style, Text> = {
  pharmacy: {
    bottle: 'apothecary',
    name: '安神藥水',
    maker: '林氏診所・北谷鎮中正路 27 號',
    sub: '林美惠 女士',
    body: '每日三次，飯後服用\n一次一格，不可過量\n服藥期間請勿照鏡子',
    number: 'No. 0909',
    footer: '民國五十八年十月九日配製',
    emblem: null,
    paper: '#f4ecd6',
    ink: '#24375c',
    accent: '#a8322a',
    liquid: '#7a4a1c',
    glass: '#8a5320',
  },
  potion: {
    bottle: 'flask',
    name: '月影藥劑',
    maker: '灰塔煉金工坊',
    sub: '隱身・一刻鐘',
    body: '取滿月下的露水三滴\n與夜行蛾的鱗粉同煮\n飲下後不可開口說話',
    number: '第七爐',
    footer: '開封後請於日出前飲畢',
    emblem: 'crescentUp',
    paper: '#e8d5a8',
    ink: '#3b2414',
    accent: '#5b3a86',
    liquid: '#7a4fe0',
    glass: '#bfd8d2',
  },
  wine: {
    bottle: 'wine',
    name: '鴉丘紅酒',
    maker: '維斯珀莊園',
    sub: '1893',
    body: '南坡老藤・橡木桶陳放十八個月',
    number: '第 13 號酒窖',
    footer: '莊園裝瓶　750 毫升',
    emblem: 'raven',
    paper: '#f6f1e4',
    ink: '#2a211d',
    accent: '#7d1f2d',
    liquid: '#4a0d18',
    glass: '#2e4a33',
  },
  poison: {
    bottle: 'vial',
    name: '砒霜',
    maker: '劇毒',
    sub: '不可入口',
    body: '誤食請立刻催吐並送醫\n請放在小孩拿不到的地方',
    number: '27 號櫃',
    footer: '領用須登記姓名與用途',
    emblem: 'skull',
    paper: '#f1e6c9',
    ink: '#1c1a17',
    accent: '#b3201b',
    liquid: '#c9d3c3',
    glass: '#2f6a78',
  },
  tin: {
    bottle: 'can',
    name: '糖水桃子',
    maker: '黑潮食品',
    sub: '特選・大粒',
    body: '開罐即食\n內容量 425 公克',
    number: 'B 級配給',
    footer: '有效期限：罐底',
    emblem: 'tree',
    paper: '#f7d9a0',
    ink: '#5a1f14',
    accent: '#d9472b',
    liquid: '#f2b33d',
    glass: '#b9c0c5',
  },
};
export const initialDoc = (): LabelDoc => ({
  style: 'pharmacy',
  ...PRESET.pharmacy,
  note: '別喝。是她換的',
  noteColor: '#2b3f9b',
  wear: 45,
  torn: true,
  stain: true,
  level: 62,
  glow: false,
  seed: 1,
});
export function normalize(raw: unknown): LabelDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    style: asOneOf(d.style, STYLES, f.style),
    bottle: asOneOf(d.bottle, BOTTLES, f.bottle),
    name: asText(d.name, f.name, 16),
    maker: asText(d.maker, f.maker, 40),
    sub: asText(d.sub, f.sub, 30),
    body: asText(d.body, f.body, 240),
    number: asText(d.number, f.number, 20),
    footer: asText(d.footer, f.footer, 40),
    emblem: d.emblem === null ? null : asOneOf(d.emblem, EMBLEM_IDS, 'candle'),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    accent: asHex(d.accent, f.accent),
    note: asText(d.note, f.note, 40),
    noteColor: asHex(d.noteColor, f.noteColor),
    wear: asInt(d.wear, f.wear, 0, 100),
    torn: asBool(d.torn, f.torn),
    stain: asBool(d.stain, f.stain),
    liquid: asHex(d.liquid, f.liquid),
    level: asInt(d.level, f.level, 0, 100),
    glow: asBool(d.glow, f.glow),
    glass: asHex(d.glass, f.glass),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<LabelDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
