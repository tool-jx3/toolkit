/**
 * 把一段出框藏到外框後面（token-workshop b922955 的 Hide a side；規格 F99）：
 * 一段弧（方向、寬 20～300°）上、離中心 r0 以外的出框淡掉，看起來像藏在外框後面；不改遮罩（每個棋子的設定，可以復原）。
 * 數值參考原作（MIT；05f-hide.js），程式照本站的結構改寫。座標是 R 為單位、外框中心為原點（x 往右、y 往下；角度 0° 右、90° 下）。
 *
 * - r0＝外框寬的內緣＋深 ×外框寬（深 0＝整個藏到外框後面，越大越蓋得到外框）；
 * - 往內 0.016 R、弧的兩端 0.06 R（弧長，半徑小於 0.3 R 時以 0.3 R 算）慢慢淡進來（smoothstep），不會有鋸齒。
 */
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export interface HideSide {
  /** 弧的中心方向（度，−180～180；0 右、90 下、180 左、−90 上） */
  angle: number;
  /** 弧的寬（度，20～300） */
  width: number;
  /** 蓋住外框的深（%，0～100） */
  depth: number;
}

export const HIDE_RANGES = {
  width: { min: 20, max: 300, step: 5 },
  depth: { min: 0, max: 100, step: 1 },
} as const;

export type HideSideName = 'bottom' | 'left' | 'right' | 'top';

/** 四個方向的角度 */
export const SIDE_ANGLES: Record<HideSideName, number> = {
  bottom: 90,
  left: 180,
  right: 0,
  top: -90,
};

export const DEFAULT_HIDE: Readonly<HideSide> = Object.freeze({ angle: 90, width: 120, depth: 0 });

/** 角度換算到 (−180, 180] */
export function wrapAngle(a: number): number {
  const r = (((a % 360) + 540) % 360) - 180;
  return r === -180 ? 180 : r;
}

/** 目前的方向是哪一邊（差 1° 以內；都不是時 null＝自訂角度） */
export function sideOf(h: HideSide): HideSideName | null {
  for (const k of Object.keys(SIDE_ANGLES) as HideSideName[])
    if (Math.abs(wrapAngle(h.angle - SIDE_ANGLES[k])) < 1) return k;
  return null;
}

/** 讀檔時的整理：不是物件、數字不對時 null（＝沒有藏） */
export function normalizeHide(raw: unknown): HideSide | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const d = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
  const angle = num(d.angle);
  const width = num(d.width);
  const depth = num(d.depth);
  if (angle === undefined || width === undefined) return null;
  const r2 = (v: number) => Math.round(v * 100) / 100;
  return {
    angle: r2(wrapAngle(angle)),
    width: r2(clamp(width, HIDE_RANGES.width.min, HIDE_RANGES.width.max)),
    depth: r2(clamp(depth ?? 0, HIDE_RANGES.depth.min, HIDE_RANGES.depth.max)),
  };
}

/** 外框寬佔外半徑的比例（自訂外框用開口半徑） */
export function bandFraction(look: { frame: string; width: number; customInner: number }): number {
  return look.frame === 'custom' ? 1 - look.customInner / 100 : look.width / 100;
}

/** 開始藏的半徑（R 為單位） */
export const hideStart = (h: HideSide, band: number): number => 1 - band + (h.depth / 100) * band;

const RADIAL_FADE = 0.016;
const END_FADE = 0.06;

/** (X, Y)（R 為單位）的出框留下多少（1＝照樣畫、0＝藏起來） */
export function visibleAt(h: HideSide, band: number, X: number, Y: number): number {
  const r = Math.hypot(X, Y);
  const r0 = hideStart(h, band);
  if (r < r0 - RADIAL_FADE) return 1;
  const off = wrapAngle((Math.atan2(Y, X) * 180) / Math.PI - h.angle);
  const along = clamp(
    (((h.width / 2 - Math.abs(off)) * Math.PI) / 180) * (Math.max(r, 0.3) / END_FADE),
    0,
    1,
  );
  const inward = clamp((r - (r0 - RADIAL_FADE)) / RADIAL_FADE, 0, 1);
  const t = along * inward;
  return 1 - t * t * (3 - 2 * t);
}

/** 出框的邊界點算不算藏起來（自動邊距、畫布貼合、超出畫布時略過；同原作：留下不到一半） */
export const isHidden = (h: HideSide, band: number, X: number, Y: number): boolean =>
  visibleAt(h, band, X, Y) < 0.5;

/** 外框上的兩個把手（弧的兩端，在外緣上）：方向（度） */
export function handleAngles(h: HideSide): { start: number; end: number } {
  return { start: h.angle - h.width / 2, end: h.angle + h.width / 2 };
}

/**
 * 拖一個把手到 pointer 的方向（度）：另一端不動，寬夾在 20～300°；回傳新的方向與寬（寬取整數）。
 */
export function dragHandle(h: HideSide, which: 'start' | 'end', pointer: number): HideSide {
  const ends = handleAngles(h);
  let s = which === 'start' ? pointer : ends.start;
  let e = which === 'end' ? pointer : ends.end;
  let w = (((e - s) % 360) + 360) % 360;
  w = clamp(w, HIDE_RANGES.width.min, HIDE_RANGES.width.max);
  if (which === 'start') s = e - w;
  else e = s + w;
  const width = Math.round(w);
  return { ...h, width, angle: Math.round(wrapAngle(s + w / 2) * 100) / 100 };
}

/**
 * N × N 的棋子上每個像素的「留下多少」（0～255；R、中心 c 是棋子的 px），畫出框時以 destination-in 疊上去。
 * 開始藏的半徑以內都是 255（只算外面那一圈）。
 */
export function visibleMap(
  h: HideSide,
  band: number,
  N: number,
  c: number,
  R: number,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(N * N).fill(255);
  const inner = Math.max(0, (hideStart(h, band) - RADIAL_FADE) * R - 1);
  const inner2 = inner * inner;
  for (let y = 0; y < N; y++) {
    const dy = y + 0.5 - c;
    for (let x = 0; x < N; x++) {
      const dx = x + 0.5 - c;
      if (dx * dx + dy * dy < inner2) continue;
      const a = visibleAt(h, band, dx / R, dy / R);
      if (a < 1) out[y * N + x] = Math.round(a * 255);
    }
  }
  return out;
}
