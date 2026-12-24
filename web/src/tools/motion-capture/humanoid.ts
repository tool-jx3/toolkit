/**
 * 人偶的動作 → VRM 的標準骨架（規格 3.3）。純計算，不碰模型檔；看模型、存 VRMA、存 BVH 都用這一份。
 *
 * VRM 的標準骨架是 T 字站姿、每一節的座標軸都和地面平行、臉朝 +z、單位公尺；
 * 人偶是手垂下來的立正，所以手臂那幾節要先把 T 字轉成垂下來，再照人偶轉。
 */
import { MathUtils, Quaternion, Vector3 } from 'three';
import {
  type Fingers,
  JOINTS,
  type Joint,
  metricsOf,
  parentOf,
  SIDES,
  type Side,
  STANDARD,
  signOf,
} from '@/core/doll/skeleton';
import type { Moment } from './motion';

const FINGER = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'] as const;
type FingerPart = 'Metacarpal' | 'Proximal' | 'Intermediate' | 'Distal';
const partsOf = (f: (typeof FINGER)[number]): FingerPart[] =>
  f === 'Thumb' ? ['Metacarpal', 'Proximal', 'Distal'] : ['Proximal', 'Intermediate', 'Distal'];

/** 骨頭的名字與父節點（VRM 1.0 的名字），父節點排在前面 */
export const BONE_PARENT: ReadonlyMap<string, string | null> = (() => {
  const m = new Map<string, string | null>([
    ['hips', null],
    ['spine', 'hips'],
    ['chest', 'spine'],
    ['upperChest', 'chest'],
    ['neck', 'upperChest'],
    ['head', 'neck'],
  ]);
  for (const s of ['left', 'right']) {
    m.set(`${s}Shoulder`, 'upperChest');
    m.set(`${s}UpperArm`, `${s}Shoulder`);
    m.set(`${s}LowerArm`, `${s}UpperArm`);
    m.set(`${s}Hand`, `${s}LowerArm`);
    m.set(`${s}UpperLeg`, 'hips');
    m.set(`${s}LowerLeg`, `${s}UpperLeg`);
    m.set(`${s}Foot`, `${s}LowerLeg`);
    m.set(`${s}Toes`, `${s}Foot`);
    for (const f of FINGER) {
      let up = `${s}Hand`;
      for (const p of partsOf(f)) {
        m.set(`${s}${f}${p}`, up);
        up = `${s}${f}${p}`;
      }
    }
  }
  return m;
})();
export const BONES: readonly string[] = [...BONE_PARENT.keys()];

const FROM: Partial<Record<string, Joint>> = {
  hips: 'hips',
  spine: 'waist',
  chest: 'chest',
  upperChest: 'chest',
  neck: 'neck',
  head: 'head',
};
for (const s of SIDES) {
  const n = s === 'L' ? 'left' : 'right';
  Object.assign(FROM, {
    [`${n}Shoulder`]: `clav${s}`,
    [`${n}UpperArm`]: `arm${s}`,
    [`${n}LowerArm`]: `fore${s}`,
    [`${n}Hand`]: `hand${s}`,
    [`${n}UpperLeg`]: `thigh${s}`,
    [`${n}LowerLeg`]: `shin${s}`,
    [`${n}Foot`]: `foot${s}`,
    [`${n}Toes`]: `toe${s}`,
  });
}
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
/** T 字的手臂 → 垂下來 */
const DROP: Record<Side, Quaternion> = {
  L: new Quaternion().setFromAxisAngle(Z, -Math.PI / 2),
  R: new Quaternion().setFromAxisAngle(Z, Math.PI / 2),
};
const armSide = (bone: string): Side | null =>
  /(UpperArm|LowerArm|Hand)$/.test(bone) ? (bone.startsWith('left') ? 'L' : 'R') : null;

/** 一個模型立正（T 字）時每根骨頭在哪裡（公尺，臉朝 +z、地面 y＝0）；沒有的骨頭不列 */
export type Rest = ReadonlyMap<string, Vector3>;
/** 模型沒有的骨頭跳過，找到有的那一根 */
export function parentIn(rest: { has(bone: string): boolean }, bone: string): string | null {
  let p = BONE_PARENT.get(bone) ?? null;
  while (p && !rest.has(p)) p = BONE_PARENT.get(p) ?? null;
  return p;
}

/** 手指每一節在 T 字的手上轉多少 */
function fingerTurns(f: Fingers, side: Side): Map<string, Quaternion> {
  const out = new Map<string, Quaternion>();
  const s = signOf(side);
  const n = side === 'L' ? 'left' : 'right';
  const deg = MathUtils.DEG2RAD;
  const curl = (a: number) => new Quaternion().setFromAxisAngle(Z, -a * s * deg);
  const fan = (a: number) => new Quaternion().setFromAxisAngle(Y, -a * s * deg);
  const hook = f.hook / 100;
  const spread = { Index: 1, Middle: 0.3, Ring: -0.4, Little: -1.1 } as const;
  for (const [name, key] of [
    ['Index', 'index'],
    ['Middle', 'middle'],
    ['Ring', 'ring'],
    ['Little', 'pinky'],
  ] as const) {
    const c = f[key] / 100;
    out.set(
      `${n}${name}Proximal`,
      fan(spread[name] * (f.spread / 100) * 16 * (1 - c * 0.8)).multiply(curl(82 * c * (1 - hook))),
    );
    out.set(`${n}${name}Intermediate`, curl(98 * c + 25 * hook * (1 - c)));
    out.set(`${n}${name}Distal`, curl(60 * c));
  }
  /* 大拇指：0＝張開，100＝壓在拳頭上，−100＝往上翹 */
  const t = MathUtils.clamp(f.thumb / 100, -1, 1);
  const fold = Math.max(0, t);
  const up = Math.max(0, -t);
  out.set(`${n}ThumbMetacarpal`, curl(28 * fold).multiply(fan(-22 * fold + 24 * up)));
  out.set(`${n}ThumbProximal`, fan(-34 * fold + 4 * up));
  out.set(`${n}ThumbDistal`, fan(-48 * fold + 4 * up));
  return out;
}

export interface HumanPose {
  /** 每根骨頭相對父骨頭轉多少 */
  turns: Map<string, Quaternion>;
  /** 骨盆的位置（公尺） */
  hips: Vector3;
}
/** 每根骨頭朝哪邊（地面的座標） */
function worldTurns(m: Moment): Map<string, Quaternion> {
  const doll = new Map<Joint, Quaternion>();
  JOINTS.forEach((j, i) => {
    const p = parentOf(j);
    doll.set(j, p ? doll.get(p)!.clone().multiply(m.turns[i]!) : m.turns[i]!.clone());
  });
  const out = new Map<string, Quaternion>();
  for (const bone of BONES) {
    const j = FROM[bone];
    if (!j) continue;
    const side = armSide(bone);
    out.set(bone, side ? doll.get(j)!.clone().multiply(DROP[side]) : doll.get(j)!);
  }
  return out;
}

/** 碰到地面的地方：哪根骨頭、離它多遠（立正時的方向，公尺）、多粗 */
interface Pad {
  bone: string;
  at: Vector3;
  r: number;
}
const padCache = new WeakMap<Rest, Pad[]>();
function padsOf(rest: Rest): Pad[] {
  const hit = padCache.get(rest);
  if (hit) return hit;
  const out: Pad[] = [];
  const k = rest.get('hips')!.y;
  const add = (bone: string, at: Vector3, r: number) => {
    if (rest.has(bone)) out.push({ bone, at, r });
  };
  for (const n of ['left', 'right']) {
    const foot = rest.get(`${n}Foot`);
    const toes = rest.get(`${n}Toes`);
    if (foot) {
      add(`${n}Foot`, new Vector3(0, -foot.y, -0.04 * k), 0);
      /* 沒有腳趾的模型：腳掌前端大概在腳踝前面 */
      if (!toes) add(`${n}Foot`, new Vector3(0, -foot.y, 0.17 * k), 0);
    }
    if (toes) {
      add(`${n}Toes`, new Vector3(0, -toes.y, 0), 0);
      add(`${n}Toes`, new Vector3(0, -toes.y, 0.07 * k), 0);
    }
    add(`${n}LowerLeg`, new Vector3(), 0.055 * k);
    add(`${n}Hand`, new Vector3(), 0.03 * k);
    add(`${n}LowerArm`, new Vector3(), 0.04 * k);
  }
  add('hips', new Vector3(0, -0.04 * k, 0), 0.1 * k);
  add('chest', new Vector3(), 0.1 * k);
  add('head', new Vector3(0, 0.1 * k, 0), 0.11 * k);
  padCache.set(rest, out);
  return out;
}
const DOLL = metricsOf(STANDARD);

export function humanPose(m: Moment, rest: Rest): HumanPose {
  const world = worldTurns(m);
  const turns = new Map<string, Quaternion>();
  const place = new Map<string, Vector3>();
  const fingers = new Map([...fingerTurns(m.hands.L, 'L'), ...fingerTurns(m.hands.R, 'R')]);
  for (const bone of BONES) {
    if (!rest.has(bone)) continue;
    const finger = fingers.get(bone);
    if (finger) {
      turns.set(bone, finger);
      continue;
    }
    const q = world.get(bone)!;
    const p = parentIn(rest, bone);
    turns.set(bone, p ? world.get(p)!.clone().invert().multiply(q) : q.clone());
    place.set(
      bone,
      p
        ? rest
            .get(bone)!
            .clone()
            .sub(rest.get(p)!)
            .applyQuaternion(world.get(p)!)
            .add(place.get(p)!)
        : new Vector3(),
    );
  }
  let low = Number.POSITIVE_INFINITY;
  for (const { bone, at, r } of padsOf(rest))
    low = Math.min(low, place.get(bone)!.y + at.clone().applyQuaternion(world.get(bone)!).y - r);
  /* 照腿長換算走多遠、跳多高 */
  const k = rest.get('hips')!.y / DOLL.rest.hips.y;
  return {
    turns,
    hips: new Vector3(m.root[0] * k, m.root[2] * k - low, m.root[1] * k),
  };
}

/** 沒有模型時的標準身材（人偶的，T 字）：動作檔用 */
export const STANDARD_REST: Rest = (() => {
  const cm = 0.01 * DOLL.scale;
  const out = new Map<string, Vector3>();
  for (const bone of BONES) {
    const j = FROM[bone];
    if (!j) continue;
    const v = DOLL.rest[j].clone();
    if (bone === 'upperChest') v.y += 10;
    const side = armSide(bone);
    if (side) {
      const a = DOLL.rest[`arm${side}`];
      v.set(a.x + (a.y - v.y) * signOf(side), a.y, a.z);
    }
    out.set(bone, v.multiplyScalar(cm));
  }
  for (const s of SIDES) {
    const n = s === 'L' ? 'left' : 'right';
    const h = out.get(`${n}Hand`)!;
    const at = (x: number, y: number, z: number) =>
      new Vector3(h.x + x * signOf(s) * cm, h.y + y * cm, h.z + z * cm);
    const rows = { Index: 2.95, Middle: 0.95, Ring: -1.05, Little: -2.9 };
    for (const [f, z] of Object.entries(rows)) {
      const long = f === 'Little' ? 0.8 : 1;
      out.set(`${n}${f}Proximal`, at(9.2, 0, z));
      out.set(`${n}${f}Intermediate`, at(9.2 + 4.4 * long, 0, z));
      out.set(`${n}${f}Distal`, at(9.2 + 7.2 * long, 0, z));
    }
    out.set(`${n}ThumbMetacarpal`, at(1.9, -0.9, 2.3));
    out.set(`${n}ThumbProximal`, at(4.7, -1.8, 5.5));
    out.set(`${n}ThumbDistal`, at(7, -2.4, 7.6));
  }
  return out;
})();

/* ---------- 表情 ---------- */

export type FaceName =
  | 'blinkLeft'
  | 'blinkRight'
  | 'aa'
  | 'ou'
  | 'happy'
  | 'angry'
  | 'sad'
  | 'surprised';
export interface FacePose {
  weights: Record<FaceName, number>;
  /** 眼睛看哪邊（度）：往自己的左邊、往上 */
  look: [number, number];
}
/** power：0～2，表情放大多少 */
export function facePose(v: readonly number[] | null, power: number): FacePose | null {
  if (!v) return null;
  const [blinkL, blinkR, jaw, pucker, smile, frown, up, down, eyeX, eyeY] = v as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const c = (x: number) => MathUtils.clamp(x, 0, 1);
  /* 模型看人時，眼睛張著也有一點點數字：扣掉再放大 */
  const lid = (x: number) => c((x - 0.22) / 0.33);
  const strong = (x: number, floor: number, gain: number) => c((x - floor) * gain * power);
  const smiling = strong(smile, 0.12, 1.1);
  return {
    weights: {
      blinkLeft: lid(blinkL),
      blinkRight: lid(blinkR),
      aa: strong(jaw, 0.04, 1.7),
      ou: strong(pucker, 0.3, 0.9) * (1 - c(jaw)),
      happy: smiling,
      angry: strong(down, 0.3, 0.9) * (1 - smiling),
      sad: strong(frown, 0.2, 0.9) * (1 - smiling),
      surprised: strong(up, 0.4, 0.8) * (1 - smiling),
    },
    look: [eyeX * 26, eyeY * 18],
  };
}
/** 沒抓到臉時自己眨眼：每 3.4 秒一次；loop 秒的動作裡會眨整數次，接得起來 */
export function autoBlink(t: number, loop: number): number {
  const every = loop > 0 ? loop / Math.max(1, Math.round(loop / 3.4)) : 3.4;
  const at = MathUtils.euclideanModulo(t, every) - every * 0.62;
  const k = 1 - Math.abs(at) / 0.09;
  return MathUtils.smoothstep(k, 0, 0.75);
}
