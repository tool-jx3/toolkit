/**
 * 姿勢待機（規格 F112、3.8）：停在一個姿勢，再緩進緩出換到下一個；眼睛先動，頭、身體、手臂依序跟上。
 *
 * 姿勢、時間與機率照 still2rig-psd（MIT）webui 的 idleChoreography.mjs；寫法是本站的：
 * 姿勢是一張數字表（左右對稱的項目另外標），每個姿勢帶著自己停多久，每個項目是一段「從 a 到 b、何時開始、走多久」的補間。
 * - 7 個姿勢（往旁邊看、歪頭、抬頭、低頭、手稍微舉起又放下、害羞地低頭把手收進來、手放在身前），左右隨機；
 *   換姿勢時 30% 回到正面（剛開始時不會），不連續兩次同一個姿勢（從其他的姿勢裡平均選）。
 * - 每個項目延遲與移動的秒數見 ACT_LAG；以三次的緩進緩出移動。亂數的取法和原作不同，序列不會逐步一樣。
 */

/** 姿勢待機的項目：視線 X／Y、角度 X／Y／Z、身體、手臂（舉高的度數）、手放在身前（0／1） */
export const ACT_KEYS = ['ex', 'ey', 'ax', 'ay', 'az', 'bd', 'arm', 'front'] as const;
export type ActKey = (typeof ACT_KEYS)[number];
export type ActValues = Record<ActKey, number>;

/** 每個項目在換姿勢之後 [幾秒開始, 走幾秒]：眼睛先動，頭、身體、手臂跟上；「手放在身前」只用來選圖 */
export const ACT_LAG: Readonly<Record<ActKey, readonly [number, number]>> = {
  ex: [0, 0.12],
  ey: [0, 0.12],
  ax: [0.06, 0.34],
  ay: [0.06, 0.34],
  az: [0.08, 0.4],
  bd: [0.16, 0.5],
  arm: [0.24, 0.42],
  front: [0.2, 0.05],
};

/** 左右對稱、往另一邊時要反過來的項目 */
const MIRRORED: ReadonlySet<ActKey> = new Set(['ax', 'az', 'bd', 'ex']);

/** 停的秒數：[最短, 再多最多] */
type HoldRange = readonly [number, number];
const HOLD_USUAL: HoldRange = [1.1, 1.9];

/** 姿勢：值依 ACT_KEYS 的順序（往右的那一邊；front 省略＝0）與停的秒數 */
export const ACT_SCENES: readonly { values: readonly number[]; hold: HoldRange }[] = [
  /* 往旁邊看 */
  { values: [0.8, 0, 0.85, 0.05, 0.38, 0.42, 2], hold: HOLD_USUAL },
  /* 歪頭 */
  { values: [0.25, 0.1, 0.25, -0.12, 0.85, -0.3, -2], hold: HOLD_USUAL },
  /* 抬頭 */
  { values: [0.4, 0.6, 0.4, 0.58, -0.14, 0.14, 3], hold: HOLD_USUAL },
  /* 低頭 */
  { values: [-0.25, -0.5, -0.2, -0.48, 0.28, 0.2, 0], hold: HOLD_USUAL },
  /* 小動作：手從裙子旁稍微舉起再放下（停得短） */
  { values: [0, 0.2, 0.14, 0.2, -0.34, -0.24, 9], hold: [0.55, 0.3] },
  /* 害羞地往下看，手再往內收一點 */
  { values: [0.3, -0.55, 0.3, -0.4, 0.45, -0.12, -5], hold: HOLD_USUAL },
  /* 面向前方，手放在腰前（停得久） */
  { values: [0, 0, 0.12, 0.1, 0.3, 0.1, 0, 1], hold: [2.4, 1.6] },
];

/** 上一個姿勢之後回到正面的機率 */
export const ACT_RETURN_CHANCE = 0.3;
/** 手臂走完的時間（換姿勢之後）：停的時間從這之後算 */
const ARM_DONE = ACT_LAG.arm[0] + ACT_LAG.arm[1];

/** 三次的緩進緩出（0～1） */
export function cubicGlide(t: number): number {
  const q = Math.min(1, Math.max(0, t));
  if (q < 0.5) return 4 * q * q * q;
  return 1 - (2 - 2 * q) ** 3 / 2;
}

/** 一個項目的補間：從 a 到 b，at 秒開始，走 span 秒 */
interface Tween {
  a: number;
  b: number;
  at: number;
  span: number;
}

export class IdleActing {
  private tweens = new Map<ActKey, Tween>(ACT_KEYS.map((k) => [k, { a: 0, b: 0, at: 0, span: 1 }]));
  /** 下一次換姿勢的時間（秒） */
  private due = 0;
  /** 上一個姿勢（null＝正面） */
  private prev: number | null = null;

  private valueAt(k: ActKey, now: number): number {
    const seg = this.tweens.get(k) as Tween;
    return seg.a + (seg.b - seg.a) * cubicGlide((now - seg.at) / seg.span);
  }

  /** 選下一個姿勢：null＝回到正面；不和上一個相同 */
  private pick(rnd: () => number): number | null {
    if (this.prev !== null && rnd() < ACT_RETURN_CHANCE) return null;
    const others = ACT_SCENES.length - (this.prev === null ? 0 : 1);
    const n = Math.floor(rnd() * others);
    return this.prev !== null && n >= this.prev ? n + 1 : n;
  }

  /** 換到新的姿勢：每個項目從目前的值開始走 */
  private cue(now: number, rnd: () => number): void {
    const scene = this.pick(rnd);
    const flip = scene === null ? 1 : rnd() < 0.5 ? -1 : 1;
    const chosen = scene === null ? null : ACT_SCENES[scene];
    ACT_KEYS.forEach((k, i) => {
      const base = chosen?.values[i] ?? 0;
      const seg = this.tweens.get(k) as Tween;
      const [delay, span] = ACT_LAG[k];
      seg.a = this.valueAt(k, now);
      seg.b = MIRRORED.has(k) ? base * flip : base;
      seg.at = now + delay;
      seg.span = span;
    });
    const [least, spread] = chosen?.hold ?? HOLD_USUAL;
    this.prev = scene;
    this.due = now + ARM_DONE + least + rnd() * spread;
  }

  /** 前進到 now（秒），寫出各項目的值；rnd 回傳 [0, 1) */
  advance(now: number, rnd: () => number, out: ActValues): ActValues {
    if (now >= this.due) this.cue(now, rnd);
    for (const k of ACT_KEYS) out[k] = this.valueAt(k, now);
    return out;
  }

  /** 從正面重新開始（關掉再開、換模型） */
  reset(): void {
    for (const seg of this.tweens.values()) Object.assign(seg, { a: 0, b: 0, at: 0, span: 1 });
    this.due = 0;
    this.prev = null;
  }
}

export const zeroAct = (): ActValues =>
  Object.fromEntries(ACT_KEYS.map((k) => [k, 0])) as ActValues;
