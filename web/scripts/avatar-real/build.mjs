/**
 * MakeHuman 的 CC0 資料 → 寫實人體的資料檔（src/tools/avatar-studio/real/data/body.bin）。
 *
 *   git clone --depth 1 https://github.com/makehumancommunity/makehuman
 *   （官方的素材包 makehuman_system_assets_cc0.zip 解開成一個資料夾）
 *   node scripts/avatar-real/build.mjs <makehuman 的資料夾> <素材包的資料夾>
 *
 * 只讀 makehuman/data 裡的人體網格、變形、骨架與權重（LICENSE.ASSETS.md：CC0），以及素材包的眉毛、睫毛
 * （packs/*.json：CC0）；程式（AGPL）沒有用到。
 * 只收成人（young、old）；生殖器與乳頭的變形、幼兒與兒童的變形都不收。
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const [, , from, pack] = process.argv;
if (!from || !pack)
  throw new Error('用法：node scripts/avatar-real/build.mjs <makehuman 的資料夾> <素材包的資料夾>');
const DATA = join(from, 'makehuman/data');
const OUT = fileURLToPath(
  new URL('../../src/tools/avatar-studio/real/data/body.bin', import.meta.url),
);
/** 變形的最小單位（公尺） */
const STEP = 0.0002;

/* ---------- 網格 ---------- */
/** 讀 OBJ：點（公尺）、貼圖座標、每一組的面（每個角是 [點, 貼圖座標]） */
function readObj(file) {
  const place = [];
  const flat = [];
  const groups = new Map();
  let group = [];
  groups.set('', group);
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const s = line.trim().split(/\s+/);
    if (s[0] === 'v') place.push(s.slice(1, 4).map((v) => Number(v) / 10));
    else if (s[0] === 'vt') flat.push(s.slice(1, 3).map(Number));
    else if (s[0] === 'g') {
      group = groups.get(s[1]) ?? [];
      groups.set(s[1], group);
    } else if (s[0] === 'f')
      group.push(s.slice(1).map((c) => c.split('/').map((v) => Number(v) - 1)));
  }
  return { place, flat, faces: [...groups.values()].flat(), groups };
}
/** 讀 .mhclo：每一點貼在人體的哪裡（一個點，或三個點的份量加上往外多少） */
function readFit(file) {
  const lines = readFileSync(file, 'utf8').split('\n');
  const at = lines.findIndex((l) => l.startsWith('verts'));
  const out = [];
  for (const l of lines.slice(at + 1)) {
    const s = l.trim().split(/\s+/).map(Number);
    if (s.length === 1 && l.trim())
      out.push({ on: [s[0], s[0], s[0]], by: [1, 0, 0], off: [0, 0, 0] });
    else if (s.length >= 9 && s.every(Number.isFinite))
      out.push({ on: s.slice(0, 3), by: s.slice(3, 6), off: s.slice(6, 9).map((v) => v / 10) });
    else break;
  }
  return out;
}
const { place, flat, groups } = readObj(join(DATA, '3dobjs/base.obj'));
/** 要的部分；body 再分成頭與身體（執行時照骨頭分） */
const PARTS = [
  ['skin', ['body']],
  ['eyeL', ['helper-l-eye']],
  ['eyeR', ['helper-r-eye']],
  ['teeth', ['helper-upper-teeth', 'helper-lower-teeth']],
  ['tongue', ['helper-tongue']],
];
/** 另外貼上去的：睫毛、眉毛（素材包的資料夾） */
const CARDS = [
  ['lash1', 'eyelashes/eyelashes01'],
  ['lash2', 'eyelashes/eyelashes02'],
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => [
    `brow${i}`,
    `eyebrows/eyebrow${String(i).padStart(3, '0')}`,
  ]),
];
/** 留下的點：原本的編號 → 新的編號 */
const kept = new Map();
const keep = (v) => {
  if (!kept.has(v)) kept.set(v, kept.size);
  return kept.get(v);
};
/** 畫的點：同一個位置、貼圖座標不同要分開 */
const corners = new Map();
const cornerPoint = [];
const cornerUv = [];
const corner = ([v, t]) => {
  const k = `${v}/${t}`;
  if (!corners.has(k)) {
    corners.set(k, corners.size);
    cornerPoint.push(keep(v));
    cornerUv.push(...flat[t]);
  }
  return corners.get(k);
};
const triangles = [];
const parts = [];
for (const [name, list] of PARTS) {
  const first = triangles.length / 3;
  for (const g of list)
    for (const f of groups.get(g)) {
      const c = f.map(corner);
      for (let i = 2; i < c.length; i++) triangles.push(c[0], c[i - 1], c[i]);
    }
  parts.push({ name, from: first, to: triangles.length / 3 });
}

/* ---------- 睫毛、眉毛 ---------- */
const cards = [];
const cardOn = [];
const cardBy = [];
const cardUv = [];
const cardFace = [];
for (const [name, dir] of CARDS) {
  const file = join(pack, dir, dir.split('/')[1]);
  const obj = readObj(`${file}.obj`);
  const fit = readFit(`${file}.mhclo`);
  if (fit.length !== obj.place.length)
    throw new Error(`${name}：${fit.length} 對 ${obj.place.length}`);
  const seen = new Map();
  const first = cardFace.length / 3;
  const base = cardOn.length / 3;
  const at = ([v, t]) => {
    const k = `${v}/${t}`;
    if (!seen.has(k)) {
      seen.set(k, seen.size);
      const f = fit[v];
      cardOn.push(...f.on.map(keep));
      cardBy.push(...f.by, ...f.off);
      cardUv.push(...obj.flat[t]);
    }
    return base + seen.get(k);
  };
  for (const f of obj.faces) {
    const c = f.map(at);
    for (let i = 2; i < c.length; i++) cardFace.push(c[0], c[i - 1], c[i]);
  }
  cards.push({ name, from: first, to: cardFace.length / 3 });
}

/* ---------- 骨頭 ---------- */
const skeleton = JSON.parse(readFileSync(join(DATA, 'rigs/default.mhskel'), 'utf8'));
const weights = JSON.parse(readFileSync(join(DATA, 'rigs/default_weights.mhw'), 'utf8')).weights;
const isHead = (b) => {
  for (let n = b; n; n = skeleton.bones[n].parent) if (n === 'head') return true;
  return false;
};
/** 原本的骨頭 → 留下的骨頭（左邊的 .L 在執行時換成 left） */
const boneFor = (b) => {
  const [n, side = ''] = b.split('.');
  const s = side && `.${side}`;
  if (isHead(b)) return 'head';
  if (/^(root|pelvis)$/.test(n)) return 'hips';
  if (/^spine0[45]$/.test(n)) return 'spine';
  if (/^(spine0[123]|breast)$/.test(n)) return 'chest';
  if (/^neck/.test(n)) return 'neck';
  if (n === 'clavicle') return `shoulder${s}`;
  if (n === 'shoulder01') return `cap${s}`;
  if (/^metacarpal/.test(n) || n === 'wrist') return `hand${s}`;
  if (/^toe/.test(n)) return `toes${s}`;
  return `${n}${s}`;
};
const boneNames = [];
const bone = (n) => {
  if (!boneNames.includes(n)) boneNames.push(n);
  return boneNames.indexOf(n);
};
const heavy = Array.from({ length: kept.size }, () => new Map());
for (const [b, list] of Object.entries(weights))
  for (const [v, w] of list) {
    const k = kept.get(v);
    if (k === undefined) continue;
    const to = bone(boneFor(b));
    heavy[k].set(to, (heavy[k].get(to) ?? 0) + w);
  }
const boneIndex = new Uint8Array(kept.size * 4);
const boneWeight = new Uint8Array(kept.size * 4);
heavy.forEach((m, k) => {
  const list = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4);
  if (!list.length) list.push([bone('head'), 1]);
  const sum = list.reduce((s, [, w]) => s + w, 0);
  let left = 255;
  list.forEach(([b, w], i) => {
    const v = i === list.length - 1 ? left : Math.min(left, Math.round((w / sum) * 255));
    left -= v;
    boneIndex[k * 4 + i] = b;
    boneWeight[k * 4 + i] = v;
  });
});
/** 關節：幾個點的平均。變形是線性的，所以可以當成多出來的點一起存 */
const joints = [];
const averages = [];
const joint = (name, list) => {
  joints.push(name);
  averages.push(list);
};
const end = (b, e = 'head') => skeleton.joints[skeleton.bones[b][e]];
for (const [name, b, e] of [
  ['hips', 'root', 'tail'],
  ['spine', 'spine04'],
  ['chest', 'spine02'],
  ['neck', 'neck01'],
  ['head', 'head'],
])
  joint(name, end(b, e));
for (const s of ['L', 'R']) {
  joint(`shoulder.${s}`, end(`clavicle.${s}`));
  joint(`upperarm01.${s}`, end(`upperarm01.${s}`));
  joint(`lowerarm01.${s}`, end(`lowerarm01.${s}`));
  joint(`hand.${s}`, end(`wrist.${s}`));
  joint(`upperleg01.${s}`, end(`upperleg01.${s}`));
  joint(`lowerleg01.${s}`, end(`lowerleg01.${s}`));
  joint(`foot.${s}`, end(`foot.${s}`));
  joint(
    `toes.${s}`,
    [1, 2, 3, 4, 5].flatMap((i) => end(`toe${i}-1.${s}`)),
  );
  for (let f = 1; f <= 5; f++) {
    for (let i = 1; i <= 3; i++) joint(`finger${f}-${i}.${s}`, end(`finger${f}-${i}.${s}`));
    joint(`finger${f}-4.${s}`, end(`finger${f}-3.${s}`, 'tail'));
  }
  joint(`eye.${s}`, end(`eye.${s}`));
}
joint('ground', [
  ...new Set(
    groups
      .get('joint-ground')
      .flat()
      .map(([v]) => v),
  ),
]);

/* ---------- 變形 ---------- */
const readTarget = (name) => {
  const move = new Map();
  for (const line of readFileSync(join(DATA, `targets/${name}.target`), 'utf8').split('\n')) {
    if (!line || line[0] === '#') continue;
    const [v, x, y, z] = line.trim().split(/\s+/).map(Number);
    if (z !== undefined) move.set(v, [x / 10, y / 10, z / 10]);
  }
  return move;
};
/** 胸前的小突起抹平：換成旁邊的平均。算法是線性的，標準的樣子和每一種變形各做一次就好 */
const patch = new Set(
  ['nipple-point-incr', 'nipple-size-incr'].flatMap((n) => [...readTarget(`breast/${n}`).keys()]),
);
const beside = new Map([...patch].map((v) => [v, new Set()]));
for (const f of groups.get('body'))
  f.forEach(([v], i) => {
    for (const k of [1, f.length - 1]) beside.get(v)?.add(f[(i + k) % f.length][0]);
  });
const level = (get, set) => {
  for (let i = 0; i < 400; i++)
    for (const [v, list] of beside) {
      const sum = [0, 0, 0];
      for (const u of list) for (const k of [0, 1, 2]) sum[k] += (get(u)?.[k] ?? 0) / list.size;
      set(v, sum);
    }
};
level(
  (v) => place[v],
  (v, p) => {
    place[v] = p;
  },
);
const files = [];
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true }))
    if (e.isDirectory()) walk(join(d, e.name));
    else if (e.name.endsWith('.target')) files.push(join(d, e.name));
};
walk(join(DATA, 'targets'));
const SKIP =
  /baby|child|genital|penis|nipple|bulge|pregnant|^asym|^bodyshapes|^measure|neck-back|fingers|foot-trans|hand-trans/;
const ONE = /averagemuscle-averageweight/;
const names = files
  .map((f) => relative(join(DATA, 'targets'), f).slice(0, -7).replaceAll('\\', '/'))
  .filter((n) => !SKIP.test(n))
  .filter((n) => !/^(macrodetails\/(height|proportions)|breast\/female)/.test(n) || ONE.test(n))
  .sort();
const inOrder = [...kept.keys()];
const total = inOrder.length + joints.length;
const zig = (v) => (v << 1) ^ (v >> 31);
const targets = [];
const steps = [];
const values = [];
for (const name of names) {
  const move = readTarget(name);
  if ([...beside].some(([v, list]) => move.has(v) || [...list].some((u) => move.has(u))))
    level(
      (v) => move.get(v),
      (v, p) => move.set(v, p),
    );
  const at = (i) => {
    if (i < inOrder.length) return move.get(inOrder[i]) ?? [0, 0, 0];
    const list = averages[i - inOrder.length];
    const sum = [0, 0, 0];
    for (const v of list)
      for (const k of [0, 1, 2]) sum[k] += (move.get(v)?.[k] ?? 0) / list.length;
    return sum;
  };
  const rows = [];
  for (let i = 0; i < total; i++) {
    const q = at(i).map((v) => Math.round(v / STEP));
    if (q.some((v) => v !== 0)) rows.push([i, q]);
  }
  if (!rows.length) continue;
  targets.push({ name, count: rows.length });
  let last = 0;
  for (const [i] of rows) {
    steps.push(i - last);
    last = i;
  }
  for (const k of [0, 1, 2]) {
    let was = 0;
    for (const [, q] of rows) {
      values.push(zig(q[k] - was));
      was = q[k];
    }
  }
}

/* ---------- 存檔 ---------- */
const all = inOrder.length;
const points = new Float32Array(total * 3);
inOrder.forEach((v, i) => {
  points.set(place[v], i * 3);
});
averages.forEach((list, i) => {
  for (const v of list)
    for (const k of [0, 1, 2]) points[(all + i) * 3 + k] += place[v][k] / list.length;
});
/** 高位元組放一起、低位元組放一起，比較好壓 */
const planes = (list) => {
  const a = Uint16Array.from(list);
  const out = new Uint8Array(a.length * 2);
  a.forEach((v, i) => {
    out[i] = v & 255;
    out[a.length + i] = v >> 8;
  });
  return out;
};
const sections = {
  points: new Uint8Array(points.buffer),
  corner: planes(cornerPoint),
  uv: planes(cornerUv.map((v) => Math.round(v * 65535))),
  triangles: planes(triangles),
  cardOn: planes(cardOn),
  cardBy: new Uint8Array(Float32Array.from(cardBy).buffer),
  cardUv: planes(cardUv.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 65535))),
  cardFace: planes(cardFace),
  boneIndex,
  boneWeight,
  steps: planes(steps),
  values: planes(values),
};
const head = {
  step: STEP,
  points: all,
  parts,
  cards,
  bones: boneNames,
  joints,
  targets,
  sections: Object.entries(sections).map(([name, b]) => [name, b.length]),
};
const json = Buffer.from(JSON.stringify(head));
const size = Buffer.alloc(4);
size.writeUInt32LE(json.length);
const out = gzipSync(
  Buffer.concat([size, json, ...Object.values(sections).map((b) => Buffer.from(b))]),
  {
    level: 9,
  },
);
writeFileSync(OUT, out);
console.log(
  `${all} 個點、${cornerPoint.length} 個角、${triangles.length / 3} 面、${boneNames.length} 根骨頭、${targets.length} 種變形，${Math.round(out.length / 1024)} KB`,
);
