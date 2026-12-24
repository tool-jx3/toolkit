/** 用語的資料。文字全部自己寫（原站未授權，沒有沿用任何一句）。 */
export const CATS = [
  { id: 'basics', name: '基本構造' },
  { id: 'scene', name: '擺放與場景' },
  { id: 'edit', name: '編輯網格' },
  { id: 'generate', name: '長出形狀' },
  { id: 'deform', name: '細分與變形' },
  { id: 'sculpt', name: '雕刻與布線' },
  { id: 'surface', name: '材質與貼圖' },
  { id: 'light', name: '燈光與鏡頭' },
  { id: 'shader', name: '著色器' },
  { id: 'rig', name: '骨架與動作' },
  { id: 'optimize', name: '減量與輸出' },
  { id: 'print', name: '3D 列印' },
] as const;
export type CatId = (typeof CATS)[number]['id'];

/** 可以調的數值：示範跟著變，指令裡的數字也跟著變 */
export interface Knob {
  id: string;
  name: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
}
export interface Term {
  id: string;
  cat: CatId;
  zh: string;
  en: string;
  /** 別的叫法（搜尋用，也列在說明裡） */
  alias: readonly string[];
  /** 一句話說明 */
  line: string;
  /** 什麼時候用 */
  why: string;
  /** 指令的四個部分；num 裡的 {id} 換成調好的數值 */
  on: string;
  how: string;
  num: string;
  done: string;
  /** 說得太含糊的例子，和會發生的事 */
  vague: string;
  result: string;
  /** 常見的錯 */
  trap: string;
  /** Blender、Maya、three.js 各叫什麼 */
  apps: readonly [string, string, string];
  near: readonly string[];
  knobs?: readonly Knob[];
  /** 測驗用：不講出名字的白話需求 */
  want: string;
}
export const knob = (
  id: string,
  name: string,
  value: number,
  min: number,
  max: number,
  step = 1,
  unit?: string,
): Knob => ({ id, name, value, min, max, step, unit });
