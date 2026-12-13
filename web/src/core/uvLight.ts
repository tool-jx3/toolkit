/**
 * UV 燈（黑光）照下去的樣子（2026-12-13 從 handout-maker 的 `render/marks.ts` 的 `uvOverlay` 搬來共用；
 * 畫法不變，handout-maker 的輸出逐指令相同〔`handout-maker-paper-hash` 測試〕；雙時代地圖謎題的 UV 版地圖也用它）。
 * 整張（已經畫好的東西以內：`source-atop`，透明的地方照樣透明）蓋一層深紫、四周再暗一點；發光的東西由呼叫端之後再畫。
 */
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function paintUvDarkness(ctx: Ctx, w: number, h: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(16, 6, 40, 0.84)';
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.2,
    w / 2,
    h / 2,
    Math.hypot(w, h) / 2,
  );
  g.addColorStop(0, 'rgba(90, 40, 170, 0.12)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
