/**
 * QR 碼讀得出來嗎（規格 F67、3.9）：預覽在 QR 碼的設定改了之後，以手機畫面 PNG 的大小（1080 寬）另外畫一張讀一次
 * （core/qr 的 renderQrEmbed＋checkQrEmbed），結果給「QR 碼」區塊與預覽的提醒用。
 */
import { create } from 'zustand';
import { buildQrEmbed, checkQrEmbed, renderQrEmbed } from '@/core/qr';
import type { QrEmbedCheckState } from '@/ui';
import { type LockScreenState, lockQrBox, SCREEN_OUT, SCREEN_W } from './model';

export const useQrCheck = create<{ check: QrEmbedCheckState | null }>(() => ({ check: null }));

/** 檢查一次（沒有打開 QR 碼時 null） */
export function checkLockQr(
  s: Pick<LockScreenState, 'qr'>,
  icon: (CanvasImageSource & { width: number; height: number }) | null,
): QrEmbedCheckState | null {
  const box = lockQrBox(s);
  if (!box || !s.qr) return null;
  const px = (box.size * SCREEN_OUT.width) / SCREEN_W;
  const build = buildQrEmbed(s.qr, px, s.qr.icon ? (icon ?? s.qr.icon) : null);
  if (!build.ok) return { state: 'error', error: build.error };
  const r = renderQrEmbed(s.qr, px, icon);
  if (!r) return { state: 'error', error: 'too-small' };
  return { state: 'done', verdict: checkQrEmbed(r, s.qr.data) };
}
