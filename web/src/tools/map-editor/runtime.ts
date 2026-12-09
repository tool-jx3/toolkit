/**
 * 編輯中的引擎與存檔（同一時間只有一張地圖開著）。快捷鍵、面板從這裡拿；React 元件用 useRuntime() 在換地圖時重畫。
 */
import { create } from 'zustand';
import type { MapEngine } from './engine/engine';
import type { MapSession } from './session';

interface Runtime {
  engine: MapEngine | null;
  session: MapSession | null;
}

export const useRuntime = create<Runtime>(() => ({ engine: null, session: null }));

export function getEngine(): MapEngine | null {
  return useRuntime.getState().engine;
}

export function getSession(): MapSession | null {
  return useRuntime.getState().session;
}

export function setRuntime(patch: Partial<Runtime>): void {
  useRuntime.setState(patch);
}

/* ---------- 隨機產生的地圖第一次開啟時：檢視縮放到整張地圖（F206） ---------- */

const pendingFit = new Map<string, { w: number; h: number }>();

export function setPendingFit(id: string, size: { w: number; h: number }): void {
  pendingFit.set(id, size);
}

/* ---------- 一覽的「從地圖圖片」：建立後第一次開啟時放進對齊好的圖（F215） ---------- */

export interface PendingImage {
  dataUrl: string;
  cellPx: number;
  place: { x: number; y: number };
  cols: number;
  rows: number;
}

const pendingImage = new Map<string, PendingImage>();

export function setPendingImage(id: string, img: PendingImage): void {
  pendingImage.set(id, img);
}

/** 取出（只用一次） */
export function takePendingImage(id: string): PendingImage | null {
  const v = pendingImage.get(id) ?? null;
  pendingImage.delete(id);
  return v;
}

/** 取出（只用一次） */
export function takePendingFit(id: string): { w: number; h: number } | null {
  const v = pendingFit.get(id) ?? null;
  pendingFit.delete(id);
  return v;
}
