/** 不列入復原的狀態：目前的分頁、看著哪一顆、時間；還有這次開頁的引擎與駕駛。 */
import { createPreviewStore } from '@/core/storage';
import type { SkyEngine } from './engine';
import type { LabelKit } from './labels';
import { TOOL_ID } from './model';
import type { Pilot } from './pilot';

export const TABS = ['system', 'stars', 'bodies', 'look', 'screen', 'output'] as const;
export type TabId = (typeof TABS)[number];
export type OutputKind = 'view' | 'card' | 'text' | 'play';

interface View {
  tab: TabId;
  output: OutputKind;
  /** 看著誰；'all' 是整個恆星系 */
  at: string;
  /** 在「恆星」「天體」裡選到的 */
  star: string;
  body: string;
  spot: string;
  play: boolean;
  /** 一秒過幾天 */
  speed: number;
  auto: boolean;
  ground: boolean;
  /** 圖卡、設定文字：拿掉只有自己看得到的 */
  players: boolean;
}
const calm =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isCalm = calm;

export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'system',
  output: 'view',
  at: 'all',
  star: '',
  body: '',
  spot: '',
  play: !calm,
  speed: 1,
  auto: false,
  ground: false,
  players: false,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

export interface Ship {
  engine: SkyEngine;
  pilot: Pilot;
  labels: LabelKit;
  /** 有東西變了，下一格要重畫 */
  redraw(): void;
}
let ship: Ship | null = null;
export const getShip = (): Ship | null => ship;
export const setShip = (s: Ship | null): void => {
  ship = s;
};
/** 匯出時預覽先停住 */
export const lease = { busy: false };

/** 飛過去，設定欄也跟著選到它 */
export function visit(id: string, kind: 'star' | 'body' | 'all'): void {
  patchView({
    at: id,
    ground: false,
    ...(kind === 'star' ? { star: id } : kind === 'body' ? { body: id } : null),
  });
  ship?.pilot.go(id);
  ship?.redraw();
}
export function stand(lat?: number, lon?: number): void {
  if (!ship) return;
  ship.pilot.stand(lat, lon);
  patchView({ ground: !!ship.pilot.cam.ground });
  ship.redraw();
}
export function leave(): void {
  ship?.pilot.leave();
  patchView({ ground: false });
  ship?.redraw();
}
