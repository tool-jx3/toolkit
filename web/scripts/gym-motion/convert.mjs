/**
 * 把 TalktoFit 3D Exercises（https://github.com/cihataykas/talktofit-3d-exercises，MIT）的動作、身體、器材
 * 轉成網頁用的小檔案。
 *
 *   node scripts/gym-motion/convert.mjs <talktofit-3d-exercises 的資料夾>
 *
 * 只把 data/ 當資料讀，不執行裡面的程式。原本約 300 MB；這裡做的事：
 * - 動作：每個關節改存「相對父關節的旋轉」，位置由骨架算回來；只有肩膀會聳、手會離開手腕，另外存位置。
 * - 身體：同一種身體的四份皮共用三角形；肌肉與身體部位算成每個點的比重。
 * - 器材：0.25 mm 的整數、拿掉法線（讀進來再算）。
 * 長度單位改成公分；左右改成「本人的左右」（原作的 L 是 x 負的那一邊，也就是右手）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'fflate';
import { Matrix4, Quaternion, Vector3 } from 'three';

const [from] = process.argv.slice(2);
if (!from) throw new Error('用法：node scripts/gym-motion/convert.mjs <原作的資料夾>');
const root = path.join(from, 'data');
const out = new URL('../../src/tools/gym-motion/data/', import.meta.url).pathname;
for (const d of ['clips', 'gear', 'body']) {
  fs.mkdirSync(path.join(out, d), { recursive: true });
  for (const f of fs.readdirSync(path.join(out, d)))
    if (f.endsWith('.bin')) fs.rmSync(path.join(out, d, f));
}
const PACK = 8;
/** 位置：一格 0.25 mm；旋轉：±1 → ±8192 */
const POS = 4000;
const ROT = 8192;
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);

/* ---------- 讀 ---------- */

const slab = (buf, at, bytes, T) => {
  const copy = new Uint8Array(bytes);
  copy.set(buf.subarray(at, at + bytes));
  return new T(copy.buffer);
};
function readClip(id, sex) {
  const b = fs.readFileSync(path.join(root, 'clips', `${id}-${sex}.bin`));
  if (b.toString('latin1', 0, 4) !== 'TTF1') throw new Error(`${id} 不是動作檔`);
  const start = b.readUInt32LE(4);
  const head = JSON.parse(b.toString('utf8', 8, start));
  return {
    head,
    array: (key, T) => {
      const [o, n] = head.layout[key];
      return slab(b, start + o, n, T);
    },
  };
}
function readPair(folder, name) {
  const head = JSON.parse(fs.readFileSync(path.join(root, folder, `${name}.json`), 'utf8'));
  const b = fs.readFileSync(path.join(root, folder, `${name}.bin`));
  return { head, array: (key, T) => slab(b, head.layout[key][0], head.layout[key][1], T) };
}

/* ---------- 寫：一欄一欄存差值，高低位元組分開 ---------- */

/** order 1＝存差值、2＝存差值的差值（平順的動作比較小） */
function column(list, order) {
  const n = list.length;
  const bytes = new Uint8Array(n * 2);
  let last = 0;
  let step = 0;
  for (let i = 0; i < n; i++) {
    const v = list[i];
    if (v < -32768 || v > 32767) throw new Error(`超出範圍：${v}`);
    const d = v - last;
    const e = (order === 2 ? d - step : d) & 0xffff;
    last = v;
    step = i ? d : 0;
    bytes[i] = e & 255;
    bytes[n + i] = e >> 8;
  }
  return bytes;
}
const concat = (list) => {
  const all = new Uint8Array(list.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const c of list) {
    all.set(c, at);
    at += c.length;
  }
  return all;
};
/** 檔頭（JSON）＋資料，一起壓 */
function bundle(head, chunks) {
  const text = new TextEncoder().encode(JSON.stringify(head));
  const size = new Uint8Array(4);
  new DataView(size.buffer).setUint32(0, text.length, true);
  return deflateSync(concat([size, text, ...chunks]), { level: 9 });
}

/* ---------- 骨架 ---------- */

const swap = (name) => name.replace(/[LR]$/, (s) => (s === 'L' ? 'R' : 'L'));
const PARENT = {
  chest: 'pelvis',
  head: 'chest',
  thigh: 'pelvis',
  shin: 'thigh',
  foot: 'shin',
  upper: 'chest',
  fore0: 'upper',
  fore1: 'fore0',
  fore2: 'fore1',
  grip: 'fore2',
};
/** 原作的身高（公尺）與肩膀、手肘、手腕的位置（佔身高的比例）；手的座標另外有一組軸 */
const HEIGHT = { male: 1.82, female: 1.71 };
const ARM = {
  male: {
    upper: [0.106, 0.782, -0.029],
    fore: [0.162, 0.641, -0.032],
    wrist: [0.212, 0.52, -0.004],
  },
  female: { upper: [0.081, 0.795, -0.039], fore: [0.132, 0.646, -0.035], wrist: [0.184, 0.541, 0] },
};
function gripRest(name, sex, open) {
  const s = name.endsWith('L') ? -1 : 1;
  const along = V(
    s * (open ? 0.38 : sex === 'female' ? 0.43 : 0.35),
    -1,
    open ? 0.12 : 0.1,
  ).normalize();
  const side = V()
    .crossVectors(along, V(0, 0, open ? -1 : 1))
    .normalize();
  const q = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(side, along, V().crossVectors(side, along)),
  );
  const [x, y, z] = ARM[sex].wrist;
  const p = V(s * x, y, z)
    .multiplyScalar(HEIGHT[sex])
    .add(V(0, 0.09, open ? 0 : 0.015).applyQuaternion(q));
  return { q, p };
}

/* ---------- 身體 ---------- */

const RIGS = ['grip', 'palm', 'palm-flat', 'overhead'];
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'catalog.json'), 'utf8'));
const MUSCLES = [...new Set(catalog.flatMap((e) => e.muscles.map((m) => m.name)))];
const REGIONS = [...new Set(catalog.flatMap((e) => e.mistakes.map((m) => m.region)))].sort();
/** 標出錯誤的地方時顏色散多遠（公尺） */
const REACH = {
  knees: 0.1,
  elbows: 0.09,
  wrists: 0.1,
  shoulders: 0.1,
  hips: 0.12,
  feet: 0.1,
  arms: 0.09,
  back: 0.12,
  torso: 0.14,
  chest: 0.12,
  neck: 0.09,
};
/** 每種身體：肌肉有哪些三角形、部位的中心有哪些點 */
const areas = { male: {}, female: {} };
const seeds = { male: {}, female: {} };
for (const e of catalog)
  for (const sex of ['male', 'female']) {
    const c = readClip(e.id, sex);
    const faces = c.array('faces', Uint16Array);
    let at = 0;
    e.muscles.forEach((m, i) => {
      const n = c.head.counts[i + 1] / 3;
      areas[sex][m.name] ??= new Set();
      const set = areas[sex][m.name];
      for (let k = 0; k < n; k++) set.add(faces[at + k]);
      at += n;
    });
    for (const m of e.mistakes)
      if (!seeds[sex][m.region])
        seeds[sex][m.region] = ['L', 'R'].flatMap((s) => [...c.array(m.region + s, Uint16Array)]);
  }

/** 每副身體的關節在哪裡（公尺，站直時）；pivotOf[身體][關節] */
const pivots = {};
const JOINTS = readPair('rigs', 'body-grip-male').head.joints;
function restOf(name, sex) {
  const rig = readPair('rigs', name);
  const open = name.includes('-palm-');
  const spans = rig.array('spans', Uint8Array);
  const bones = rig.array('bones', Uint8Array);
  const bind = rig.array('bind', Float32Array);
  const grips = new Map(
    JOINTS.flatMap((j, i) => (j.startsWith('grip') ? [[i, gripRest(j, sex, open)]] : [])),
  );
  const n = spans.length;
  const rest = new Float64Array(n * 3);
  const bone = new Uint8Array(n * 5);
  const weight = new Uint8Array(n * 5);
  const v = V();
  for (let i = 0, c = 0; i < n; i++) {
    const p = V();
    let left = 255;
    let top = i * 5;
    for (let j = 0; j < spans[i]; j++, c++) {
      const g = grips.get(bones[c]);
      const w = bind[c * 4 + 3];
      v.fromArray(bind, c * 4);
      if (g) v.applyQuaternion(g.q).addScaledVector(g.p, w);
      p.add(v);
      const at = i * 5 + j;
      bone[at] = bones[c];
      weight[at] = Math.round(w * 255);
      left -= weight[at];
      if (weight[at] > weight[top]) top = at;
    }
    weight[top] += left;
    p.toArray(rest, i * 3);
  }
  return { rig, rest, bone, weight, grips };
}
/** 三角形照「和前一個相鄰」的順序本來就不錯：直接存差值 */
const words = (list, stride = 1) =>
  Array.from({ length: stride }, (_, k) => {
    const col = [];
    for (let i = k; i < list.length; i += stride)
      col.push(list[i] > 32767 ? list[i] - 65536 : list[i]);
    const n = col.length;
    const bytes = new Uint8Array(n * 2);
    let last = 0;
    col.forEach((x, i) => {
      const d = (x - last) & 0xffff;
      last = x;
      bytes[i] = d & 255;
      bytes[n + i] = d >> 8;
    });
    return bytes;
  });
const r5 = (list) => list.map((x) => Math.round(x * 1e5) / 1e5);
/** 原作的身體有幾個小破洞（膝蓋、腳背）：沿著洞的邊補上三角形 */
function patched(index, weld) {
  const next = new Map();
  const used = new Set();
  for (let i = 0; i < index.length; i += 3)
    for (let k = 0; k < 3; k++)
      used.add(weld[index[i + k]] * 65536 + weld[index[i + ((k + 1) % 3)]]);
  for (let i = 0; i < index.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const [a, b] = [index[i + k], index[i + ((k + 1) % 3)]];
      if (used.has(weld[b] * 65536 + weld[a])) continue;
      /* 兩個洞可能碰在同一點 */
      if (!next.has(weld[b])) next.set(weld[b], []);
      next.get(weld[b]).push([a, weld[a]]);
    }
  const more = [];
  let holes = 0;
  while (next.size) {
    const first = next.keys().next().value;
    const ring = [];
    for (let at = first; next.has(at) && (at !== first || !ring.length); ) {
      const ways = next.get(at);
      const [drawn, to] = ways.pop();
      if (!ways.length) next.delete(at);
      ring.push(drawn);
      at = to;
    }
    if (ring.length < 3) continue;
    holes++;
    for (let i = 1; i + 1 < ring.length; i++) more.push(ring[0], ring[i], ring[i + 1]);
  }
  console.log('補洞', holes, '個', more.length / 3, '個三角形');
  return Uint16Array.from([...index, ...more]);
}
let total = 0;
const save = (name, bytes) => {
  fs.writeFileSync(path.join(out, name), bytes);
  total += bytes.length;
};
for (const sex of ['male', 'female']) {
  const base = restOf(`body-grip-${sex}`, sex);
  const weld = base.rig.array('weld', Uint16Array);
  const uv = base.rig.array('uv', Uint16Array);
  const index = patched(base.rig.array('indices', Uint16Array), weld);
  const tri = index.map((i) => weld[i]);
  const n = base.rest.length / 3;
  /* 肌肉：在這塊裡面是 1，沿著表面抹開一點 */
  const ring = new Float32Array(n);
  for (const i of tri) ring[i]++;
  const muscles = MUSCLES.map((name) => {
    let w = new Float32Array(n);
    for (const f of areas[sex][name] ?? []) for (let k = 0; k < 3; k++) w[tri[f * 3 + k]]++;
    w = w.map((x, i) => (ring[i] ? x / ring[i] : 0));
    for (let pass = 0; pass < 6; pass++) {
      const next = new Float32Array(n);
      for (let i = 0; i < tri.length; i += 3) {
        const s = (w[tri[i]] + w[tri[i + 1]] + w[tri[i + 2]]) / 3;
        for (let k = 0; k < 3; k++) next[tri[i + k]] += s;
      }
      w = next.map((x, i) => (ring[i] ? x / ring[i] : 0));
    }
    return Uint8Array.from(w, (x) => Math.round(x * 255));
  });
  /* 身體部位：離中心多遠，沿著表面量 */
  const near = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < tri.length; i += 3)
    for (let k = 0; k < 3; k++)
      near[tri[i + k]].add(tri[i + ((k + 1) % 3)]).add(tri[i + ((k + 2) % 3)]);
  const p = base.rest;
  const gap = (a, b) =>
    Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
  const regions = REGIONS.map((name) => {
    const d = new Float32Array(n).fill(Infinity);
    let edge = [...new Set(seeds[sex][name])];
    for (const i of edge) d[i] = 0;
    while (edge.length) {
      const next = new Set();
      for (const a of edge)
        for (const b of near[a]) {
          const to = d[a] + gap(a, b);
          if (to < REACH[name] && to < d[b]) {
            d[b] = to;
            next.add(b);
          }
        }
      edge = [...next];
    }
    return Uint8Array.from(d, (x) => Math.round(Math.max(0, 1 - x / REACH[name]) * 255));
  });
  save(
    `body/${sex}.bin`,
    bundle(
      { points: n, drawn: weld.length, index: index.length, muscles: MUSCLES, regions: REGIONS },
      [...words(weld), ...words(uv, 2), ...words(index, 3), ...muscles, ...regions],
    ),
  );
  for (const kind of RIGS) {
    const r = restOf(`body-${kind}-${sex}`, sex);
    if (
      Buffer.compare(
        Buffer.from(r.rig.array('indices', Uint8Array)),
        Buffer.from(base.rig.array('indices', Uint8Array)),
      )
    )
      throw new Error('四份皮的三角形不一樣');
    const cols = Array.from({ length: 5 }, (_, k) => k);
    save(
      `body/${sex}-${kind}.bin`,
      bundle(
        {
          points: n,
          grips: [...r.grips].map(([i, g]) => [i, ...r5(g.q.toArray()), ...r5(g.p.toArray())]),
        },
        [
          ...words(
            Array.from(r.rest, (x) => Math.round(x * 16000)),
            3,
          ),
          ...cols.map((k) => r.bone.filter((_, i) => i % 5 === k)),
          ...cols.map((k) => r.weight.filter((_, i) => i % 5 === k)),
        ],
      ),
    );
  }
}

/* ---------- 器材 ---------- */

function gearChunks(name) {
  const g = readPair('equipment', name);
  const p = g.array('positions', Float32Array);
  const index = g.array('indices', Uint16Array);
  return {
    head: { points: p.length / 3, counts: g.head.counts, colors: g.head.colors },
    chunks: [
      ...words(
        Array.from(p, (x) => Math.round(x * POS)),
        3,
      ),
      ...words(index, 3),
    ],
    normals: g.array('normals', Float32Array),
    p,
    index,
  };
}
const gears = new Set();

/* ---------- 動作 ---------- */

const mat = new Matrix4();
function rotation(m, k, q) {
  mat.set(
    m[k],
    m[k + 1],
    m[k + 2],
    0,
    m[k + 4],
    m[k + 5],
    m[k + 6],
    0,
    m[k + 8],
    m[k + 9],
    m[k + 10],
    0,
    0,
    0,
    0,
    1,
  );
  return q.setFromRotationMatrix(mat).normalize();
}
const parentIndex = JOINTS.map((j) => {
  const side = /[LR]$/.test(j) ? j.slice(-1) : '';
  const p = PARENT[side ? j.slice(0, -1) : j];
  return p
    ? JOINTS.indexOf(
        PARENT[p] === undefined || ['chest', 'head', 'pelvis'].includes(p) ? p : p + side,
      )
    : -1;
});
/** 三元一次最小平方：關節在哪裡，兩節骨頭轉來轉去都不會分開 */
function solvePivot(pairs) {
  const A = new Float64Array(9);
  const b = V();
  for (const [q1, t1, q2, t2] of pairs) {
    const e = new Matrix4().makeRotationFromQuaternion(q1).elements;
    const f = new Matrix4().makeRotationFromQuaternion(q2).elements;
    const d = [t2.x - t1.x, t2.y - t1.y, t2.z - t1.z];
    for (let r = 0; r < 3; r++) {
      const row = [0, 1, 2].map((c) => e[c * 4 + r] - f[c * 4 + r]);
      for (let i = 0; i < 3; i++) {
        for (let k = 0; k < 3; k++) A[i * 3 + k] += row[i] * row[k];
        b.setComponent(i, b.getComponent(i) + row[i] * d[r]);
      }
    }
  }
  /* 只繞一條軸轉的（前臂的三節）解不唯一：加一點點，取離原點最近的 */
  for (let i = 0; i < 3; i++) A[i * 4] += 1e-7 * pairs.length;
  const inv = new Matrix4()
    .set(A[0], A[1], A[2], 0, A[3], A[4], A[5], 0, A[6], A[7], A[8], 0, 0, 0, 0, 1)
    .invert();
  return b.applyMatrix4(inv);
}
const HAS_PIVOT = /^(chest|head|thigh|shin|foot|fore\d)/;
for (const sex of ['male', 'female']) {
  const pairs = JOINTS.map(() => []);
  for (let i = 0; i < catalog.length; i += 9) {
    const c = readClip(catalog[i].id, sex);
    const m = c.array('good', Float32Array);
    for (let k = 0; k < m.length; k += 19 * 12 * 3)
      JOINTS.forEach((j, n) => {
        if (!HAS_PIVOT.test(j)) return;
        const [a, b] = [k + n * 12, k + parentIndex[n] * 12];
        pairs[n].push([
          rotation(m, a, new Quaternion()),
          V(m[a + 3], m[a + 7], m[a + 11]),
          rotation(m, b, new Quaternion()),
          V(m[b + 3], m[b + 7], m[b + 11]),
        ]);
      });
  }
  pivots[sex] = JOINTS.map((j, n) => {
    if (HAS_PIVOT.test(j)) return solvePivot(pairs[n]);
    if (!j.startsWith('upper')) return V();
    const [x, y, z] = ARM[sex].upper;
    return V(j.endsWith('L') ? -x : x, y, z).multiplyScalar(HEIGHT[sex]);
  });
}

let worst = 0;
/** 一種姿勢（正確的或某個錯誤）→ 一欄一欄的整數 */
function formColumns(m, sex, extra) {
  const n = m.length / (19 * 12);
  const keys = [];
  for (let k = 0; k < n; k++) {
    const q = JOINTS.map((_, j) => rotation(m, (k * 19 + j) * 12, new Quaternion()));
    const t = JOINTS.map((_, j) => {
      const a = (k * 19 + j) * 12;
      return V(m[a + 3], m[a + 7], m[a + 11]);
    });
    keys.push({ q, t });
  }
  const cols = [];
  JOINTS.forEach((name, j) => {
    const p = parentIndex[j];
    let last = null;
    const turns = keys.map(({ q }) => {
      const r = p < 0 ? q[j].clone() : q[p].clone().invert().multiply(q[j]);
      if (last ? last.dot(r) < 0 : r.w < 0) r.set(-r.x, -r.y, -r.z, -r.w);
      last = r;
      return r;
    });
    for (const c of ['x', 'y', 'z', 'w']) cols.push(turns.map((r) => Math.round(r[c] * ROT)));
    let moves = null;
    if (p < 0) moves = keys.map(({ t }) => t[j]);
    else if (name.startsWith('upper')) {
      const v = pivots[sex][j];
      moves = keys.map(({ q, t }) =>
        v
          .clone()
          .applyQuaternion(q[j])
          .add(t[j])
          .sub(t[p])
          .applyQuaternion(q[p].clone().invert())
          .sub(v),
      );
    } else if (name.startsWith('grip'))
      moves = keys.map(({ q, t }) => t[j].clone().sub(t[p]).applyQuaternion(q[p].clone().invert()));
    if (moves) for (const c of ['x', 'y', 'z']) cols.push(moves.map((v) => Math.round(v[c] * POS)));
    else
      for (const { q, t } of keys) {
        const v = pivots[sex][j];
        const back = v.clone().applyQuaternion(q[p]).add(t[p]).sub(v.clone().applyQuaternion(q[j]));
        worst = Math.max(worst, back.distanceTo(t[j]));
      }
  });
  for (const { list, stride, scale } of extra)
    for (let c = 0; c < stride; c++) {
      const col = [];
      for (let k = 0; k < n; k++) col.push(Math.round(list[k * stride + c] * scale(c)));
      cols.push(col);
    }
  return { n, cols };
}
const r3 = (list) => list.map((v) => Math.round(v * 1000) / 1000);
const view = (g) => ({
  at: r3(g.center),
  from: r3(g.from),
  h: r3([g.height])[0],
  w: r3([g.width])[0],
});
function record(e, sex) {
  const c = readClip(e.id, sex);
  const h = c.head;
  const moving = (h.parts ?? []).filter((p) => p.length === 4);
  const fixed = (h.parts ?? []).filter((p) => p.length > 4);
  const forms = {};
  const chunks = [];
  for (const key of new Set(Object.values(h.paths))) {
    const m = c.array(key, Float32Array);
    const extra = [];
    if (h.prop && !h.propJoints)
      extra.push({ list: c.array(`${key}Bar`, Float32Array), stride: 3, scale: () => POS });
    if (moving.length)
      extra.push({
        list: c.array(`${key}Parts`, Float32Array),
        stride: moving.length * 6,
        scale: () => POS,
      });
    if (h.rigid) {
      const list = c.array(`${key}Rigid`, Float32Array);
      const stride = h.rigid.length * 7;
      /* 四元數：和前一格同一邊 */
      for (let i = stride; i < list.length; i += 7) {
        const dot = [3, 4, 5, 6].reduce((s, k) => s + list[i + k] * list[i - stride + k], 0);
        if (dot < 0) for (let k = 3; k < 7; k++) list[i + k] *= -1;
      }
      extra.push({ list, stride, scale: (i) => (i % 7 < 3 ? POS : ROT) });
    }
    const { n, cols } = formColumns(m, sex, extra);
    forms[key] = n;
    for (const col of cols) chunks.push(column(col, 2));
  }
  const rigid = h.rigid ?? [];
  const pieces = h.pieces ?? [];
  for (const name of [...rigid, ...pieces.map((p) => p[0]), ...(h.prop ? [h.prop] : [])])
    gears.add(name);
  const still = h.stationary ? gearChunks(h.stationary) : null;
  if (still) chunks.push(...still.chunks);
  const head = {
    rig: h.rig.replace(/^body-|-(fe)?male$/g, ''),
    forms,
    view: view(h.camera),
    guides: Object.fromEntries(Object.entries(h.guides ?? {}).map(([k, g]) => [k, view(g)])),
    box: h.bounds.map(r3),
    ...(h.prop ? { prop: h.prop } : {}),
    ...(h.propJoints ? { hands: h.propJoints.map(swap) } : {}),
    ...(moving.length ? { parts: moving } : {}),
    ...(fixed.length ? { fixed } : {}),
    ...(rigid.length ? { rigid } : {}),
    ...(pieces.length ? { pieces } : {}),
    ...(h.water ? { water: h.water } : {}),
    ...(still ? { still: still.head } : {}),
  };
  return bundle(head, chunks);
}
/** 離起點最遠的那一刻（一輪的第幾成）：縮圖與「最遠點」用 */
function peakOf(id) {
  const m = readClip(id, 'male').array('good', Float32Array);
  const step = JOINTS.length * 12;
  const n = m.length / step;
  const spot = (k, j) => {
    const a = k * step + j * 12;
    const { x, y, z } = pivots.male[j];
    return [0, 4, 8].map((r) => m[a + r] * x + m[a + r + 1] * y + m[a + r + 2] * z + m[a + r + 3]);
  };
  let best = 0;
  let most = 0;
  for (let k = 0; k < n; k++) {
    let sum = 0;
    for (let j = 0; j < JOINTS.length; j++) {
      const [a, b] = [spot(k, j), spot(0, j)];
      sum += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    }
    if (sum > most * 1.001) [best, most] = [k, sum];
  }
  return Math.round((best / (n - 1)) * 1000) / 1000;
}
const TOOLS = [
  'body',
  'barbell',
  'dumbbell',
  'kettlebell',
  'cable',
  'machine',
  'band',
  'strap',
  'other',
];
/** 用什麼器材：看畫面上有什麼，再看英文編號 */
function toolsOf(e) {
  const h = readClip(e.id, 'male').head;
  const gym = [...(h.pieces ?? []).map((p) => p[0]), ...(h.rigid ?? [])].filter(
    (n) => n.startsWith('gym-') && !n.includes('bench-') && !/bench$/.test(n),
  );
  const prop = h.prop ?? '';
  const out = [];
  const add = (name, ok) => ok && out.push(TOOLS.indexOf(name));
  const cable = gym.some((n) => /cable|lat-pulldown/.test(n));
  add(
    'barbell',
    /^(bar|ez|cambered|trapbar)/.test(prop) || /barbell|landmine|t-bar|meadows/.test(e.id),
  );
  add('dumbbell', /dumbbell/.test(prop + e.id));
  add('kettlebell', /kettlebell|swing-bell/.test(prop + e.id));
  add('cable', cable);
  add(
    'machine',
    (gym.length > 0 && !cable) ||
      /iso-bench/.test(JSON.stringify(h.pieces ?? '')) ||
      /machine|lever|elliptical|arc-trainer|versaclimber|ski-erg|cycling|steady-state-ride|hyperextension|back-extension|reverse-hack/.test(
        e.id,
      ),
  );
  add('band', /\bband(ed)?\b/.test(e.id));
  add('strap', e.set === 'p_straps');
  add('other', !out.length && (prop || h.parts));
  return out.length ? out : [0];
}
const list = [];
let pack = [];
let size = 0;
const flush = () => {
  if (!pack.length) return;
  save(`clips/${String(Math.floor((list.length - 1) / PACK)).padStart(2, '0')}.bin`, concat(pack));
  pack = [];
  size = 0;
};
for (const e of catalog) {
  const at = [];
  for (const sex of ['male', 'female']) {
    const b = record(e, sex);
    at.push(size, b.length);
    pack.push(b);
    size += b.length;
  }
  list.push({
    id: e.id,
    en: e.name,
    set: e.set,
    frames: e.frames,
    peak: peakOf(e.id),
    tools: toolsOf(e),
    muscles: e.muscles.map((m) => [MUSCLES.indexOf(m.name), m.share]),
    mistakes: e.mistakes.map((m) => [m.id, REGIONS.indexOf(m.region), m.label]),
    at,
  });
  if (list.length % PACK === 0) flush();
}
flush();
console.log(
  '動作',
  (total / 1e6).toFixed(2),
  'MB（含身體）；關節位置最多差',
  (worst * 1000).toFixed(3),
  'mm',
);
const before = total;
for (const name of [...gears].sort()) {
  const g = gearChunks(name);
  save(`gear/${name}.bin`, bundle(g.head, g.chunks));
}
console.log('器材', gears.size, '個', ((total - before) / 1e6).toFixed(2), 'MB');
/* 包成一行文字：整理格式的工具不會把它攤成幾萬行 */
const listText = JSON.stringify({
  joints: JOINTS.map(swap),
  parents: parentIndex,
  pivots: Object.fromEntries(
    Object.entries(pivots).map(([k, v]) => [
      k,
      v.map((p) => r3([p.x * 100, p.y * 100, p.z * 100])),
    ]),
  ),
  muscles: MUSCLES,
  regions: REGIONS,
  tools: TOOLS,
  clips: list,
}).replaceAll("'", '\\u0027');
fs.writeFileSync(
  path.join(out, 'list.ts'),
  `/** 動作清單（scripts/gym-motion/convert.mjs 產生，不要手改） */\nexport const LIST_TEXT =\n  '${listText}';\n`,
);
console.log(list.length, '個動作，全部', (total / 1e6).toFixed(2), 'MB');
