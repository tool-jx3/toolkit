/**
 * SiroinoSotai（しろいの素体，CC0）→ 立體捏角色的資料檔與皮膚圖（src/tools/avatar-studio/vroid/data/）。
 *
 *   https://booth.pm/ja/items/8268676 的 SiroinoSotai_1.0.zip 解開
 *   node scripts/avatar-vroid/siroino.mjs <SiroinoSotai_PC.fbx>
 *
 * 它只有脖子以下，所以接上 VRoid 女性素體（data/female.bin，先跑 build.mjs）的頭：
 * 照頭的關節對大小，脖子上緣慢慢變成 VRoid 脖子的粗細，再把兩圈縫起來。
 * 原作沒有附皮膚的顏色，這裡自己算：照不太到光的地方偏紅，指甲淡一點，脖子接 VRoid 的顏色。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { Matrix4, Texture, TextureLoader, Vector3 } from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { VroidTable } from '../../src/tools/avatar-studio/vroid/table.ts';
import { bytesOf, ORDER } from './bytes.mjs';

const [, , from] = process.argv;
if (!from) throw new Error('用法：node scripts/avatar-vroid/siroino.mjs <SiroinoSotai_PC.fbx>');
const OUT = fileURLToPath(new URL('../../src/tools/avatar-studio/vroid/data/', import.meta.url));
const head = new VroidTable(readFileSync(`${OUT}female.bin`));

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const unit = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((c) => c / l);
};
const key = (p) => p.map((v) => Math.round(v * 1e5)).join();

/* ---------- 讀 FBX ---------- */
globalThis.window ??= globalThis;
/* 檔案指到的圖不用讀 */
TextureLoader.prototype.load = () => new Texture();
const file = readFileSync(from);
const scene = new FBXLoader().parse(
  file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
  '',
);
scene.updateMatrixWorld(true);
let mesh;
scene.traverse((o) => {
  if (o.isSkinnedMesh) mesh = o;
});
const A = mesh.geometry.attributes;
const jointOf = (name) => {
  const b = mesh.skeleton.bones.find((v) => v.name === name);
  return new Vector3().setFromMatrixPosition(b.matrixWorld);
};
const world = mesh.matrixWorld;
const turn = new Matrix4().extractRotation(world);
const v = new Vector3();
let floor = Infinity;
for (let i = 0; i < A.position.count; i++)
  floor = Math.min(floor, v.fromBufferAttribute(A.position, i).applyMatrix4(world).y);
const topJoint = head.joints.find((j) => j.name === 'head').at;
const SIZE = topJoint[1] / (jointOf('Head').y - floor);
/** 前後對齊：頭的關節 */
const PUSH = topJoint[2] - jointOf('Head').z * SIZE;
const place = (p) => [p.x * SIZE, (p.y - floor) * SIZE, p.z * SIZE + PUSH];

const SIDED = {
  Shoulder: 'Shoulder',
  UpperArm: 'UpperArm',
  UpperArm_Twist: 'UpperArm',
  LowerArm: 'LowerArm',
  LowerArm_Twist: 'LowerArm',
  Hand: 'Hand',
  UpperLeg: 'UpperLeg',
  LowerLeg: 'LowerLeg',
  Foot: 'Foot',
  Toe: 'Toes',
  ThumbProximal: 'ThumbMetacarpal',
  ThumbIntermediate: 'ThumbProximal',
  ThumbDistal: 'ThumbDistal',
};
const MIDDLE = { Hips: 'hips', Spine: 'spine', Chest: 'chest', Neck: 'neck', Head: 'head' };
/** 它的骨頭 → VRM 的名字；胸部的骨頭併進胸口 */
function boneName(name) {
  if (MIDDLE[name]) return MIDDLE[name];
  if (name.startsWith('Breast')) return 'chest';
  const m = /^(.*)_([LR])$/.exec(name);
  if (!m) throw new Error(`不認得的骨頭 ${name}`);
  return `${m[2] === 'L' ? 'left' : 'right'}${SIDED[m[1]] ?? m[1]}`;
}
const bones = head.bones;
const at = new Map(head.joints.map((j) => [j.name, j.at]));
for (const b of mesh.skeleton.bones)
  if (!/Twist|Breast|^Head$/.test(b.name)) at.set(boneName(b.name), place(jointOf(b.name)));
/* 衣服的領口照脖子的關節開：放在和 VRoid 一樣高的地方，領子和肩膀才對得上 */
at.set('neck', [0, head.joints.find((j) => j.name === 'neck').at[1], at.get('neck')[2]]);
at.set('upperChest', mix(at.get('chest'), at.get('neck'), 0.5));
const joints = head.joints.map((j) => ({ name: j.name, at: at.get(j.name) }));

/* 同樣的點併起來 */
const points = [];
const source = [];
const seen = new Map();
const faces = [];
for (let i = 0; i < A.position.count; i++) {
  const p = place(v.fromBufferAttribute(A.position, i).applyMatrix4(world));
  const n = v.fromBufferAttribute(A.normal, i).applyMatrix4(turn).normalize().toArray();
  const uv = [A.uv.getX(i), A.uv.getY(i)];
  const id = `${key(p)}|${n.map((c) => Math.round(c * 50))}|${key(uv)}`;
  if (!seen.has(id)) {
    seen.set(id, points.length);
    source.push(i);
    const share = new Map();
    for (let k = 0; k < 4; k++) {
      const w = A.skinWeight.getComponent(i, k);
      if (!w) continue;
      const b = bones.indexOf(boneName(mesh.skeleton.bones[A.skinIndex.getComponent(i, k)].name));
      if (b < 0) throw new Error('找不到骨頭');
      share.set(b, (share.get(b) ?? 0) + w);
    }
    points.push({ at: p, normal: n, uv, share: [...share].sort((a, b) => b[1] - a[1]), bust: 0 });
  }
  faces.push(seen.get(id));
}

/* ---------- 接頭 ---------- */
/** 一圈開口（照角度排好）：只算一次的邊。edges：[點, 點] */
function openEdges(tris, pos) {
  const count = new Map();
  for (let t = 0; t < tris.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const [a, b] = [tris[t + k], tris[t + ((k + 1) % 3)]];
      const id = [key(pos(a)), key(pos(b))].sort().join('|');
      const e = count.get(id);
      if (e) e.n++;
      else count.set(id, { n: 1, edge: [a, b] });
    }
  return [...count.values()].filter((e) => e.n === 1).map((e) => e.edge);
}
const headAt = (i) => [...head.points.subarray(i * 3, i * 3 + 3)];
const headPart = (n) => [...head.parts.find((p) => p.name === n).index];
/** VRoid 的脖子從這裡以上留著 */
const HEAD_CUT = 1.3385;
const neckOf = headPart('body');
const neckTris = [];
for (let t = 0; t < neckOf.length; t += 3) {
  const tri = neckOf.slice(t, t + 3);
  if (tri.every((i) => headAt(i)[1] > HEAD_CUT && Math.abs(headAt(i)[0]) < 0.09))
    neckTris.push(...tri);
}
const headRing = openEdges([...neckTris, ...headPart('scalp'), ...headPart('head')], headAt).filter(
  (e) => e.every((i) => headAt(i)[1] < 1.35),
);
/** 這個素體的脖子留到這裡 */
const BODY_CUT = 1.3325;
const bodyTris = [];
for (let t = 0; t < faces.length; t += 3) {
  const tri = faces.slice(t, t + 3);
  if (tri.every((i) => points[i].at[1] < BODY_CUT)) bodyTris.push(...tri);
}
const bodyRing = openEdges(bodyTris, (i) => points[i].at).filter((e) =>
  e.every((i) => points[i].at[1] > 1.3),
);
const centerOf = (list) => [0, 2].map((k) => list.reduce((s, p) => s + p[k], 0) / list.length);
const headC = centerOf(headRing.map((e) => headAt(e[0])));
const bodyC = centerOf(bodyRing.map((e) => points[e[0]].at));
const angle = (p, c) => Math.atan2(p[0] - c[0], p[2] - c[1]);
console.log('脖子的兩圈', headRing.length, bodyRing.length, headC, bodyC);
/** 一圈照角度查：位置、法線…… */
function around(items) {
  const list = items.sort((a, b) => a.a - b.a);
  return (a) => {
    let i = list.findIndex((q) => q.a > a);
    if (i < 0) i = 0;
    const [p, q] = [list.at(i - 1), list[i]];
    const wide = (q.a - p.a + Math.PI * 4) % (Math.PI * 2) || 1;
    return mix(p.v, q.v, ((a - p.a + Math.PI * 4) % (Math.PI * 2)) / wide);
  };
}
const ringItems = (edges, get, c) => {
  const once = new Map();
  for (const i of edges.flat()) once.set(key(get(i)), i);
  return [...once.values()].map((i) => ({ a: angle(get(i), c), i }));
};
const headItems = ringItems(headRing, headAt, headC);
const bodyItems = ringItems(bodyRing, (i) => points[i].at, bodyC);
const spread = (i, w) => {
  const list = bones.map(() => 0);
  w(i).forEach(([b, s]) => {
    list[b] += s;
  });
  return list;
};
const headShare = (i) =>
  [0, 1, 2, 3]
    .map((k) => [head.boneIndex[i * 4 + k], head.boneWeight[i * 4 + k]])
    .filter((s) => s[1] > 0);
const goal = around(headItems.map(({ a, i }) => ({ a, v: headAt(i) })));
const goalNormal = around(
  headItems.map(({ a, i }) => ({ a, v: [...head.normal.subarray(i * 3, i * 3 + 3)] })),
);
const goalShare = around(headItems.map(({ a, i }) => ({ a, v: spread(i, headShare) })));
const now = around(bodyItems.map(({ a, i }) => ({ a, v: points[i].at })));
const joinOf = points.map((p) => {
  const a = angle(p.at, bodyC);
  const ring = now(a);
  const out =
    Math.hypot(p.at[0] - bodyC[0], p.at[2] - bodyC[1]) -
    Math.hypot(ring[0] - bodyC[0], ring[2] - bodyC[1]);
  return ease(ring[1] - 0.055, ring[1], p.at[1]) * (1 - ease(0.004, 0.03, out));
});
points.forEach((p, i) => {
  const t = joinOf[i];
  if (!t) return;
  const a = angle(p.at, bodyC);
  const [to, ring] = [goal(a), now(a)];
  p.at[0] += (to[0] - ring[0]) * t;
  p.at[2] += (to[2] - ring[2]) * t;
  p.normal = unit(mix(p.normal, goalNormal(a), t ** 3));
  p.share = mix(
    spread(i, () => p.share),
    goalShare(a),
    t ** 2,
  )
    .map((w, b) => [b, w])
    .sort((x, y) => y[1] - x[1])
    .slice(0, 4)
    .filter((s) => s[1] > 0.002);
  p.join = [t, a];
});

/* VRoid 的皮膚圖剪四塊放進中間的空位（0～1，左上角是原點）：脖子前面、後面兩半、後腦勺（縮小） */
const PATCH = [
  { from: [0.435, 0.01, 0.13, 0.1], to: [0.37, 0.585], by: 1 },
  { from: [0.24, 0.03, 0.08, 0.08], to: [0.51, 0.585], by: 1 },
  { from: [0.685, 0.03, 0.08, 0.08], to: [0.37, 0.692], by: 1 },
  { from: [0.37, 0.77, 0.26, 0.23], to: [0.46, 0.672], by: 0.45 },
];
const patched = ([x, y]) => {
  const down = 1 - y;
  const c = PATCH.find(
    ({ from: [a, b, w, h] }) =>
      x >= a - 1e-3 && x <= a + w + 1e-3 && down >= b - 1e-3 && down <= b + h + 1e-3,
  );
  if (!c) throw new Error(`脖子的圖不在剪下來的範圍 ${x} ${down}`);
  return [(x - c.from[0]) * c.by + c.to[0], 1 - ((down - c.from[1]) * c.by + c.to[1])];
};

/* 收集用到的點 */
const out = [];
const number = new Map();
const take = (id, make) => {
  if (!number.has(id)) {
    number.set(id, out.length);
    out.push(make());
  }
  return number.get(id);
};
const headUv = (i) => [head.uv[i * 2], head.uv[i * 2 + 1]];
const fromHead = (i, skin) =>
  take(`h${i}`, () => ({
    at: headAt(i),
    normal: [...head.normal.subarray(i * 3, i * 3 + 3)],
    uv: skin ? patched(headUv(i)) : headUv(i),
    share: headShare(i),
    bust: 0,
  }));
const lists = Object.fromEntries(ORDER.map((n) => [n, []]));
for (const i of bodyTris) lists.body.push(take(`b${i}`, () => ({ ...points[i], from: source[i] })));
for (const i of neckTris) lists.body.push(fromHead(i, true));
for (const name of ORDER.slice(1))
  for (const i of headPart(name)) lists[name].push(fromHead(i, name === 'scalp'));

/* 縫起來：兩圈照角度往前走，顏色照 VRoid 那一圈直直往下 */
{
  const sorted = (items) => items.sort((a, b) => a.a - b.a);
  const [up, low] = [sorted(headItems), sorted(bodyItems)];
  const edgeOf = (a, b) =>
    headRing.find((e) => {
      const [x, y] = e.map((i) => key(headAt(i)));
      const [p, q] = [key(headAt(a)), key(headAt(b))];
      return (x === p && y === q) || (x === q && y === p);
    });
  const paint = (k) => {
    const [a, b] = [up[k % up.length].i, up[(k + 1) % up.length].i];
    const e = edgeOf(a, b);
    if (!e) throw new Error('脖子的一圈接不起來');
    return key(headAt(e[0])) === key(headAt(a)) ? e : [e[1], e[0]];
  };
  let [i, j] = [0, 0];
  const turnOf = (list, k) => list[k % list.length].a + Math.floor(k / list.length) * Math.PI * 2;
  const lowPoint = (k, colour) => {
    const n = low[k % low.length].i;
    return take(`s${n}:${colour}`, () => ({
      ...points[n],
      uv: patched(headUv(colour)),
      from: source[n],
    }));
  };
  while (i < up.length || j < low.length) {
    const e = paint(i);
    const upper = i < up.length && (j >= low.length || turnOf(up, i + 1) <= turnOf(low, j + 1));
    const tri = upper
      ? [fromHead(e[0], true), lowPoint(j, e[0]), fromHead(e[1], true)]
      : [fromHead(e[0], true), lowPoint(j, e[0]), lowPoint(j + 1, e[0])];
    /* 朝外 */
    const [a, b, c] = tri.map((q) => new Vector3(...out[q].at));
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    const mid = [headC[0], a.y, headC[1]];
    const outward = n.dot(a.clone().sub(new Vector3(...mid))) > 0;
    lists.body.push(...(outward ? tri : [tri[0], tri[2], tri[1]]));
    if (upper) i++;
    else j++;
  }
}

/* ---------- 體型的變形 ---------- */
const SHAPES = {
  armLess: ['Shoulder_Slim', 'UpperArm_Slim', 'LowerArm_Slim'],
  armMore: ['UpperArm_L', 'LowerArm_L'],
  waistLess: ['Chest_Slim', 'Spine_Slim'],
  waistMore: ['Chest_L', 'Spine_L'],
  hipLess: ['Hips_Slim'],
  hipMore: ['Hips_01_L', 'Hips_02_L'],
  thighLess: ['UpperLeg_Slim', 'Knee_Slim', 'LowerLeg_Slim'],
  thighMore: ['UpperLeg_L', 'LowerLeg_L'],
  chestLess: ['Breasts_flat'],
  chestMore: ['Breasts_L'],
};
/** 滑桿拉到底用變形的幾倍：胸口和腰再多，領子和腰頭會被身體戳破；手臂原本差太少，看不出來 */
const MOST = { armMore: 2, chestMore: 0.42, waistMore: 0.6 };
const morph = (name) => {
  const k = mesh.morphTargetDictionary[name];
  if (k === undefined) throw new Error(`沒有 ${name}`);
  return mesh.geometry.morphAttributes.position[k];
};
const joinAt = new Map(source.map((s, i) => [s, joinOf[i]]));
const shapes = Object.entries(SHAPES).map(([name, parts]) => {
  const point = [];
  const move = [];
  const all = parts.map(morph);
  out.forEach((p, i) => {
    if (p.from === undefined) return;
    const d = [0, 0, 0];
    for (const m of all) {
      v.fromBufferAttribute(m, p.from).applyMatrix4(turn);
      d[0] += v.x * SIZE;
      d[1] += v.y * SIZE;
      d[2] += v.z * SIZE;
    }
    const keep = (1 - joinAt.get(p.from)) * (MOST[name] ?? 1);
    if (Math.hypot(...d) * keep < 1e-4) return;
    point.push(i);
    move.push(...d.map((c) => c * keep));
  });
  return { name, point, move };
});
const data = bytesOf({
  points: out,
  lists,
  bones,
  joints,
  targets: head.moves.map((m) => {
    const list = [...m.point].map((i, k) => [
      number.get(`h${i}`),
      [...m.move.slice(k * 3, k * 3 + 3)],
    ]);
    const used = list.filter((q) => q[0] !== undefined);
    return { name: m.name, point: used.map((q) => q[0]), move: used.flatMap((q) => q[1]) };
  }),
  shapes,
});
writeFileSync(`${OUT}siroino.bin`, data);
console.log('siroino.bin', data.length, '點', out.length, '面', lists.body.length / 3);

/* ---------- 皮膚的顏色 ---------- */
const N = 1024;
const browser = await chromium.launch();
const page = await browser.newPage();
const skin = await page.evaluate(
  async ([src, n]) => {
    const im = new Image();
    im.src = src;
    await im.decode();
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d');
    g.drawImage(im, 0, 0, n, n);
    return [...g.getImageData(0, 0, n, n).data];
  },
  [`data:image/webp;base64,${readFileSync(`${OUT}female-skin.webp`).toString('base64')}`, N],
);
const pixel = ([x, y]) => {
  const o = (clamp(Math.round((1 - y) * N), 0, N - 1) * N + clamp(Math.round(x * N), 0, N - 1)) * 4;
  return skin.slice(o, o + 3);
};
const ringColour = around(headItems.map(({ a, i }) => ({ a, v: pixel(headUv(i)) })));

/* 每一點有多少光照得到：從四面八方看過去，看得到幾次 */
const open = new Float64Array(points.length);
const total = new Float64Array(points.length);
{
  const M = 512;
  const span = 1.75;
  const DIRS = 96;
  for (let d = 0; d < DIRS; d++) {
    const y = 1 - (2 * (d + 0.5)) / DIRS;
    const r = Math.sqrt(1 - y * y);
    const f = d * Math.PI * (3 - Math.sqrt(5));
    const dir = new Vector3(Math.cos(f) * r, y, Math.sin(f) * r);
    const side = new Vector3(0, 1, 0).cross(dir).normalize();
    const top = dir.clone().cross(side);
    const seen3 = points.map((p) => {
      const q = new Vector3(p.at[0], p.at[1] - 0.8, p.at[2]);
      return [(q.dot(side) / span + 0.5) * M, (q.dot(top) / span + 0.5) * M, q.dot(dir)];
    });
    const depth = new Float32Array(M * M).fill(-9);
    for (let t = 0; t < faces.length; t += 3) {
      const [a, b, c] = [seen3[faces[t]], seen3[faces[t + 1]], seen3[faces[t + 2]]];
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (!area) continue;
      for (
        let py = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
        py <= Math.min(M - 1, Math.max(a[1], b[1], c[1]));
        py++
      )
        for (
          let px = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
          px <= Math.min(M - 1, Math.max(a[0], b[0], c[0]));
          px++
        ) {
          const u = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area;
          const w = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area;
          if (u < 0 || w < 0 || u + w > 1) continue;
          const z = a[2] * u + b[2] * w + c[2] * (1 - u - w);
          if (z > depth[py * M + px]) depth[py * M + px] = z;
        }
    }
    points.forEach((p, i) => {
      const face = p.normal[0] * dir.x + p.normal[1] * dir.y + p.normal[2] * dir.z;
      if (face <= 0.05) return;
      const [x, y2, z] = seen3[i];
      total[i] += face;
      if (z > depth[Math.round(y2) * M + Math.round(x)] - 0.012) open[i] += face;
    });
  }
}
const nail = morph('Nail_Off');
const BASE = [246, 208, 184];
const DEEP = [233, 164, 140];
const LIGHT = [249, 224, 205];
const spots = [
  ...['left', 'right'].flatMap((s) => [
    [at.get(`${s}LowerArm`), 0.045, 0.3, 'back'],
    [at.get(`${s}LowerLeg`), 0.06, 0.32, 'front'],
    ...['Thumb', 'Index', 'Middle', 'Ring', 'Little'].map((f) => [
      at.get(`${s}${f}Distal`),
      0.022,
      0.3,
      '',
    ]),
    [at.get(`${s}Toes`), 0.05, 0.22, ''],
  ]),
];
const isNail = points.map((_, i) => v.fromBufferAttribute(nail, source[i]).length() > 1e-6);
const colour = points.map((p, i) => {
  const lit = open[i] / (total[i] || 1);
  let c = mix(BASE, DEEP, (1 - ease(0.25, 0.85, lit)) * 0.85);
  c = mix(c, LIGHT, ease(0.85, 1, lit) * 0.6);
  for (const [q, r, much, where] of spots) {
    const d = Math.hypot(p.at[0] - q[0], p.at[1] - q[1], p.at[2] - q[2]);
    const face = where === 'front' ? p.normal[2] : where === 'back' ? -p.normal[2] : 1;
    c = mix(c, DEEP, (1 - ease(r * 0.3, r, d)) * much * clamp(face, 0, 1));
  }
  if (p.join) c = mix(c, ringColour(p.join[1]), ease(0, 0.95, p.join[0]));
  return c;
});
const image = new Float32Array(N * N * 3);
const done = new Uint8Array(N * N);
for (let t = 0; t < faces.length; t += 3) {
  const tri = faces.slice(t, t + 3);
  const [a, b, c] = tri.map((i) => [points[i].uv[0] * N - 0.5, (1 - points[i].uv[1]) * N - 0.5]);
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (!area) continue;
  const pale = tri.every((i) => isNail[i]) ? 0.55 : 0;
  for (
    let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1])));
    y <= Math.min(N - 1, Math.max(a[1], b[1], c[1]));
    y++
  )
    for (
      let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0])));
      x <= Math.min(N - 1, Math.max(a[0], b[0], c[0]));
      x++
    ) {
      const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area;
      const w = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area;
      if (u < -1e-3 || w < -1e-3 || u + w > 1.001) continue;
      const o = y * N + x;
      for (let k = 0; k < 3; k++) {
        const s = colour[tri[0]][k] * u + colour[tri[1]][k] * w + colour[tri[2]][k] * (1 - u - w);
        image[o * 3 + k] = s + ([252, 216, 206][k] - s) * pale;
      }
      done[o] = 1;
    }
}
/* 邊緣往外抹，縮小看時不會露出底色 */
for (let round = 0; round < 10; round++) {
  const was = done.slice();
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const o = y * N + x;
      if (was[o]) continue;
      const near = [o - 1, o + 1, o - N, o + N].filter((q) => was[q]);
      if (!near.length) continue;
      for (let k = 0; k < 3; k++)
        image[o * 3 + k] = near.reduce((s, q) => s + image[q * 3 + k], 0) / near.length;
      done[o] = 1;
    }
}
const rgba = Array.from({ length: N * N * 4 }, (_, i) => {
  const o = i >> 2;
  const k = i & 3;
  return k === 3 ? 255 : Math.round(done[o] ? image[o * 3 + k] : BASE[k]);
});
const url = await page.evaluate(
  async ([pixels, src, patch, n]) => {
    const im = new Image();
    im.src = src;
    await im.decode();
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d');
    g.putImageData(new ImageData(Uint8ClampedArray.from(pixels), n, n), 0, 0);
    for (const {
      from: [x, y, w, h],
      to,
      by,
    } of patch) {
      const [a, b] = to;
      const box = [x, y, w, h].map((q) => q * n);
      g.drawImage(im, ...box, a * n, b * n, w * n * by, h * n * by);
    }
    return c.toDataURL('image/webp', 0.9);
  },
  [
    rgba,
    `data:image/webp;base64,${readFileSync(`${OUT}female-skin.webp`).toString('base64')}`,
    PATCH,
    N,
  ],
);
const bytes = Buffer.from(url.split(',')[1], 'base64');
writeFileSync(`${OUT}siroino-skin.webp`, bytes);
console.log('siroino-skin.webp', bytes.length);
await browser.close();
