/** 人在畫面上佔的範圍。純計算 */
import type { Person } from '@/core/doll/photo';

/** 畫面上的一塊（0～1） */
export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** 這個人佔的範圍 */
export function boundsOf(p: Pick<Person, 'image'>): Region {
  const list = p.image.filter((s) => s.v > 0.3);
  const use = list.length > 4 ? list : p.image;
  const xs = use.map((s) => s.x);
  const ys = use.map((s) => s.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
/** 圍著人的一塊，四周留空；aspect＝影片的寬 ÷ 高。蓋到整張就整張 */
export function around(b: Region, aspect: number): Region {
  /* 用「影片的高＝1」來算，才不會歪 */
  const size = Math.max(b.w * aspect, b.h, 0.12) * 1.7;
  const cut = (c: number, long: number, unit: number): [number, number] => {
    const w = Math.min(1, long / unit);
    return [Math.max(0, Math.min(1 - w, c - w / 2)), w];
  };
  const [x, w] = cut(b.x + b.w / 2, size, aspect);
  const [y, h] = cut(b.y + b.h / 2, size, 1);
  return { x, y, w, h };
}
