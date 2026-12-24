/** 不列入復原的狀態：看哪個角度、放多大、擺什麼姿勢 */
import { create } from 'zustand';
import type { Pierce } from './pierce';

export interface Found {
  pose: string;
  pierce: Pierce;
  /** 要畫洋紅點的位置 */
  marks: Float32Array;
  /** 從哪個角度看得到 */
  yaw: number;
}
interface Live {
  yaw: number;
  pitch: number;
  /** 放大幾倍、往哪裡移（身高的比例） */
  zoom: number;
  x: number;
  y: number;
  pose: string;
  /** 每個姿勢穿出來的點 */
  found: Found[] | null;
  /** 選到的視圖 */
  picked: string | null;
}
export const HOME = { yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0 };
export const useLive = create<Live>(() => ({ ...HOME, pose: '', found: null, picked: null }));
export const live = () => useLive.getState();
export const patch = (v: Partial<Live>) => useLive.setState(v);
export const marksOf = (s: Live): Float32Array | null =>
  s.found?.find((f) => f.pose === s.pose)?.marks ?? null;
