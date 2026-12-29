/**
 * 暖身、訓練、收操伸展（規格 3.7）：哪些動作適合在什麼時候做、做多少，每塊肌肉各挑幾個。
 * 動作來自本站的動作庫，搭配與份量是本站自己排的。純計算。
 */
import { type Clip, clipOf, trains } from './catalog';
import { isHold, isTimed, oneSide } from './howto';

export const PHASES = ['all', 'warm', 'train', 'stretch'] as const;
export type Phase = (typeof PHASES)[number];
export const PHASE_LABEL: Record<Phase, string> = {
  all: '全部',
  warm: '暖身',
  train: '訓練',
  stretch: '收操伸展',
};
type Pick = readonly [dose: string, muscles: readonly number[]];

/** 暖身：會動的，練之前做。後面是顧到哪幾塊肌肉（編號照 catalog 的 MUSCLES） */
export const WARM: Readonly<Record<string, Pick>> = {
  'jumping-jack': ['1 分鐘', [14, 11, 9, 15, 0]],
  'high-knees-running': ['30 秒', [12, 0, 14, 5]],
  'jump-rope': ['1 分鐘', [14, 18, 0, 7]],
  'cycling-warmup': ['5 分鐘，越踩越快', [0, 1, 3]],
  'shadow-boxing': ['1 分鐘', [9, 10, 13, 7, 16, 5]],
  'arm-circles-front-back': ['往前、往後各 10 圈', [11, 9, 17, 8, 10, 13]],
  'band-shoulder-dislocates': ['10 下', [9, 19, 17, 20, 11]],
  'broomstick-pass-throughs': ['10 下', [9, 19, 17, 20, 11]],
  'leg-swings-front-to-back': ['每邊 12 下', [3, 12, 1]],
  'hip-circles': ['每邊 8 圈', [15, 12, 1, 2]],
  'walking-knee-hugs': ['每邊 8 下', [1, 3, 12]],
  'cat-camel': ['8 下', [4, 5, 6]],
  'seated-hip-rotation-range-test': ['每邊 8 下', [1, 15]],
  'knee-flexion-extension-range-of-motion': ['每邊 10 下', [0, 3]],
  '90-90-hip-switches': ['每邊 8 下', [1, 15, 2]],
  'seated-shoulder-rolls-scapular-retraction': ['10 下', [8, 6, 21]],
  'seated-chin-tuck-neck-retraction': ['8 下，每下停 5 秒', [21, 6]],
  'seated-ankle-circles': ['每邊各 10 圈', [18, 14]],
  'banded-ankle-dorsiflexion-mobilization': ['每邊 10 下', [14, 18]],
  'heel-and-toe-walks': ['各走 10 步', [18, 14]],
  'quadruped-thoracic-rotation': ['每邊 8 下', [6, 16, 20]],
  'open-book-rotation': ['每邊 8 下', [16, 6, 19]],
  'scapular-pull-up': ['8 下', [20, 6, 8, 7]],
  'seated-pelvic-tilt-anterior-posterior': ['10 下', [4, 5]],
  'bodyweight-squat-to-stand': ['8 下', [3, 0, 1, 2]],
  'frog-rock-backs': ['10 下', [2, 1]],
  'bodyweight-squat': ['12 下', [0, 1]],
  'glute-bridge': ['12 下', [1, 3]],
  'banded-clamshell': ['每邊 12 下', [15, 1]],
  'dead-bug': ['每邊 8 下', [5, 12]],
  'bird-dog': ['每邊 8 下', [5, 4, 1]],
  'bodyweight-knee-push-ups': ['8 下', [19, 10, 9]],
  'band-curl': ['15 下，用很輕的', [13, 7]],
  'band-tricep-kickbacks': ['15 下，用很輕的', [10, 17]],
  'band-high-face-pull': ['15 下，用很輕的', [17, 6, 8]],
};
/** 收操伸展：停住慢慢呼吸，練完做 */
export const STRETCH: Readonly<Record<string, Pick>> = {
  'standing-wall-shoulder-opening-stretch': ['30 秒', [19, 9, 13, 11]],
  'suspension-chest-stretch': ['30 秒', [19, 9, 13, 11]],
  'adductor-groin-stretch': ['30 秒', [2, 3]],
  'spiderman-stretch': ['每邊 30 秒', [12, 2, 1]],
  'worlds-greatest-stretch': ['每邊 30 秒', [12, 2, 1, 16]],
  'half-kneeling-hip-flexor-rock': ['每邊 30 秒', [12, 0]],
  'suspension-half-kneeling-hip-flexor-stretch': ['每邊 30 秒', [12, 0]],
  'thomas-test-hip-extension': ['每邊 30 秒', [12, 0]],
  'abdominals-stretch-variation-one': ['20 秒', [5, 12]],
  'abdominals-stretch-variation-two': ['20 秒', [5, 12]],
  'abdominals-stretch-variation-three': ['20 秒', [5, 12]],
  'abdominals-stretch-variation-four': ['20 秒', [5, 12]],
  'prone-press-up-spinal-extension': ['8 下，上面停 3 秒', [5, 4]],
  'cat-camel': ['8 下，慢慢做', [4, 6]],
  'pilates-mermaid': ['每邊 30 秒', [16, 20, 15]],
  'open-book-rotation': ['每邊停 5 次呼吸', [16, 6, 17]],
  'quadruped-thoracic-rotation': ['每邊停 5 次呼吸', [6, 17]],
  'seated-wrist-extensor-stretch': ['每邊 30 秒', [7]],
  'seated-wrist-flexor-stretch': ['每邊 30 秒', [7]],
  'seated-lateral-neck-flexion-hold': ['每邊 20 秒', [21, 8]],
  'seated-chin-tuck-neck-retraction': ['8 下，每下停 5 秒', [21, 8]],
  'seated-thoracic-extension-chest-opener': ['30 秒', [6, 19, 9, 11]],
  'thoracic-extension-over-foam-roller': ['8 下，慢慢做', [6, 4, 20]],
  'supine-overhead-shoulder-flexion-test': ['30 秒', [20, 10]],
  'broomstick-pass-throughs': ['8 下，慢慢做', [13, 10, 9]],
  'romanian-deadlift-hamstring-sweeps': ['每邊 10 下，慢慢做', [3, 14]],
  'suspension-hamstring-stretch': ['每邊 30 秒', [3, 14]],
  'knee-to-wall-ankle-dorsiflexion-test': ['每邊 30 秒', [14, 18]],
  'seated-ankle-circles': ['每邊各 10 圈', [18]],
  '90-90-hip-switches': ['每邊停 5 次呼吸', [1, 15]],
  'dead-hang': ['20 秒', [20, 7]],
  'running-cooldown': ['5 分鐘', [0, 3, 14]],
  'cycling-cooldown': ['5 分鐘', [0, 1]],
};
/** 只適合暖身或收操的，不算進訓練 */
const LIGHT =
  /arm-circles|dislocates|pass-throughs|hip-circles|hamstring-sweeps|squat-to-stand|-warmup|-cooldown|(?<!calf-)stretch(?!ed)/;
const isTraining = (c: Clip): boolean =>
  !LIGHT.test(c.id) &&
  (c.group !== 'mobility' || /^neck-|single-leg-balance/.test(c.id)) &&
  c.id !== 'scapular-pull-up';

/** 這個動作適不適合在這個時候做；有挑肌肉時，暖身與伸展照上面兩張表 */
export function suits(c: Clip, phase: Phase, muscle = -1): boolean {
  if (phase === 'warm' || phase === 'stretch') {
    const pick = (phase === 'warm' ? WARM : STRETCH)[c.id];
    return !!pick && (muscle < 0 || pick[1].includes(muscle));
  }
  if (phase === 'train' && !isTraining(c)) return false;
  return muscle < 0 || trains(c, muscle);
}
/** 做多少：暖身、伸展照表；訓練給一般的份量 */
export function amountOf(c: Clip, phase: Phase): string {
  if (phase === 'warm' && WARM[c.id]) return WARM[c.id]![0];
  if (phase === 'stretch' && STRETCH[c.id]) return STRETCH[c.id]![0];
  if (!isTraining(c)) return (STRETCH[c.id] ?? WARM[c.id])?.[0] ?? '慢慢做 8～10 下';
  const side = oneSide(c) ? '每邊 ' : '';
  if (c.group === 'cardio') return '10～20 分鐘，用還能講短句的速度';
  if (isTimed(c)) return '3 組，每組 30～40 秒';
  if (isHold(c)) return `3 組，${side}每組 20～40 秒`;
  return `3 組，每組${side ? '每邊' : ''} 8～12 下，做到還剩 2 下的力氣`;
}
/** 一塊肌肉的暖身、伸展清單（照上面的順序，最對得上的在前面） */
export const picksFor = (phase: 'warm' | 'stretch', muscle: number): Clip[] =>
  Object.entries(phase === 'warm' ? WARM : STRETCH)
    .filter(([, [, m]]) => m.includes(muscle))
    .sort(([, a], [, b]) => a[1].indexOf(muscle) - b[1].indexOf(muscle))
    .flatMap(([id]) => clipOf(id) ?? []);
