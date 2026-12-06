/**
 * 姿勢待機（規格 F112、3.8）：停在一個姿勢，再緩進緩出換到下一個；眼睛先動，頭、身體、手臂依序跟上。
 *
 * 參考 still2rig-psd（MIT）webui 的 idleChoreography.mjs 改寫，姿勢、時間與機率相同：
 * - 7 個姿勢（往旁邊看、歪頭、抬頭、低頭、手稍微舉起又放下的小動作、害羞地往下看並把手收進來、手放在身前），左右隨機；
 *   上一個姿勢之後有 30% 的機率回到正面；不連續兩次同一個姿勢。
 * - 每個項目各自延遲與移動的秒數（下表），以三次的緩進緩出移動。
 * - 停的時間：一般 1.1～3 秒；小動作 0.55～0.85 秒（手不會舉太久）；手放在身前 2.4～4 秒。
 */

/** 姿勢待機的項目：視線 X／Y、角度 X／Y／Z、身體、手臂（舉高的度數）、手放在身前（0／1） */
export const ACT_CHANNELS = ['ex', 'ey', 'ax', 'ay', 'az', 'bd', 'arm', 'front'] as const;
export type ActChannel = (typeof ACT_CHANNELS)[number];
export type ActValues = Record<ActChannel, number>;

/** 每個項目在動作開始後 [延遲, 移動] 秒 */
export const ACT_TIMING: Readonly<Record<ActChannel, readonly [number, number]>> = {
  ex: [0, 0.12],
  ey: [0, 0.12],
  ax: [0.06, 0.34],
  ay: [0.06, 0.34],
  az: [0.08, 0.4],
  bd: [0.16, 0.5],
  arm: [0.24, 0.42],
  /* 手放在身前是換圖：值只用來選圖 */
  front: [0.2, 0.05],
};

type Pose = Partial<ActValues>;

/** 姿勢（side＝±1，左右隨機）；arm 是從平常的姿勢舉高的度數（負的＝手再往內） */
export const ACT_POSES: readonly ((side: number) => Pose)[] = [
  (s) => ({ ax: 0.85 * s, ay: 0.05, az: 0.38 * s, bd: 0.42 * s, ex: 0.8 * s, ey: 0, arm: 2 }),
  (s) => ({ ax: 0.25 * s, ay: -0.12, az: 0.85 * s, bd: -0.3 * s, ex: 0.25 * s, ey: 0.1, arm: -2 }),
  (s) => ({ ax: 0.4 * s, ay: 0.58, az: -0.14 * s, bd: 0.14 * s, ex: 0.4 * s, ey: 0.6, arm: 3 }),
  (s) => ({ ax: -0.2 * s, ay: -0.48, az: 0.28 * s, bd: 0.2 * s, ex: -0.25 * s, ey: -0.5, arm: 0 }),
  /* 小動作：手從裙子旁邊稍微舉起，再放下 */
  (s) => ({ ax: 0.14 * s, ay: 0.2, az: -0.34 * s, bd: -0.24 * s, ex: 0, ey: 0.2, arm: 9 }),
  /* 害羞地往下看，手再往內收一點 */
  (s) => ({ ax: 0.3 * s, ay: -0.4, az: 0.45 * s, bd: -0.12 * s, ex: 0.3 * s, ey: -0.55, arm: -5 }),
  /* 面向前方，手放在腰前 */
  (s) => ({ ax: 0.12 * s, ay: 0.1, az: 0.3 * s, bd: 0.1 * s, ex: 0, ey: 0, arm: 0, front: 1 }),
];
const GESTURE = 4;
const HANDS_FRONT = ACT_POSES.length - 1;
/** 上一個姿勢之後回到正面的機率 */
export const ACT_CENTER_CHANCE = 0.3;

/** 三次的緩進緩出（0～1） */
export function easeInOutCubic(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
}

interface Segment {
  from: number;
  to: number;
  start: number;
  duration: number;
}

export class IdleActing {
  private segments = Object.fromEntries(
    ACT_CHANNELS.map((k) => [k, { from: 0, to: 0, start: 0, duration: 1 }]),
  ) as Record<ActChannel, Segment>;
  /** 下一次換姿勢的時間（秒） */
  private next = 0;
  /** 上一個姿勢（−1＝正面） */
  private last = -1;

  private sample(k: ActChannel, time: number): number {
    const s = this.segments[k];
    return s.from + (s.to - s.from) * easeInOutCubic((time - s.start) / s.duration);
  }

  /** 前進到 time（秒），寫出各項目的值；random 回傳 [0, 1) */
  advance(time: number, random: () => number, out: ActValues): ActValues {
    if (time >= this.next) {
      let pose: Pose = {};
      let index = -1;
      if (!(this.last >= 0 && random() < ACT_CENTER_CHANCE)) {
        do index = Math.floor(random() * ACT_POSES.length);
        while (index === this.last);
        pose = ACT_POSES[index](random() < 0.5 ? -1 : 1);
      }
      for (const k of ACT_CHANNELS) {
        const [delay, duration] = ACT_TIMING[k];
        const s = this.segments[k];
        s.from = this.sample(k, time);
        s.to = pose[k] ?? 0;
        s.start = time + delay;
        s.duration = duration;
      }
      this.last = index;
      const hold =
        index === GESTURE
          ? 0.55 + random() * 0.3
          : index === HANDS_FRONT
            ? 2.4 + random() * 1.6
            : 1.1 + random() * 1.9;
      this.next = time + ACT_TIMING.arm[0] + ACT_TIMING.arm[1] + hold;
    }
    for (const k of ACT_CHANNELS) out[k] = this.sample(k, time);
    return out;
  }

  /** 從正面重新開始（關掉再開、換模型） */
  reset(): void {
    for (const s of Object.values(this.segments))
      Object.assign(s, { from: 0, to: 0, start: 0, duration: 1 });
    this.next = 0;
    this.last = -1;
  }
}

export const zeroAct = (): ActValues =>
  Object.fromEntries(ACT_CHANNELS.map((k) => [k, 0])) as ActValues;
