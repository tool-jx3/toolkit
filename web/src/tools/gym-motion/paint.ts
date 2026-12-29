/** 身體上的顏色（規格 3.4）：用到的肌肉、標出來的部位。純計算。 */
import { Color } from 'three';
import type { Body } from './codec';

const GOOD = new Color('#03d173');
const BAD = new Color('#ff2417');
const SPOT = new Color('#ffc933');
export interface Tint {
  /** 上色的肌肉：第幾塊、多用力 */
  muscles: readonly (readonly [index: number, share: number])[];
  /** 標出來的部位 */
  mark: { region: number; good: boolean; power: number } | null;
  colors: { body: string; muscle: string };
}
/** 用到越多的肌肉越紅；標出來的部位再蓋上紅或綠 */
export function tintBody(
  body: Body,
  s: Tint,
  out: Float32Array,
  /** 滑鼠指著的那一塊：再亮一點 */
  spot: number | null = null,
): void {
  const mark = s.mark && s.mark.power > 0 ? s.mark : null;
  const base = new Color(s.colors.body);
  const hot = new Color(s.colors.muscle);
  const glow = spot === null ? undefined : body.muscles[spot];
  const flag = mark ? (mark.good ? GOOD : BAD) : null;
  const area = mark ? body.regions[mark.region] : undefined;
  const tint = new Float32Array(body.points * 3);
  const c = new Color();
  for (let i = 0; i < body.points; i++) {
    let sum = 0;
    let all = 0;
    for (const [k, share] of s.muscles) {
      const w = body.muscles[k]![i]! / 255;
      sum += share * w;
      all += w;
    }
    c.copy(base).lerp(hot, sum / Math.max(1, all));
    if (flag && area) c.lerp(flag, (area[i]! / 255) * mark!.power * 0.85);
    if (glow) c.lerp(SPOT, (glow[i]! / 255) * 0.6);
    c.toArray(tint, i * 3);
  }
  for (let i = 0; i < body.drawn; i++) {
    const o = body.weld[i]! * 3;
    for (let c = 0; c < 3; c++) out[i * 3 + c] = tint[o + c]!;
  }
}
