import type { FontValue } from '@/core/fonts';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';

export const INKS = [
  'pen',
  'brush',
  'pencil',
  'chalk',
  'blood',
  'gold',
  'neon',
  'ember',
  'magic',
  'frost',
] as const;
export type InkId = (typeof INKS)[number];
export const PAPERS = [
  'none',
  'letter',
  'old',
  'burnt',
  'lined',
  'grid',
  'board',
  'wall',
  'glass',
  'night',
] as const;
export type PaperId = (typeof PAPERS)[number];
export const NIBS = ['none', 'fountain', 'quill', 'brush', 'pencil', 'chalk', 'wand'] as const;
export type NibId = (typeof NIBS)[number];
export const ENDINGS = ['stay', 'fade', 'wipe', 'unwrite', 'smoke'] as const;
export type EndingId = (typeof ENDINGS)[number];

/** 自己寫的一筆：[x, y, 時間（毫秒，從第一筆開始算）, 粗細 0～100, …]，座標是手寫板的 0～1000 */
export type PenLine = number[];
export const PAD = { w: 1000, h: 560 };
export const MAX_LINES = 400;
export const MAX_POINTS = 20_000;

export interface HandDoc {
  source: 'font' | 'own';
  text: string;
  writing: 'h' | 'v';
  align: 'start' | 'center' | 'end';
  font: FontValue;
  size: number;
  lineGap: number;
  letterGap: number;
  /** 字的歪斜、大小不一 0～100 */
  wobble: number;
  lines: PenLine[];
  /** 自己寫的粗細（px） */
  penWidth: number;
  /** 自己寫的：抹平抖動 */
  steady: number;
  ink: InkId;
  color: string;
  /** 效果的強度 % */
  strength: number;
  paper: PaperId;
  paperColor: string;
  nib: NibId;
  nibSize: number;
  /** 平均一個字幾秒 */
  pace: number;
  /** 自己寫的播放速度 % */
  tempo: number;
  /** 標點停頓（秒） */
  pause: number;
  lead: number;
  hold: number;
  ending: EndingId;
  /** 畫布貼著字 */
  fit: boolean;
  margin: number;
  width: number;
  height: number;
  seed: number;
}
export const KAI: FontValue = { source: 'google', family: 'LXGW WenKai TC', weight: 400 };
export const initialDoc = (): HandDoc => ({
  source: 'font',
  text: '當你讀到這封信，\n我已經不在這個世界上了。',
  writing: 'h',
  align: 'start',
  font: { ...KAI },
  size: 64,
  lineGap: 45,
  letterGap: 4,
  wobble: 0,
  lines: [],
  penWidth: 9,
  steady: 40,
  ink: 'pen',
  color: '#22304f',
  strength: 100,
  paper: 'letter',
  paperColor: '#f3ead6',
  nib: 'fountain',
  nibSize: 100,
  pace: 0.45,
  tempo: 100,
  pause: 0.35,
  lead: 0.4,
  hold: 2,
  ending: 'stay',
  fit: true,
  margin: 60,
  width: 960,
  height: 540,
  seed: 1,
});
const asFont = (raw: unknown, f: FontValue): FontValue => {
  const d = asRecord(raw);
  return {
    source: asOneOf(d.source, ['google', 'local', 'upload'] as const, f.source),
    family: asText(d.family, f.family, 120) || f.family,
    weight: asInt(d.weight, f.weight, 100, 900),
  };
};
export function asLines(raw: unknown): PenLine[] {
  const out: PenLine[] = [];
  let left = MAX_POINTS * 4;
  for (const l of asArray(raw).slice(0, MAX_LINES)) {
    const src = asArray(l);
    const n = Math.min(left, src.length - (src.length % 4));
    if (n < 4) continue;
    const line: number[] = [];
    for (let i = 0; i < n; i += 4)
      line.push(
        asInt(src[i], 0, 0, PAD.w),
        asInt(src[i + 1], 0, 0, PAD.h),
        asInt(src[i + 2], 0, 0, 600_000),
        asInt(src[i + 3], 50, 0, 100),
      );
    out.push(line);
    left -= n;
  }
  return out;
}
const seconds = (v: unknown, f: number, min: number, max: number) =>
  Math.round(asNumber(v, f, min, max) * 100) / 100;
export function normalize(raw: unknown): HandDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    source: asOneOf(d.source, ['font', 'own'] as const, f.source),
    text: asText(d.text, f.text, 300),
    writing: asOneOf(d.writing, ['h', 'v'] as const, f.writing),
    align: asOneOf(d.align, ['start', 'center', 'end'] as const, f.align),
    font: asFont(d.font, f.font),
    size: asInt(d.size, f.size, 16, 400),
    lineGap: asInt(d.lineGap, f.lineGap, 0, 200),
    letterGap: asInt(d.letterGap, f.letterGap, -20, 100),
    wobble: asInt(d.wobble, f.wobble, 0, 100),
    lines: asLines(d.lines),
    penWidth: asInt(d.penWidth, f.penWidth, 1, 60),
    steady: asInt(d.steady, f.steady, 0, 100),
    ink: asOneOf(d.ink, INKS, f.ink),
    color: asHex(d.color, f.color),
    strength: asInt(d.strength, f.strength, 0, 200),
    paper: asOneOf(d.paper, PAPERS, f.paper),
    paperColor: asHex(d.paperColor, f.paperColor),
    nib: asOneOf(d.nib, NIBS, f.nib),
    nibSize: asInt(d.nibSize, f.nibSize, 30, 300),
    pace: seconds(d.pace, f.pace, 0.05, 3),
    tempo: asInt(d.tempo, f.tempo, 25, 400),
    pause: seconds(d.pause, f.pause, 0, 3),
    lead: seconds(d.lead, f.lead, 0, 5),
    hold: seconds(d.hold, f.hold, 0, 10),
    ending: asOneOf(d.ending, ENDINGS, f.ending),
    fit: asBool(d.fit, f.fit),
    margin: asInt(d.margin, f.margin, 0, 300),
    width: asInt(d.width, f.width, 100, 1920),
    height: asInt(d.height, f.height, 100, 1920),
    seed: asInt(d.seed, f.seed, 1, 999_999),
  };
}
export const tool = createDocTool({ id: 'hand-writing', initial: initialDoc, normalize });

/** 墨換了，顏色一起換成適合的；紙也是 */
export const INK_COLOR: Record<InkId, string> = {
  pen: '#22304f',
  brush: '#17120f',
  pencil: '#4a4a4e',
  chalk: '#f4f1e6',
  blood: '#8c0f14',
  gold: '#e0b040',
  neon: '#ff5fa8',
  ember: '#1b1210',
  magic: '#c9b2ff',
  frost: '#dff3ff',
};
export const PAPER_COLOR: Record<PaperId, string> = {
  none: '#ffffff',
  letter: '#f3ead6',
  old: '#dcc598',
  burnt: '#cdb07c',
  lined: '#fbfaf4',
  grid: '#fdf9ee',
  board: '#24463b',
  wall: '#8d8a84',
  glass: '#5d7889',
  night: '#14121f',
};
export const INK_NIB: Record<InkId, NibId> = {
  pen: 'fountain',
  brush: 'brush',
  pencil: 'pencil',
  chalk: 'chalk',
  blood: 'none',
  gold: 'quill',
  neon: 'none',
  ember: 'none',
  magic: 'wand',
  frost: 'none',
};
export function setInk(d: HandDoc, ink: InkId) {
  d.ink = ink;
  d.color = INK_COLOR[ink];
  d.nib = INK_NIB[ink];
}
export function setPaper(d: HandDoc, paper: PaperId) {
  d.paper = paper;
  d.paperColor = PAPER_COLOR[paper];
}
export interface Scene {
  id: string;
  name: string;
  patch: Partial<HandDoc> & { ink: InkId; paper: PaperId };
}
const google = (family: string, weight = 400): FontValue => ({ source: 'google', family, weight });
export const SCENES: readonly Scene[] = [
  { id: 'will', name: '遺書', patch: { ink: 'pen', paper: 'letter', pace: 0.45 } },
  {
    id: 'blood',
    name: '牆上的血字',
    patch: {
      text: '不要回頭',
      ink: 'blood',
      paper: 'wall',
      font: google('Yuji Boku'),
      size: 170,
      wobble: 45,
      pace: 0.9,
      margin: 80,
    },
  },
  {
    id: 'board',
    name: '黑板上的字',
    patch: {
      text: '值日生：\n已經不在的人',
      ink: 'chalk',
      paper: 'board',
      font: google('Klee One', 600),
      size: 84,
      wobble: 20,
      pace: 0.4,
    },
  },
  {
    id: 'contract',
    name: '惡魔契約的簽名',
    patch: {
      text: '以吾之名，\n換汝之願。',
      writing: 'v',
      ink: 'ember',
      paper: 'burnt',
      font: google('Yuji Syuku'),
      size: 92,
      pace: 0.7,
      nib: 'quill',
      margin: 80,
    },
  },
  {
    id: 'spell',
    name: '浮在空中的咒語',
    patch: {
      text: '星よ、導け',
      ink: 'magic',
      paper: 'none',
      font: google('Zen Kurenaido'),
      size: 120,
      pace: 0.6,
    },
  },
  {
    id: 'note',
    name: '筆記本的邊角',
    patch: {
      text: '今天有人\n坐在我的位子上。\n可是我也坐著。',
      ink: 'pencil',
      paper: 'lined',
      font: google('Iansui'),
      size: 56,
      lineGap: 60,
      wobble: 25,
      pace: 0.3,
    },
  },
  {
    id: 'neon',
    name: '深夜的霓虹字',
    patch: {
      text: 'Open 24h',
      ink: 'neon',
      paper: 'night',
      font: google('Caveat', 700),
      size: 170,
      pace: 0.35,
    },
  },
  {
    id: 'window',
    name: '起霧的窗戶',
    patch: {
      text: '救我',
      ink: 'frost',
      paper: 'glass',
      font: google('Hachi Maru Pop'),
      size: 190,
      wobble: 35,
      pace: 1.1,
      margin: 90,
    },
  },
  {
    id: 'ink',
    name: '書法',
    patch: {
      text: '一期一會',
      writing: 'v',
      ink: 'brush',
      paper: 'none',
      font: google('Yuji Boku'),
      size: 170,
      pace: 1.2,
    },
  },
  {
    id: 'gold',
    name: '魔法書的金字',
    patch: {
      text: 'Lux in tenebris\n在黑暗中，光',
      ink: 'gold',
      paper: 'night',
      font: google('LXGW WenKai TC', 700),
      size: 84,
      align: 'center',
      pace: 0.4,
    },
  },
];
export function applyScene(d: HandDoc, s: Scene) {
  const own = d.source === 'own' && d.lines.length > 0;
  const keep = { source: own ? ('own' as const) : ('font' as const), lines: d.lines, seed: d.seed };
  const next = initialDoc();
  setInk(next, s.patch.ink);
  setPaper(next, s.patch.paper);
  Object.assign(d, next, structuredClone(s.patch), keep);
}
/** 圖上用到的字 */
export const charsOf = (d: Pick<HandDoc, 'text'>): string => [...new Set(d.text)].join('');
