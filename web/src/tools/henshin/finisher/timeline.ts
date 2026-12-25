/** 必殺技的流程（純計算）：每一段從整段的幾分之幾開始、現在的強度 */
export const PHASE = { open: 0, charge: 0.2, fire: 0.46, name: 0.56, fade: 0.9, end: 1 } as const;
export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const span = (u: number, a: number, b: number): number => clamp01((u - a) / (b - a));
export const easeOut = (v: number): number => 1 - (1 - clamp01(v)) ** 3;
export const easeInOut = (v: number): number => {
  const x = clamp01(v);
  return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
};
/** 魔法陣第 i 個展開了多少 */
export const opened = (u: number, i: number): number =>
  easeOut(span(u, PHASE.open + 0.02 + i * 0.05, PHASE.open + 0.16 + i * 0.05));
/** 集氣：0～1，發射的瞬間歸零 */
export const charged = (u: number): number =>
  u >= PHASE.fire ? 0 : easeInOut(span(u, PHASE.charge - 0.04, PHASE.fire));
/** 發射的強度：很快衝到 1，撐住，最後收掉 */
export const fired = (u: number): number =>
  easeOut(span(u, PHASE.fire, PHASE.fire + 0.05)) * (1 - easeInOut(span(u, 0.8, PHASE.fade)));
/** 閃白 */
export const flashAt = (u: number): number => {
  const x = u - PHASE.fire;
  return x < 0 ? clamp01(1 + x / 0.02) ** 2 : Math.exp(-x * 24);
};
/** 震動的幅度（0～1） */
export const shakeAt = (u: number): number =>
  fired(u) * (0.35 + 0.65 * Math.exp(-(u - PHASE.fire) * 9));
/** 整個畫面最後淡出 */
export const fadeAt = (u: number): number =>
  1 - easeInOut(span(u, PHASE.fade + 0.02, PHASE.end - 0.005));
