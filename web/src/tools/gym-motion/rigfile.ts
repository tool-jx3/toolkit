/**
 * 給 3D 軟體的檔案（規格 3.8）：整段動作的 GLB（骨架、皮、器材、肌肉的顏色都在裡面）、只有動作的 BVH。
 * GLB 的皮用一般的比重平均，手臂扭轉時和預覽差一點點。
 */
import {
  AnimationClip,
  Bone,
  BufferAttribute,
  BufferGeometry,
  Euler,
  Group,
  type KeyframeTrack,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  QuaternionKeyframeTrack,
  Skeleton,
  SkinnedMesh,
  SRGBColorSpace,
  Texture,
  Vector3,
  VectorKeyframeTrack,
} from 'three';
import { type Gear, JOINT_COUNT, PULLS } from './codec';
import { wristOf } from './figure';
import { gearGeometries, hexOf, roughOf, stickGeometry, stretch } from './gear';
import { FRAME, type Kit, PIVOTS } from './library';
import { tintBody } from './paint';
import type { Pose } from './pose';
import { poseOf, type Shot } from './stage';

const PART: Record<string, string> = {
  pelvis: 'Hips',
  chest: 'Spine',
  head: 'Head',
  thigh: 'UpLeg',
  shin: 'Leg',
  foot: 'Foot',
  upper: 'Arm',
  fore0: 'ForeArm',
  fore1: 'ForeArmTwist1',
  fore2: 'ForeArmTwist2',
  grip: 'Hand',
};
/** 多數 3D 軟體自動對應時認得的名稱 */
export const BONE_NAMES: readonly string[] = FRAME.joints.map((j) => {
  const side = /[LR]$/.exec(j)?.[0];
  if (!side) return PART[j]!;
  return `${side === 'L' ? 'Left' : 'Right'}${PART[j.slice(0, -1)]}`;
});

/** 站直時每根骨頭在哪裡、朝哪邊（公分） */
export function restBones(kit: Kit): Matrix4[] {
  const one = new Vector3(1, 1, 1);
  return FRAME.joints.map((name, j) => {
    const grip = kit.skin.grips.find((g) => g.joint === j);
    if (grip) return new Matrix4().compose(new Vector3(...grip.p), new Quaternion(...grip.q), one);
    const at = PIVOTS[kit.sex][j]!.clone();
    /* 前臂分三節只是為了扭轉：排在手肘到手腕之間 */
    const twist = /^fore([12])([LR])$/.exec(name);
    if (twist) {
      const elbow = PIVOTS[kit.sex][FRAME.joints.indexOf(`fore0${twist[2]}`)]!;
      at.copy(elbow).lerp(wristOf(kit.sex, twist[2] as 'L' | 'R'), Number(twist[1]) / 3);
    }
    return new Matrix4().makeTranslation(at);
  });
}
/** 每根骨頭相對父骨頭 */
export function localBones(kit: Kit, pose: Pose): { p: Vector3; q: Quaternion }[] {
  const rest = restBones(kit);
  const one = new Vector3(1, 1, 1);
  const world = rest.map((m, j) => {
    const now = new Matrix4().compose(pose.p[j]!, pose.q[j]!, one);
    /* 手的位置本來就是骨頭的位置 */
    return kit.skin.grips.some((g) => g.joint === j) ? now : now.multiply(m);
  });
  return world.map((m, j) => {
    const up = FRAME.parents[j]!;
    const local = up < 0 ? m : world[up]!.clone().invert().multiply(m);
    const p = new Vector3();
    const q = new Quaternion();
    local.decompose(p, q, new Vector3());
    return { p, q };
  });
}

/** 每秒 30 格；頭尾一樣，接得起來 */
const momentsOf = (shot: Shot, seconds: number): Pose[] => {
  const n = Math.max(2, Math.round(seconds * 30));
  return Array.from({ length: n + 1 }, (_, i) => poseOf({ ...shot, phase: i / n }));
};

/* ---------- GLB ---------- */

export function movingModel(shot: Shot, seconds: number): { scene: Group; clip: AnimationClip } {
  const { kit } = shot;
  const { take } = kit;
  const poses = momentsOf(shot, seconds);
  const times = poses.map((_, i) => (seconds * i) / (poses.length - 1));
  const tracks: KeyframeTrack[] = [];
  const moves = (node: Object3D, list: readonly Vector3[]) =>
    tracks.push(
      new VectorKeyframeTrack(
        `${node.name}.position`,
        times,
        list.flatMap((v) => v.toArray()),
      ),
    );
  const turns = (node: Object3D, list: readonly Quaternion[]) => {
    /* 同一邊才補得順 */
    const out = list.map((q) => q.clone().normalize());
    out.forEach((q, i) => {
      if (i && q.dot(out[i - 1]!) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    });
    tracks.push(
      new QuaternionKeyframeTrack(
        `${node.name}.quaternion`,
        times,
        out.flatMap((q) => q.toArray()),
      ),
    );
  };

  /* 全部以公分做，最外面縮成公尺 */
  const root = new Group();
  root.name = 'Exercise';
  root.scale.setScalar(0.01);
  if (shot.mirror) root.scale.x = -0.01;

  /* 骨架 */
  const rest = restBones(kit);
  const bones = BONE_NAMES.map((name, j) => {
    const b = new Bone();
    b.name = name;
    const up = FRAME.parents[j]!;
    const local = up < 0 ? rest[j]! : rest[up]!.clone().invert().multiply(rest[j]!);
    local.decompose(b.position, b.quaternion, b.scale);
    return b;
  });
  bones.forEach((b, j) => {
    const up = FRAME.parents[j]!;
    (up < 0 ? root : bones[up]!).add(b);
  });
  const frames = poses.map((p) => localBones(kit, p));
  bones.forEach((b, j) => {
    turns(
      b,
      frames.map((f) => f[j]!.q),
    );
    /* 其他關節和父骨頭的距離不會變 */
    if (/^(pelvis|upper|grip)/.test(FRAME.joints[j]!))
      moves(
        b,
        frames.map((f) => f[j]!.p),
      );
  });
  const mesh = new SkinnedMesh(skinGeometry(shot), skinMaterial(kit));
  mesh.name = 'Body';
  root.add(mesh);
  root.updateMatrixWorld(true);
  mesh.bind(new Skeleton(bones), mesh.matrixWorld);

  /* 器材 */
  let count = 0;
  const node = (parent: Object3D = root): Group => {
    const g = new Group();
    g.name = `Gear${++count}`;
    parent.add(g);
    return g;
  };
  const fill = (to: Object3D, gear: Gear) => {
    for (const { geometry, color } of gearGeometries(gear)) to.add(solid(geometry, color));
  };
  if (shot.gear === 'all') {
    if (take.still) fill(node(), take.still);
    for (const { name, p, q } of take.pieces) {
      const g = node();
      g.position.set(...p);
      g.quaternion.set(...q).normalize();
      fill(g, kit.gear.get(name)!);
    }
    for (const { stick, ends } of take.fixed) {
      const m = solid(stickGeometry(stick), stick[3]);
      if (stretch(m, ends, 0)) node().add(m);
    }
    take.rigid.forEach((name, i) => {
      const g = node();
      fill(g, kit.gear.get(name)!);
      moves(
        g,
        poses.map((p) => p.rigid[i]!.p),
      );
      turns(
        g,
        poses.map((p) => p.rigid[i]!.q),
      );
    });
  }
  if (shot.gear !== 'none') {
    if (take.prop)
      for (const joint of take.hands.length ? take.hands : [-1]) {
        const g = node(bones[joint] ?? root);
        fill(g, kit.gear.get(take.prop)!);
        if (joint < 0)
          moves(
            g,
            poses.map((p) => p.bar!),
          );
      }
    take.parts.forEach((stick, i) => {
      const g = node();
      g.add(solid(stickGeometry(stick), stick[3]));
      const probe = new Group();
      const seen = poses.map(({ parts }) => {
        const on = stretch(probe, parts!, i * 6);
        return {
          p: probe.position.clone(),
          q: probe.quaternion.clone(),
          s: new Vector3(on ? 1 : 0.0001, on ? probe.scale.y : 0.0001, on ? 1 : 0.0001),
        };
      });
      moves(
        g,
        seen.map((v) => v.p),
      );
      turns(
        g,
        seen.map((v) => v.q),
      );
      tracks.push(
        new VectorKeyframeTrack(
          `${g.name}.scale`,
          times,
          seen.flatMap((v) => v.s.toArray()),
        ),
      );
    });
  }
  const scene = new Group();
  scene.name = 'Scene';
  scene.add(root);
  return { scene, clip: new AnimationClip('Exercise', seconds, tracks) };
}
const solid = (geometry: BufferGeometry, color: number) => {
  geometry.deleteAttribute('uv');
  return new Mesh(
    geometry,
    new MeshStandardMaterial({ color: hexOf(color), roughness: roughOf(color), side: 2 }),
  );
};
function skinMaterial(kit: Kit): MeshStandardMaterial {
  const map = new Texture(kit.photo);
  map.colorSpace = SRGBColorSpace;
  map.flipY = false;
  map.needsUpdate = true;
  return new MeshStandardMaterial({ map, vertexColors: true, roughness: 0.62 });
}
/** glTF 一點最多跟四根骨頭：拿掉最輕的那一根 */
function skinGeometry(shot: Shot): BufferGeometry {
  const { body, skin } = shot.kit;
  const n = body.drawn;
  const position = new Float32Array(n * 3);
  const index = new Uint16Array(n * 4);
  const weight = new Float32Array(n * 4);
  const color = new Float32Array(n * 3);
  tintBody(body, shot, color);
  for (let i = 0; i < n; i++) {
    const from = body.weld[i]!;
    for (let c = 0; c < 3; c++) position[i * 3 + c] = skin.rest[from * 3 + c]!;
    const pulls = Array.from({ length: PULLS }, (_, k) => from * PULLS + k)
      .map((k) => ({ joint: skin.bone[k]!, w: skin.weight[k]! }))
      .sort((a, b) => b.w - a.w)
      .slice(0, 4);
    const all = pulls.reduce((s, p) => s + p.w, 0) || 1;
    pulls.forEach((p, k) => {
      index[i * 4 + k] = p.w ? p.joint : 0;
      weight[i * 4 + k] = p.w / all;
    });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('uv', new BufferAttribute(body.uv, 2));
  g.setAttribute('color', new BufferAttribute(color, 3));
  g.setAttribute('skinIndex', new BufferAttribute(index, 4));
  g.setAttribute('skinWeight', new BufferAttribute(weight, 4));
  g.setIndex(new BufferAttribute(body.index, 1));
  /* 接縫兩邊的法線要一樣：照沒有接縫的皮算 */
  const whole = new BufferGeometry();
  whole.setAttribute('position', new BufferAttribute(skin.rest, 3));
  whole.setIndex(
    new BufferAttribute(
      body.index.map((i) => body.weld[i]!),
      1,
    ),
  );
  whole.computeVertexNormals();
  const from = whole.attributes.normal!;
  const normal = new Float32Array(n * 3);
  for (let i = 0; i < n; i++)
    new Vector3()
      .fromBufferAttribute(from as BufferAttribute, body.weld[i]!)
      .toArray(normal, i * 3);
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  return g;
}

/* ---------- BVH ---------- */

const f2 = (v: number) => (Math.round(v * 100) / 100 || 0).toString();
const f3 = (v: number) => (Math.round(v * 1000) / 1000 || 0).toString();
const swap = (j: number): number =>
  FRAME.joints.indexOf(FRAME.joints[j]!.replace(/[LR]$/, (s) => (s === 'L' ? 'R' : 'L')));
/** 長度單位是公分，每秒 30 格。BVH 的骨頭長度固定，聳肩那幾公分不會留下來 */
export function toBvh(shot: Shot, seconds: number): string {
  const rest = restBones(shot.kit);
  const at = rest.map((m) => new Vector3().setFromMatrixPosition(m));
  const kids = (j: number) => FRAME.parents.flatMap((p, i) => (p === j ? [i] : []));
  const out: string[] = ['HIERARCHY'];
  const order: number[] = [];
  const row = (v: Vector3) => [v.x, v.y, v.z].map(f3).join(' ');
  const write = (j: number, depth: number) => {
    const pad = '  '.repeat(depth);
    const up = FRAME.parents[j]!;
    order.push(j);
    out.push(`${pad}${up < 0 ? 'ROOT' : 'JOINT'} ${BONE_NAMES[j]}`, `${pad}{`);
    out.push(`${pad}  OFFSET ${up < 0 ? '0 0 0' : row(at[j]!.clone().sub(at[up]!))}`);
    out.push(
      `${pad}  CHANNELS ${up < 0 ? '6 Xposition Yposition Zposition' : '3'} Zrotation Xrotation Yrotation`,
    );
    const list = kids(j);
    for (const k of list) write(k, depth + 1);
    if (!list.length) {
      const name = FRAME.joints[j]!;
      const end = name === 'head' ? '0 22 6' : name.startsWith('foot') ? '0 -6 16' : '0 -8 0';
      out.push(`${pad}  End Site`, `${pad}  {`, `${pad}    OFFSET ${end}`, `${pad}  }`);
    }
    out.push(`${pad}}`);
  };
  write(0, 0);
  const poses = momentsOf(shot, seconds);
  out.push('MOTION', `Frames: ${poses.length}`, `Frame Time: ${(1 / 30).toFixed(6)}`);
  const e = new Euler();
  for (const pose of poses) {
    /* 每根骨頭從站直轉了多少；手的那一組軸要先轉回來 */
    const world = Array.from({ length: JOINT_COUNT }, (_, j) => {
      const from = shot.mirror ? swap(j) : j;
      const grip = shot.kit.skin.grips.find((g) => g.joint === from);
      const q = pose.q[from]!.clone();
      if (grip) q.multiply(new Quaternion(...grip.q).invert());
      return shot.mirror ? q.set(q.x, -q.y, -q.z, q.w) : q;
    });
    const hips = at[0]!.clone().applyQuaternion(pose.q[0]!).add(pose.p[0]!);
    if (shot.mirror) hips.x *= -1;
    const nums: string[] = [];
    for (const j of order) {
      const up = FRAME.parents[j]!;
      if (up < 0) nums.push(...hips.toArray().map(f3));
      const q = up < 0 ? world[j]! : world[up]!.clone().invert().multiply(world[j]!);
      e.setFromQuaternion(q, 'ZXY');
      nums.push(...[e.z, e.x, e.y].map((v) => f2(v * MathUtils.RAD2DEG)));
    }
    out.push(nums.join(' '));
  }
  return `${out.join('\n')}\n`;
}
