/** 不列入復原的狀態：分頁、選了哪一隻哪一格、拿什麼筆、鏡頭；還有這次開頁的攝影棚。 */
import { createPreviewStore } from '@/core/storage';
import type { Darkroom } from './darkroom';
import type { PenId } from './marks';
import { TOOL_ID } from './model';

export type TabId = 'doll' | 'wear' | 'shoot' | 'photo' | 'output';
/** 更衣室的鏡頭 */
export interface Look {
  yaw: number;
  pitch: number;
  zoom: number;
}
export const HOME: Look = { yaw: 18, pitch: 6, zoom: 1 };
interface View {
  tab: TabId;
  doll: number;
  cut: number;
  look: Look;
  /** 拍照時拖曳：轉角度、移位置 */
  drag: 'turn' | 'move';
  /** 相片：拿筆畫、還是搬貼紙 */
  hand: 'pen' | 'pick';
  pen: PenId;
  ink: string;
  width: number;
  mark: string | null;
  /** 開拍的小戲正在演 */
  show: boolean;
  sound: boolean;
  surprise: boolean;
}
export const useView = createPreviewStore<View>(TOOL_ID, {
  tab: 'doll',
  doll: 0,
  cut: 0,
  look: HOME,
  drag: 'turn',
  hand: 'pick',
  pen: 'pen',
  ink: '#ff6f91',
  width: 14,
  mark: null,
  show: false,
  sound: true,
  surprise: false,
});
export const viewNow = () => useView.getState().data;
export const patchView = (v: Partial<View>) => useView.getState().patch(v);

let room: Darkroom | null = null;
export const getRoom = (): Darkroom | null => room;
export const setRoom = (r: Darkroom | null): void => {
  room = r;
};
/** 匯出中：預覽先不要畫，不然兩邊會搶攝影棚 */
export const lease = { busy: false };
