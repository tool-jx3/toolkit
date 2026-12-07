/**
 * QR 碼讀得出來嗎（規格 F37、3.10）：預覽在 QR 碼的設定、大小、匯出倍率改了之後，用匯出時的倍率另外畫一張 QR 碼讀一次
 * （core/qr 的 renderQrEmbed＋checkQrEmbed），結果放在這裡給「QR 碼」區塊與預覽的提醒用。
 */
import { create } from 'zustand';
import { buildQrEmbed, checkQrEmbed, renderQrEmbed } from '@/core/qr';
import type { QrEmbedCheckState } from '@/ui';
import { type Handout, qrBox } from './model';
import { qrPixelBox } from './render';

export const useQrCheck = create<{ check: QrEmbedCheckState | null }>(() => ({ check: null }));

/** 檢查一次（沒有打開 QR 碼時 null） */
export function checkHandoutQr(
  h: Handout,
  scale: number,
  icon: (CanvasImageSource & { width: number; height: number }) | null,
): QrEmbedCheckState | null {
  const box = qrBox(h);
  if (!box || !h.qr) return null;
  /* 和匯出同一個邊長（1.5 倍時四捨五入到整數像素，render/index.ts 的 qrPixelBox） */
  const px = qrPixelBox(box, scale).size;
  const build = buildQrEmbed(h.qr, px, h.qr.icon ? (icon ?? h.qr.icon) : null);
  if (!build.ok) return { state: 'error', error: build.error };
  const r = renderQrEmbed(h.qr, px, icon);
  if (!r) return { state: 'error', error: 'too-small' };
  return { state: 'done', verdict: checkQrEmbed(r, h.qr.data) };
}
