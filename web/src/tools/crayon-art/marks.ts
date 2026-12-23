/**
 * 蠟筆插圖的畫法單位（純資料）：一個東西是一串 Mark，`paint.ts` 把它畫成「蠟筆線＋水彩」。
 * 路徑只用絕對座標的 M、L、C、Q、Z（`smooth`、`ell` 產生的也是）。
 */
import { mix, num, type Pt, smooth } from '@/core/vector/kit';

/** 沒有指定顏色時用整張圖的線色 */
export const LINE = 'line';

export type Mark =
  /** 塗色的一塊：白底、水彩、下緣的陰影、左上的留白，最後描蠟筆線 */
  | {
      t: 'area';
      d: string;
      fill: string;
      /** 線的顏色；null＝不描線 */
      line?: string | null;
      /** 線的粗細（整張圖的筆的倍數） */
      w?: number;
      /** 下緣陰影 0～1 */
      shade?: number;
      /** 畫在這塊裡面、超出就看不到（花紋、衣褶） */
      inside?: readonly Mark[];
      /** 陰影照這個顏色算（下半身是衣服時） */
      tone?: string;
      /** 不留白（深色、小東西） */
      flat?: boolean;
    }
  /** 蠟筆線 */
  | {
      t: 'line';
      d: string;
      color?: string;
      w?: number;
      /** 沒有封閉的外框（耳朵、瀏海）：也分受光與背光的一側 */
      rim?: boolean;
    }
  /** 沒有線的一塊顏色；soft＝邊緣暈開幾單位 */
  | { t: 'patch'; d: string; fill: string; alpha?: number; soft?: number }
  /** 腮紅：來回塗的一團 */
  | { t: 'blush'; x: number; y: number; r: number; fill: string }
  | {
      t: 'group';
      items: readonly Mark[];
      x?: number;
      y?: number;
      rotate?: number;
      scale?: number;
      mirror?: boolean;
    };

type Extra<T extends Mark['t']> = Partial<Omit<Extract<Mark, { t: T }>, 't'>>;
export const area = (d: string, fill: string, p: Extra<'area'> = {}): Mark => ({
  t: 'area',
  d,
  fill,
  ...p,
});
export const line = (d: string, w = 1, color?: string): Mark => ({ t: 'line', d, w, color });
export const patch = (d: string, fill: string, p: Extra<'patch'> = {}): Mark => ({
  t: 'patch',
  d,
  fill,
  ...p,
});
export const group = (items: readonly Mark[], p: Extra<'group'> = {}): Mark => ({
  t: 'group',
  items,
  ...p,
});
export const at = (x: number, y: number, items: readonly Mark[], p: Extra<'group'> = {}): Mark =>
  group(items, { x, y, ...p });
/** 右邊畫一份、左邊相反的一份 */
export const both = (items: readonly Mark[]): Mark[] => [
  group(items, { mirror: true }),
  group(items),
];

/** 底邊接在別的東西上、那一邊不描線的一塊（耳朵、角）；d 是沒有封閉的外框 */
export const flap = (d: string, fill: string, inside: readonly Mark[] = [], w = 1): Mark[] => [
  area(`${d}Z`, fill, { line: null, shade: 0, inside }),
  { t: 'line', d, w, rim: true },
];

/** 橢圓（四段三次貝茲） */
export const ell = (x: number, y: number, rx: number, ry = rx): string => {
  const k = 0.5523;
  const p = (a: number, b: number) => `${num(x + a * rx)} ${num(y + b * ry)}`;
  return `M${p(0, -1)}C${p(k, -1)} ${p(1, -k)} ${p(1, 0)}C${p(1, k)} ${p(k, 1)} ${p(0, 1)}C${p(-k, 1)} ${p(-1, k)} ${p(-1, 0)}C${p(-1, -k)} ${p(-k, -1)} ${p(0, -1)}Z`;
};
/** 左右對稱的封閉曲線：只給右半邊，由上往下（頭尾的 x 是 0 時不重複） */
export const sym = (right: readonly Pt[]): string =>
  smooth(
    [
      ...right,
      ...[...right]
        .reverse()
        .filter(([x]) => x !== 0)
        .map(([x, y]) => [-x, y] as const),
    ],
    true,
  );
export const blob = (pts: readonly Pt[]): string => smooth(pts, true);
export const curve = (pts: readonly Pt[]): string => smooth(pts, false);
/** 圓角的長方形 */
export const box = (x: number, y: number, w: number, h: number, r = 8): string => {
  const [a, b, q] = [x + w, y + h, Math.min(r, w / 2, h / 2)];
  const p = (...v: number[]) => v.map(num).join(' ');
  return `M${p(x + q, y)}L${p(a - q, y)}Q${p(a, y, a, y + q)}L${p(a, b - q)}Q${p(a, b, a - q, b)}L${p(x + q, b)}Q${p(x, b, x, b - q)}L${p(x, y + q)}Q${p(x, y, x + q, y)}Z`;
};
export const poly = (pts: readonly Pt[], closed = true): string =>
  `M${pts.map(([x, y]) => `${num(x)} ${num(y)}`).join('L')}${closed ? 'Z' : ''}`;
/** 星星、花這類一圈一圈的：n 個尖、外圈 r、內圈 r × inner */
export const starPts = (r: number, n = 5, inner = 0.5, x = 0, y = 0, turn = -90): Pt[] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = ((turn + (i * 180) / n) * Math.PI) / 180;
    const q = i % 2 ? r * inner : r;
    return [x + Math.cos(a) * q, y + Math.sin(a) * q] as const;
  });
export const heart = (r: number, x = 0, y = 0): string => {
  const p = (a: number, b: number) => `${num(x + a * r)} ${num(y + b * r)}`;
  return `M${p(0, 0.92)}C${p(-0.5, 0.6)} ${p(-1.05, 0.2)} ${p(-1.05, -0.3)}C${p(-1.05, -0.92)} ${p(-0.25, -1)} ${p(0, -0.42)}C${p(0.25, -1)} ${p(1.05, -0.92)} ${p(1.05, -0.3)}C${p(1.05, 0.2)} ${p(0.5, 0.6)} ${p(0, 0.92)}Z`;
};

export const WHITE = '#fffaf2';
export const dark = (c: string, t = 0.25): string => mix(c, '#5a2a22', t);
export const pale = (c: string, t = 0.5): string => mix(c, '#fffaf2', t);
export { mix, type Pt };
