import { withPolish } from '@/core/polish';
import { asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';

export const TOOL_ID = 'notice-sign';
export const STYLES = ['ban', 'warn', 'guide', 'wood', 'road', 'board'] as const;
export type Style = (typeof STYLES)[number];
/** 圖示：人的動作與危險（自己畫的），加上共用的紋樣 */
export const ICONS = [
  'none',
  'walk',
  'swim',
  'fire',
  'photo',
  'talk',
  'hand',
  'alert',
  'shock',
  'fall',
  'rock',
  'bio',
  'tentacle',
  'exit',
  'arrow',
  'emblem',
] as const;
export type Icon = (typeof ICONS)[number];
export interface SignDoc {
  style: Style;
  title: string;
  body: string;
  /** 下面的小字（單位、日期） */
  foot: string;
  icon: Icon;
  emblem: EmblemId;
  /** 箭頭的方向（度，0 是往右） */
  turn: number;
  color: string;
  /** 鏽、剝落 */
  wear: number;
  holes: number;
  /** 塗鴉：噴在上面的字 */
  spray: string;
  sprayColor: string;
  /** 整塊歪幾度 */
  tilt: number;
  seed: number;
}
type Preset = Omit<SignDoc, 'style' | 'seed' | 'emblem'>;
export const PRESET: Record<Style, Preset> = {
  ban: {
    title: '禁止進入',
    body: '前方為地質不穩定區域\n發生任何事故，本所概不負責',
    foot: '北谷鎮公所　民國五十八年十月立',
    icon: 'walk',
    turn: 0,
    color: '#c8322b',
    wear: 38,
    holes: 0,
    spray: '',
    sprayColor: '#1b1b1f',
    tilt: 0,
  },
  warn: {
    title: '小心落石',
    body: '如聽見唱歌的聲音\n請立刻掉頭，不要回答',
    foot: '',
    icon: 'alert',
    turn: 0,
    color: '#f2b51d',
    wear: 30,
    holes: 3,
    spray: '',
    sprayColor: '#1b1b1f',
    tilt: -2,
  },
  guide: {
    title: '地下避難所',
    body: '最多收容 120 人\n目前人數 121 人',
    foot: '請依序入內，門關上之後不再開啟',
    icon: 'exit',
    turn: 0,
    color: '#1f7a4d',
    wear: 12,
    holes: 0,
    spray: '',
    sprayColor: '#1b1b1f',
    tilt: 0,
  },
  wood: {
    title: '北谷吊橋',
    body: '一次只能過三人\n若多出一人，請停下來數一數',
    foot: '',
    icon: 'none',
    turn: 0,
    color: '#8a5f37',
    wear: 46,
    holes: 0,
    spray: '',
    sprayColor: '#b3261c',
    tilt: 1,
  },
  road: {
    title: '北谷鎮',
    body: '北谷鎮｜3 公里｜↑\n療養院｜1.5 公里｜→\n（已塗掉）｜0 公里｜↓',
    foot: '',
    icon: 'none',
    turn: 0,
    color: '#1f6a45',
    wear: 26,
    holes: 5,
    spray: '快回頭',
    sprayColor: '#d5302b',
    tilt: 0,
  },
  board: {
    title: '公告',
    body: '主旨：本社區電梯暫停停靠四樓。\n說明：\n一、近日有住戶反映電梯於深夜自行停靠四樓。\n二、本大樓並沒有四樓。\n三、若電梯門開啟，請勿走出。',
    foot: '管理委員會　10 月 9 日',
    icon: 'none',
    turn: 0,
    color: '#a8322a',
    wear: 16,
    holes: 0,
    spray: '',
    sprayColor: '#1b1b1f',
    tilt: 0,
  },
};
export const initialDoc = (): SignDoc => ({
  style: 'ban',
  emblem: 'octopus',
  seed: 1,
  ...PRESET.ban,
});
export function normalize(raw: unknown): SignDoc {
  const d = asRecord(raw);
  const style = asOneOf(d.style, STYLES, 'ban');
  const f = PRESET[style];
  return {
    style,
    title: asText(d.title, f.title, 30),
    body: asText(d.body, f.body, 400),
    foot: asText(d.foot, f.foot, 60),
    icon: asOneOf(d.icon, ICONS, f.icon),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, 'octopus'),
    turn: asInt(d.turn, f.turn, -180, 180),
    color: asHex(d.color, f.color),
    wear: asInt(d.wear, f.wear, 0, 100),
    holes: asInt(d.holes, f.holes, 0, 12),
    spray: asText(d.spray, f.spray, 12),
    sprayColor: asHex(d.sprayColor, f.sprayColor),
    tilt: asInt(d.tilt, f.tilt, -15, 15),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<SignDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
