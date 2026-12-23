import type { Body, Unit } from './model';
import type { SortKey } from './stats';

export const S = {
  name: '角色名冊',
  usage: [
    '把自己的探索者全部放進來，比能力值、比身高、看誰的 DEX 最高。',
    '「讀進來」可以貼 CCFOLIA 的角色（棋子選單的「複製到剪貼簿」），一次貼很多個也行；備註裡的年齡、身高、職業會一起讀。',
    '也可以貼試算表：第一列寫欄位名稱（名字、職業、年齡、身高、STR…）；匯出的 CSV 可以再讀回來。',
    '六版和七版混在一起時，可以統一換算成其中一版（六版 × 5），HP、MP、SAN 不換。',
    '身高圖沒有放圖的人會畫成小人；有放去背立繪的話，會把圖的上下緣當成頭頂與腳底。',
    '資料只存在這個瀏覽器，換電腦請存專案檔。',
  ],
} as const;
export const KEY_LABEL: Record<SortKey, string> = {
  STR: 'STR 力量',
  CON: 'CON 體質',
  POW: 'POW 意志',
  DEX: 'DEX 敏捷',
  APP: 'APP 外貌',
  SIZ: 'SIZ 體型',
  INT: 'INT 智力',
  EDU: 'EDU 教育',
  LUK: 'LUK 幸運',
  HP: 'HP 體力',
  MP: 'MP 魔力',
  SAN: 'SAN 理智',
  height: '身高',
  age: '年齡',
  total: '能力值合計',
};
export const SHORT: Record<SortKey, string> = {
  STR: 'STR',
  CON: 'CON',
  POW: 'POW',
  DEX: 'DEX',
  APP: 'APP',
  SIZ: 'SIZ',
  INT: 'INT',
  EDU: 'EDU',
  LUK: 'LUK',
  HP: 'HP',
  MP: 'MP',
  SAN: 'SAN',
  height: '身高',
  age: '年齡',
  total: '合計',
};
export const UNIT_LABEL: Record<Unit, string> = { raw: '不換算', '7': '換成七版', '6': '換成六版' };
export const BODY_LABEL: Record<Body, string> = {
  coat: '外套',
  suit: '西裝',
  skirt: '裙子',
  hood: '帽兜',
};
