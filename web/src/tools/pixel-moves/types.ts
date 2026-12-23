/** 招式共用的型別（沒有執行時的內容：招式的函式會用 toString() 放進玩家的 HTML） */
import type { Core, RampId } from './core';

export type MoveId =
  | 'beam'
  | 'bolt'
  | 'decoy'
  | 'sunburst'
  | 'ward'
  | 'status'
  | 'tide'
  | 'ghost'
  | 'poison'
  | 'steel'
  | 'mind'
  | 'drain'
  | 'dig'
  | 'claw';
export interface Item {
  text: string;
  note: string;
}
/** 一個招式的內容。每個招式只用其中幾欄，哪幾欄見 rules.ts 的 FORMS */
export interface MoveData {
  /** 按鈕（或主角）的名字 */
  name: string;
  hue: string;
  items: Item[];
  /** 對哪一個用 */
  pick: number;
  a: string;
  b: string;
  c: string;
  from: number;
  to: number;
  amount: number;
  /** 訊息列依序說的話 */
  says: string[];
  /** 特效的顏色；auto 是招式原本的 */
  ramp: RampId | 'auto';
}
/** 玩家操作之後的狀態 */
export interface PlayState {
  pick: number;
  on: boolean[];
  typed: string;
  from: number;
  to: number;
  /** 同一個招式的另一種結局（解毒、天亮、答對…） */
  mode: string;
}
/** 玩家可以按的地方（座標同畫布，左上角是控制項區的 0,0） */
export interface Hot {
  id: string;
  label: string;
  role: 'button' | 'hold' | 'radio' | 'check' | 'text' | 'range';
  x: number;
  y: number;
  w: number;
  h: number;
  checked?: boolean;
  value?: number;
}
export interface Plan {
  /** 演完要幾毫秒 */
  ms: number;
  says: readonly (readonly [number, string])[];
  /** 什麼時候響哪個聲音 */
  cues: readonly (readonly [number, string, number?])[];
  /** e 是開始之後幾毫秒（還沒開始是 -1，演完會繼續增加）；T 是一直走的秒數 */
  draw: (e: number, T: number) => void;
  /** 要按住這麼久（毫秒）才會放出去 */
  hold?: number;
}
export interface Move {
  start: () => PlayState;
  plan: (s: PlayState) => Plan;
  hots: (s: PlayState, e: number, ms: number) => Hot[];
  /** 按下（或打完字、拉動）之後；null 是沒有反應 */
  act: (
    id: string,
    s: PlayState,
    e: number,
    ms: number,
    value?: string,
  ) => { s: PlayState; play: boolean } | null;
}
export type MoveMaker = (K: Core, d: MoveData) => Move;
