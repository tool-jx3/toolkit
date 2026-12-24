/** 認骨頭、擺姿勢（規格 3.6）：認得 VRM、Mixamo、Blender、VRoid 常見的骨頭名字，把任何站姿先換成 T 字再擺 */
import { type Bone, type Object3D, Quaternion, Vector3 } from 'three';
import { castEntry, poseOf } from '@/core/doll/library';
import { JOINTS, toQuat } from '@/core/doll/skeleton';
import { BONES, humanPose, parentIn, type Rest } from '@/tools/motion-capture/humanoid';

/** 骨頭名字 → VRM 的標準名字；認不出來是 null */
export function humanName(raw: string): string | null {
  let s = raw
    .replace(/^.*[:|]/, '')
    .replace(
      /^(mixamorig\d*|J_(Bip|Sec|Adj)|Bip\d*|ValveBiped|DEF|ORG|CC_Base|Armature)[ _.-]*/i,
      '',
    )
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  let side = '';
  const m = /(^|\s)(left|right|l|r)(\s|$)/.exec(s) ?? /^(left|right)()/.exec(s);
  if (m) {
    side = (m[2] || m[1])!.startsWith('l') ? 'left' : 'right';
    s = s.replace(m[0], ' ').replace(/^c /, '').trim();
  }
  s = s.replace(/^c /, '').replace(/\s+/g, '');
  if (/twist|roll|end|tip|ik|pole|helper|bust|breast|hair|skirt|eye|jaw/.test(s)) return null;
  if (!side) {
    if (/^(hips?|pelvis)$/.test(s)) return 'hips';
    if (/^(spine|spine0*1?|abdomen|waist)$/.test(s)) return 'spine';
    if (/^(chest|spine0*2|torso)$/.test(s)) return 'chest';
    if (/^(upperchest|spine0*3)$/.test(s)) return 'upperChest';
    if (/^neck(0*1)?$/.test(s)) return 'neck';
    if (s === 'head') return 'head';
    return null;
  }
  const finger = /(thumb|index|middle|ring|little|pinky)/.exec(s)?.[1];
  if (finger) {
    const name = finger === 'pinky' ? 'Little' : finger[0]!.toUpperCase() + finger.slice(1);
    const words =
      finger === 'thumb'
        ? ['metacarpal', 'proximal', 'distal']
        : ['proximal', 'intermediate', 'distal'];
    let n = words.findIndex((w) => s.includes(w));
    if (n < 0) n = Number(/(\d)$/.exec(s)?.[1] ?? 0) - 1;
    if (n < 0 || n > 2) return null;
    return `${side}${name}${words[n]![0]!.toUpperCase()}${words[n]!.slice(1)}`;
  }
  const part = (
    [
      [/^(shoulder|clavicle|collar)\d?$/, 'Shoulder'],
      [/^(upperarm|arm|armupper)\d?$/, 'UpperArm'],
      [/^(lowerarm|forearm|elbow|armlower)\d?$/, 'LowerArm'],
      [/^(hand|wrist)$/, 'Hand'],
      [/^(upperleg|upleg|thigh|legupper)\d?$/, 'UpperLeg'],
      [/^(lowerleg|leg|calf|shin|knee|leglower)\d?$/, 'LowerLeg'],
      [/^(foot|ankle)$/, 'Foot'],
      [/^(toes?|toebase|ball)$/, 'Toes'],
    ] as const
  ).find(([re]) => re.test(s));
  return part ? `${side}${part[1]}` : null;
}

export const NEEDED = [
  'hips',
  'head',
  ...['left', 'right'].flatMap((s) =>
    ['UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot'].map((p) => s + p),
  ),
];
/** 認出每一根；named 是檔案自己寫好的（VRM） */
export function findBones(
  root: Object3D,
  named?: ReadonlyMap<string, Object3D>,
): Map<string, Object3D> {
  const out = new Map(named);
  if (out.size) return out;
  const list: Object3D[] = [];
  root.traverse((o) => {
    if ((o as Bone).isBone) list.push(o);
  });
  for (const o of list) {
    const n = humanName(o.name);
    if (n && !out.has(n)) out.set(n, o);
  }
  /* 脊椎的編號有的從 0、有的從 1 開始：照順序排 */
  const back = list.filter((o) => /^(.*[:_ ])?spine[ ._]?\d*$/i.test(o.name));
  if (back.length > 1)
    ['spine', 'chest', 'upperChest'].forEach((k, i) => {
      const b = back[i];
      if (b) out.set(k, b);
    });
  return out;
}
export const missingBones = (m: ReadonlyMap<string, unknown>): string[] =>
  NEEDED.filter((n) => !m.has(n));

const X = new Vector3(1, 0, 0);
/** 模型的臉朝哪邊：左手要在 +x（度） */
export function facing(bones: ReadonlyMap<string, Object3D>): number {
  const l = bones.get('leftUpperArm') ?? bones.get('leftUpperLeg');
  const r = bones.get('rightUpperArm') ?? bones.get('rightUpperLeg');
  if (!l || !r) return 0;
  const d = l.getWorldPosition(new Vector3()).sub(r.getWorldPosition(new Vector3()));
  return (Math.atan2(d.z, d.x) * 180) / Math.PI;
}

/** 擺姿勢：root 之後的座標是「臉朝 +z、單位是身高」 */
export class Poser {
  private readonly kept: { o: Object3D; q: Quaternion; p: Vector3 }[] = [];
  private readonly turn = new Map<string, Quaternion>();
  private readonly rest = new Map<string, Vector3>();
  private readonly list: string[];
  constructor(
    private readonly bones: ReadonlyMap<string, Object3D>,
    private readonly space: Object3D,
  ) {
    space.updateWorldMatrix(true, true);
    this.list = BONES.filter((b) => bones.has(b));
    const inv = space.matrixWorld.clone().invert();
    const face = space.getWorldQuaternion(new Quaternion()).invert();
    const at = new Map<string, Vector3>();
    for (const b of this.list) {
      const o = bones.get(b)!;
      this.kept.push({ o, q: o.quaternion.clone(), p: o.position.clone() });
      at.set(b, o.getWorldPosition(new Vector3()).applyMatrix4(inv));
      this.turn.set(b, face.clone().multiply(o.getWorldQuaternion(new Quaternion())));
      this.rest.set(b, at.get(b)!.clone());
    }
    /* 手臂先扳成 T 字 */
    for (const side of ['left', 'right']) {
      const to = X.clone().multiplyScalar(side === 'left' ? 1 : -1);
      const chain = [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`];
      let fix = new Quaternion();
      let base = at.get(chain[0]!);
      chain.forEach((b, i) => {
        const p = at.get(b);
        const q = at.get(chain[i + 1] ?? '');
        if (!p || !base) return;
        if (q) fix = new Quaternion().setFromUnitVectors(q.clone().sub(p).normalize(), to);
        this.rest.set(b, base.clone());
        this.turn.set(b, fix.clone().multiply(this.turn.get(b)!));
        if (q) base = base.clone().addScaledVector(to, q.distanceTo(p));
      });
      const hand = at.get(chain[2]!);
      const now = this.rest.get(chain[2]!);
      if (!hand || !now) continue;
      for (const b of this.list) {
        if (!b.startsWith(side) || !/(Thumb|Index|Middle|Ring|Little)/.test(b)) continue;
        this.rest.set(b, at.get(b)!.clone().sub(hand).applyQuaternion(fix).add(now));
        this.turn.set(b, fix.clone().multiply(this.turn.get(b)!));
      }
    }
  }
  reset(): void {
    for (const { o, q, p } of this.kept) {
      o.quaternion.copy(q);
      o.position.copy(p);
    }
    this.space.updateWorldMatrix(true, true);
  }
  apply(id: string): void {
    this.reset();
    if (!id) return;
    const entry = poseOf(id);
    const f = entry && castEntry(entry)[0];
    if (!f || !this.rest.has('hips')) return;
    const pose = humanPose(
      {
        turns: JOINTS.map((j) => toQuat(j, f.joints[j])),
        root: [0, 0, 0],
        hands: f.hands,
        face: null,
      },
      this.rest as Rest,
    );
    const world = new Map<string, Quaternion>();
    const space = this.space.getWorldQuaternion(new Quaternion());
    const up = new Quaternion();
    for (const b of this.list) {
      const p = parentIn(this.rest, b);
      const t = pose.turns.get(b) ?? new Quaternion();
      const w = p ? world.get(p)!.clone().multiply(t) : t.clone();
      world.set(b, w);
      const o = this.bones.get(b)!;
      const want = space.clone().multiply(w).multiply(this.turn.get(b)!);
      o.parent?.updateWorldMatrix(true, false);
      if (o.parent) want.premultiply(o.parent.getWorldQuaternion(up).invert());
      o.quaternion.copy(want).normalize();
      if (b === 'hips') {
        const v = this.space.localToWorld(pose.hips.clone());
        o.position.copy(o.parent ? o.parent.worldToLocal(v) : v);
      }
    }
    this.space.updateWorldMatrix(true, true);
  }
}
