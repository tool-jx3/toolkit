/**
 * 動作檔 VRMA（規格 3.6）：VRM 官方的動作格式（glTF＋VRMC_vrm_animation 1.0）。
 * VRoid Hub、各種 VRM 的看圖程式、Unity 的 UniVRM 讀得到。純計算。
 */
import { Quaternion, type Vector3 } from 'three';
import { BONES, type FaceName, facePose, humanPose, parentIn, type Rest } from './humanoid';
import { type Clip, lengthOf, momentAt } from './motion';

const FACES: readonly FaceName[] = [
  'blinkLeft',
  'blinkRight',
  'aa',
  'ou',
  'happy',
  'angry',
  'sad',
  'surprised',
];

export function toVrma(
  clip: Clip,
  rest: Rest,
  { fps = 30, speed = 1, loop = false, face = 1 } = {},
): Uint8Array<ArrayBuffer> {
  const bones = BONES.filter((b) => rest.has(b));
  const count = Math.max(2, Math.round((lengthOf(clip) / speed) * fps) + 1);
  const frames = Array.from({ length: count }, (_, n) => {
    const m = momentAt(clip, (n / fps) * speed * clip.fps, loop);
    return { pose: humanPose(m, rest), face: facePose(m.face, face) };
  });

  const nodes: { name: string; translation: number[]; children?: number[] }[] = bones.map((b) => {
    const p = parentIn(rest, b);
    const at = rest.get(b)!;
    const from = p ? rest.get(p)! : { x: 0, y: 0, z: 0 };
    return { name: b, translation: [at.x - from.x, at.y - from.y, at.z - from.z] };
  });
  bones.forEach((b, i) => {
    const kids = bones.flatMap((k, n) => (parentIn(rest, k) === b ? [n] : []));
    if (kids.length) nodes[i]!.children = kids;
  });
  const roots = [0];

  /* ---------- 數字 ---------- */
  const chunks: Float32Array[] = [];
  const accessors: Record<string, unknown>[] = [];
  let size = 0;
  const add = (data: Float32Array, type: 'SCALAR' | 'VEC3' | 'VEC4', range = false): number => {
    const width = type === 'SCALAR' ? 1 : type === 'VEC3' ? 3 : 4;
    const a: Record<string, unknown> = {
      bufferView: chunks.length,
      componentType: 5126,
      count: data.length / width,
      type,
    };
    if (range) {
      a.min = [data[0]];
      a.max = [data[data.length - 1]];
    }
    chunks.push(data);
    size += data.byteLength;
    accessors.push(a);
    return accessors.length - 1;
  };
  const time = add(
    Float32Array.from({ length: count }, (_, n) => n / fps),
    'SCALAR',
    true,
  );
  const samplers: Record<string, unknown>[] = [];
  const channels: Record<string, unknown>[] = [];
  const track = (node: number, path: 'rotation' | 'translation', data: Float32Array) => {
    samplers.push({
      input: time,
      interpolation: 'LINEAR',
      output: add(data, path === 'rotation' ? 'VEC4' : 'VEC3'),
    });
    channels.push({ sampler: samplers.length - 1, target: { node, path } });
  };
  const vec = (pick: (n: number) => Vector3): Float32Array =>
    Float32Array.from({ length: count * 3 }, (_, i) => pick(Math.floor(i / 3)).getComponent(i % 3));
  track(
    0,
    'translation',
    vec((n) => frames[n]!.pose.hips),
  );
  bones.forEach((b, i) => {
    const data = new Float32Array(count * 4);
    const before = new Quaternion();
    for (let n = 0; n < count; n++) {
      const q = (frames[n]!.pose.turns.get(b) ?? new Quaternion()).clone();
      /* 同一邊才補得順 */
      if (n && q.dot(before) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      q.toArray(data, n * 4);
      before.copy(q);
    }
    track(i, 'rotation', data);
  });
  const preset: Record<string, { node: number }> = {};
  if (frames.some((f) => f.face))
    for (const name of FACES) {
      const node = nodes.length;
      nodes.push({ name, translation: [0, 0, 0] });
      roots.push(node);
      preset[name] = { node };
      const data = new Float32Array(count * 3);
      frames.forEach((f, n) => {
        data[n * 3] = f.face?.weights[name] ?? 0;
      });
      track(node, 'translation', data);
    }

  let at = 0;
  const bufferViews = chunks.map((c) => {
    const v = { buffer: 0, byteOffset: at, byteLength: c.byteLength };
    at += c.byteLength;
    return v;
  });
  const json = {
    asset: { version: '2.0', generator: 'TRPG Toolkit' },
    extensionsUsed: ['VRMC_vrm_animation'],
    scene: 0,
    scenes: [{ nodes: roots }],
    nodes,
    animations: [{ name: 'motion', samplers, channels }],
    accessors,
    bufferViews,
    buffers: [{ byteLength: size }],
    extensions: {
      VRMC_vrm_animation: {
        specVersion: '1.0',
        humanoid: {
          humanBones: Object.fromEntries(bones.map((b, i) => [b, { node: i }])),
        },
        ...(Object.keys(preset).length ? { expressions: { preset } } : null),
      },
    },
  };
  return packGlb(json, chunks, size);
}

function packGlb(json: unknown, chunks: readonly Float32Array[], size: number) {
  const text = new TextEncoder().encode(JSON.stringify(json));
  const head = Math.ceil(text.length / 4) * 4;
  const out = new Uint8Array(12 + 8 + head + 8 + size);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, out.length, true);
  view.setUint32(12, head, true);
  view.setUint32(16, 0x4e4f534a, true);
  out.fill(0x20, 20, 20 + head);
  out.set(text, 20);
  let at = 20 + head;
  view.setUint32(at, size, true);
  view.setUint32(at + 4, 0x004e4942, true);
  at += 8;
  for (const c of chunks) {
    out.set(new Uint8Array(c.buffer, c.byteOffset, c.byteLength), at);
    at += c.byteLength;
  }
  return out;
}
