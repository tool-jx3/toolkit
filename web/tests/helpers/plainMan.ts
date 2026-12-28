/** 沒有骨架的方塊人（公尺、臉朝 +z、身高 1.6）：每個關節在哪裡是知道的，拿來驗證自動找關節 */
import type { Shape } from '@/tools/figure-viewer/fit/grid';
import type { PointId } from '@/tools/figure-viewer/fit/joints';

type P3 = [number, number, number];
export interface ManOptions {
  /** 手臂往下幾度：0＝T 字、45＝A 字、80＝垂著 */
  down?: number;
  /** 頭放大幾倍 */
  head?: number;
}
export function plainMan({ down = 0, head = 1 }: ManOptions = {}): {
  shape: Shape;
  obj: string;
  joints: Partial<Record<PointId, P3>>;
  /** 每一點是哪一塊 */
  piece: string[];
} {
  const position: number[] = [];
  const index: number[] = [];
  const piece: string[] = [];
  /** 從 a 到 b 的橢圓柱，兩頭收圓 */
  const tube = (name: string, a: P3, b: P3, wide: number, deep: number) => {
    const d = [0, 1, 2].map((k) => b[k]! - a[k]!) as P3;
    const long = Math.hypot(...d);
    const u = d.map((v) => v / long) as P3;
    /* 和 z 垂直的那一邊 */
    const side: P3 = Math.hypot(u[0], u[1]) < 0.1 ? [1, 0, 0] : [u[1], -u[0], 0];
    const other: P3 = Math.hypot(u[0], u[1]) < 0.1 ? [0, 1, 0] : [0, 0, 1];
    const base = position.length / 3;
    const [rows, cols] = [16, 14];
    for (let r = 0; r <= rows; r++) {
      const t = r / rows;
      const end = Math.min(t, 1 - t) * long;
      const round = Math.min(1, Math.sqrt(Math.max(0.0001, end / (Math.min(wide, deep) * 0.8))));
      for (let c = 0; c < cols; c++) {
        const q = (c / cols) * Math.PI * 2;
        const [x, z] = [Math.cos(q) * wide * round, Math.sin(q) * deep * round];
        for (let k = 0; k < 3; k++) position.push(a[k]! + d[k]! * t + side[k]! * x + other[k]! * z);
        piece.push(name);
      }
    }
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const n = (c + 1) % cols;
        const [i, j, k, l] = [r * cols + c, r * cols + n, (r + 1) * cols + c, (r + 1) * cols + n];
        index.push(base + i, base + k, base + j, base + j, base + k, base + l);
      }
  };
  const neck: P3 = [0, 1.34, 0];
  const chin = neck[1] + 0.045;
  const joints: Partial<Record<PointId, P3>> = { neck };
  tube('body', [0, 0.72, 0], [0, 1.36, 0], 0.14, 0.09);
  tube('body', [0, 1.28, 0], [0, chin + 0.08, 0], 0.04, 0.04);
  tube('head', [0, chin, 0.01], [0, chin + 0.215 * head, 0.01], 0.085 * head, 0.1 * head);
  const turn = (down * Math.PI) / 180;
  for (const [side, s] of [
    ['left', 1],
    ['right', -1],
  ] as const) {
    const at = (long: number): P3 => [
      s * (0.15 + Math.cos(turn) * long),
      1.29 - Math.sin(turn) * long,
      0,
    ];
    joints[`${side}UpperArm`] = at(0);
    joints[`${side}LowerArm`] = at(0.25);
    joints[`${side}Hand`] = at(0.48);
    joints[`${side}Tip`] = at(0.64);
    tube(`${side}Arm`, at(-0.04), at(0.5), 0.038, 0.038);
    tube(`${side}Arm`, at(0.46), at(0.64), 0.035, 0.02);
    const x = s * 0.085;
    joints[`${side}UpperLeg`] = [x, 0.8, 0];
    joints[`${side}LowerLeg`] = [x, 0.43, 0];
    joints[`${side}Foot`] = [x, 0.08, -0.01];
    tube(`${side}Leg`, [x, 0.84, 0], [x, 0.03, 0], 0.06, 0.062);
    tube(`${side}Leg`, [x, 0.035, -0.06], [x, 0.035, 0.16], 0.04, 0.035);
  }
  const v: string[] = ['o man'];
  for (let i = 0; i < position.length; i += 3)
    v.push(`v ${[0, 1, 2].map((k) => position[i + k]!.toFixed(4)).join(' ')}`);
  for (let i = 0; i < index.length; i += 3)
    v.push(`f ${[0, 1, 2].map((k) => index[i + k]! + 1).join(' ')}`);
  return {
    shape: { position: Float32Array.from(position), index: Uint32Array.from(index) },
    obj: v.join('\n'),
    joints,
    piece,
  };
}
