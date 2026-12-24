/** 側面的頭：輪廓、五官、耳朵（規格 3.8）。臉朝左。頭髮在 side/hair.ts。 */
import { num, type Shape } from '@/core/vector';
import { mix, path } from '@/core/vector/kit';
import { at, cloth, fillOnly, fold, INK, oval, ramp, seam } from '../body';
import {
  browEnds,
  browInk,
  eyeSize,
  type FaceLook,
  faceLine,
  iris,
  isShut,
  type MoodId,
} from '../face';

/** 臉往前多少（不算鼻子）：眼鏡、口罩、鬍子貼著它 */
export const faceFront = (y: number): number =>
  ramp(y, [
    [-14, 6],
    [6, 34],
    [40, 48],
    [72, 50],
    [104, 47],
    [134, 45],
    [146, 40],
    [200, 34],
  ]);
export const HEAD =
  'M2 4C-26 4 -44 22 -47 48C-48 62 -49.5 70 -48.5 79C-48.5 88 -53 95 -57.5 103Q-58.5 106.6 -51.5 108.4Q-50.5 111 -51 112.6Q-53.6 115 -51.4 118Q-49 119.4 -49.4 120.6Q-51.6 122.4 -50 125.4Q-46.4 127 -46.4 130Q-48.6 136 -43 140.4Q-37 143.6 -28 140Q-8 132 6 119Q16 111 24 112C46 104 54 84 53 60C52 24 30 4 2 4Z';

export function sideFace(l: FaceLook): Shape[] {
  const m = l.mood;
  const line = faceLine(l.skin);
  const soft = l.sex !== 'm';
  const lash = mix(INK, l.hair, 0.12);
  const out: Shape[] = [cloth(HEAD, l.skin)];
  const flush =
    m === 'shy' ? 0.5 : m === 'smile' || m === 'grin' || l.child ? 0.32 : soft ? 0.16 : 0;
  if (flush) out.push(fillOnly(oval(-27, 106, 9, 5), '#ee7f78', flush));

  /* 眼睛：側面是朝前的三角形 */
  const [ex, ey] = [-35, 86];
  const [w0, h] = eyeSize(l);
  const w = w0 * 0.66;
  if (isShut(m, 1)) {
    const down = m === 'closed';
    out.push(
      seam(
        down
          ? `M${ex - w} ${ey + 3}Q${ex} ${ey + 9} ${ex + w} ${ey + 1}`
          : `M${ex - w} ${ey + 2}Q${ex - 1} ${ey - 6} ${ex + w} ${ey + 3}`,
        lash,
        3,
      ),
    );
  } else {
    const n = (x: number, y: number) => `${num(x * w)} ${num(y * h)}`;
    const lid = `M${n(-0.86, -0.86)}C${n(-0.2, -1.04)} ${n(0.66, -0.7)} ${n(1, 0)}C${n(0.66, 0.62)} ${n(0.1, 0.98)} ${n(-0.56, 0.96)}Q${n(-1.08, 0)} ${n(-0.86, -0.86)}Z`;
    const small = m === 'surprised' || m === 'scared' ? 0.72 : 1;
    const ry = Math.max(h * 0.96, l.shape === 'narrow' ? 9 : 10) * small;
    const t = soft ? 3 : 2.2;
    out.push(
      at(
        ex,
        ey,
        [
          fillOnly(lid, '#fffdfb'),
          {
            type: 'group',
            clip: lid,
            items: [
              ...iris(l.eye, -w * 0.5, w * 0.52, ry, 1),
              fillOnly(
                `M${n(-1.2, -1.2)}H${num(w * 1.1)}V${num(-h * 0.4)}L${n(-1.2, -0.62)}Z`,
                '#4a3a68',
                0.28,
              ),
            ],
          },
          fillOnly(
            `M${num(-w * 1.02 - (soft ? 2 : 0))} ${num(-h * 0.74)}Q${num(-w * 0.9)} ${num(-h - t)} ${num(-w * 0.1)} ${num(-h - t)}C${num(w * 0.6)} ${num(-h - t * 0.7)} ${num(w * 1.05)} ${num(-h * 0.4 - t * 0.4)} ${num(w * (soft ? 1.36 : 1.14))} ${num(-h * 0.04 - 1)}L${num(w)} ${num(h * 0.1)}C${num(w * 0.7)} ${num(-h * 0.56)} ${num(-w * 0.1)} ${num(-h * 0.88)} ${num(-w * 0.84)} ${num(-h * 0.76)}Z`,
            lash,
          ),
          path(`M${n(-0.5, 1.02)}Q${n(0.2, 1)} ${n(0.8, 0.44)}`, {
            stroke: mix(lash, l.skin, 0.25),
            width: 1.5,
            cap: 'round',
          }),
        ],
        { rotate: l.shape === 'droopy' ? 5 : l.shape === 'upturned' ? -6 : 0 },
      ),
    );
  }
  /* 眉毛：前端、尾端的高度 */
  const [a, b] = browEnds(m);
  const up = m === 'smirk' ? 4 : 0;
  const t = l.old ? 2.4 : soft ? 2.5 : 4;
  const mid = Math.min(a, b) - 3.6 - up;
  out.push(
    fillOnly(
      `M-46.5 ${num(a - up + t * 0.4)}Q-46.5 ${num(a - up - t * 0.5)} -45 ${num(a - up - t * 0.5)}Q-35 ${num(mid - t * 0.5)} -22 ${num(b - up + 1.6)}Q-35 ${num(mid + t * 0.75)} -46.5 ${num(a - up + t * 0.4)}Z`,
      browInk(l.hair),
    ),
    path('M-52 108Q-48.6 107.6 -48.4 104.4', { stroke: line, width: 1.4, cap: 'round' }),
  );

  const mouth = mix(line, '#8c2f35', 0.4);
  const curve: Partial<Record<MoodId, string>> = {
    smile: 'M-49.4 120Q-43 122 -37 116',
    wink: 'M-49.4 120Q-43 122 -37 116',
    smirk: 'M-49.4 120Q-43 121 -37 115',
    sad: 'M-49.4 120Q-43 118.6 -39 122.6',
    tired: 'M-49.4 120Q-43 119 -39 122',
    calm: 'M-49.4 120Q-44 121 -40 120',
  };
  if (m === 'grin' || m === 'surprised' || m === 'cry' || m === 'scared' || m === 'angry')
    out.push(
      cloth(
        m === 'grin'
          ? 'M-50.4 118.4Q-43 118.6 -36 114.4Q-37 127 -48.6 126.4Z'
          : m === 'surprised'
            ? 'M-51 116Q-43 115.6 -43 121Q-43 127 -49.4 127Z'
            : 'M-50.4 118Q-43 115.6 -40 122Q-43 125 -48.6 125.6Z',
        m === 'grin' ? '#8c2f35' : '#7a2a30',
        { width: 1.8, stroke: mouth },
      ),
    );
  else out.push(seam(curve[m] ?? curve.calm!, mouth, 2));
  if (m === 'cry')
    out.push(fillOnly('M-38 98C-30 108 -30 122 -36 126C-42 122 -42 108 -38 98Z', '#a9d6ee', 0.85));
  if (m === 'scared')
    out.push(fillOnly('M-20 64C-14 72 -15 79 -19 81C-24 79 -24 72 -20 64Z', '#a9d6ee', 0.9));
  if (m === 'tired')
    out.push(path('M-43 101Q-36 105 -28 100', { stroke: line, width: 1.5, opacity: 0.7 }));
  if (l.old)
    out.push(
      path(
        'M-45 110Q-37 115 -39 126M-23 84l7 -3M-23 90l8 1M-43 101q8 4 14 0M-46 48Q-36 44 -26 48M-46 55Q-37 52 -30 55',
        { stroke: line, width: 1.5, opacity: 0.65, cap: 'round' },
      ),
    );
  if (l.robot) out.push(seam('M-30 100V124M-30 108H-4M-40 130L-36 142', line, 1.7));
  return out;
}

/** 看得到的那隻耳朵 */
export function sideEar(kind: 'human' | 'elf' | 'none' | 'fin', skin: string): Shape[] {
  if (kind === 'none') return [];
  if (kind === 'elf')
    return [
      cloth('M-6 78C2 66 26 56 56 46C46 74 24 98 4 107C-6 106 -10 90 -6 78Z', skin),
      fold('M2 94Q18 84 40 60', skin, 0.5),
    ];
  if (kind === 'fin') {
    const c = mix(skin, '#4a9aa8', 0.6);
    return [
      cloth('M-6 72L44 46L34 70L52 78L34 90L40 108L-4 108Z', c),
      fold('M2 82L36 54M2 90L44 79M2 99L32 103', '#4a9aa8', 0.6),
    ];
  }
  return [
    cloth('M-6 80C-6 66 14 66 14 82C14 94 6 100 4 106C0 112 -7 108 -6 98Z', skin),
    fold('M-1 82Q7 74 9 84Q8 92 1 96', skin, 0.5),
  ];
}
