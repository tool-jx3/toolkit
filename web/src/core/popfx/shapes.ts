/**
 * 動畫風特效的圖案（單色，畫在 100 × 100、中心 (0, 0)）：象徵 15 個（`core/vector/charms`）加這裡的 28 個。純資料，Node 也能用。
 */
import { num } from '@/core/vector';
import { CHARM_IDS, type CharmId, charmName, charmPath, twinklePath } from '@/core/vector/charms';
import type { Pt } from '@/core/vector/kit';

/** 橢圓；back＝反方向繞，放在別的形狀裡面就是洞 */
function oval(x: number, y: number, rx: number, ry: number, back = false): string {
  const s = back ? 0 : 1;
  return `M${num(x - rx)} ${num(y)}A${rx} ${ry} 0 1 ${s} ${num(x + rx)} ${num(y)}A${rx} ${ry} 0 1 ${s} ${num(x - rx)} ${num(y)}Z`;
}
/** 同一片轉四個方向（路徑只用 M、L、C、Z 與絕對座標） */
function quarters(d: string): string {
  let turned = d;
  let out = d;
  for (let i = 1; i < 4; i++) {
    turned = turned.replace(
      /(-?[\d.]+) (-?[\d.]+)/g,
      (_, x: string, y: string) => `${num(-Number(y))} ${num(Number(x))}`,
    );
    out += turned;
  }
  return out;
}
/** 蛛網的一根（穿過中心的細桿）與一圈（八段往裡彎的線） */
function webLine(a: number): string {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const at = (r: number, w: number) => `${num(c * r - s * w)} ${num(s * r + c * w)}`;
  return `M${at(-51, -1.6)}L${at(51, -1.6)}L${at(51, 1.6)}L${at(-51, 1.6)}Z`;
}
function webRing(r: number): string {
  const edge = (d: number, step: 1 | -1) => {
    const at = (i: number, k: number) => {
      const a = (step * Math.PI * i) / 4;
      return `${num(Math.cos(a) * k)} ${num(Math.sin(a) * k)}`;
    };
    let out = `M${at(0, d)}`;
    for (let i = 0; i < 8; i++) out += `Q${at(i + 0.5, d * 0.76)} ${at(i + 1, d)}`;
    return `${out}Z`;
  };
  return edge(r, 1) + edge(r - 3.6, -1);
}
const RAW = {
  sparkle: ['閃光', twinklePath(0, 0, 50, 0.2)],
  dot: ['圓點', oval(0, 0, 44, 44)],
  gem: ['寶石', 'M-28 -40L28 -40L48 -13L0 45L-48 -13Z'],
  bow: [
    '蝴蝶結',
    'M0 -10C-16 -34 -44 -40 -48 -28L-48 24C-44 36 -16 30 0 11C16 30 44 36 48 24L48 -28C44 -40 16 -34 0 -10Z',
  ],
  candy: [
    '糖果',
    `${oval(0, 0, 27, 27)}M-22 -9L-49 -25L-43 0L-49 25L-22 9ZM22 -9L22 9L49 25L43 0L49 -25Z`,
  ],
  leaf: ['葉子', 'M-40 40C-46 -8 -16 -44 44 -46C46 8 18 44 -26 35L-36 47Z'],
  spade: [
    '黑桃',
    'M0 -48C10 -26 44 -10 44 14C44 34 20 38 8 24L16 46L-16 46L-8 24C-20 38 -44 34 -44 14C-44 -10 -10 -26 0 -48Z',
  ],
  paw: [
    '肉球',
    `M0 -4C16 -4 34 16 32 32C30 46 14 42 0 42C-14 42 -30 46 -32 32C-34 16 -16 -4 0 -4Z${oval(-37, -2, 10, 13)}${oval(-15, -28, 11, 15)}${oval(15, -28, 11, 15)}${oval(37, -2, 10, 13)}`,
  ],
  cat: [
    '貓',
    `M-40 -46L-14 -31Q0 -34 14 -31L40 -46Q49 -20 47 4C45 32 22 44 0 44C-22 44 -45 32 -47 4Q-49 -20 -40 -46Z${oval(-18, 2, 6, 9, true)}${oval(18, 2, 6, 9, true)}`,
  ],
  bat: [
    '蝙蝠',
    'M0 -13L7 -25L11 -12C20 -26 36 -31 50 -29C42 -18 42 -8 45 5C36 -1 30 1 26 12C20 5 11 9 0 29C-11 9 -20 5 -26 12C-30 1 -36 -1 -45 5C-42 -8 -42 -18 -50 -29C-36 -31 -20 -26 -11 -12L-7 -25Z',
  ],
  ghost: [
    '幽靈',
    `M-34 47L-37 -8C-37 -34 -20 -48 0 -48C20 -48 37 -34 37 -8L34 47Q26 34 18 43Q9 53 0 42Q-9 53 -18 43Q-26 34 -34 47Z${oval(-13, -13, 6, 9, true)}${oval(13, -13, 6, 9, true)}`,
  ],
  skull: [
    '骷髏',
    `M0 -46C28 -46 45 -28 45 -4C45 11 37 20 27 24L27 45L-27 45L-27 24C-37 20 -45 11 -45 -4C-45 -28 -28 -46 0 -46Z${oval(-18, -3, 11, 12, true)}${oval(18, -3, 11, 12, true)}M0 10L-6 21L6 21ZM-11 31L-11 45L-7 45L-7 31ZM7 31L7 45L11 45L11 31Z`,
  ],
  exclaim: ['驚嘆號', `M-13 -48L13 -48L8 16L-8 16Z${oval(0, 36, 12, 12)}`],
  question: [
    '問號',
    `M-29 -20C-29 -39 -16 -49 1 -49C19 -49 31 -38 31 -22C31 0 9 0 9 17L-10 17C-10 -9 11 -10 11 -22C11 -28 7 -32 1 -32C-5 -32 -10 -28 -10 -20Z${oval(0, 37, 12, 12)}`,
  ],
  anger: ['生氣', quarters('M9 -48C9 -24 24 -9 48 -9L48 -21C32 -21 21 -32 21 -48Z')],
  zed: ['呼嚕', 'M-42 -50L44 -50L44 -27L-8 26L44 26L44 50L-46 50L-46 27L6 -26L-42 -26Z'],
  plus: [
    '十字',
    'M-17 -48L17 -48L17 -17L48 -17L48 17L17 17L17 48L-17 48L-17 17L-48 17L-48 -17L-17 -17Z',
  ],
  arrow: ['箭頭', 'M0 -48L42 -6L19 -6L19 48L-19 48L-19 -6L-42 -6Z'],
  bubble: ['泡泡', `${oval(0, 0, 47, 47)}${oval(0, 0, 38, 38, true)}${oval(-14, -17, 7, 10)}`],
  cloud: [
    '雲朵',
    'M-26 28C-44 28 -50 14 -47 3C-44 -7 -36 -11 -29 -10C-26 -27 -12 -35 2 -33C15 -32 24 -23 26 -12C40 -14 50 -4 49 9C48 21 38 28 28 28Z',
  ],
  fish: [
    '小魚',
    `M-49 0C-34 -28 6 -32 26 -8L49 -26C43 -10 43 10 49 26L26 8C6 32 -34 28 -49 0Z${oval(-26, -6, 5, 5, true)}`,
  ],
  mushroom: [
    '蘑菇',
    `M-47 4C-47 -30 -22 -46 0 -46C22 -46 47 -30 47 4C47 13 24 13 17 11L20 36C21 49 -21 49 -20 36L-17 11C-24 13 -47 13 -47 4Z${oval(-22, -14, 9, 8, true)}${oval(8, -26, 9, 8, true)}${oval(26, -6, 6, 6, true)}`,
  ],
  sword: [
    '劍',
    'M0 -52L8 -38L8 14L25 14L25 23L6 23L6 40L10 46L0 53L-10 46L-6 40L-6 23L-25 23L-25 14L-8 14L-8 -38Z',
  ],
  shield: [
    '盾牌',
    'M0 -48C14 -38 30 -34 42 -34C45 4 30 34 0 50C-30 34 -45 4 -42 -34C-30 -34 -14 -38 0 -48Z',
  ],
  dice: [
    '骰子',
    'M0 -50L43 -25L43 25L0 50L-43 25L-43 -25ZM0 -32L-30 20L30 20ZM0 -19L19 14L-19 14Z',
  ],
  eye: ['眼睛', `M-51 0Q0 -48 51 0Q0 48 -51 0Z${oval(0, 0, 19, 19, true)}${oval(0, 0, 10, 10)}`],
  web: [
    '蛛網',
    `${[0, 1, 2, 3].map((i) => webLine((Math.PI * i) / 4)).join('')}${[50, 33, 17].map(webRing).join('')}`,
  ],
  zigzag: [
    '火花',
    'M0 -50L10 -20L36 -36L20 -10L50 0L20 10L36 36L10 20L0 50L-10 20L-36 36L-20 10L-50 0L-20 -10L-36 -36L-10 -20Z',
  ],
} as const satisfies Record<string, readonly [name: string, d: string]>;

export type PopShape = CharmId | keyof typeof RAW;
/** 喜歡的、可愛的在前面 */
export const POP_SHAPES: readonly PopShape[] = [
  'heart',
  'star',
  'sparkle',
  'flower',
  'note',
  'dot',
  'gem',
  'bow',
  'candy',
  'paw',
  'cat',
  'exclaim',
  'question',
  'anger',
  'zigzag',
  'zed',
  'plus',
  'arrow',
  'bubble',
  'cloud',
  'fish',
  'mushroom',
  ...CHARM_IDS.filter((v) => !['heart', 'star', 'flower', 'note'].includes(v)),
  'leaf',
  'spade',
  'bat',
  'ghost',
  'skull',
  'eye',
  'web',
  'sword',
  'shield',
  'dice',
];
const own = (id: PopShape): id is keyof typeof RAW => id in RAW;
export const popShapeName = (id: PopShape): string => (own(id) ? RAW[id][0] : charmName(id));
export const popShapePath = (id: PopShape): string => (own(id) ? RAW[id][1] : charmPath(id));

/** 亮點挖在哪裡（x、y、大小倍率）；沒有寫的不挖 */
export const GLOSS: Partial<Record<PopShape, readonly [x: number, y: number, k: number]>> = {
  heart: [-24, -17, 1],
  star: [-9, -10, 0.72],
  dot: [-17, -17, 1],
  gem: [-19, -21, 0.72],
  bow: [-31, -13, 0.72],
  candy: [-9, -9, 0.72],
  spade: [-20, 8, 0.8],
  drop: [-15, 12, 0.8],
  flame: [-17, 16, 0.7],
  paw: [-11, 15, 0.7],
  leaf: [-2, -12, 0.8],
  crown: [-24, 16, 0.6],
  cloud: [-26, 8, 0.6],
  shield: [-22, -14, 0.8],
  mushroom: [-6, 26, 0.4],
};

/* ---------- 外圍的點（聚成形狀用） ---------- */

const NUMBER = /-?(?:\d+\.?\d*|\.\d+)/g;
/** 圓弧 → 點（SVG 的端點寫法；沒有轉軸） */
function arcPoints(p: Pt, rx: number, ry: number, large: number, sweep: number, q: Pt): Pt[] {
  const [dx, dy] = [(p[0] - q[0]) / 2 / rx, (p[1] - q[1]) / 2 / ry];
  const d2 = dx * dx + dy * dy;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, 1 / Math.max(d2, 1e-9) - 1));
  /* 單位圓上的圓心（相對兩點的中點） */
  const [ux, uy] = [k * dy, -k * dx];
  const m: Pt = [(p[0] + q[0]) / 2 + ux * rx, (p[1] + q[1]) / 2 + uy * ry];
  const r = Math.max(1, Math.sqrt(d2));
  const from = Math.atan2(dy - uy, dx - ux);
  let turn = Math.atan2(-dy - uy, -dx - ux) - from;
  if (sweep && turn <= 0) turn += Math.PI * 2;
  if (!sweep && turn >= 0) turn -= Math.PI * 2;
  return Array.from({ length: 16 }, (_, i) => {
    const a = from + (turn * (i + 1)) / 16;
    return [m[0] + Math.cos(a) * rx * r, m[1] + Math.sin(a) * ry * r] as Pt;
  });
}
/** 路徑（M L C Q A a Z）→ 每一段折線 */
export function flatten(d: string): Pt[][] {
  const out: Pt[][] = [];
  let run: Pt[] = [];
  let at: Pt = [0, 0];
  for (const [, op, rest] of d.matchAll(/([MLCQAaZ])([^MLCQAaZ]*)/g)) {
    const n = (rest!.match(NUMBER) ?? []).map(Number);
    if (op === 'Z') {
      if (run[0]) run.push(run[0]);
      at = run[0] ?? at;
      continue;
    }
    const size = op === 'M' || op === 'L' ? 2 : op === 'C' ? 6 : op === 'Q' ? 4 : 7;
    for (let i = 0; i + size <= n.length; i += size) {
      const v = n.slice(i, i + size);
      const end: Pt = [v[size - 2]!, v[size - 1]!];
      if (op === 'M' && i === 0) {
        run = [end];
        out.push(run);
        at = end;
      } else if (op === 'M' || op === 'L') {
        run.push(end);
        at = end;
      } else if (op === 'C' || op === 'Q') {
        const c: Pt[] =
          op === 'C'
            ? [at, [v[0]!, v[1]!], [v[2]!, v[3]!], end]
            : [
                at,
                [at[0] + (2 / 3) * (v[0]! - at[0]), at[1] + (2 / 3) * (v[1]! - at[1])],
                [end[0] + (2 / 3) * (v[0]! - end[0]), end[1] + (2 / 3) * (v[1]! - end[1])],
                end,
              ];
        for (let s = 1; s <= 12; s++) {
          const t = s / 12;
          const w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
          run.push([
            w.reduce((a, x, j) => a + x * c[j]![0], 0),
            w.reduce((a, x, j) => a + x * c[j]![1], 0),
          ]);
        }
        at = end;
      } else {
        const to: Pt = op === 'a' ? [at[0] + end[0], at[1] + end[1]] : end;
        run.push(...arcPoints(at, v[0]!, v[1]!, v[3]!, v[4]!, to));
        at = to;
      }
    }
  }
  return out;
}
/** 從中心往外看，最外面的那一圈（洞與重疊的部分不算），照長度平均排 n 個點；單位同圖案（100 × 100） */
export function outline(id: PopShape | null, n: number): Pt[] {
  const RAYS = 180;
  const far = new Array<number>(RAYS).fill(0);
  const runs = id ? flatten(popShapePath(id)) : [];
  for (let i = 0; i < RAYS; i++) {
    const a = (Math.PI * 2 * i) / RAYS - Math.PI / 2;
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    for (const run of runs)
      for (let j = 1; j < run.length; j++) {
        const [p, q] = [run[j - 1]!, run[j]!];
        const [ex, ey] = [q[0] - p[0], q[1] - p[1]];
        const det = cx * ey - cy * ex;
        if (Math.abs(det) < 1e-9) continue;
        const r = (p[0] * ey - p[1] * ex) / det;
        const s = (p[0] * cy - p[1] * cx) / det;
        if (r > 0 && s >= -1e-6 && s <= 1 + 1e-6) far[i] = Math.max(far[i]!, r);
      }
    if (!far[i]) far[i] = id ? 12 : 44;
  }
  const pts = far.map((r, i): Pt => {
    const a = (Math.PI * 2 * i) / RAYS - Math.PI / 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  pts.push(pts[0]!);
  const at = [0];
  for (let i = 1; i < pts.length; i++)
    at.push(at[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  let j = 1;
  return Array.from({ length: n }, (_, k) => {
    const want = (at[at.length - 1]! * k) / n;
    while (j < at.length - 1 && at[j]! < want) j++;
    const f = (want - at[j - 1]!) / Math.max(1e-9, at[j]! - at[j - 1]!);
    const [p, q] = [pts[j - 1]!, pts[j]!];
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  });
}
