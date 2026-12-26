/**
 * 圖騰的上墨規則：一張圖是由後到前的一疊平塗形狀，最後切成互不重疊的色塊。
 * - 深色與副色的形狀外面留一圈縫（底色），和後面的東西分開。
 * - 紙色的形狀（臉、淺色頭髮）外面描一圈一樣粗的深色線；後面也是深色時，線會自己融進去。
 * 只有四種顏色、沒有半透明，所以透明底、SVG、割字機都能用。純計算，Node 也能跑。
 */
import { cut, joined, type Loops, offset } from '@/core/path/clip';

export type Tone = 'ink' | 'a' | 'b' | 'paper';
export const TONES: readonly Tone[] = ['paper', 'a', 'b', 'ink'];
export interface Piece {
  s: Loops;
  t: Tone;
  /** 紙色的形狀不描線（刻在深色上的紋路） */
  bare?: boolean;
  /** 外面不留縫（和後面的東西接在一起） */
  flush?: boolean;
}
export interface Pen {
  /** 線的粗細 */
  line: number;
  /** 縫的寬度 */
  gap: number;
}
export interface Inked {
  tones: Record<Tone, Loops>;
  /** 整個圖騰蓋到的地方（含縫與線） */
  cover: Loops;
}

/** 比這還細的碎片拿掉 */
const DUST = 1.6;
const swept = (a: Loops): Loops => offset(offset(joined(a), -DUST, 'round'), DUST, 'round');

/** 一圈的面積：外圈與洞的正負號相反 */
export function areaOf(ring: Loops[number]): number {
  let sum = 0;
  let [px, py] = ring[ring.length - 1] ?? [0, 0];
  for (const [x, y] of ring) {
    sum += px * y - x * py;
    [px, py] = [x, y];
  }
  return sum / 2;
}
/** 被前面的東西切剩的小碎塊拿掉（原本就畫成小點的不算） */
const crumbless = (left: Loops, whole: Loops, gap: number): Loops =>
  left.length > whole.length
    ? left.filter((r) => {
        const a = areaOf(r);
        return a < 0 || a > (gap * 1.8) ** 2;
      })
    : left;

/** `stack` 由後到前 */
export function ink(stack: readonly Piece[], pen: Pen): Inked {
  const got: Record<Tone, Loops[]> = { ink: [], a: [], b: [], paper: [] };
  let cover: Loops = [];
  for (let i = stack.length - 1; i >= 0; i--) {
    const p = stack[i]!;
    if (!p.s.length) continue;
    const left = crumbless(cut(p.s, cover), p.s, pen.gap);
    if (left.length) got[p.t].push(left);
    let wide = p.s;
    if (p.t === 'paper') {
      if (!p.bare) {
        wide = offset(p.s, pen.line, 'round');
        got.ink.push(cut(wide, p.s, cover));
      }
    } else if (!p.flush) wide = offset(p.s, pen.gap, 'round');
    cover = joined(cover, wide);
  }
  const done = (t: Tone) => swept(got[t].flat());
  return {
    tones: { ink: done('ink'), a: done('a'), b: done('b'), paper: done('paper') },
    cover,
  };
}
