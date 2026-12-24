import type { Kit } from './kit';

/** 一個可以調的數字；開關是 0／1，選項是第幾個 */
export interface Param {
  label: string;
  v: number;
  /** 滑桿 */
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  /** 選項（沒有 min、max、opts 的是開關） */
  opts?: readonly string[];
}
export type Vals<K extends string = string> = Record<K, number>;
/** 按鍵：左右上下、a（跳、確定）、b（攻擊、第二個動作） */
export type Key = 'l' | 'r' | 'u' | 'd' | 'a' | 'b';
export interface Input {
  l: boolean;
  r: boolean;
  u: boolean;
  d: boolean;
  a: boolean;
  b: boolean;
  /** 這一步才按下去 */
  hit: (k: Key) => boolean;
  /** 指標在這一格的位置；不在上面是 null */
  at: { x: number; y: number } | null;
  /** 這一步點了一下 */
  click: boolean;
  /** 沒有人在玩，照安排好的輸入走 */
  auto: boolean;
  snd: (name: SoundName, level?: number) => void;
}
export type SoundName =
  | 'jump'
  | 'land'
  | 'swing'
  | 'hit'
  | 'heavy'
  | 'coin'
  | 'hurt'
  | 'tick'
  | 'no';
/** 上面一行的結果：字、好不好（null 不分） */
export type Say = readonly [text: string, good?: boolean | null];
export interface Sim<K extends string, S> {
  /** 一步固定 1/120 秒 */
  step: (s: S, dt: number, P: Vals<K>, I: Input, on: boolean) => void;
  draw: (c: CanvasRenderingContext2D, s: S, P: Vals<K>, on: boolean, w: number, h: number) => void;
  /** 這一格現在的結果 */
  say?: (s: S, P: Vals<K>, on: boolean) => Say;
  /** 沒有人在玩時按著哪些鍵（t 是從頭算的秒數） */
  bot?: (s: S, P: Vals<K>, t: number) => string;
}
export interface DemoInfo<K extends string> {
  id: string;
  name: string;
  /** 一句話 */
  tag: string;
  /** 兩格的名字：沒用、用了；只有一格時給一個 */
  lanes: readonly [string, string] | readonly [string];
  /** 看什麼、怎麼玩 */
  look: string;
  text: readonly string[];
  /** 什麼時候用、什麼時候不用 */
  use: string;
  /** 常見的錯 */
  trap: readonly string[];
  /** 玩家或自己會怎麼形容這個毛病（「找毛病」用） */
  signs: readonly string[];
  params: Record<K, Param>;
  /** 虛擬碼，帶入現在的數字 */
  code: (P: Vals<K>) => string;
  /** 給 AI 的指令：要做什麼 */
  ask: (P: Vals<K>) => string;
  /** 給 AI 的指令：怎麼確認做對了 */
  check: string;
  /** 觸控按鈕；空的就只能看 */
  keys?: readonly (readonly [Key, string])[];
  /** 可以點畫面 */
  tap?: string;
  /** 自動演一輪幾秒 */
  loop: number;
  /** 縮圖停在第幾秒 */
  still: number;
  /** 一格多高（寬固定 640） */
  h?: number;
  presets?: readonly { name: string; about: string; v: Partial<Vals<K>> }[];
}
export interface DemoDef<K extends string, S extends object> extends DemoInfo<K> {
  /** 都要自給自足（會用 toString() 放進匯出的 HTML），只能寫成箭頭函式 */
  init: (P: Vals<K>, on: boolean, U: Kit) => S;
  make: (U: Kit) => Sim<K, S>;
}
export interface Demo extends DemoInfo<string> {
  init: (P: Vals, on: boolean, U: Kit) => object;
  make: (U: Kit) => Sim<string, object>;
}
export const demo = <K extends string, S extends object>(d: DemoDef<K, S>): Demo =>
  d as unknown as Demo;
export interface Chapter {
  id: string;
  name: string;
  about: string;
  demos: readonly Demo[];
}
