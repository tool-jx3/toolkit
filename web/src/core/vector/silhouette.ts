/** 整張圖形往外長一圈的單色剪影（貼紙白邊；2026-12-23 扁平風頭像、Q 版貼圖共用） */
import type { Shape } from './index';

/** 放在圖形下面就是白邊；有裁切的群組（網點、衣服的花紋）不算，不然會長出方形 */
export function silhouette(items: readonly Shape[], color: string, grow: number): Shape[] {
  const out: Shape[] = [];
  for (const s of items) {
    if (s.type === 'group') {
      if (s.clip) continue;
      const inner = silhouette(s.items, color, grow / (s.scale ?? 1));
      if (inner.length) out.push({ ...s, opacity: undefined, items: inner });
    } else if (s.type === 'text') {
      out.push({
        ...s,
        fill: color,
        stroke: color,
        width: (s.stroke ? (s.width ?? 1) : 0) + grow * 2,
      });
    } else if (s.type !== 'image') {
      out.push({
        ...s,
        fill: s.fill ? color : undefined,
        stroke: color,
        width: (s.stroke ? (s.width ?? 1) : 0) + grow * 2,
        join: 'round',
        cap: 'round',
        dash: undefined,
        opacity: undefined,
      });
    }
  }
  return out;
}
