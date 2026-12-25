/** 照文件把一隻玩偶穿好、擺好。零件還沒做好的先留著舊的。 */
import { MathUtils, Matrix4, Vector3 } from 'three';
import { earInk, earSpec, eyeOn, type Fur, mouthOn, muzzleSpec } from './animals';
import { JOINTS } from './base';
import { itemOf } from './catalog';
import type { Doll } from './doll';
import type { FaceNow } from './face';
import type { Made } from './kit';
import { type Frame, poseOf, type V3 } from './poses';
import type { Prop } from './props';
import { type Act, type DollDoc, type Gaze, SLOTS, type Slot, type Wear } from './types';

const RAD = Math.PI / 180;
/** 手的中心到肩膀多遠 */
const REACH = 2.9;
const dark = (hex: string): number => {
  const n = Number.parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11;
};

/** 這隻玩偶用到的零件：部位 → 編號 */
export function keysOf(d: DollDoc, act: Pick<Act, 'prop'>): Map<string, string> {
  const m = new Map<string, string>();
  const { parts, wear } = d;
  const head = wear.head ? itemOf('head', wear.head.id) : null;
  const back = wear.back ? itemOf('back', wear.back.id) : null;
  const top = wear.top ? itemOf('top', wear.top.id) : null;
  const hood = !!head?.hideEars;
  m.set('fur', `fur:${parts.mark}`);
  if (parts.ears !== 'none' && !hood) m.set('ears', `ears:${parts.ears}:${earInk(parts.mark)}`);
  if (parts.horns !== 'none' && !hood) m.set('horns', `horns:${parts.horns}`);
  if (parts.coat !== 'none' && !hood)
    m.set('coat', `coat:${parts.coat}${head && !head.light ? ':low' : ''}`);
  m.set('muzzle', `muzzle:${parts.muzzle}`);
  if (parts.tail !== 'none' && !back?.hideTail) m.set('tail', `tail:${parts.tail}`);
  for (const s of SLOTS) {
    const w = wear[s];
    if (!w || (s === 'bottom' && top?.whole)) continue;
    m.set(s, `${s}:${w.id}`);
  }
  if (act.prop) m.set('prop', `prop:${act.prop.id}`);
  return m;
}
const ALL_SLOTS = ['fur', 'ears', 'horns', 'coat', 'muzzle', 'tail', ...SLOTS, 'prop'];

/** 穿上；回傳零件是不是都做好了 */
export function dress(
  doll: Doll,
  d: DollDoc,
  act: Pick<Act, 'prop'>,
  get: (key: string) => readonly Made[] | undefined,
): boolean {
  const keys = keysOf(d, act);
  let ready = true;
  for (const slot of ALL_SLOTS) {
    const key = keys.get(slot);
    if (!key) {
      doll.wear(slot, null);
      continue;
    }
    const made = get(key);
    if (!made) {
      ready = false;
      continue;
    }
    const w: Wear | null =
      slot === 'prop' ? act.prop : ((d.wear[slot as Slot] as Wear | undefined) ?? null);
    const colors = (w ?? d.fur) as unknown as Record<string, string>;
    doll.wear(slot, {
      key,
      made,
      paint: (ink, print) => ({
        a: colors[ink] ?? ink,
        ...(w && print ? { b: w.b, print: w.print, printSize: w.size } : null),
      }),
    });
  }
  /* 脖子上的東西：穿外套就往外一點，不要埋進領子 */
  doll.push('neck', d.wear.outer ? 0.38 : 0);
  return ready;
}

const LOOKS: Record<Gaze, readonly [number, number]> = {
  front: [0, 0],
  camera: [0, 0],
  left: [-1, 0],
  right: [1, 0],
  up: [0, 0.9],
  down: [0, -0.9],
};
export function faceNow(d: DollDoc, act: Act, look: readonly [number, number], open = 1): FaceNow {
  const m = muzzleSpec(d.parts.muzzle);
  const fur = d.fur as Fur;
  return {
    mood: act.mood,
    look,
    open,
    mouth: m.mouth,
    beak: !!m.beak,
    dark: dark(fur[eyeOn(d.parts.mark)]) < 110,
    darkMouth: dark(fur[mouthOn(d.parts.mark, d.parts.muzzle)]) < 100,
  };
}

const flipX = (v: V3 | undefined): V3 => (v ? [v[0], -v[1], -v[2]] : [0, 0, 0]);
/** 左右對調 */
const mirror = (f: Frame): Frame => ({
  ...f,
  x: -(f.x ?? 0),
  spin: flipX(f.spin),
  body: flipX(f.body),
  head: flipX(f.head),
  L: f.R,
  R: f.L,
  legL: f.legR,
  legR: f.legL,
});
const turn = (
  o: { rotation: { set: (x: number, y: number, z: number, order?: 'YXZ') => unknown } },
  v: V3 = [0, 0, 0],
) => o.rotation.set(v[0] * RAD, v[1] * RAD, v[2] * RAD, 'YXZ');
const down = new Vector3(0, -1, 0);
const m4 = new Matrix4();
const v1 = new Vector3();
const v2 = new Vector3();

/** 手要拿東西時放哪裡 */
function holding(p: Prop, low: boolean): { L?: V3; R?: V3 } {
  if (p.way === 'hug') return { L: [3.1, 2.3, 3.9], R: [3.1, 2.3, 3.9] };
  if (p.way === 'both') return {};
  if (p.way === 'hang') return { L: low ? [4.6, 2.2, 1.8] : [5.5, 3.9, 3.0] };
  if (p.way === 'palm') return { L: low ? [4.3, 2.3, 3.4] : [5.2, 3.8, 3.9] };
  return { L: low ? [4.7, 2.3, 2.8] : [5.8, 4.8, 3.9] };
}

/** 擺姿勢。cam：鏡頭從哪邊看（度），看鏡頭用 */
export function posture(
  doll: Doll,
  d: DollDoc,
  act: Act,
  t: number,
  cam: readonly [number, number],
  sway = 0,
  open = 1,
): void {
  const pose = poseOf(act.pose);
  let f = pose.at(t);
  /* 站著不動也會輕輕晃 */
  if (sway)
    f = {
      ...f,
      squash: (f.squash ?? 0) + sway * 0.016,
      head: [f.head?.[0] ?? 0, f.head?.[1] ?? 0, (f.head?.[2] ?? 0) + sway * 2.2],
    };
  if (act.flip) f = mirror(f);
  const { root, body, head } = doll;
  const prop = act.prop ? (itemOf('prop', act.prop.id) as Prop | null) : null;
  const side = act.flip ? 'R' : 'L';
  if (prop) {
    const h = holding(prop, act.low);
    if (prop.way === 'hug') f = { ...f, ...h };
    else if (h.L) f = { ...f, [side]: h.L };
  }
  const s = 1 + (f.squash ?? 0);
  root.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
  root.position.set(f.x ?? 0, f.lift ?? 0, f.z ?? 0);
  turn(root, f.spin);
  body.position.set(0, JOINTS.body[1] + (f.drop ?? 0), 0);
  turn(body, f.body);
  /* 頭：姿勢＋看的方向 */
  const h = f.head ?? [0, 0, 0];
  let [nod, yaw] = [h[0], h[1]];
  let look = LOOKS[act.gaze];
  if (act.gaze === 'camera') {
    const facing = (f.spin?.[1] ?? 0) + act.turn + (f.body?.[1] ?? 0);
    const want = MathUtils.euclideanModulo(cam[0] - facing + 180, 360) - 180;
    const k = Math.max(-68, Math.min(68, want));
    yaw = k;
    nod = Math.max(-24, Math.min(24, -cam[1] * 0.7)) + h[0] * 0.3 - (f.body?.[0] ?? 0) * 0.6;
    look = [Math.max(-1, Math.min(1, (want - k) / 30)), Math.max(-1, Math.min(1, cam[1] / 40))];
  } else {
    yaw += look[0] * 14;
    nod -= look[1] * 9;
  }
  turn(head, [nod, yaw, h[2]]);
  /* 腳與裙子 */
  const [lL, lR] = [f.legL ?? [0, 0], f.legR ?? [0, 0]];
  doll.leg.L.rotation.set(-lL[0] * RAD, 0, lL[1] * RAD, 'ZXY');
  doll.leg.R.rotation.set(-lR[0] * RAD, 0, -lR[1] * RAD, 'ZXY');
  const mid = (lL[0] + lR[0]) / 2;
  const spread = Math.abs(lL[0] - lR[0]) / 2 + Math.max(lL[1], lR[1], 0);
  doll.skirt.rotation.set(f.sit ? 0 : -mid * 0.4 * RAD, 0, 0);
  const wide = 1 + Math.min(0.22, spread / 260);
  if (f.sit) doll.skirt.scale.set(1.14, 0.5, 1.14);
  else doll.skirt.scale.set(wide, 1 - Math.min(0.16, spread / 420), wide);
  /* 耳朵 */
  const e = earSpec(d.parts.ears);
  if (e)
    for (const k of ['L', 'R'] as const) {
      const m = k === 'L' ? 1 : -1;
      doll.ear[k].position.set(e.at[0] * m, e.at[1], e.at[2]);
      doll.ear[k].rotation.set(e.turn[0] * RAD, e.turn[1] * m * RAD, e.turn[2] * m * RAD, 'YXZ');
    }
  /* 手：轉到要去的地方；太遠就把手臂拉長一點、整隻往外移一點 */
  body.updateMatrix();
  for (const k of ['L', 'R'] as const) {
    const m = k === 'L' ? 1 : -1;
    const to = f[k] ?? [4, 1.5, 0.6];
    const arm = doll.arm[k];
    v1.set(to[0] * m, to[1], to[2]);
    if (f.level && prop?.way !== 'hug') v1.applyMatrix4(m4.copy(body.matrix).invert());
    v2.set(JOINTS.arm[0] * m, JOINTS.arm[1], JOINTS.arm[2]);
    v1.sub(v2);
    const far = v1.length() || 1;
    v1.divideScalar(far);
    const long = Math.max(0.82, Math.min(1.18, far / REACH));
    arm.quaternion.setFromUnitVectors(down, v1);
    arm.scale.set(m, long, 1);
    arm.position.copy(v2).addScaledVector(v1, far - REACH * long);
  }
  const { ear } = doll;
  ear.L.visible = ear.R.visible = true;
  /* 手上的東西 */
  if (prop && prop.way !== 'both') {
    const at = prop.at ?? [0, 0, 0];
    const m = side === 'L' ? 1 : -1;
    root.updateMatrixWorld(true);
    if (prop.way === 'hug') {
      doll.hold.position.set(at[0], 2.8 + at[1], 5.1 + at[2]).applyMatrix4(body.matrix);
      doll.hold.quaternion.copy(body.quaternion);
    } else {
      doll.arm[side].updateMatrix();
      v1.copy(doll.hand[side].position)
        .applyMatrix4(doll.arm[side].matrix)
        .applyMatrix4(body.matrix);
      doll.hold.position.set(v1.x + at[0] * m, v1.y + at[1], v1.z + 0.7 + at[2]);
      const tilt = (prop.tilt ?? 0) + (prop.way === 'grip' && !act.low && !prop.text ? 8 : 0);
      doll.hold.rotation.set(0, 0, -tilt * m * RAD);
    }
  }
  doll.setFace(d.face, faceNow(d, act, look, open));
}

/** 牌子上的字 */
export function writeSign(doll: Doll, act: Act, font: (px: number) => string): void {
  const c = doll.signCanvas;
  const g = c.getContext('2d');
  if (!g || !act.prop) return;
  const key = `${act.text}|${act.ink}|${act.prop.a}|${font(1)}`;
  if (doll.signKey === key) return;
  doll.signKey = key;
  g.fillStyle = act.prop.a;
  g.fillRect(0, 0, c.width, c.height);
  const lines = act.text.split('\n').slice(0, 4);
  const longest = Math.max(
    1,
    ...lines.map((l) =>
      [...l].reduce((n, ch) => n + ((ch.codePointAt(0) ?? 0) > 255 ? 1 : 0.6), 0),
    ),
  );
  const size = Math.min(300, 620 / longest, 400 / lines.length / 1.05);
  g.font = font(size);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = act.ink;
  for (const [i, l] of lines.entries())
    g.fillText(
      l,
      c.width / 2,
      c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.12 + size * 0.05,
    );
  doll.sign.needsUpdate = true;
}
