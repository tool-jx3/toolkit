/** 骨架：每個動作在每一格的關節位置（規格 1.3）。同樣的格子永遠算出同樣的姿勢 */
import type { ActionId, HeightId, ItemId, Look } from '../parts';
import { GROUND } from './pen';

export type P2 = readonly [number, number];
/** 手臂：0＝垂下，90＝往前（右）伸直，180＝舉高；bend 是手肘往前彎幾度 */
export type Arm = readonly [angle: number, bend: number];
/** 腳踝離站直的位置多遠；y 是抬起來幾格 */
export type Foot = readonly [x: number, lift: number];
export type Mood = 'plain' | 'blink' | 'hurt' | 'down' | 'closed' | 'happy' | 'shout' | 'talk';
export type FxKind =
  | 'slash'
  | 'thrust'
  | 'muzzle'
  | 'arrow'
  | 'magic'
  | 'burst'
  | 'impact'
  | 'punch'
  | 'guard'
  | 'dust'
  | 'zzz'
  | 'notes'
  | 'words';
export interface Pose {
  /** 整個人往右、往下 */
  x: number;
  y: number;
  /** 上半身往下幾格（膝蓋彎） */
  bob: number;
  /** 上半身往前傾幾格 */
  lean: number;
  /** 頭另外移動 */
  head: P2;
  near: Arm;
  far: Arm;
  nearFoot: Foot;
  farFoot: Foot;
  /** 頭髮、披風、裙襬往後飄幾格 */
  sway: number;
  /** 尾巴、翅膀 -1～1 */
  wag: number;
  mood: Mood;
  /** 右手的東西朝哪裡（0＝往前，90＝往上）；不給時照東西自己的角度 */
  tool?: number;
  lie?: boolean;
  sit?: boolean;
  /** 特效與進度 0～1 */
  fx?: readonly [FxKind, number];
  /** 整個人閃白 */
  flash?: boolean;
}

export type AttackKind = 'swing' | 'thrust' | 'gun' | 'bow' | 'magic' | 'punch';
export const ATTACK: Record<ItemId, AttackKind> = {
  none: 'punch',
  sword: 'swing',
  greatsword: 'swing',
  katana: 'swing',
  rapier: 'thrust',
  dagger: 'thrust',
  axe: 'swing',
  hammer: 'swing',
  spear: 'thrust',
  scythe: 'swing',
  staff: 'magic',
  wand: 'magic',
  broom: 'swing',
  bow: 'bow',
  pistol: 'gun',
  rifle: 'gun',
  bat: 'swing',
  umbrella: 'thrust',
  fan: 'magic',
  flag: 'swing',
  mic: 'magic',
  magnifier: 'swing',
  flashlight: 'swing',
  torch: 'swing',
  lantern: 'swing',
  fish: 'swing',
};
/** 平常拿著時朝哪裡 */
export const REST: Record<ItemId, number> = {
  none: 0,
  sword: 52,
  greatsword: 58,
  katana: 42,
  rapier: 48,
  dagger: 40,
  axe: 62,
  hammer: 66,
  spear: 78,
  scythe: 82,
  staff: 84,
  wand: 58,
  broom: 78,
  bow: 90,
  pistol: 8,
  rifle: 28,
  bat: 56,
  umbrella: 70,
  fan: 60,
  flag: 82,
  mic: 100,
  magnifier: 64,
  flashlight: 4,
  torch: 72,
  lantern: -90,
  fish: 50,
};

/** 一輪幾秒 */
export const SECONDS: Record<ActionId, number> = {
  walk: 0.72,
  idle: 1.1,
  run: 0.5,
  jump: 0.75,
  attack: 0.6,
  cast: 0.96,
  guard: 0.9,
  hurt: 0.5,
  down: 0.9,
  wave: 0.72,
  cheer: 0.64,
  talk: 0.88,
  sit: 1.2,
  sleep: 1.8,
};
/** 頭尾接不起來的動作：最後一格停久一點 */
export const HOLD: Partial<Record<ActionId, number>> = { down: 0.9, hurt: 0.15, attack: 0.12 };

const base = (): Pose => ({
  x: 0,
  y: 0,
  bob: 0,
  lean: 0,
  head: [0, 0],
  near: [-10, 14],
  far: [18, 26],
  nearFoot: [0, 0],
  farFoot: [0, 0],
  sway: 0,
  wag: 0,
  mood: 'plain',
});
/** 照進度在幾個關鍵姿勢裡挑一個（像素動畫不補間，動作才俐落） */
const step = <T>(p: number, list: readonly T[]): T =>
  list[Math.min(list.length - 1, Math.max(0, Math.floor(p * list.length + 1e-6)))]!;
const TAU = Math.PI * 2;

/** 捧在胸前的東西：走路、站著時左手彎起來 */
const CARRY: ReadonlySet<Look['off']> = new Set([
  'book',
  'orb',
  'teddy',
  'bouquet',
  'potion',
  'torch',
  'lantern',
]);
const CALM: ReadonlySet<ActionId> = new Set(['walk', 'idle', 'talk', 'sit', 'wave', 'run', 'jump']);
/** 第 i 格（一共 n 格）的姿勢 */
export function poseOf(
  action: ActionId,
  look: Pick<Look, 'item' | 'off'>,
  i: number,
  n: number,
): Pose {
  const p = rawPose(action, look, i, n);
  if (!CALM.has(action) || !CARRY.has(look.off)) return p;
  return { ...p, near: look.off === 'torch' ? [44, 40] : [-4 + p.near[0] * 0.12, 74] };
}
function rawPose(action: ActionId, look: Pick<Look, 'item' | 'off'>, i: number, n: number): Pose {
  const p = (((i % n) + n) % n) / n;
  const a = p * TAU;
  const s = Math.sin(a);
  const c = Math.cos(a);
  const o = base();
  const armed = look.item !== 'none';
  const wave4 = Math.round(s);
  switch (action) {
    case 'walk': {
      const deep = Math.abs(c) > 0.6;
      return {
        ...o,
        bob: deep ? 1 : 0,
        near: [-32 * c - 2, 16],
        far: armed ? [30 + 8 * c, 34] : [30 * c + 10, 22],
        nearFoot: [5.2 * c, Math.max(0, -s) * 2.6],
        farFoot: [-5.2 * c, Math.max(0, s) * 2.6],
        sway: 1 + (deep ? 0 : 1),
        wag: s,
      };
    }
    case 'run': {
      const air = Math.abs(s) > 0.6;
      return {
        ...o,
        y: air ? -2 : 0,
        bob: air ? 0 : 1,
        lean: 2,
        head: [1, 0],
        near: [-52 * c - 8, 70],
        far: armed ? [28 + 24 * c, 60] : [52 * c + 8, 70],
        nearFoot: [6.6 * c, Math.max(0, -s) * 5 + (c < -0.6 ? 2.4 : 0)],
        farFoot: [-6.6 * c, Math.max(0, s) * 5 + (c > 0.6 ? 2.4 : 0)],
        sway: 4 + (air ? 1 : 0),
        wag: s,
        fx: ['dust', p],
      };
    }
    case 'idle': {
      const down = s > 0.3 || (n <= 4 && i % n === 2);
      return {
        ...o,
        bob: down ? 1 : 0,
        near: [-8, 12 + (down ? 8 : 0)],
        sway: wave4 > 0 ? 1 : 0,
        wag: s,
        mood: i % n === n - 1 ? 'blink' : 'plain',
      };
    }
    case 'jump': {
      const k = step(p, [0, 1, 2, 3, 4, 5] as const);
      const y = [0, -9, -14, -15, -9, 0][k]!;
      const crouch = k === 0 || k === 5;
      return {
        ...o,
        y,
        bob: crouch ? 3 : 0,
        near: crouch ? [-30, 20] : k < 3 ? [-60, 20] : [-95, 10],
        far: crouch ? [10, 40] : armed ? [60, 40] : k < 3 ? [130, 20] : [95, 10],
        nearFoot: crouch ? [-1, 0] : k < 3 ? [-3, 1] : [-1, 2],
        farFoot: crouch ? [1, 0] : k < 3 ? [3, 4] : [3, 3],
        sway: [0, 1, 1, 0, -1, 1][k]!,
        wag: [0, -1, -1, 0, 1, 0][k]!,
        mood: crouch ? 'plain' : 'happy',
        fx: k === 5 ? ['dust', 0] : undefined,
      };
    }
    case 'attack':
      return attack(o, ATTACK[look.item], p);
    case 'cast': {
      const k = step(p, [0, 1, 2, 3, 4, 5] as const);
      const up = k > 0 && k < 5;
      return {
        ...o,
        y: up ? -1 : 0,
        near: up ? [70, 40] : [20, 40],
        far: up ? [102, 0] : [60, 40],
        nearFoot: [-2, 0],
        farFoot: [2, 0],
        tool: up ? 86 : undefined,
        sway: up ? (k % 2 ? 2 : 3) : 0,
        wag: up ? 1 : 0,
        mood: k === 1 || k === 2 ? 'closed' : up ? 'shout' : 'plain',
        fx: ['magic', p],
      };
    }
    case 'guard': {
      const shield = look.off === 'shield' || look.off === 'kite';
      const push = s > 0.4 ? 1 : 0;
      return {
        ...o,
        x: -push,
        bob: 2,
        lean: 1,
        near: shield ? [78, 24] : [66, 66],
        far: armed ? [86, 0] : [70, 60],
        nearFoot: [-3, 0],
        farFoot: [3, 0],
        tool: armed ? 96 : undefined,
        sway: push,
        fx: ['guard', p],
      };
    }
    case 'hurt': {
      const k = step(p, [0, 1, 2, 3] as const);
      return {
        ...o,
        x: [-1, -3, -2, -1][k]!,
        y: k === 1 ? -1 : 0,
        bob: k === 0 ? 1 : 0,
        lean: [-1, -2, -1, 0][k]!,
        head: [[-1, -2, -1, 0][k]!, k === 1 ? 1 : 0],
        near: [-60 + k * 12, 20],
        far: [70 - k * 12, 30],
        nearFoot: [-1, k === 1 ? 1 : 0],
        farFoot: [2, k === 1 ? 2 : 0],
        tool: armed ? 20 : undefined,
        sway: [-2, -3, -1, 0][k]!,
        wag: -1,
        mood: k < 3 ? 'hurt' : 'plain',
        flash: k === 0,
        fx: k < 3 ? ['impact', k / 3] : undefined,
      };
    }
    case 'down': {
      const k = step(p, [0, 1, 2, 3, 4, 5] as const);
      if (k >= 3)
        return {
          ...o,
          y: 0,
          near: [-20, 0],
          far: [40, 10],
          tool: 80,
          farFoot: [2, 0],
          mood: 'down',
          lie: true,
          fx: k === 3 ? ['dust', 0] : undefined,
        };
      return {
        ...o,
        x: -k,
        bob: [0, 3, 6][k]!,
        lean: [-2, -1, 0][k]!,
        head: [[-1, 0, 1][k]!, k],
        near: [-40 + k * 20, 20],
        far: [50 - k * 20, 20],
        nearFoot: [-2, 0],
        farFoot: [2, 0],
        tool: 10 - k * 12,
        sway: [-2, 0, 1][k]!,
        mood: 'hurt',
        flash: k === 0,
      };
    }
    case 'wave':
      return {
        ...o,
        near: [-10, 14],
        far: armed ? [100 + 8 * s, 0] : [116 + 14 * s, 14 + 14 * s],
        bob: wave4 > 0 ? 1 : 0,
        wag: s,
        mood: 'happy',
        tool: armed ? 84 + 12 * s : undefined,
      };
    case 'cheer': {
      const up = s > 0.1 || (n <= 4 && i % n === 1);
      return {
        ...o,
        y: up ? -4 : 0,
        bob: up ? 0 : 1,
        near: up ? [-128, -10] : [-100, -20],
        far: up ? [armed ? 108 : 126, 6] : [96, 6],
        nearFoot: up ? [-2, 1] : [0, 0],
        farFoot: up ? [2, 2] : [0, 0],
        sway: up ? -1 : 1,
        wag: up ? 1 : -1,
        mood: 'happy',
        tool: armed ? (up ? 88 : 74) : undefined,
      };
    }
    case 'talk': {
      const k = step(p, [0, 1, 2, 3] as const);
      return {
        ...o,
        bob: k === 2 ? 1 : 0,
        near: [-8, 14],
        far: [40 + (k % 2) * 14, 70],
        wag: s,
        mood: k === 3 ? 'plain' : k === 1 ? 'talk' : k === 0 ? 'talk' : 'shout',
        fx: ['words', p],
      };
    }
    case 'sit':
      return {
        ...o,
        sit: true,
        bob: 0,
        near: [-34, 6],
        far: [30, 30],
        head: [0, s > 0.4 ? 1 : 0],
        wag: s,
        mood: i % n === n - 1 ? 'blink' : 'plain',
      };
    case 'sleep':
      return {
        ...o,
        near: [6, 30],
        far: [20, 40],
        tool: 80,
        mood: 'closed',
        lie: true,
        fx: ['zzz', p],
      };
  }
}
function attack(o: Pose, kind: AttackKind, p: number): Pose {
  const k = step(p, [0, 1, 2, 3, 4, 5] as const);
  const stance = { nearFoot: [-3, 0] as Foot, farFoot: [3, 0] as Foot };
  if (kind === 'swing')
    return {
      ...o,
      ...stance,
      x: [-1, -2, 3, 4, 3, 1][k]!,
      bob: [0, 0, 1, 2, 2, 1][k]!,
      lean: [-1, -1, 1, 2, 1, 0][k]!,
      near: [[30, 50, -40, -60, -50, -20][k]!, 20],
      far: [[92, 104, 100, 62, 40, 26][k]!, [0, 0, 0, 0, 6, 20][k]!],
      tool: [82, 100, 58, -18, -46, 10][k]!,
      sway: [0, -1, 2, 3, 2, 1][k]!,
      wag: [0, -1, 1, 1, 0, 0][k]!,
      mood: k > 0 && k < 5 ? 'shout' : 'plain',
      fx: k === 2 ? ['slash', 0] : k === 3 ? ['slash', 0.4] : k === 4 ? ['slash', 0.8] : undefined,
    };
  if (kind === 'thrust')
    return {
      ...o,
      ...stance,
      x: [-1, -3, 4, 5, 3, 1][k]!,
      bob: [1, 2, 1, 1, 1, 0][k]!,
      lean: [0, -1, 2, 2, 1, 0][k]!,
      near: [[20, 40, -60, -60, -40, -20][k]!, 20],
      far: [[50, -20, 88, 90, 70, 40][k]!, [50, 100, 2, 0, 20, 30][k]!],
      tool: [20, 2, 0, 0, 10, 30][k]!,
      farFoot: [k === 2 || k === 3 ? 6 : 3, 0],
      sway: [0, -1, 3, 2, 1, 0][k]!,
      mood: k > 0 && k < 4 ? 'shout' : 'plain',
      fx: k === 2 ? ['thrust', 0] : k === 3 ? ['thrust', 0.5] : undefined,
    };
  if (kind === 'gun') {
    const shot = k === 2 || k === 4;
    return {
      ...o,
      ...stance,
      x: shot ? -1 : 0,
      lean: shot ? -1 : 0,
      near: [76, 30],
      far: [shot ? 98 : 88, 6],
      tool: shot ? 14 : 0,
      sway: shot ? -1 : 0,
      fx: shot ? ['muzzle', 0] : k === 3 || k === 5 ? ['muzzle', 0.6] : undefined,
    };
  }
  if (kind === 'bow')
    return {
      ...o,
      ...stance,
      lean: [0, -1, -1, 0, 0, 0][k]!,
      near: [[70, 72, 72, 40, 10, 0][k]!, [30, 60, 84, 60, 30, 20][k]!],
      far: [90, 0],
      tool: 90,
      sway: k === 3 ? 1 : 0,
      fx: k < 3 ? ['arrow', -1 + k * 0.4] : ['arrow', (k - 3) / 3],
    };
  if (kind === 'magic')
    return {
      ...o,
      ...stance,
      x: k === 3 || k === 4 ? 2 : 0,
      near: [k > 2 ? -30 : 30, 30],
      far: [[70, 100, 106, 92, 88, 60][k]!, [40, 0, 0, 0, 4, 30][k]!],
      tool: [80, 88, 94, 20, 24, 60][k]!,
      sway: [0, 1, 1, 3, 2, 0][k]!,
      mood: k > 1 && k < 5 ? 'shout' : 'plain',
      fx: ['burst', p],
    };
  return {
    ...o,
    ...stance,
    x: [-1, -2, 3, 4, 2, 0][k]!,
    bob: 1,
    lean: [-1, -1, 2, 2, 1, 0][k]!,
    near: [[50, 60, -30, -40, 20, 40][k]!, [90, 100, 80, 70, 80, 90][k]!],
    far: [[60, -10, 90, 92, 70, 60][k]!, [90, 120, 0, 0, 60, 90][k]!],
    farFoot: [k === 2 || k === 3 ? 5 : 3, 0],
    sway: [0, -1, 2, 2, 1, 0][k]!,
    mood: k === 2 || k === 3 ? 'shout' : 'plain',
    fx: k === 2 ? ['punch', 0] : k === 3 ? ['punch', 0.5] : undefined,
  };
}

/* ---------- 關節 ---------- */

export interface Joints {
  /** 上半身、頭移動多少 */
  body: P2;
  head: P2;
  near: { shoulder: P2; elbow: P2; hand: P2 };
  far: { shoulder: P2; elbow: P2; hand: P2 };
  nearLeg: { hip: P2; knee: P2; ankle: P2 };
  farLeg: { hip: P2; knee: P2; ankle: P2 };
}
/** 高矮：腿多長（往上推幾格） */
export const TALL: Record<HeightId, number> = { small: -2, normal: 0, tall: 2 };
const rad = (d: number) => (d * Math.PI) / 180;
const reach = (p: P2, deg: number, len: number): P2 => [
  p[0] + Math.sin(rad(deg)) * len,
  p[1] + Math.cos(rad(deg)) * len,
];
/** 兩節的腿：膝蓋往前彎 */
function leg(hip: P2, ankle: P2, len: number) {
  const dx = ankle[0] - hip[0];
  const dy = ankle[1] - hip[1];
  const d = Math.max(0.01, Math.hypot(dx, dy));
  const h = Math.sqrt(Math.max(0, len * len - (d / 2) ** 2));
  return {
    hip,
    knee: [hip[0] + dx / 2 + (dy / d) * h, hip[1] + dy / 2 - (dx / d) * h] as P2,
    ankle,
  };
}
export function jointsOf(p: Pose, height: HeightId): Joints {
  const up = TALL[height];
  const bx = p.x + p.lean;
  const by = p.y + p.bob - up + (p.sit ? 7 + up : 0);
  const arm = (x: number, [a, b]: Arm) => {
    const shoulder: P2 = [x + bx, 36 + by];
    const elbow = reach(shoulder, a, 4.2);
    return { shoulder, elbow, hand: reach(elbow, a + b, 4.4) };
  };
  const foot = (x: number, [dx, lift]: Foot): P2 => [x + p.x + dx, GROUND - 3 + p.y - lift];
  const hy = 47 + p.y + p.bob - up;
  const len = 4.7 + up / 2;
  const legs = p.sit
    ? {
        nearLeg: {
          hip: [30 + p.x, 54] as P2,
          knee: [36.4 + p.x, 53.4] as P2,
          ankle: [42.6 + p.x + up / 2, 56] as P2,
        },
        farLeg: {
          hip: [34 + p.x, 53] as P2,
          knee: [40.4 + p.x, 52.2] as P2,
          ankle: [46.6 + p.x + up / 2, 55] as P2,
        },
      }
    : {
        nearLeg: leg([30 + p.x + p.lean * 0.5, hy], foot(30, p.nearFoot), len),
        farLeg: leg([34.6 + p.x + p.lean * 0.5, hy], foot(34.6, p.farFoot), len),
      };
  return {
    body: [bx, by],
    head: [bx + p.head[0], by + p.head[1]],
    near: arm(28.4, p.near),
    far: arm(37.2, p.far),
    ...legs,
  };
}
