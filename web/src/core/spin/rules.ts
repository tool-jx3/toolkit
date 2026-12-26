/**
 * 轉圈的規則與畫一格（規格 3.1）：編輯器的檢視器、動圖、匯出的網頁共用。
 * `spinRules`、`paintSpin` 匯出時用 `toString()` 放進網頁，裡面**不可以**用到函式外面的東西。
 */
export interface SpinRange {
  /** 幾張圖 */
  count: number;
  /** 第一張、最後一張的角度；0 是正面，臉往畫面右邊轉是正的 */
  lo: number;
  hi: number;
  /** 轉得完一圈：最後一張接回第一張（這時 hi＝lo＋360，沒有這一張） */
  loop: boolean;
}
export interface SpinSpot {
  /** 用哪兩張、第二張占多少 0～1 */
  a: number;
  b: number;
  t: number;
}
/** 放大幾倍、左上角在哪裡（畫面的 px） */
export interface SpinView {
  z: number;
  x: number;
  y: number;
}
export function spinRules(o: SpinRange) {
  const span = o.hi - o.lo;
  const steps = o.loop ? o.count : Math.max(1, o.count - 1);
  const names = [
    [0, '正面'],
    [45, '朝右前'],
    [90, '朝右'],
    [135, '朝右後'],
    [180, '背面'],
    [225, '朝左後'],
    [270, '朝左'],
    [315, '朝左前'],
  ] as const;
  const round = (a: number) => ((a % 360) + 360) % 360;
  /** 收進可以轉的範圍 */
  const keep = (a: number): number =>
    o.loop ? ((((a - o.lo) % 360) + 360) % 360) + o.lo : Math.min(o.hi, Math.max(o.lo, a));
  const at = (angle: number, fade: boolean): SpinSpot => {
    const f = ((keep(angle) - o.lo) / span) * steps;
    const i = Math.floor(f + 1e-6);
    const t = Math.max(0, f - i);
    const last = o.count - 1;
    const a = o.loop ? i % o.count : Math.min(last, i);
    const b = o.loop ? (i + 1) % o.count : Math.min(last, i + 1);
    if (!fade) return { a: t < 0.5 ? a : b, b: t < 0.5 ? a : b, t: 0 };
    return { a, b, t };
  };
  /** 自動轉的第幾輪（0～1 是一圈，或左右擺一次）在哪個角度 */
  const auto = (phase: number): number =>
    o.loop
      ? keep(o.lo + 360 * phase)
      : (o.lo + o.hi) / 2 + (span / 2) * Math.sin(phase * Math.PI * 2);
  /** 這個角度是第幾輪：手動轉到一半，自動轉從那裡接下去 */
  const phaseOf = (angle: number, back = false): number => {
    if (o.loop) return (keep(angle) - o.lo) / 360;
    const u = Math.min(1, Math.max(-1, (keep(angle) - (o.lo + o.hi) / 2) / (span / 2 || 1)));
    const p = Math.asin(u) / (Math.PI * 2);
    return back ? 0.5 - p : p;
  };
  /** 朝哪裡（最近的八個方向） */
  const name = (angle: number): string => names[Math.round(round(angle) / 45) % 8]![1];
  /** 最短要轉幾度 */
  const toward = (from: number, to: number): number => {
    if (!o.loop) return keep(to) - from;
    const d = round(to - from);
    return d > 180 ? d - 360 : d;
  };
  /** 轉得到的方向 */
  const jumps = names
    .map(([a, label]) => ({ angle: o.loop || a <= 180 ? a : a - 360, label }))
    .filter((j) => o.loop || (j.angle >= o.lo - 0.5 && j.angle <= o.hi + 0.5))
    .sort((a, b) => (o.loop ? 0 : a.angle - b.angle));
  /** 取景：畫面放大幾倍、往哪裡移（px）。角色的半身、臉在它自己的框的上面那一截 */
  const view = (shot: string, w: number, h: number, box: SpinBox): SpinView => {
    const k = shot === 'face' ? 0.23 : shot === 'half' ? 0.52 : 0;
    if (!k) return { z: 1, x: 0, y: 0 };
    const z = Math.min(4, Math.max(1, (h * 0.86) / (box.h * k)));
    const mid = box.y + (box.h * k) / 2;
    return hold({ z, x: w / 2 - (box.x + box.w / 2) * z, y: h / 2 - mid * z }, w, h);
  };
  /** 放大之後畫面不可以露出外面 */
  const hold = (v: SpinView, w: number, h: number): SpinView => {
    const z = Math.min(5, Math.max(1, v.z));
    return {
      z,
      x: Math.min(0, Math.max(w - w * z, v.x)),
      y: Math.min(0, Math.max(h - h * z, v.y)),
    };
  };
  return { at, auto, phaseOf, name, toward, keep, jumps, round, view, hold };
}

/** 角色在畫面裡的位置（px） */
export interface SpinBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface SpinLook {
  /** 底色；空的＝透明 */
  back: string;
  /** 腳下的影子：半徑（px），0＝沒有 */
  shadow: number;
}
/** 畫一格。先把 g 清空；t 是第二張占多少 */
export function paintSpin(
  g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  w: number,
  h: number,
  box: SpinBox,
  a: CanvasImageSource | null,
  b: CanvasImageSource | null,
  t: number,
  look: SpinLook,
): void {
  g.save();
  g.imageSmoothingQuality = 'high';
  if (a) {
    /* 兩張各乘上比例再相加，才不會在中間變透明 */
    const mix = b && b !== a ? t : 0;
    g.globalAlpha = 1 - mix;
    g.drawImage(a, box.x, box.y, box.w, box.h);
    if (b && mix > 0) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = mix;
      g.drawImage(b, box.x, box.y, box.w, box.h);
    }
    g.globalAlpha = 1;
  }
  g.globalCompositeOperation = 'destination-over';
  if (a && look.shadow > 0) {
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h - look.shadow * 0.06;
    g.save();
    g.translate(cx, cy);
    g.scale(1, 0.2);
    const s = g.createRadialGradient(0, 0, 0, 0, 0, look.shadow);
    s.addColorStop(0, 'rgba(20,24,40,.42)');
    s.addColorStop(0.55, 'rgba(20,24,40,.24)');
    s.addColorStop(1, 'rgba(20,24,40,0)');
    g.fillStyle = s;
    g.beginPath();
    g.arc(0, 0, look.shadow, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  if (look.back) {
    g.fillStyle = look.back;
    g.fillRect(0, 0, w, h);
  }
  g.restore();
}
