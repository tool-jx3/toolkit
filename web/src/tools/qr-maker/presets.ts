/**
 * 外觀預設（本站設計）：跑團常用的幾種氣氛。只換外觀（整體形狀、點、角、背景），
 * 內容、大小、QR code 設定與中間的圖不動。每一組的點與背景都是深色點、淺色底，對比 4.5:1 以上。
 */
import { QR_LOOKS, type QrLook, type QrLookPreset } from '@/core/qr';
import { sameData } from '@/core/storage';
import type { DocState } from './model';

export type LookPatch = QrLook;
export type LookPreset = QrLookPreset;

/** 外觀預設的資料在 core/qr（QR_LOOKS，2026-12-06 搬過去；造型 QR 碼的工具也用同一份） */
export const LOOK_PRESETS: readonly LookPreset[] = QR_LOOKS;

export function applyLook(d: DocState, look: LookPatch): void {
  const copy = structuredClone(look);
  d.shape = copy.shape;
  d.dots = { ...copy.dots, roundSize: d.dots.roundSize };
  d.cornerSquare = copy.cornerSquare;
  d.cornerDot = copy.cornerDot;
  d.background = copy.background;
}

/** 目前的外觀和哪一組預設相同（點的大小取整數不算） */
export function activeLook(d: DocState): string | null {
  const cur = { ...pickLook(d), dots: { ...d.dots, roundSize: true } };
  for (const p of LOOK_PRESETS)
    if (sameData({ ...p.look, dots: { ...p.look.dots, roundSize: true } }, cur)) return p.id;
  return null;
}

export function pickLook(d: DocState): LookPatch {
  return {
    shape: d.shape,
    dots: d.dots,
    cornerSquare: d.cornerSquare,
    cornerDot: d.cornerDot,
    background: d.background,
  };
}
