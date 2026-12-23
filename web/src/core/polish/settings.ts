/**
 * 後製質感的設定：整個畫面畫好之後再疊的光、顏色、鏡頭與底片感。純資料，Node 也能跑。
 * 「沒有後製」是文件裡沒有這個欄位（undefined），所以舊的存檔不會變。
 */

/** 0～100 的項目：0＝沒有 */
export const POLISH_AMOUNTS = [
  'dark',
  'tone',
  'lamp',
  'glow',
  'glowSize',
  'cutoff',
  'rays',
  'streak',
  'haze',
  'leak',
  'dust',
  'ripple',
  'shift',
  'focus',
  'vignette',
  'grain',
] as const;
export type PolishAmount = (typeof POLISH_AMOUNTS)[number];
export const POLISH_COLORS = ['shade', 'light', 'hazeA', 'hazeB'] as const;
export type PolishColor = (typeof POLISH_COLORS)[number];

export type Polish = Record<PolishAmount, number> &
  Record<PolishColor, string> & {
    /** 從哪個範本開始（自己調過也留著，只用來標示） */
    preset: string;
    /** 整體強度（%） */
    amount: number;
    /** 光源的位置（畫面寬、高的 %） */
    x: number;
    y: number;
    /** −50～50 */
    contrast: number;
    /** −100～100 */
    saturation: number;
  };

export const plainPolish = (): Polish => ({
  preset: '',
  amount: 100,
  x: 50,
  y: 30,
  contrast: 0,
  saturation: 0,
  shade: '#1a2a5e',
  light: '#ffe9c4',
  hazeA: '#3a6cff',
  hazeB: '#d650c8',
  dark: 0,
  tone: 0,
  lamp: 0,
  glow: 0,
  glowSize: 50,
  cutoff: 60,
  rays: 0,
  streak: 0,
  haze: 0,
  leak: 0,
  dust: 0,
  ripple: 0,
  shift: 0,
  focus: 0,
  vignette: 0,
  grain: 0,
});

const HEX = /^#[0-9a-f]{6}$/i;
const within = (v: unknown, fallback: number, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.min(max, Math.max(min, Math.round(v)))
    : fallback;

/** 讀回的資料：看不懂或沒有就是「沒有後製」 */
export function normalizePolish(raw: unknown): Polish | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const o = raw as Record<string, unknown>;
  const f = plainPolish();
  const out: Polish = {
    ...f,
    preset: typeof o.preset === 'string' ? o.preset.slice(0, 24) : '',
    amount: within(o.amount, f.amount, 0, 150),
    x: within(o.x, f.x, -20, 120),
    y: within(o.y, f.y, -20, 120),
    contrast: within(o.contrast, f.contrast, -50, 50),
    saturation: within(o.saturation, f.saturation, -100, 100),
  };
  for (const k of POLISH_AMOUNTS) out[k] = within(o[k], f[k], 0, 100);
  for (const k of POLISH_COLORS) {
    const v = o[k];
    if (typeof v === 'string' && HEX.test(v)) out[k] = v.toLowerCase();
  }
  return out;
}

/** 有沒有真的會改到畫面的項目 */
export const polishShows = (p: Polish | undefined): p is Polish =>
  !!p &&
  p.amount > 0 &&
  (p.contrast !== 0 ||
    p.saturation !== 0 ||
    POLISH_AMOUNTS.some((k) => k !== 'glowSize' && k !== 'cutoff' && p[k] > 0));

/** 每個時間點的畫面都一樣（停住的圖不用逐格算） */
export const polishMoves = (p: Polish): boolean =>
  p.haze > 0 || p.leak > 0 || p.dust > 0 || p.ripple > 0 || p.grain > 0 || p.rays > 0;

export interface Polished {
  polish?: Polish;
}
/** 包住 `createDocTool` 的參數：文件多一個選填的 `polish`，存檔、復原、專案檔都跟著有 */
export function withPolish<T extends object>(spec: {
  id: string;
  version?: number;
  initial: () => T;
  normalize: (raw: unknown) => T;
}): {
  id: string;
  version?: number;
  initial: () => T & Polished;
  normalize: (raw: unknown) => T & Polished;
} {
  return {
    ...spec,
    normalize: (raw) => {
      const doc = spec.normalize(raw);
      const polish = normalizePolish((raw as Polished | null | undefined)?.polish);
      return polish ? { ...doc, polish } : doc;
    },
  };
}
